import * as THREE from 'three';
import { initAudio, sfxChomp, sfxJump, sfxCrack, sfxNom, sfxOver, voice } from './audio.js';
import { makeDentures, animateDentures } from './dentures.js';
import { makeWorld, updateWorld, HALL_W, SEG_LEN } from './world.js';
import { spawnObstacle, TYPES } from './obstacles.js';
import * as ui from './ui.js';

const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x2a1f2d);
scene.fog = new THREE.Fog(0x2a1f2d, 25, 60);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 3.2, 6.5);
camera.lookAt(0, 1, -8);
scene.add(new THREE.AmbientLight(0xffe9f2, 1.6));
const sun = new THREE.DirectionalLight(0xfff0dd, 2.0);
const sun2 = new THREE.DirectionalLight(0xd0e8ff, 0.7);
sun2.position.set(-4, 5, -6);
scene.add(sun2);
sun.position.set(3, 8, 4);
scene.add(sun);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---- state ----
const LANES = [-2.4, 0, 2.4];
let state, dentures, world;
let obstacles = [], debris = [], particles = [];
let lane, x, y, vy, ducking, dist, speed, teeth, shakeT, nextSpawnZ, tauntT, time;

function reset() {
  if (dentures) scene.remove(dentures);
  obstacles.forEach(o => scene.remove(o.mesh));
  debris.forEach(d => scene.remove(d.mesh));
  particles.forEach(p => scene.remove(p.mesh));
  obstacles = []; debris = []; particles = [];
  dentures = makeDentures();
  dentures.position.set(0, 0.55, 0);
  scene.add(dentures);
  world = makeWorld(scene);
  lane = 1; x = 0; y = 0; vy = 0; ducking = false;
  dist = 0; speed = 9; teeth = 3; shakeT = 0;
  nextSpawnZ = -30; tauntT = 2; time = 0;
  ui.setScore(0); ui.setTeeth(teeth);
}

const hiMeters = () => +(localStorage.getItem('denturesHi') || 0);

// ---- Loop 1: story, daily mutator, milestones ----
const FPS = () => window.FPS_Story;
const COLD_OPEN_SLIDES = [
  { title: 'THE INCIDENT', body: 'Grandma fell asleep mid-situp. Her teeth have places to be.' },
  { title: 'THE HALLWAY OF DOOM', body: 'Three lanes of retirees, wheelchairs and one furious cat. Chomp what you can. Duck the rest. Lose three teeth and the smile is over.' },
];
const PENNY_LINES = [
  'NURSE PENNY (INTERCOM): Ethel, control your enamel!',
  'NURSE PENNY (INTERCOM): Whoever released the dentures, this is highly irregular.',
  'NURSE PENNY (INTERCOM): Bingo night is CANCELLED until the teeth are contained.',
  'NURSE PENNY (INTERCOM): The teeth have chomped another resident. Carry on.',
  'NURSE PENNY (INTERCOM): I did not train for this at nursing school.',
];
const DEATH_LINES = {
  walker: ["FACE-FIRST INTO MILDRED'S GOOD HIP", 'THE WALKER WON. THE HIP REMAINS VICTORIOUS'],
  wheelchair: ['TANGLED IN A WHEELCHAIR AT FULL HALLWAY SPEED', 'THE WHEELCHAIR WAS EMPTY. IT STILL WON'],
  cat: ['THE CAT GOT THE TONGUE. POETIC.', 'FURRY REVENGE, DELIVERED AT ANKLE HEIGHT'],
};
function hashStr(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
const MUTATORS = [
  { name: 'DOUBLE CATS', weights: { walker: 0.35, wheelchair: 0.25, cat: 0.40 } },
  { name: 'SPEEDY SENIORS', mul: 1.25 },
  { name: 'WHEELCHAIR RUSH', weights: { walker: 0.25, wheelchair: 0.55, cat: 0.20 } },
  { name: 'GENTLE GLIDE', mul: 0.85 },
];
const _today = new Date();
const DAY_NAMES = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const mutator = MUTATORS[hashStr(_today.toDateString()) % MUTATORS.length];
const mutatorLabel = DAY_NAMES[_today.getDay()] + ': ' + mutator.name;
ui.setMutator("TODAY'S HALLWAY MUTATOR -- " + mutatorLabel);

// test/verification hook
const gd = window.__GD = {
  mutator: mutator.name, label: mutatorLabel, deathLines: DEATH_LINES,
  spawned: { walker: 0, wheelchair: 0, cat: 0 }, lastCrash: null,
  get state() { return state; }, get dist() { return Math.floor(dist); },
  get nextMilestone() { return nextMilestone; },
  forceMilestone() { nextMilestone = 0; },
};

let nextMilestone = 250, prevHi = 0, celebrated = false;
let coldShown = false, coldActive = false;

function beginRun() {
  initAudio();
  ui.hideStart(); ui.hideOver(); ui.thunder(false);
  ui.setHi(hiMeters());
  reset();
  prevHi = hiMeters(); celebrated = false;
  nextMilestone = 250;
  state = 'play';
}
function start() {
  if (coldActive) return;
  initAudio();
  if (!coldShown && FPS()) {
    coldShown = true; coldActive = true;
    FPS().coldOpen(COLD_OPEN_SLIDES, () => { coldActive = false; beginRun(); });
    return;
  }
  beginRun();
}
ui.bindButtons(start);
reset(); state = 'menu';
ui.showStart();
ui.setHi(hiMeters());

// ---- controls ----
function jump() {
  if (state !== 'play' || y > 0) return;
  vy = 11;
  sfxJump();
}
function moveLane(dir) {
  if (state !== 'play') return;
  lane = Math.max(0, Math.min(2, lane + dir));
}
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    if (state !== 'play') { if (state === 'menu' || state === 'over') start(); }
    else jump();
    e.preventDefault();
  }
  else if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveLane(-1);
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveLane(1);
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') ducking = true;
});
addEventListener('keyup', e => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') ducking = false;
});
let touchStart = null;
canvas.addEventListener('pointerdown', e => { touchStart = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
  const adx = Math.abs(dx), ady = Math.abs(dy);
  if (adx < 30 && ady < 30) jump();
  else if (ady > adx) { dy < 0 ? jump() : (ducking = true, setTimeout(() => ducking = false, 600)); }
  else moveLane(dx < 0 ? -1 : 1);
  touchStart = null;
});

