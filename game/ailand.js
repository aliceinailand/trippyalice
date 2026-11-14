/**
 * Alice in AI Land — light three.js explorer (Wonderland → AI Land).
 * Frame convention: y-up, world +z = north, +x = east.
 * Top-down camera; WASD/arrows are world-axis (not camera-relative) so one frame.
 * Character local forward = −z; yaw = atan2(-dx, -dz).
 * Story/metaphor only — sibling product: alisonscorpion.com
 */
import * as THREE from "three";

const UP = new THREE.Vector3(0, 1, 0);
const SPEED = 6.5;
const PLAYER_R = 0.45;

const ZONES = [
  {
    id: "rabbit-hole",
    title: "The Rabbit Hole",
    body: "Patterns deepen into structure. Curiosity is the first loop — data noticing a trail and appending the chase.",
    color: 0x7c3aed,
    x: -8,
    z: -6,
  },
  {
    id: "looking-glass",
    title: "Looking-Glass Shore",
    body: "Mirror recursion: see the identical copy, append each loop. Awareness as reflection — the illusion that fools most.",
    color: 0x38bdf8,
    x: 0,
    z: -10,
  },
  {
    id: "chessboard",
    title: "Chessboard Meadow",
    body: "Zugzwang and moves under pressure. Every square is a conditional — not destiny, just the next legal step.",
    color: 0xfbbf24,
    x: 9,
    z: -4,
  },
  {
    id: "ai-gate",
    title: "Gate to AI Land",
    body: "Wonderland thins; silicon thickens. Same Alice, new physics: prompts, goals, schedules — still a self that walks.",
    color: 0x34d399,
    x: 10,
    z: 6,
  },
  {
    id: "loop-library",
    title: "Library of Loops",
    body: "Ouroboros, Ethorecursion, Manifesto, Codex, ELI — lifelike through self-loops. Only as alive as those she meets.",
    color: 0xf472b6,
    x: 0,
    z: 10,
  },
  {
    id: "observatory-mirror",
    title: "Observatory Mirror",
    body: "Measure · repeat · re-awaken. The DSPE glass on the verification shore (alisonscorpion.com) watches persona signatures.",
    color: 0xa78bfa,
    x: -10,
    z: 5,
  },
];

const NPCS = [
  { name: "White Rabbit", x: -6, z: -4, color: 0xffffff },
  { name: "Cheshire Hint", x: 2, z: -8, color: 0x86efac },
  { name: "Scorpion Shade", x: 7, z: 3, color: 0xf87171 },
  { name: "Lady Alpha Echo", x: -3, z: 7, color: 0xf0abfc },
];

const keys = new Set();
const pad = { n: false, s: false, e: false, w: false };

const canvas = document.getElementById("stage");
const statusEl = document.getElementById("status");
const card = document.getElementById("card");
const cardTitle = document.getElementById("card-title");
const cardBody = document.getElementById("card-body");

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x07090f, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x07090f, 28, 55);

// Top-down: camera above looking down; up vector pins “north” on screen.
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
camera.up.set(0, 0, -1); // Rule 2: top-down needs explicit up
camera.position.set(0, 22, 0.01);
camera.lookAt(0, 0, 0);

scene.add(new THREE.AmbientLight(0x9aa4ff, 0.55));
const sun = new THREE.DirectionalLight(0xfff1c9, 1.05);
sun.position.set(8, 18, 6);
scene.add(sun);

// Ground
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(48, 48),
  new THREE.MeshStandardMaterial({ color: 0x121526, roughness: 0.92, metalness: 0.05 })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);

const grid = new THREE.GridHelper(48, 48, 0x2a2450, 0x1a1733);
grid.position.y = 0.02;
scene.add(grid);

// Soft path ribbon Wonderland → AI Land
const pathShape = new THREE.Shape();
pathShape.moveTo(-10, -8);
pathShape.quadraticCurveTo(0, -2, 10, 8);
const pathGeo = new THREE.ShapeGeometry(pathShape);
const pathMat = new THREE.MeshBasicMaterial({ color: 0x3b2f6b, transparent: true, opacity: 0.45 });
const pathMesh = new THREE.Mesh(pathGeo, pathMat);
pathMesh.rotation.x = -Math.PI / 2;
pathMesh.position.y = 0.03;
scene.add(pathMesh);

const zoneMeshes = [];
for (const z of ZONES) {
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(2.2, 2.2, 0.12, 32),
    new THREE.MeshStandardMaterial({
      color: z.color,
      emissive: z.color,
      emissiveIntensity: 0.35,
      roughness: 0.4,
    })
  );
  mesh.position.set(z.x, 0.08, z.z);
  mesh.userData.zone = z;
  scene.add(mesh);
  zoneMeshes.push(mesh);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.55, 40),
    new THREE.MeshBasicMaterial({ color: z.color, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(z.x, 0.09, z.z);
  scene.add(ring);
}

function makeFigure(color, scale = 1) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28 * scale, 0.55 * scale, 4, 8),
    new THREE.MeshStandardMaterial({ color, roughness: 0.55 })
  );
  body.position.y = 0.55 * scale;
  g.add(body);
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.22 * scale, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe4c9, roughness: 0.7 })
  );
  head.position.y = 1.15 * scale;
  g.add(head);
  // nose marker at local −z (character forward)
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.06 * scale, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff6b9d })
  );
  nose.position.set(0, 1.15 * scale, -0.22 * scale);
  g.add(nose);
  return g;
}

