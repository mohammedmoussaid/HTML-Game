// ============================================================
// Route 3D générée automatiquement à partir d'une courbe (Spline)
// ------------------------------------------------------------
// Il suffit de fournir une liste de points de contrôle :
//   const road = new Road(TRACKS.classic, scene);
// La classe construit un CatmullRomCurve3 fermé, extrude un
// ruban de chaussée plat, des accotements, des lignes blanches,
// des glissières et des poteaux marqueurs, puis expose des
// utilitaires (position sur la courbe, projection du joueur…).
// ============================================================

import * as THREE from 'three';
import { CONFIG } from './config.js';

export class Road {
  /**
   * @param {Array<[number,number,number]>} controlPoints points de contrôle du circuit
   * @param {THREE.Scene} scene scène Three.js
   */
  constructor(controlPoints, scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);

    // --- Courbe fermée (spline Catmull-Rom) ---
    const pts = controlPoints.map((p) =>
      p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(p[0], p[1] ?? 0, p[2])
    );
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);

    // Échantillonnage dense pour la géométrie et la recherche de proximité
    this.divisions = Math.max(400, pts.length * CONFIG.road.segmentsPerCurve);
    this.samples = this.curve.getSpacedPoints(this.divisions); // samples[divisions] === samples[0]

    this.halfWidth = CONFIG.road.width / 2;

    // Surélévation globale de la route au-dessus du sol (anti Z-fighting).
    // Toute la géométrie est construite en Y local "0 = niveau du sol" :
    // déplacer le groupe suffit à décoller chaussée, accotements, lignes
    // et glissières du terrain.
    this.group.position.y = CONFIG.road.elevation;

    this._buildBase();
    this._buildRoadSurface();
    this._buildShoulders();
    this._buildCenterLine();
    this._buildRails();
    this._buildMarkers();
  }

  // ------------------------------------------------------------
  // Géométrie utilitaire : ruban plat suivant la courbe
  // ------------------------------------------------------------
  _makeRibbon(offsetLeft, offsetRight, yOffset) {
    const n = this.samples.length - 1; // boucle fermée
    const positions = new Float32Array(n * 2 * 3);
    const uvs = new Float32Array(n * 2 * 2);
    const indices = [];

    const tangent = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();

    for (let i = 0; i < n; i++) {
      const p = this.samples[i];
      const pn = this.samples[(i + 1) % n];
      tangent.subVectors(pn, p).normalize();
      side.crossVectors(up, tangent).normalize();

      const a = i * 2;
      positions.set([
        p.x + side.x * offsetLeft, yOffset, p.z + side.z * offsetLeft,
        p.x + side.x * offsetRight, yOffset, p.z + side.z * offsetRight,
      ], a * 3);
      uvs.set([0, i * 0.1, 1, i * 0.1], a * 2);

      const b = ((i + 1) % n) * 2;
      if (i < n - 1) {
        indices.push(a, a + 1, b, b + 1, a);
      } else {
        // jonction finale -> premier anneau (couture propre)
        indices.push(a, a + 1, 0, 1, a);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    // Deux faces (dessus + dessous) : le socle du plateau reste visible.
    const rev = [];
    for (let i = 0; i < indices.length; i += 3) rev.push(indices[i + 2], indices[i + 1], indices[i]);
    geo.setIndex([...indices, ...rev]);
    geo.computeVertexNormals();
    return geo;
  }

  _addMesh(geo, material, name) {
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  // ------------------------------------------------------------
  // Socle : ruban épais sous toute la route (chaussée + accotements).
  // Avec la surélévation du groupe, la route devient un vrai plateau
  // posé au-dessus du terrain : plus aucune coplanarité possible.
  // ------------------------------------------------------------
  _buildBase() {
    const w = this.halfWidth + CONFIG.road.shoulderWidth;
    const y = -CONFIG.road.baseThickness;
    const geo = this._makeRibbon(-w - 0.4, w + 0.4, y);
    const mat = new THREE.MeshLambertMaterial({ color: 0x5a5f52 });
    this._addMesh(geo, mat, 'road-base');
  }

  // ------------------------------------------------------------
  // Chaussée
  // ------------------------------------------------------------
  _buildRoadSurface() {
    const geo = this._makeRibbon(-this.halfWidth, this.halfWidth, 0.02);
    const mat = new THREE.MeshLambertMaterial({ color: CONFIG.world.roadColor });
    this._addMesh(geo, mat, 'road');
  }

  // ------------------------------------------------------------
  // Accotements (bande herbe/terre de chaque côté)
  // ------------------------------------------------------------
  _buildShoulders() {
    const w = CONFIG.road.shoulderWidth;
    const mat = new THREE.MeshLambertMaterial({ color: 0x6b6f5a });
    this._addMesh(this._makeRibbon(-this.halfWidth - w, -this.halfWidth, 0.01), mat, 'shoulderL');
    this._addMesh(this._makeRibbon(this.halfWidth, this.halfWidth + w, 0.01), mat, 'shoulderR');
  }

  // ------------------------------------------------------------
  // Ligne centrale discontinue (marquage au sol)
  // ------------------------------------------------------------
  _buildCenterLine() {
    const marks = new THREE.Group();
    const dashGeo = new THREE.PlaneGeometry(0.3, 3.2);
    dashGeo.rotateX(-Math.PI / 2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf5f5f0, depthWrite: false });

    const step = 8; // un marquage tous les `step` mètres environ
    const count = Math.floor(this.curve.getLength() / step);
    const tangent = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const p = this.curve.getPointAt(t);
      tangent.copy(this.curve.getTangentAt(t));
      const dash = new THREE.Mesh(dashGeo, dashMat);
      dash.position.set(p.x, 0.035, p.z);
      dash.rotation.y = Math.atan2(tangent.x, tangent.z);
      marks.add(dash);
    }
    this.group.add(marks);
  }

  // ------------------------------------------------------------
  // Glissières de sécurité (barrières continues)
  // ------------------------------------------------------------
  _buildRails() {
    const h = CONFIG.road.railHeight;
    const off = this.halfWidth + CONFIG.road.shoulderWidth + 0.6;
    const railMat = new THREE.MeshLambertMaterial({ color: 0xbfc4cc });

    for (const sign of [-1, 1]) {
      const geo = this._makeRibbon(sign * off - 0.12, sign * off + 0.12, 0);
      // On transforme le ruban plat en barrière verticale : plus simple,
      // on empile deux bandes horizontales (lisse + montant visuel bas).
      const top = this._makeRibbon(sign * off - 0.12, sign * off + 0.12, h);
      this._addMesh(top, railMat, 'rail-top');
      this._addMesh(geo, new THREE.MeshLambertMaterial({ color: 0x9aa0aa }), 'rail-base');
    }
  }

  // ------------------------------------------------------------
  // Poteaux marqueurs rouges/blancs dans les virages
  // ------------------------------------------------------------
  _buildMarkers() {
    const n = this.samples.length - 1;
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    const postGeo = new THREE.CylinderGeometry(0.12, 0.12, CONFIG.road.railHeight + 0.3, 6);
    const redMat = new THREE.MeshLambertMaterial({ color: 0xd23b3b });
    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xf0f0f0 });
    const off = this.halfWidth + CONFIG.road.shoulderWidth + 0.6;

    // Un poteau tous les ~10 échantillons
    for (let i = 0; i < n; i += 10) {
      const p = this.samples[i];
      const pn = this.samples[(i + 1) % n];
      tangent.subVectors(pn, p).normalize();
      side.crossVectors(up, tangent).normalize();
      const mat = (i / 10) % 2 === 0 ? redMat : whiteMat;
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, mat);
        post.position.set(p.x + side.x * off * s, (CONFIG.road.railHeight + 0.3) / 2, p.z + side.z * off * s);
        this.group.add(post);
      }
    }
  }

  // ------------------------------------------------------------
  // Utilitaires physiques
  // ------------------------------------------------------------
  /**
   * Trouve le point le plus proche de la trajectoire (recherche locale
   * autour du dernier index connu → O(fenêtre) par frame).
   * @returns {{distance:number, index:number}} distance horizontale à l'axe
   */
  nearestDistance(x, z, lastIndex = 0, window = 60) {
    const n = this.samples.length - 1;
    let best = Infinity;
    let bestIdx = lastIndex;
    for (let k = -window; k <= window; k++) {
      const i = (((lastIndex + k) % n) + n) % n;
      const s = this.samples[i];
      const dx = x - s.x, dz = z - s.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < best) { best = d2; bestIdx = i; }
    }
    return { distance: Math.sqrt(best), index: bestIdx };
  }

  /** Repositionne un objet sur l'axe de la route au point le plus proche. */
  snapTo(object3D) {
    const { index } = this.nearestDistance(object3D.position.x, object3D.position.z, 0, this.samples.length);
    const p = this.samples[index];
    const pn = this.samples[(index + 1) % (this.samples.length - 1)];
    object3D.position.set(p.x, 0.4, p.z);
    object3D.rotation.y = Math.atan2(pn.x - p.x, pn.z - p.z);
    return index;
  }

  /** Position de départ (sur la piste, orientée dans le sens de la courbe). */
  getStartPose() {
    const p = this.samples[0];
    const pn = this.samples[1];
    return {
      position: new THREE.Vector3(p.x, 0.4, p.z),
      heading: Math.atan2(pn.x - p.x, pn.z - p.z),
    };
  }
}