// on-screen action buttons (touch screens only; hidden >900px via CSS)
function bindAction(id, down, up) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    down();
  });
  if (up) ['pointerup', 'pointercancel', 'pointerleave'].forEach(t =>
    el.addEventListener(t, up));
}
bindAction('btnJump', () => {
  if (state !== 'play') { if (state === 'menu' || state === 'over') start(); }
  else jump();
});
bindAction('btnLeft', () => moveLane(-1));
bindAction('btnRight', () => moveLane(1));
bindAction('btnDuck', () => { ducking = true; }, () => { ducking = false; });

// ---- effects ----
function burst(px, py, pz, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09),
      new THREE.MeshBasicMaterial({ color }));
    m.position.set(px, py, pz);
    m.userData.v = new THREE.Vector3((Math.random() - .5) * 5, Math.random() * 5 + 1, (Math.random() - .5) * 5);
    scene.add(m); particles.push({ mesh: m, life: 0.7 });
  }
}
function explodeDentures() {
  dentures.visible = false;
  for (const part of dentures.children.concat(dentures.children[0].children)) {
    const m = part.clone();
    m.visible = true;
    m.position.copy(part.getWorldPosition(new THREE.Vector3()));
    m.rotation.copy(dentures.rotation);
    m.userData.v = new THREE.Vector3((Math.random() - .5) * 6, Math.random() * 7 + 2, (Math.random()) * 4 + 2);
    scene.add(m); debris.push({ mesh: m });
  }
}
function gameOver(cause) {
  state = 'over';
  gd.lastCrash = cause || 'walker';
  sfxOver();
  explodeDentures();
  shakeT = 0.6;
  const meters = Math.floor(dist);
  const wasHi = hiMeters();
  if (meters > wasHi) localStorage.setItem('denturesHi', meters);
  if (window.FPS_Meta) FPS_Meta.round('grandma-dentures', { won: false, score: meters });
  const line = FPS() ? FPS().pickVaried('death' + gd.lastCrash, DEATH_LINES[gd.lastCrash]) : ui.HIT_TAUNTS[0];
  let extra = '';
  if (meters > wasHi && wasHi > 0) extra = 'A NEW RECORD! THE HOME IS IN SHAMBLES.';
  else if (wasHi > 0 && meters < wasHi && meters >= wasHi - 50) extra = 'SO CLOSE -- ' + (wasHi - meters) + ' m SHORT OF YOUR RECORD.';
  setTimeout(() => { ui.thunder(true); ui.showOver(line, meters, hiMeters(), extra); }, 1400);
}

// project 3d to screen for floating text
const projV = new THREE.Vector3();
function screenPos(v3) {
  projV.copy(v3).project(camera);
  return [(projV.x * 0.5 + 0.5) * innerWidth, (-projV.y * 0.5 + 0.5) * innerHeight];
}