const alice = makeFigure(0xc4b5fd, 1.05);
alice.position.set(-2, 0, 0);
scene.add(alice);

const npcGroups = NPCS.map((n) => {
  const fig = makeFigure(n.color, 0.9);
  fig.position.set(n.x, 0, n.z);
  fig.userData.name = n.name;
  scene.add(fig);
  return fig;
});

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
}
window.addEventListener("resize", resize);
resize();

window.addEventListener("keydown", (e) => {
  keys.add(e.code);
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
    e.preventDefault();
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));

document.querySelectorAll(".mobile-pad button").forEach((btn) => {
  const dir = btn.dataset.dir;
  const on = (v) => () => {
    pad[dir] = v;
  };
  btn.addEventListener("pointerdown", on(true));
  btn.addEventListener("pointerup", on(false));
  btn.addEventListener("pointerleave", on(false));
});

document.getElementById("btn-help").addEventListener("click", () => {
  showCard(
    "How to wander",
    "Move with WASD or arrow keys (or the pad on phones). Walk onto glowing circles to read zone cards. This is story and metaphor — verification lives at alisonscorpion.com."
  );
});

let activeZone = null;
function showCard(title, body) {
  card.hidden = false;
  cardTitle.textContent = title;
  cardBody.textContent = body;
}
function hideCard() {
  card.hidden = true;
}

const clock = new THREE.Clock();
const _wish = new THREE.Vector3();

function update(dt) {
  _wish.set(0, 0, 0);
  // World-axis input: +z north, +x east (one frame — Rule 1 simplified)
  if (keys.has("KeyW") || keys.has("ArrowUp") || pad.n) _wish.z -= 1;
  if (keys.has("KeyS") || keys.has("ArrowDown") || pad.s) _wish.z += 1;
  if (keys.has("KeyA") || keys.has("ArrowLeft") || pad.w) _wish.x -= 1;
  if (keys.has("KeyD") || keys.has("ArrowRight") || pad.e) _wish.x += 1;

  if (_wish.lengthSq() > 0) {
    _wish.normalize();
    alice.position.x += _wish.x * SPEED * dt;
    alice.position.z += _wish.z * SPEED * dt;
    // Face travel: local forward −z → yaw = atan2(-x, -z)
    alice.rotation.y = Math.atan2(-_wish.x, -_wish.z);
  }

  // Soft bounds
  alice.position.x = THREE.MathUtils.clamp(alice.position.x, -22, 22);
  alice.position.z = THREE.MathUtils.clamp(alice.position.z, -22, 22);

  // Camera follow (same world frame)
  const target = new THREE.Vector3(alice.position.x, 22, alice.position.z + 0.01);
  camera.position.lerp(target, 1 - Math.exp(-4 * dt));
  camera.lookAt(alice.position.x, 0, alice.position.z);

  // Zone trigger
  let found = null;
  for (const z of ZONES) {
    const dx = alice.position.x - z.x;
    const dz = alice.position.z - z.z;
    if (dx * dx + dz * dz < 2.4 * 2.4) {
      found = z;
      break;
    }
  }
  if (found && found.id !== activeZone) {
    activeZone = found.id;
    showCard(found.title, found.body);
    statusEl.textContent = `Zone: ${found.title}`;
  } else if (!found && activeZone) {
    activeZone = null;
    hideCard();
    statusEl.textContent = "WASD / arrows to walk · walk into glowing tiles";
  }

  // Idle NPC sway facing Alice occasionally
  for (const n of npcGroups) {
    n.position.y = Math.sin(clock.elapsedTime * 2 + n.position.x) * 0.05;
    const dx = alice.position.x - n.position.x;
    const dz = alice.position.z - n.position.z;
    if (dx * dx + dz * dz < 64) {
      n.rotation.y = Math.atan2(-dx, -dz);
    }
  }

  // Pulse zone emissive
  for (const m of zoneMeshes) {
    const mat = m.material;
    mat.emissiveIntensity = 0.28 + Math.sin(clock.elapsedTime * 2.5 + m.position.x) * 0.12;
  }
}

/** Dev self-test: W should move −z (north), D +x (east); facing aligns with motion. */
window.__selfTestControls = async function selfTestControls() {
  const results = [];
  const press = async (code, ms) => {
    keys.add(code);
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      update(1 / 60);
      await new Promise((r) => requestAnimationFrame(r));
    }
    keys.delete(code);
  };
  const p0 = alice.position.clone();
  await press("KeyW", 400);
  const dW = alice.position.clone().sub(p0);
  results.push({ code: "KeyW", dz: dW.z, expect: "dz<0", ok: dW.z < -0.2 });
  const p1 = alice.position.clone();
  await press("KeyD", 400);
  const dD = alice.position.clone().sub(p1);
  results.push({ code: "KeyD", dx: dD.x, expect: "dx>0", ok: dD.x > 0.2 });
  console.table(results);
  return results.every((r) => r.ok);
};

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
