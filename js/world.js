import * as THREE from 'three';

export const HALL_W = 7.5;
export const SEG_LEN = 14;
export const SEG_COUNT = 10;

// Floral wallpaper texture drawn on canvas
function wallpaperTexture() {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = '#b78a9e';
  c.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const px = x * 64 + 32, py = y * 64 + 32;
    c.strokeStyle = '#d9a8c0'; c.lineWidth = 2;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      c.beginPath();
      c.ellipse(px + Math.cos(a) * 12, py + Math.sin(a) * 12, 8, 5, a, 0, Math.PI * 2);
      c.stroke();
    }
    c.fillStyle = '#e8c9da';
    c.beginPath(); c.arc(px, py, 4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7fa86a';
    c.fillRect(px - 1, py + 8, 2, 10);
  }
  // wainscot line
  c.fillStyle = '#6e4a5c'; c.fillRect(0, 244, 256, 12);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function doorTexture(color) {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 256;
  const c = cv.getContext('2d');
  c.fillStyle = color; c.fillRect(0, 0, 128, 256);
  c.strokeStyle = '#3a2632'; c.lineWidth = 6;
  c.strokeRect(8, 8, 112, 240);
  c.fillStyle = '#f2d98c';
  c.beginPath(); c.arc(108, 130, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.fillRect(20, 24, 88, 90); c.fillRect(20, 140, 88, 90);
  return new THREE.CanvasTexture(cv);
}

function catPhotoTexture(n) {
  const cv = document.createElement('canvas');
  cv.width = 96; cv.height = 96;
  const c = cv.getContext('2d');
  c.fillStyle = '#efe6d0'; c.fillRect(0, 0, 96, 96);
  c.fillStyle = ['#8a5a33', '#444', '#c9852f'][n % 3];
  c.beginPath(); c.arc(48, 52, 22, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(30, 38); c.lineTo(36, 16); c.lineTo(46, 34); c.fill();
  c.beginPath(); c.moveTo(66, 38); c.lineTo(60, 16); c.lineTo(50, 34); c.fill();
  c.fillStyle = '#ffe94a';
  c.beginPath(); c.arc(40, 50, 4, 0, Math.PI * 2); c.arc(56, 50, 4, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#000';
  c.beginPath(); c.arc(41, 51, 2, 0, Math.PI * 2); c.arc(57, 51, 2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#000'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(48, 58); c.lineTo(48, 66); c.stroke();
  c.strokeStyle = '#5a1040'; c.lineWidth = 8;
  c.strokeRect(2, 2, 92, 92);
  return new THREE.CanvasTexture(cv);
}

const DOOR_COLORS = ['#8a5a7a', '#5a7a8a', '#7a8a5a', '#8a6a4a'];

export function makeWorld(scene) {
  const wallTex = wallpaperTexture();
  wallTex.repeat.set(2, 1);
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x9c7b58, roughness: 0.9 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const segs = [];

  for (let i = 0; i < SEG_COUNT; i++) {
    const g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(HALL_W, 0.4, SEG_LEN), floorMat.clone());
    floor.position.y = -0.2;
    g.add(floor);

    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(SEG_LEN, 5), wallMat);
      wall.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      wall.position.set((side * HALL_W) / 2, 2.5, 0);
      g.add(wall);
    }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, SEG_LEN),
      new THREE.MeshStandardMaterial({ color: 0xe8d8ce }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = 5;
    g.add(ceil);

    // door on alternating side
    if (i % 2 === 0) {
      const side = i % 4 === 0 ? -1 : 1;
      const door = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 3),
        new THREE.MeshStandardMaterial({ map: doorTexture(DOOR_COLORS[(i / 2) % DOOR_COLORS.length]) })
      );
      door.position.set((side * HALL_W) / 2 + side * 0.01, 1.5, -SEG_LEN * 0.25);
      door.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(door);
    }

    // framed cat photos
    for (let p = 0; p < 2; p++) {
      const frame = new THREE.Mesh(
        new THREE.PlaneGeometry(0.8, 0.8),
        new THREE.MeshStandardMaterial({ map: catPhotoTexture(i * 2 + p) })
      );
      const side = p === 0 ? -1 : 1;
      frame.position.set((side * HALL_W) / 2 + side * 0.02, 3.1, -2 - p * 5);
      frame.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(frame);
    }

    g.position.z = -i * SEG_LEN;
    scene.add(g);
    segs.push(g);
  }
  return { segs };
}

// scroll world toward player (+z), recycle segments
export function updateWorld(world, dz) {
  for (const s of world.segs) {
    s.position.z += dz;
    if (s.position.z > SEG_LEN) s.position.z -= SEG_LEN * SEG_COUNT;
  }
}
