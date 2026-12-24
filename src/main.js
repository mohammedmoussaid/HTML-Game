// ============================================================
// Point d'entrée — scène, boucle de jeu, assemblage des modules
// ============================================================

import * as THREE from 'three';
import { CONFIG } from './config.js';
import { TRACKS } from './tracks.js';
import { Road } from './road.js';
import { PlayerCar } from './car.js';
import { ChaseCamera } from './camera.js';
import { Input } from './input.js';

// --- Rendu ---
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// --- Scène & brouillard ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.world.skyColor);
scene.fog = new THREE.Fog(CONFIG.world.skyColor, CONFIG.world.fogNear, CONFIG.world.fogFar);

// --- Caméra ---
const camera = new THREE.PerspectiveCamera(
  CONFIG.camera.fovBase, window.innerWidth / window.innerHeight, 0.1, 2000
);

// --- Lumières ---
const hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff2d8, 1.2);
sun.position.set(120, 180, 80);
scene.add(sun);
sun.castShadow = true;

// --- Sol (herbe) ---
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(CONFIG.world.groundSize, CONFIG.world.groundSize),
  new THREE.MeshLambertMaterial({ color: CONFIG.world.groundColor })
);
ground.rotation.x = -Math.PI / 2;
// Sol abaissé sous le niveau de la route : plus aucune intersection possible.
ground.position.y = CONFIG.world.groundY; // -0.3
ground.receiveShadow = true;
scene.add(ground);

// --- Circuit + route générée depuis la spline ---
// Pour changer de circuit : TRACKS.oval, TRACKS.random(1..999)…
const road = new Road(TRACKS.classic, scene);

// --- Joueur + caméra de poursuite ---
const car = new PlayerCar(road);
scene.add(car.mesh);
const chase = new ChaseCamera(camera, car);
chase.snapToCar();

// --- HUD ---
const speedEl = document.getElementById('speed');

// --- Redimensionnement ---
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Boucle de jeu ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 1 / 30); // borne anti-à-coups

  car.update(dt, {
    throttle: Input.throttle,
    brake: Input.brake,
    steer: Input.steer,
    handbrake: Input.handbrake,
    reset: Input.isPressed('KeyR'),
  });

  chase.update(dt);

  if (speedEl) {
    speedEl.textContent = Math.round(Math.abs(car.speed) * 3.6);
  }

  renderer.render(scene, camera);
}

animate();
