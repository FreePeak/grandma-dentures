import * as THREE from 'three';

const PINK = 0xe86a9a;
const PINK_DARK = 0xc94b7c;
const WHITE = 0xf7f3e8;

function gumBox(w, h, d) {
  const g = new THREE.Group();
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.55 })
  );
  g.add(box);
  for (let i = 0; i < 5; i++) {
    const tooth = new THREE.Mesh(
      new THREE.BoxGeometry(w / 7.5, h * 1.15, d * 0.62),
      new THREE.MeshStandardMaterial({ color: WHITE, roughness: 0.3 })
    );
    tooth.position.set((i - 2) * (w / 5.4), 0, d * 0.22);
    g.add(tooth);
  }
  return g;
}

export function makeDentures() {
  const root = new THREE.Group();
  const top = new THREE.Group();
  const bot = new THREE.Group();
  const upper = gumBox(0.95, 0.28, 0.8);
  const lower = gumBox(0.95, 0.28, 0.8);
  // pivot at back edge so jaws hinge open
  upper.position.set(0, 0.16, -0.4);
  lower.position.set(0, -0.16, -0.4);
  top.add(upper);
  bot.add(lower);
  // hinge group rotates around z... actually rotate around x-axis at back
  const topHinge = new THREE.Group();
  topHinge.position.set(0, 0.02, -0.4);
  topHinge.add(top);
  root.add(topHinge, bot);
  root.userData = { topHinge, chomp: 0 };
  return root;
}

// t: seconds; open/close chatter loop, faster with speed factor
export function animateDentures(d, time, chompBoost) {
  const { topHinge } = d.userData;
  const base = Math.abs(Math.sin(time * (6 + chompBoost * 6))) * 0.45 + 0.08;
  topHinge.rotation.x = -base;
}

// squash/stretch: sy scale on jump land etc.
export function setSquash(d, sx, sy) {
  d.scale.set(sx, sy, sx);
}