// ---- main loop ----
const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  time += dt;

  if (state === 'play') {
    speed = (9 + dist * 0.02) * (mutator.mul || 1);
    dist += speed * dt * 0.35;
    updateWorld(world, speed * dt);
    ui.setScore(Math.floor(dist));

    // Nurse Penny intercom milestone lines every 250 m
    if (dist >= nextMilestone) {
      nextMilestone += 250;
      ui.showMilestone(FPS() ? FPS().pickVaried('penny', PENNY_LINES) : PENNY_LINES[0]);
      voice(300);
    }
    // new-record ceremony the moment the old record falls
    if (!celebrated && prevHi > 0 && dist > prevHi) {
      celebrated = true;
      ui.recordCeremony();
      ui.confetti(44);
      sfxNom(); voice(520);
    }

    // physics
    vy -= 30 * dt;
    y = Math.max(0, y + vy * dt);
    if (y === 0 && vy < 0) {
      if (vy < -6) { dentures.scale.set(1.25, 0.65, 1.25); sfxChomp(); }
      vy = 0;
    }
    x += (LANES[lane] - x) * 12 * dt;
    dentures.position.x = x;
    dentures.position.y = 0.55 + y;
    const sq = dentures.scale;
    sq.lerp(new THREE.Vector3(1, 1, 1), 10 * dt);
    const duckScaleY = ducking ? 0.45 : 1;
    animateDentures(dentures, time, speed / 9);
    dentures.scale.y *= 1; // squash handled via lerp above
    dentures.scale.y = THREE.MathUtils.lerp(sq.y, (ducking ? 0.5 : 1), 12 * dt);
    dentures.scale.x = dentures.scale.z = sq.x;
    if (ducking && y > 0) ducking = false;

    // spawn
    nextSpawnZ += speed * dt;
    if (nextSpawnZ >= -2) {
      const o = spawnObstacle(scene, -58, mutator.weights);
      obstacles.push(o);
      gd.spawned[o.kind]++;
      nextSpawnZ = -(18 + Math.random() * 22);
    }

    // obstacles
    for (const o of obstacles) {
      o.mesh.position.z += speed * dt;
      if (o.kind === 'walker') {
        o.mesh.rotation.z = Math.sin(time * 4) * 0.06;
        o.mesh.children[3] && (o.mesh.children[3].rotation.x = Math.sin(time * 4) * 0.4);
      }
      if (o.kind === 'cat') {
        o.hissT -= dt;
        if (o.hissT <= 0) { o.hissT = 1.2 + Math.random(); o.swipeT = 0.3; }
        if (o.swipeT > 0) { o.swipeT -= dt; o.mesh.rotation.y = Math.sin(time * 30) * 0.3; }
        else o.mesh.rotation.y = 0;
      }
      // collision
      const dz = Math.abs(o.mesh.position.z - 0);
      const dxm = Math.abs(o.mesh.position.x - x);
      const topY = TYPES[o.kind].h;
      const playerTop = y + (ducking ? 0.5 : 1.05);
      if (dz < 0.75 && dxm < o.halfW + 0.45) {
        if (vy < -1 && y > topY * 0.45) {
          // CHOMP from above
          o.alive = false; o.mesh.visible = false;
          dist += 10;
          sfxNom(); voice(430);
          vy = 8;
          burst(o.mesh.position.x, topY, o.mesh.position.z, 0xffe94a);
          const [sx, sy] = screenPos(o.mesh.position.clone().setY(topY));
          ui.floatText('NOM +50', sx, sy);
          shakeT = 0.15;
        } else if (!ducking || topY < 1.0) {
          // hard crash
          if (o.alive) {
            o.alive = false; o.mesh.visible = false;
            teeth--;
            ui.setTeeth(teeth);
            sfxCrack(); voice(300);
            shakeT = 0.4;
            burst(x, 0.8, 0, 0xf7f3e8, 20);
            const [sx, sy] = screenPos(new THREE.Vector3(x, 1, 0));
            ui.floatText(ui.HIT_TAUNTS[Math.floor(Math.random() * 3)], sx, sy, '#ff8aa0');
            if (teeth <= 0) gameOver(o.kind);
          }
        }
      }
    }
    obstacles = obstacles.filter(o => {
      if (!o.alive || o.mesh.position.z > 8) { scene.remove(o.mesh); return false; }
      return true;
    });

    // rotating grandma encouragement
    tauntT -= dt;
    if (tauntT <= 0) {
      tauntT = 4 + Math.random() * 4;
      ui.floatText(ui.TAUNTS[Math.floor(Math.random() * ui.TAUNTS.length)],
        innerWidth * (0.25 + Math.random() * 0.5), innerHeight * (0.2 + Math.random() * 0.2));
      voice(380 + Math.random() * 120);
    }
  }

  // particles + debris always update
  particles = particles.filter(p => {
    p.life -= dt;
    p.mesh.userData.v.y -= 12 * dt;
    p.mesh.position.addScaledVector(p.mesh.userData.v, dt);
    p.mesh.rotation.x += dt * 8;
    if (p.life <= 0) { scene.remove(p.mesh); return false; }
    return true;
  });
  debris.forEach(d => {
    d.mesh.userData.v.y -= 16 * dt;
    d.mesh.position.addScaledVector(d.mesh.userData.v, dt);
    d.mesh.rotation.x += dt * 5; d.mesh.rotation.z += dt * 3;
  });

  // camera follow + screenshake
  camera.position.x += ((state === 'play' ? x * 0.5 : 0) - camera.position.x) * 5 * dt;
  let shx = 0, shy = 0;
  if (shakeT > 0 && !(FPS() && FPS().reducedMotion())) {
    shakeT -= dt;
    shx = (Math.random() - .5) * shakeT * 1.6;
    shy = (Math.random() - .5) * shakeT * 1.6;
  }
  camera.position.set(camera.position.x + shx, 3.2 + shy, 6.5);
  camera.lookAt(state === 'play' ? x * 0.4 : 0, 1.2, -8);

  renderer.render(scene, camera);
}
tick();
