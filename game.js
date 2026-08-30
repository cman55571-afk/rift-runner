import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.185.1/build/three.module.js";

"use strict";

const menu = document.getElementById("menu");
const gameScreen = document.getElementById("game");
const over = document.getElementById("over");
const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const bestEl = document.getElementById("best");
const finalScoreEl = document.getElementById("finalScore");
const finalBestEl = document.getElementById("finalBest");
const finalLevelEl = document.getElementById("finalLevel");
const message = document.getElementById("message");
const pause = document.getElementById("pause");

let best = 0;
try {
  const saved = Number(localStorage.getItem("riftRunner3DBest") || 0);
  if (Number.isFinite(saved) && saved >= 0 && saved < 1000000000) best = Math.floor(saved);
} catch (_) {}
bestEl.textContent = best;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050816);
scene.fog = new THREE.Fog(0x050816, 28, 105);

const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 5.2, 10.5);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
gameScreen.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0x9bdfff, 0x090b18, 1.8);
scene.add(hemi);

const moon = new THREE.DirectionalLight(0xbbeaff, 2.4);
moon.position.set(-8, 15, 12);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
scene.add(moon);

const neon = new THREE.PointLight(0x00d9ff, 18, 38);
neon.position.set(0, 5, -12);
scene.add(neon);

const roadMat = new THREE.MeshStandardMaterial({ color: 0x0b1020, roughness: 0.82, metalness: 0.2 });
const laneMat = new THREE.MeshStandardMaterial({ color: 0x3bdefa, emissive: 0x083f50, emissiveIntensity: 2.2 });
const buildingMats = [
  new THREE.MeshStandardMaterial({ color: 0x0b1329, roughness: .8, metalness: .2 }),
  new THREE.MeshStandardMaterial({ color: 0x111b35, roughness: .7, metalness: .25 }),
  new THREE.MeshStandardMaterial({ color: 0x17152f, roughness: .8, metalness: .15 })
];

const road = new THREE.Mesh(new THREE.PlaneGeometry(18, 180), roadMat);
road.rotation.x = -Math.PI / 2;
road.position.z = -70;
road.receiveShadow = true;
scene.add(road);

const laneLines = [];
for (const x of [-2.25, 2.25]) {
  for (let i = 0; i < 18; i++) {
    const mark = new THREE.Mesh(new THREE.BoxGeometry(.07, .025, 4.2), laneMat);
    mark.position.set(x, .035, 8 - i * 10);
    scene.add(mark);
    laneLines.push(mark);
  }
}

const city = [];
for (let i = 0; i < 42; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const depth = -8 - Math.floor(i / 2) * 5.3;
  const width = 2.4 + (i * 7 % 13) / 5;
  const height = 5 + (i * 11 % 25) / 2;
  const building = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 4 + (i % 3)),
    buildingMats[i % buildingMats.length]
  );
  building.position.set(side * (8 + (i % 4) * 2.1), height / 2 - .1, depth);
  building.castShadow = true;
  building.receiveShadow = true;
  scene.add(building);
  city.push(building);

  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(.09, Math.min(height * .7, 8), .08),
    laneMat
  );
  strip.position.set(building.position.x + side * width * .51, height * .5, depth - 2.03);
  scene.add(strip);
}

const rift = new THREE.Mesh(
  new THREE.TorusGeometry(6.5, .16, 12, 64),
  new THREE.MeshBasicMaterial({ color: 0x6f5cff, transparent: true, opacity: .65 })
);
rift.rotation.x = Math.PI / 2;
rift.position.set(0, 9, -72);
scene.add(rift);

