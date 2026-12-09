// Carte de la ville (logique) : bâtiments, routes, décor, portes et collisions.
// Coordonnées « carte » : x de 0 à 2400 (ouest → est), y de 0 à 1800 (nord → sud).
// Le rendu 3D (city3d.js) convertit ces coordonnées en mètres (1 unité = 5 cm).
export const WORLD = { w: 2400, h: 1800 };
export const SPAWN = { x: 1000, y: 400 };
export const PLAYER_R = 14;

// Rond-point PDP
export const PDP = { x: 1180, y: 1330, island: 120, ring: 230 };

// Routes et trottoirs (rectangles)
const VROADS = [400, 760, 1160, 1600, 2020];
export const SIDEWALKS = [
  { x: 0, y: 300, w: WORLD.w, h: 200 },
  { x: 0, y: 820, w: WORLD.w, h: 110 },
  ...VROADS.map((x) => ({ x: x - 10, y: 0, w: 60, h: 830 })),
  { x: 1150, y: 920, w: 60, h: 190 },
];
export const ROADS = [
  { x: 0, y: 335, w: WORLD.w, h: 130 },
  { x: 0, y: 835, w: WORLD.w, h: 80 },
  ...VROADS.map((x) => ({ x, y: 0, w: 40, h: 835 })),
  { x: 1160, y: 915, w: 40, h: 195 },
];
export const ROAD_LINES = [{ y: 398, x0: 0, x1: WORLD.w }, { y: 873, x0: 0, x1: WORLD.w }];
export const PARKS = [
  { x: 40, y: 540, w: 320, h: 230 },
];
export const FIELD = { x: 70, y: 990, w: 480, h: 300 }; // terrain de foot (décor)

