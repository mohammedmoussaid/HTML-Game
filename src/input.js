// ============================================================
// Entrées clavier (support ZQSD, WASD et flèches)
// ============================================================

const keys = new Set();

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  // Empêche le scroll de la page avec les flèches / espace
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
});

window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

export const Input = {
  /** Pédale d'accélérateur : 1 | 0 */
  get throttle() {
    return keys.has('KeyW') || keys.has('KeyZ') || keys.has('ArrowUp') ? 1 : 0;
  },
  /** Frein / marche arrière : 1 | 0 */
  get brake() {
    return keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0;
  },
  /** Direction : -1 (gauche) … +1 (droite) */
  get steer() {
    let s = 0;
    if (keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft')) s -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) s += 1;
    return s;
  },
  /** Frein à main */
  get handbrake() {
    return keys.has('Space');
  },
  /** Touche "R" pressée (repositionnement) */
  isPressed(code) {
    return keys.has(code);
  },
};