function makePlayer() {
  const group = new THREE.Group();

  const suit = new THREE.MeshStandardMaterial({ color: 0x247bd1, roughness: .45, metalness: .2 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xc6865b, roughness: .8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x171b26, roughness: .5, metalness: .3 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.48, 1.05, 5, 12), suit);
  body.position.y = 1.45;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(.43, 20, 16), skin);
  head.position.y = 2.62;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(.44, 16, 10, 0, Math.PI * 2, 0, Math.PI * .42), dark);
  hair.position.y = 2.72;
  group.add(hair);

  const limbGeo = new THREE.CapsuleGeometry(.14, .75, 4, 8);
  const leftArm = new THREE.Mesh(limbGeo, skin);
  const rightArm = new THREE.Mesh(limbGeo, skin);
  leftArm.position.set(-.58, 1.55, 0);
  rightArm.position.set(.58, 1.55, 0);
  leftArm.rotation.z = -.15;
  rightArm.rotation.z = .15;
  leftArm.castShadow = rightArm.castShadow = true;
  group.add(leftArm, rightArm);

  const legGeo = new THREE.CapsuleGeometry(.17, .82, 4, 8);
  const leftLeg = new THREE.Mesh(legGeo, dark);
  const rightLeg = new THREE.Mesh(legGeo, dark);
  leftLeg.position.set(-.25, .55, 0);
  rightLeg.position.set(.25, .55, 0);
  leftLeg.castShadow = rightLeg.castShadow = true;
  group.add(leftLeg, rightLeg);

  const shoeGeo = new THREE.BoxGeometry(.42, .18, .75);
  const leftShoe = new THREE.Mesh(shoeGeo, dark);
  const rightShoe = new THREE.Mesh(shoeGeo, dark);
  leftShoe.position.set(-.25, .08, -.13);
  rightShoe.position.set(.25, .08, -.13);
  leftShoe.castShadow = rightShoe.castShadow = true;
  group.add(leftShoe, rightShoe);

  group.position.set(0, 0, 4);
  group.userData = { leftArm, rightArm, leftLeg, rightLeg };
  scene.add(group);
  return group;
}

const player = makePlayer();

let obstacles = [];
let score = 0;
let level = 1;
let speed = 15;
let lane = 1;
let targetX = 0;
let verticalVelocity = 0;
let grounded = true;
let spawnTimer = 0;
let running = false;
let paused = false;
let last = performance.now();

const laneX = [-4.5, 0, 4.5];

function makeObstacle() {
  const mat = new THREE.MeshStandardMaterial({
    color: 0xff2f72,
    emissive: 0x4a092b,
    emissiveIntensity: 1.4,
    roughness: .45,
    metalness: .3
  });
  const tall = Math.random() < Math.min(.18 + level * .015, .42);
  const h = tall ? 2.5 + Math.random() * 1.2 : 1.3 + Math.random() * .6;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.1, h, 1.7), mat);
  mesh.position.set(laneX[Math.floor(Math.random() * 3)], h / 2, -78);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  obstacles.push({ mesh, h });
}

function clearObstacles() {
  obstacles.forEach(o => scene.remove(o.mesh));
  obstacles = [];
}

function moveLane(direction) {
  if (!running || paused) return;
  lane = Math.max(0, Math.min(2, lane + direction));
  targetX = laneX[lane];
}

function jump() {
  if (!running || paused || !grounded) return;
  grounded = false;
  verticalVelocity = 10.5;
}

function reset() {
  clearObstacles();
  score = 0;
  level = 1;
  speed = 15;
  lane = 1;
  targetX = 0;
  verticalVelocity = 0;
  grounded = true;
  spawnTimer = 0;
  player.position.set(0, 0, 4);
  player.rotation.set(0, 0, 0);
  running = true;
  paused = false;
  pause.classList.add("hidden");
  message.style.display = "none";
  menu.classList.remove("active");
  over.classList.remove("active");
  gameScreen.classList.add("active");
  last = performance.now();
  requestAnimationFrame(loop);
}

function endGame() {
  if (!running) return;
  running = false;
  const final = Math.floor(score);
  if (final > best) {
    best = final;
    try { localStorage.setItem("riftRunner3DBest", String(best)); } catch (_) {}
  }
  finalScoreEl.textContent = final;
  finalBestEl.textContent = best;
  finalLevelEl.textContent = level;
  bestEl.textContent = best;
  gameScreen.classList.remove("active");
  over.classList.add("active");
}