/*
  door : côté de la porte — 'bottom' (sud), 'top' (nord), 'left' (ouest), 'right' (est)
  game : nom du jeu à l'intérieur ; noGame : bâtiment sans jeu (message affiché)
  style : couleurs et détails du bâtiment pour le rendu 3D
  Logo : une image public/logos/<id>.png (ou .jpg/.webp) remplace automatiquement l'enseigne
*/
export const BUILDINGS = [
  // ---- Rangée nord ----
  { id: 'ttt', name: 'Morpion', icon: '❌', game: 'Morpion', x: 90, y: 70, w: 240, h: 200, door: 'bottom',
    style: { wall: '#e76f51', roof: '#9c3d24', height: 150 },
    tip: 'Aligne 3 symboles avant ton adversaire. Les autres joueurs regardent la partie.' },
  { id: 'reflex', name: 'Réflexes', icon: '⚡', game: 'Réflexes', x: 480, y: 70, w: 240, h: 200, door: 'bottom',
    style: { wall: '#2a9d8f', roof: '#1b6b61', height: 190 },
    tip: "Attends que l'écran devienne VERT puis clique le plus vite possible !" },
  { id: 'rps', name: 'Pierre-Feuille-Ciseaux', icon: '✂️', game: 'Pierre-Feuille-Ciseaux', x: 870, y: 70, w: 240, h: 200, door: 'bottom',
    style: { wall: '#8e7dbe', roof: '#5b4b8a', height: 160 },
    tip: 'Le gagnant reste, le perdant retourne dans la file.' },
  { id: 'ecole', name: 'École', icon: '🏫', game: 'Quiz de la classe', x: 1240, y: 40, w: 320, h: 230, door: 'bottom',
    style: { wall: '#f2cc8f', roof: '#bc4b51', height: 170, extras: ['flag', 'clock'] },
    tip: 'Questions de culture générale et de calcul : réponds juste ET vite !' },
  { id: 'mosquee', name: 'Mosquée', icon: '🕌', x: 1680, y: 50, w: 300, h: 220, door: 'bottom', noGame: true,
    message: 'La mosquée est un lieu de prière : pas de jeu ici 🙂',
    style: { wall: '#f4efe6', roof: '#2a9d8f', height: 150, type: 'mosque' } },
  { id: 'bcaftan', name: 'B Caftan', icon: '👗', game: 'Memory des caftans', x: 2100, y: 70, w: 240, h: 200, door: 'bottom',
    style: { wall: '#6d2e46', roof: '#d4a373', height: 150, awning: ['#d4a373', '#6d2e46'], extras: ['window'] },
    tip: 'Retrouve les paires de cartes en un minimum de coups.' },

  // ---- Rangée sud (le long de l'avenue) ----
  { id: 'snake', name: 'Snake', icon: '🐍', game: 'Snake', x: 480, y: 530, w: 240, h: 200, door: 'top',
    style: { wall: '#6a994e', roof: '#386641', height: 140 },
    tip: 'Mange les pommes, ne te mords pas la queue. Meilleur score de la session !' },
  { id: 'fabbrica', name: 'La Fabbrica', icon: '🍕', game: 'Pizzaiolo', x: 870, y: 530, w: 240, h: 200, door: 'top',
    style: { wall: '#f1e3c8', roof: '#1f7a3a', height: 140, awning: ['#1f7a3a', '#ffffff', '#c8102e'], extras: ['chimney'] },
    tip: "Attrape les ingrédients avec ta pizza… mais surtout pas d'ananas !" },
  { id: 'mysmash', name: 'My Smash', icon: '🍔', game: 'Smash Tower', x: 1250, y: 530, w: 300, h: 200, door: 'top',
    style: { wall: '#1d1d1d', roof: '#ffb703', height: 140, awning: ['#ffb703', '#1d1d1d'] },
    tip: 'Empile les steaks le plus haut possible. Ce qui dépasse tombe !' },
  { id: 'halles', name: 'Les Halles du Sud', icon: '🛒', game: 'Le Juste Prix', x: 1680, y: 530, w: 300, h: 220, door: 'top',
    style: { wall: '#e9edc9', roof: '#588157', height: 130, awning: ['#588157', '#ffffff'], extras: ['fruits'] },
    tip: "Devine le prix des articles : le plus proche gagne ! (prix inventés pour le jeu)" },
  { id: 'hds', name: 'HDS Cash & Carry', icon: '🥤', game: 'Course de chariots', x: 2090, y: 530, w: 270, h: 250, door: 'top',
    style: { wall: '#8d99ae', roof: '#2b2d42', height: 170, roofType: 'flat', extras: ['crates', 'shutter'] },
    tip: 'Clique (ou Espace) le plus vite possible pour livrer tes packs de boissons en premier !' },

  // ---- Rond-point PDP ----
  { id: 'chickenstreet', name: 'Chicken Street', icon: '🍗', game: 'Puissance 4', x: 640, y: 1240, w: 220, h: 180, door: 'right',
    style: { wall: '#d62828', roof: '#fcbf49', height: 130, awning: ['#fcbf49', '#d62828'] },
    tip: 'Aligne 4 jetons avant ton adversaire.' },
  { id: 'tastycrousty', name: 'Tasty Crousty', icon: '🍟', game: 'Attrape les tenders', x: 766, y: 1544, w: 220, h: 180, door: 'top',
    style: { wall: '#f77f00', roof: '#003049', height: 130, awning: ['#003049', '#f77f00'] },
    tip: 'Tape les tenders qui sortent… mais pas les piments !' },
  { id: 'ardoise', name: "L'Ardoise", icon: '📝', game: 'Le Pendu', x: 1070, y: 1610, w: 220, h: 180, door: 'top',
    style: { wall: '#3d405b', roof: '#81b29a', height: 130, awning: ['#81b29a', '#3d405b'] },
    tip: 'Trouvez le mot ensemble avant que le bonhomme soit pendu !' },
  { id: 'ilgusto', name: 'Il Gusto', icon: '🍝', game: 'Simon', x: 1374, y: 1544, w: 220, h: 180, door: 'top',
    style: { wall: '#fefae0', roof: '#bc6c25', height: 130, awning: ['#2a9d8f', '#ffffff', '#e63946'] },
    tip: 'Mémorise et répète la séquence. Elle s’allonge à chaque tour !' },
  { id: 'snackmounir', name: 'Snack Mounir', icon: '🌯', game: 'Livraison express', x: 1500, y: 1240, w: 220, h: 180, door: 'left',
    style: { wall: '#ffd166', roof: '#06d6a0', height: 130, awning: ['#06d6a0', '#ffd166'] },
    tip: 'Saute par-dessus les obstacles avec ton scooter de livraison !' },

  // ---- Sud-est ----
  { id: 'askus', name: 'Askus', icon: '🗳️', game: 'Qui est le plus… ?', x: 1850, y: 1040, w: 260, h: 200, door: 'top',
    style: { wall: '#7b2cbf', roof: '#ffd166', height: 150, awning: ['#ffd166', '#7b2cbf'] },
    tip: 'Une question, tout le monde vote pour un joueur. Le plus élu monte sur le podium !' },
];

