// ============================================================
// Configuration globale du jeu — tous les réglages au même endroit
// ============================================================

export const CONFIG = {
  // --- Voiture (physique) ---
  car: {
    maxSpeed: 42,            // m/s  (~150 km/h)
    maxReverseSpeed: -10,    // m/s
    acceleration: 22,        // m/s²
    brakeDeceleration: 40,   // m/s² (freinage actif)
    friction: 6,             // m/s² (décélération naturelle, pied levé)
    turnSpeed: 1.9,          // rad/s à vitesse maximale (ajusté selon la vitesse)
    handbrakeGrip: 0.90,     // rétention latérale avec frein à main (plus faible = dérapage)
    normalGrip: 0.985,       // rétention latérale normale (proche de 1 = adhérence forte)
    halfWidth: 1.0,          // demi-largeur physique de la voiture
    halfLength: 2.1,         // demi-longueur physique de la voiture
  },

  // --- Route générée depuis une spline ---
  road: {
    elevation: 0.35, // surélévation de toute la route au-dessus du sol (anti Z-fighting, marge large)
    baseThickness: 0.35, // épaisseur du socle sous la chaussée (visible hors-piste)
    width: 14,               // largeur de la chaussée (m)
    shoulderWidth: 2.5,      // accotement de chaque côté
    segmentsPerCurve: 24,    // densité de tessellation entre points de contrôle
    railHeight: 0.7,         // hauteur des glissières de sécurité
    offRoadFactor: 0.45,     // facteur de vitesse max hors piste
    offRoadDrag: 14,         // décélération supplémentaire hors piste
  },

  // --- Caméra ---
  camera: {
    distance: 11,            // distance derrière la voiture
    height: 4.2,             // hauteur au-dessus de la voiture
    lookAhead: 6,            // regard projeté devant la voiture
    followLerp: 5.0,         // rapidité de suivi (plus grand = plus raide)
    fovBase: 62,
    fovSpeedBoost: 22,       // FOV additionnel à vitesse max (effet de vitesse)
  },

  // --- Monde ---
  world: {
    groundSize: 3000,
    groundY: -0.3,           // position Y du sol vert (abaissé sous la route : anti Z-fighting)
    fogNear: 180,
    fogFar: 900,
    skyColor: 0x87b5e0,
    groundColor: 0x3f7d3a,
    roadColor: 0x33363d,
    grassStripeColor: 0x4a8f44,
  },
};
