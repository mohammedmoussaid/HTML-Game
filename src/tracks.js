// ============================================================
// Circuits — chaque tracé est une simple liste de points 2D/3D.
// Pour créer des centaines de circuits : ajoutez des fonctions
// qui renvoient un tableau de points (ou générez-les au hasard).
// ============================================================

import * as THREE from 'three';

/**
 * Petit générateur pseudo-aléatoire déterministe (mulberry32),
 * pour produire des circuits reproductibles à partir d'une graine.
 */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Circuit ovale classique. */
export function ovalTrack(rx = 90, rz = 55) {
  const pts = [];
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz));
  }
  return pts;
}

/** Circuit "circuit permanent" dessiné à la main. */
export function classicCircuit() {
  return [
    [0, 0, 0], [120, 0, 0], [180, 0, 40], [190, 0, 110],
    [150, 0, 160], [80, 0, 170], [40, 0, 130], [0, 0, 140],
    [-60, 0, 180], [-130, 0, 160], [-160, 0, 90], [-140, 0, 20],
    [-80, 0, -20], [-30, 0, -10],
  ];
}

/** Circuit généré aléatoirement à partir d'une graine → des centaines de variantes. */
export function randomCircuit(seed = 1, numPoints = 12, radius = 140, wobble = 0.55, hilliness = 0) {
  const rand = mulberry32(seed);
  const pts = [];
  for (let i = 0; i < numPoints; i++) {
    const a = (i / numPoints) * Math.PI * 2;
    const r = radius * (1 - wobble / 2 + rand() * wobble);
    pts.push([
      Math.cos(a) * r,
      hilliness > 0 ? (rand() - 0.5) * hilliness : 0,
      Math.sin(a) * r,
    ]);
  }
  return pts;
}

/** Circuits prêts à l'emploi — ajoutez-en autant que vous voulez. */
export const TRACKS = {
  classic: classicCircuit(),
  oval: ovalTrack(120, 70),
  /** Des centaines de variantes : randomTrack(42), randomTrack(43)… */
  random: (seed) => randomCircuit(seed),
};
