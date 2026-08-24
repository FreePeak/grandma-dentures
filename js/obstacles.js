import * as THREE from 'three';

// types: walker (low-poly shuffling resident, tall -> duck or dodge),
// wheelchair (low box), cat (small, hisses)
export const TYPES = {
  walker: { w: 0.9, h: 2.0, d: 0.7, y: 1.0 },
  wheelchair: { w: 1.1, h: 1.3, d: 1.1, y: 0.65 },
  cat: { w: 0.8, h: 0.6, d: 1.0, y: 0.3 },
};

function makeWalker() {
  const g = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a88f });
  const cloth = new THREE.MeshStandardMaterial({ color: [0x6a8ab0, 0x8ab06a, 0xb08a6a][Math.floor(Math.random() * 3)] });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 0.45), cloth);
  body.position.y = -0.15;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), skin);
  head.position.y = 0.55;
  g.add(body, head);
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 0.25), cloth);
    leg.position.set(s * 0.18, -0.85, 0);
    g.add(leg);
    const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9), new THREE.MeshStandardMaterial({ color: 0x6b4a2a }));
    cane.position.set(s * 0.42, -0.35, 0.1);
    g.add(cane);
  }
  return g;
}

function makeWheelchair() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0x4a6a8a, metalness: 0.4, roughness: 0.5 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1, 0.12, 0.9), m);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1, 0.9, 0.12), m);
  back.position.set(0, 0.45, -0.4);
  g.add(seat, back);
  for (const s of [-1, 1]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 16), new THREE.MeshStandardMaterial({ color: 0x222222 }));
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(s * 0.55, -0.32, 0);
    g.add(wheel);
  }
  // blanket blob on seat
  const blanket = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), new THREE.MeshStandardMaterial({ color: 0xa04a6a }));
  blanket.scale.y = 0.5;
  blanket.position.set(0, 0.2, 0.05);
  g.add(blanket);
  return g;
}

function makeCat() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: Math.random() < 0.5 ? 0x333333 : 0xc9852f });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.22, 0.5, 4, 8) : new THREE.SphereGeometry(0.3, 8, 6), fur);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), fur);
  head.position.set(0, 0.18, 0.42);
  g.add(body, head);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), fur);
    ear.position.set(s * 0.11, 0.36, 0.42);
    g.add(ear);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.5), fur);
    tail.rotation.x = 1.2;
    tail.position.set(0, 0.28, -0.4);
    g.add(tail);
  }
  return g;
}

// weights: optional {walker,wheelchair,cat} spawn weights (daily mutator)
export function spawnObstacle(scene, z, weights) {
  const w = weights || { walker: 0.45, wheelchair: 0.30, cat: 0.25 };
  const roll = Math.random() * (w.walker + w.wheelchair + w.cat);
  let kind = roll < w.walker ? 'walker' : roll < w.walker + w.wheelchair ? 'wheelchair' : 'cat';
  const spec = TYPES[kind];
  const mesh = kind === 'walker' ? makeWalker() : kind === 'wheelchair' ? makeWheelchair() : makeCat();
  const laneX = [-2.4, 0, 2.4][Math.floor(Math.random() * 3)];
  mesh.position.set(laneX, spec.h / 2 + 0.05, z);
  scene.add(mesh);
  return {
    kind, mesh, laneX, alive: true,
    hissT: kind === 'cat' ? 0 : -1,
    swipeT: 0,
    halfW: spec.w / 2, height: spec.h,
  };
}