function togglePause() {
  if (!running) return;
  paused = !paused;
  pause.classList.toggle("hidden", !paused);
  if (!paused) last = performance.now();
}

function update(dt) {
  score += dt * speed * .35;
  level = Math.floor(score / 150) + 1;
  speed = Math.min(34, 15 + (level - 1) * .9);

  player.position.x += (targetX - player.position.x) * Math.min(1, dt * 9);

  if (!grounded) {
    verticalVelocity -= 25 * dt;
    player.position.y += verticalVelocity * dt;
    if (player.position.y <= 0) {
      player.position.y = 0;
      verticalVelocity = 0;
      grounded = true;
    }
  }

  const run = Math.sin(performance.now() * .012 * (speed / 15));
  player.userData.leftLeg.rotation.x = run * .65;
  player.userData.rightLeg.rotation.x = -run * .65;
  player.userData.leftArm.rotation.x = -run * .45;
  player.userData.rightArm.rotation.x = run * .45;

  camera.position.x += (player.position.x * .22 - camera.position.x) * Math.min(1, dt * 4);
  camera.lookAt(player.position.x * .08, 1.5, -5);

  laneLines.forEach(m => {
    m.position.z += speed * dt;
    if (m.position.z > 12) m.position.z -= 180;
  });

  city.forEach((b, i) => {
    b.position.z += speed * dt * .72;
    if (b.position.z > 12) {
      b.position.z -= 225;
      const height = 5 + (i * 11 % 25) / 2;
      b.scale.y = height / b.geometry.parameters.height;
    }
  });

  rift.rotation.z += dt * .5;
  rift.position.z += speed * dt * .35;
  if (rift.position.z > 0) rift.position.z = -72;

  spawnTimer += dt * 60;
  const delay = Math.max(40, 90 - level * 2.2);
  if (spawnTimer >= delay) {
    spawnTimer = 0;
    makeObstacle();
  }

  obstacles.forEach(o => {
    o.mesh.position.z += speed * dt;
  });

  obstacles = obstacles.filter(o => {
    if (o.mesh.position.z > 12) {
      scene.remove(o.mesh);
      return false;
    }
    return true;
  });

  const px = player.position.x;
  const py = player.position.y + 1.1;
  for (const o of obstacles) {
    const dx = Math.abs(px - o.mesh.position.x);
    const dy = Math.abs(py - (o.h / 2));
    const dz = Math.abs(player.position.z - o.mesh.position.z);
    if (dx < 1.35 && dy < (o.h / 2 + .9) && dz < 1.25) {
      endGame();
      break;
    }
  }

  scoreEl.textContent = Math.floor(score);
  levelEl.textContent = level;
}

function loop(now) {
  if (!running) return;
  const dt = Math.min(.04, (now - last) / 1000);
  last = now;
  if (!paused) update(dt);
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}

function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
}
addEventListener("resize", resize);

document.getElementById("playBtn").addEventListener("click", reset);
document.getElementById("againBtn").addEventListener("click", reset);
document.getElementById("menuBtn").addEventListener("click", () => {
  running = false;
  over.classList.remove("active");
  gameScreen.classList.remove("active");
  menu.classList.add("active");
  bestEl.textContent = best;
});
document.getElementById("pauseBtn").addEventListener("click", togglePause);
document.getElementById("resumeBtn").addEventListener("click", togglePause);
document.getElementById("quitBtn").addEventListener("click", () => {
  running = false;
  paused = false;
  pause.classList.add("hidden");
  gameScreen.classList.remove("active");
  menu.classList.add("active");
});
document.querySelectorAll("#touchControls button").forEach(button => {
  button.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (button.dataset.jump) jump();
    else moveLane(Number(button.dataset.lane));
  });
});
addEventListener("keydown", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") moveLane(-1);
  else if (e.code === "ArrowRight" || e.code === "KeyD") moveLane(1);
  else if (e.code === "Space" || e.code === "ArrowUp") {
    e.preventDefault();
    jump();
  } else if (e.code === "KeyP") togglePause();
});

renderer.render(scene, camera);