export const TREES = [
  // parc
  [110, 560], [70, 650], [100, 720], [300, 700], [330, 570],
  // bords
  [40, 150], [40, 300], [1222, 150], [2380, 300], [2380, 160],
  // sud-ouest
  [40, 960], [600, 980], [60, 1400], [220, 1460], [380, 1380], [520, 1500], [120, 1620], [300, 1660], [470, 1720], [600, 1640],
  // autour du rond-point
  [960, 1130], [1400, 1130], [1015, 1525], [1345, 1525],
  // sud-est
  [1780, 1000], [2180, 1000], [2300, 1130], [1860, 1480], [2020, 1380], [2200, 1540], [2350, 1700], [1900, 1700], [2100, 1740], [1780, 1250], [2280, 1350],
];
export const FOUNTAIN = { x: 215, y: 655, r: 44 };

export function doorZone(b) {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  switch (b.door) {
    case 'bottom': return { x: cx - 45, y: b.y + b.h, w: 90, h: 75 };
    case 'top': return { x: cx - 45, y: b.y - 75, w: 90, h: 75 };
    case 'right': return { x: b.x + b.w, y: cy - 45, w: 75, h: 90 };
    default: return { x: b.x - 75, y: cy - 45, w: 75, h: 90 };
  }
}

// Endroit où l'on réapparaît en sortant, et orientation (dos à la porte)
export function doorSpot(b) {
  const z = doorZone(b);
  const cx = z.x + z.w / 2;
  const cy = z.y + z.h / 2;
  switch (b.door) {
    case 'bottom': return { x: cx, y: z.y + 35, rot: 0, yaw: 0 };
    case 'top': return { x: cx, y: z.y + z.h - 35, rot: Math.PI, yaw: Math.PI };
    case 'right': return { x: z.x + 35, y: cy, rot: Math.PI / 2, yaw: Math.PI / 2 };
    default: return { x: z.x + z.w - 35, y: cy, rot: -Math.PI / 2, yaw: -Math.PI / 2 };
  }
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

const near = (x, y, cx, cy, r) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;

export function collides(x, y) {
  if (x < PLAYER_R || y < PLAYER_R || x > WORLD.w - PLAYER_R || y > WORLD.h - PLAYER_R) return true;
  if (BUILDINGS.some((b) => circleHitsRect(x, y, PLAYER_R, b))) return true;
  if (TREES.some(([tx, ty]) => near(x, y, tx, ty, PLAYER_R + 12))) return true;
  if (near(x, y, FOUNTAIN.x, FOUNTAIN.y, PLAYER_R + FOUNTAIN.r)) return true;
  if (near(x, y, PDP.x, PDP.y, PLAYER_R + PDP.island)) return true;
  return false;
}
