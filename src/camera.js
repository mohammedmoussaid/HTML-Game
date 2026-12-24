// ============================================================
// Caméra de poursuite (chase camera)
// ------------------------------------------------------------
// Se place derrière la voiture avec un amortissement fluide,
// regarde un point projeté devant elle, et élargit le FOV
// avec la vitesse pour un effet de sensation de rapidité.
// ============================================================

import * as THREE from 'three';
import { CONFIG } from './config.js';

const K = CONFIG.camera;

export class ChaseCamera {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {PlayerCar} car
   */
  constructor(camera, car) {
    this.camera = camera;
    this.car = car;
    this._target = new THREE.Vector3();
    this._lookAt = new THREE.Vector3();
    this._desired = new THREE.Vector3();
    this.initialized = false;
  }

  snapToCar() {
    const p = this.car.mesh.position;
    this.camera.position.set(p.x, p.y + K.height, p.z - K.distance);
    this.camera.lookAt(p.x, p.y + 1.2, p.z + K.lookAhead);
    this.initialized = true;
  }

  /** @param {number} dt pas de temps (s) */
  update(dt) {
    const p = this.car.mesh.position;
    const h = this.car.heading;

    // Position idéale : derrière la voiture, orientée selon son cap
    this._desired.set(
      p.x - Math.sin(h) * K.distance,
      p.y + K.height,
      p.z - Math.cos(h) * K.distance
    );

    if (!this.initialized) {
      this.camera.position.copy(this._desired);
      this.initialized = true;
    } else {
      // Amortissement exponentiel indépendant du framerate
      const alpha = 1 - Math.exp(-K.followLerp * dt);
      this.camera.position.lerp(this._desired, alpha);
    }

    // Le regard vise un point devant la voiture (léger retard pour lisser)
    this._target.set(
      p.x + Math.sin(h) * K.lookAhead,
      p.y + 1.4,
      p.z + Math.cos(h) * K.lookAhead
    );
    this._lookAt.lerp(this._target, 1 - Math.exp(-8 * dt));
    this.camera.lookAt(this._lookAt);

    // FOV dynamique selon la vitesse
    const speedRatio = THREE.MathUtils.clamp(
      Math.abs(this.car.speed) / CONFIG.car.maxSpeed, 0, 1
    );
    const targetFov = K.fovBase + K.fovSpeedBoost * speedRatio;
    if (Math.abs(this.camera.fov - targetFov) > 0.01) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-6 * dt));
      this.camera.updateProjectionMatrix();
    }
  }
}
