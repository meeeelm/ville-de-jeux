// Carte de la ville (logique) : bâtiments, décor, portes et collisions.
// Coordonnées « carte » : x de 0 à 1200 (ouest → est), y de 0 à 800 (nord → sud).
// Le rendu 3D (city3d.js) convertit ces coordonnées en mètres.
export const WORLD = { w: 1200, h: 800 };
export const SPAWN = { x: 600, y: 400 };
export const PLAYER_R = 14;

// door: 'bottom' (porte au sud, côté route, rangée du haut) ou 'top' (porte au nord, rangée du bas)
export const BUILDINGS = [
  { id: 'ttt', name: 'Morpion', icon: '❌', x: 90, y: 70, w: 240, h: 200, height: 150, wall: '#e76f51', roof: '#9c3d24', door: 'bottom' },
  { id: 'reflex', name: 'Réflexes', icon: '⚡', x: 480, y: 70, w: 240, h: 200, height: 190, wall: '#2a9d8f', roof: '#1b6b61', door: 'bottom' },
  { id: 'rps', name: 'Pierre-Feuille-Ciseaux', icon: '✂️', x: 870, y: 70, w: 240, h: 200, height: 160, wall: '#8e7dbe', roof: '#5b4b8a', door: 'bottom' },
  { id: 'snake', name: 'Snake', icon: '🐍', x: 480, y: 530, w: 240, h: 200, height: 140, wall: '#6a994e', roof: '#386641', door: 'top' },
  { id: 'soon', name: 'En construction', icon: '🚧', x: 870, y: 530, w: 240, h: 200, height: 120, wall: '#8d99ae', roof: '#5c677d', door: 'top', closed: true },
];

export const TREES = [
  [110, 560], [70, 650], [100, 720], [300, 700], [330, 570], [40, 320], [1170, 320], [455, 775], [835, 775], [1170, 760],
];
export const FOUNTAIN = { x: 215, y: 655, r: 44 };

export function doorZone(b) {
  const cx = b.x + b.w / 2;
  return b.door === 'bottom'
    ? { x: cx - 45, y: b.y + b.h, w: 90, h: 75 }
    : { x: cx - 45, y: b.y - 75, w: 90, h: 75 };
}

export function doorSpot(b) {
  const z = doorZone(b);
  return { x: z.x + z.w / 2, y: b.door === 'bottom' ? z.y + 35 : z.y + z.h - 35 };
}

export function buildingAtDoor(x, y) {
  return BUILDINGS.find((b) => {
    const z = doorZone(b);
    return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
  });
}

function circleHitsRect(x, y, r, b) {
  const nx = Math.max(b.x, Math.min(x, b.x + b.w));
  const ny = Math.max(b.y, Math.min(y, b.y + b.h));
  return (x - nx) ** 2 + (y - ny) ** 2 < r * r;
}

export function collides(x, y) {
  if (x < PLAYER_R || y < PLAYER_R || x > WORLD.w - PLAYER_R || y > WORLD.h - PLAYER_R) return true;
  if (BUILDINGS.some((b) => circleHitsRect(x, y, PLAYER_R, b))) return true;
  if (TREES.some(([tx, ty]) => (x - tx) ** 2 + (y - ty) ** 2 < (PLAYER_R + 12) ** 2)) return true;
  if ((x - FOUNTAIN.x) ** 2 + (y - FOUNTAIN.y) ** 2 < (PLAYER_R + FOUNTAIN.r) ** 2) return true;
  return false;
}
