// ============================================================
// Voiture du joueur — modèle 3D simple + physique arcade
// ------------------------------------------------------------
// Physique : accélération, freinage, marche arrière, direction
// dépendante de la vitesse, adhérence latérale (dérive avec le
// frein à main), limitation hors-piste.
// ============================================================

import * as THREE from 'three';
import { CONFIG } from './config.js';

const C = CONFIG.car;
const R = CONFIG.road;

/** Construit un modèle de voiture low-poly à partir de primitives. */
export function buildCarModel() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshLambertMaterial({ color: 0xe23b3b });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1a1d24 });
  const glassMat = new THREE.MeshLambertMaterial({ color: 0x9fd4ff });

  // Châssis bas
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 4.2), bodyMat);
  chassis.position.y = 0.55;
  group.add(chassis);

  // Capot + poupe légèrement affinés
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.35, 1.6), bodyMat);
  hood.position.set(0, 0.95, 1.15);
  group.add(hood);

  // Habitacle / vitres
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 1.7), glassMat);
  cabin.position.set(0, 1.25, -0.25);
  group.add(cabin);

  // Aileron
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.5), darkMat);
  wing.position.set(0, 1.25, -2.0);
  group.add(wing);

  // Roues
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.35, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const [x, z] of [[-1.0, 1.35], [1.0, 1.35], [-1.0, -1.35], [1.0, -1.35]]) {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(x, 0.42, z);
    group.add(w);
    wheels.push(w);
  }
  group.userData.wheels = wheels;

  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return group;
}

export class PlayerCar {
  /** @param {Road} road route sur laquelle roule la voiture */
  constructor(road) {
    this.road = road;
    this.mesh = buildCarModel();

    // --- État physique ---
    this.heading = 0;          // orientation (rad) — l'avant est +Z local
    this.velocity = new THREE.Vector2(0, 0); // vitesse monde (x, z)
    this.lastSampleIndex = 0;  // index spline le plus proche (recherche locale)
    this.onRoad = true;

    const start = road.getStartPose();
    this.mesh.position.copy(start.position);
    this.heading = start.heading;
    this.lastSampleIndex = 0;
  }

  /** Vitesse scalaire (m/s), positive dans le sens de la marche avant. */
  get speed() {
    const fwd = this._forward();
    return this.velocity.dot(fwd);
  }

  _forward() {
    return new THREE.Vector2(Math.sin(this.heading), Math.cos(this.heading));
  }

  /**
   * Boucle physique — à appeler chaque frame.
   * @param {number} dt pas de temps (s, borné côté appelant)
   * @param {{throttle:number, brake:number, steer:number, handbrake:boolean}} input
   */
  update(dt, input) {
    const fwd = this._forward();
    const right = new THREE.Vector2(fwd.y, -fwd.x);

    // Décomposition de la vitesse : longitudinale / latérale
    let vLong = this.velocity.dot(fwd);
    let vLat = this.velocity.dot(right);

    // --- Accélération / freinage ---
    const maxSpeed = this.onRoad ? C.maxSpeed : C.maxSpeed * R.offRoadFactor;
    if (input.throttle > 0) {
      vLong += C.acceleration * dt;
    }
    if (input.brake > 0) {
      if (vLong > 0.5) {
        vLong -= C.brakeDeceleration * dt;          // freinage
      } else {
        vLong -= C.acceleration * 0.6 * dt;         // marche arrière
      }
    }
    if (input.handbrake) {
      vLong *= Math.pow(0.96, dt * 60);
    }

    // Friction naturelle (pied levé)
    if (input.throttle === 0 && input.brake === 0) {
      const drop = C.friction * dt + (this.onRoad ? 0 : R.offRoadDrag * dt);
      if (Math.abs(vLong) <= drop) vLong = 0;
      else vLong -= Math.sign(vLong) * drop;
    }

    vLong = THREE.MathUtils.clamp(vLong, C.maxReverseSpeed, maxSpeed);

    // --- Direction (efficace seulement si la voiture avance/recule) ---
    const speedRatio = THREE.MathUtils.clamp(Math.abs(vLong) / C.maxSpeed, 0, 1);
    // braquage fort à basse vitesse, plus progressif à haute vitesse
    const steerFactor = 0.35 + 0.65 * (1 - speedRatio);
    // Convention : steer < 0 = Q/A/Flèche Gauche, steer > 0 = D/Flèche Droite.
    // heading = atan2(fwd.x, fwd.z) → tourner à GAUCHE = heading CROÎT.
    // (Signe inversé par rapport à la version précédente qui tournait à l'envers.)
    const turn = input.steer * C.turnSpeed * steerFactor * dt * Math.sign(vLong || 1);
    this.heading += turn * Math.min(Math.abs(vLong) / 3, 1);

    // --- Adhérence latérale (dérive) ---
    const grip = input.handbrake ? C.handbrakeGrip : C.normalGrip;
    vLat *= Math.pow(grip, dt * 60);

    // Reconstruction du vecteur vitesse avec la nouvelle orientation
    const nFwd = this._forward();
    const nRight = new THREE.Vector2(nFwd.y, -nFwd.x);
    this.velocity.set(
      nFwd.x * vLong + nRight.x * vLat,
      nFwd.y * vLong + nRight.y * vLat
    );

    // --- Intégration de la position ---
    this.mesh.position.x += this.velocity.x * dt;
    this.mesh.position.z += this.velocity.y * dt;
    this.mesh.rotation.y = this.heading;

    // Légère inclinaison visuelle (carrosserie qui "plonge")
    const pitch = THREE.MathUtils.clamp((input.brake - input.throttle) * 0.04, -0.05, 0.05);
    const roll = THREE.MathUtils.clamp(-vLat * 0.01, -0.08, 0.08);
    this.mesh.rotation.x = THREE.MathUtils.lerp(this.mesh.rotation.x, pitch, 0.1);
    this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, roll, 0.1);

    // --- Rotation des roues ---
    const spin = vLong * dt / 0.42;
    for (const w of this.mesh.userData.wheels) w.rotation.x += spin;

    // --- Sur/piste ? ---
    const near = this.road.nearestDistance(
      this.mesh.position.x, this.mesh.position.z, this.lastSampleIndex, 40
    );
    this.lastSampleIndex = near.index;
    this.distanceToCenter = near.distance;
    this.onRoad = near.distance <= this.halfEdgeLimit();

    // Repositionnement touche R
    if (input.reset) {
      this.road.snapTo(this.mesh);
      this.heading = this.mesh.rotation.y;
      this.velocity.set(0, 0);
    }
  }

  /** Distance axe↔bord extérieur prise en compte pour la "sortie de piste". */
  halfEdgeLimit() {
    return this.road.halfWidth + CONFIG.road.shoulderWidth + C.halfWidth;
  }
}
