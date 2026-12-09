// Plan de l'intérieur de la mosquée (mêmes unités que la ville : 1 unité = 5 cm).
// La qibla est au nord (y = 0) : c'est là que se trouve le mihrab.
import { PLAYER_R } from '../city.js';

export const MOSQUE = {
  w: 600,
  h: 700,
  spawn: { x: 300, y: 640, rot: Math.PI, yaw: 0 },
  hall: { x: 0, y: 0, w: 600, h: 480 },      // salle de prière (tapis)
  wudu: { x: 0, y: 492, w: 200, h: 208 },    // coin des ablutions
  door: { x: 270, w: 60 },                   // porte sud
  pillars: [[150, 220], [450, 220], [150, 380], [450, 380]],
  pillarR: 16,
};

// Meubles et murets (rectangles infranchissables)
export const M_RECTS = [
  { x: 350, y: 0, w: 50, h: 80, what: 'minbar' },
  { x: 575, y: 180, w: 25, h: 160, what: 'library' },
  { x: 0, y: 180, w: 25, h: 160, what: 'quran' },
  { x: 0, y: 480, w: 140, h: 12, what: 'wall' },     // muret du coin ablutions (ouverture de 140 à 200)
  { x: 200, y: 480, w: 12, h: 220, what: 'wall' },
  { x: 0, y: 510, w: 30, h: 170, what: 'basin' },    // banc des robinets
  { x: 380, y: 680, w: 140, h: 20, what: 'shoes' },
  { x: 215, y: 680, w: 50, h: 20, what: 'shoes' },
];

// Endroits où l'on peut faire une action (Entrée / bouton)
export const M_ZONES = [
  { id: 'pray', icon: '🕋', title: 'Prier', prompt: 'pour <b>prier</b> et apprendre la prière', x: 240, y: 40, w: 120, h: 110, mark: [300, 105] },
  { id: 'library', icon: '📚', title: 'Bibliothèque', prompt: 'pour ouvrir la <b>bibliothèque</b> (douas, hadiths, tasbih)', x: 495, y: 180, w: 80, h: 160, mark: [540, 260] },
  { id: 'quran', icon: '📖', title: 'Le Coran', prompt: 'pour écouter le <b>Coran</b>', x: 25, y: 180, w: 80, h: 160, mark: [60, 260] },
  { id: 'wudu', icon: '💧', title: 'Ablutions', prompt: 'pour apprendre les <b>ablutions</b> (wudû’)', x: 30, y: 515, w: 90, h: 160, mark: [70, 595] },
  { id: 'exit', icon: '🚪', title: 'Sortie', prompt: 'pour <b>sortir</b> de la mosquée', x: 255, y: 625, w: 90, h: 75, mark: [300, 670] },
];

function circleHitsRect(x, y, r, b) {
  const nx = Math.max(b.x, Math.min(x, b.x + b.w));
  const ny = Math.max(b.y, Math.min(y, b.y + b.h));
  return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
}

export function collidesMosque(x, y) {
  const r = PLAYER_R;
  if (x < r || y < r || x > MOSQUE.w - r || y > MOSQUE.h - r) return true;
  if (M_RECTS.some((b) => circleHitsRect(x, y, r, b))) return true;
  return MOSQUE.pillars.some(([px, py]) => (x - px) ** 2 + (y - py) ** 2 < (r + MOSQUE.pillarR) ** 2);
}

export function mosqueZoneAt(x, y) {
  return M_ZONES.find((z) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) || null;
}
