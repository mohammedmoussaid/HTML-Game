# Jeu de course 3D — Vite + Three.js

Projet de jeu de course arcade organisé en modules indépendants.

## Lancer le projet

```bash
npm install
npm run dev      # serveur de développement Vite
npm run build    # build de production
```

## Structure

| Fichier            | Rôle |
|--------------------|------|
| `src/main.js`      | Point d'entrée : scène, lumières, sol, boucle de jeu |
| `src/config.js`    | Tous les réglages (physique, route, caméra, monde) |
| `src/car.js`       | Voiture du joueur : modèle 3D + physique arcade (accélération, freinage, marche arrière, direction dépendante de la vitesse, adhérence latérale / dérive, sortie de piste) |
| `src/road.js`      | Route 3D générée depuis une spline (`CatmullRomCurve3`) : chaussée, accotements, marquage au sol, glissières, poteaux marqueurs + utilitaires physiques (distance à la trajectoire, repositionnement) |
| `src/tracks.js`    | Circuits = simples listes de points de contrôle. `TRACKS.classic`, `TRACKS.oval`, ou `TRACKS.random(seed)` pour générer des centaines de variantes déterministes |
| `src/camera.js`    | Caméra de poursuite amortie derrière la voiture, regard projeté devant, FOV dynamique avec la vitesse |
| `src/input.js`     | Clavier ZQSD / WASD / flèches, Espace (frein à main), R (repositionner) |

## Créer un nouveau circuit

Il suffit de donner une liste de points `[x, y, z]` à la classe `Road` :

```js
import { Road } from './road.js';
const road = new Road([
  [0, 0, 0], [120, 0, 0], [180, 0, 40], [150, 0, 160],
  [0, 0, 180], [-120, 0, 120], [-90, 0, -20],
], scene);
```

Ou d'utiliser le générateur aléatoire : `new Road(TRACKS.random(42), scene)` — chaque graine produit un circuit différent, on peut donc en créer des centaines sans effort.
