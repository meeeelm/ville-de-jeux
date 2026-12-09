// Carte de la ville : bâtiments, décor, collisions et dessin.
export const WORLD = { w: 1200, h: 800 };
export const SPAWN = { x: 600, y: 400 };
export const PLAYER_R = 14;

// door: 'bottom' (porte côté route, rangée du haut) ou 'top' (rangée du bas)
export const BUILDINGS = [
  { id: 'ttt', name: 'Morpion', icon: '❌', x: 90, y: 70, w: 240, h: 200, wall: '#e76f51', roof: '#a63d24', door: 'bottom' },
  { id: 'reflex', name: 'Réflexes', icon: '⚡', x: 480, y: 70, w: 240, h: 200, wall: '#2a9d8f', roof: '#1b6b61', door: 'bottom' },
  { id: 'rps', name: 'Pierre-Feuille-Ciseaux', icon: '✂️', x: 870, y: 70, w: 240, h: 200, wall: '#8e7dbe', roof: '#5b4b8a', door: 'bottom' },
  { id: 'snake', name: 'Snake', icon: '🐍', x: 480, y: 530, w: 240, h: 200, wall: '#6a994e', roof: '#386641', door: 'top' },
  { id: 'soon', name: 'En construction', icon: '🚧', x: 870, y: 530, w: 240, h: 200, wall: '#8d99ae', roof: '#5c677d', door: 'top', closed: true },
];

const TREES = [
  [110, 560], [70, 650], [100, 720], [300, 700], [330, 570], [40, 320], [1170, 320], [455, 775], [835, 775], [1170, 760],
];
const FOUNTAIN = { x: 215, y: 640, r: 0 }; // le parc (décor seulement)

export function doorRect(b) {
  const cx = b.x + b.w / 2;
  return b.door === 'bottom'
    ? { x: cx - 22, y: b.y + b.h - 52, w: 44, h: 52 }
    : { x: cx - 22, y: b.y, w: 44, h: 52 };
}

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
  if (TREES.some(([tx, ty]) => (x - tx) ** 2 + (y - ty) ** 2 < (PLAYER_R + 16) ** 2)) return true;
  return false;
}

/* --------------------------- Dessin --------------------------- */

const grassDots = Array.from({ length: 260 }, () => [Math.random() * WORLD.w, Math.random() * WORLD.h, Math.random()]);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawGround(ctx, t) {
  ctx.fillStyle = '#78b85c';
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  for (const [x, y, s] of grassDots) {
    ctx.fillStyle = s > 0.5 ? '#6aa94f' : '#88c96a';
    ctx.fillRect(x, y, 3, 3);
  }
  // trottoirs
  ctx.fillStyle = '#c9c3b6';
  ctx.fillRect(0, 300, WORLD.w, 200);
  ctx.fillRect(390, 0, 60, WORLD.h);
  ctx.fillRect(750, 0, 60, WORLD.h);
  // routes
  ctx.fillStyle = '#4a4e5a';
  ctx.fillRect(0, 335, WORLD.w, 130);
  ctx.fillRect(400, 0, 40, WORLD.h);
  ctx.fillRect(760, 0, 40, WORLD.h);
  // lignes
  ctx.strokeStyle = '#f2e8cf';
  ctx.lineWidth = 4;
  ctx.setLineDash([26, 22]);
  ctx.beginPath();
  ctx.moveTo(0, 400); ctx.lineTo(WORLD.w, 400);
  ctx.stroke();
  ctx.setLineDash([]);
  // passages piétons devant les portes
  for (const b of BUILDINGS) {
    const cx = b.x + b.w / 2;
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (let i = 0; i < 6; i++) ctx.fillRect(cx - 38 + i * 14, b.door === 'bottom' ? 345 : 425, 8, 30);
  }
  // parc + fontaine
  roundRect(ctx, 40, 540, 320, 230, 30);
  ctx.fillStyle = '#5f9e46';
  ctx.fill();
  ctx.fillStyle = '#b8b2a6';
  ctx.beginPath(); ctx.arc(FOUNTAIN.x, FOUNTAIN.y, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4cc9f0';
  ctx.beginPath(); ctx.arc(FOUNTAIN.x, FOUNTAIN.y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  const pulse = 6 + Math.sin(t / 300) * 3;
  ctx.beginPath(); ctx.arc(FOUNTAIN.x, FOUNTAIN.y, pulse, 0, Math.PI * 2); ctx.fill();
}

function drawTree(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,.2)';
  ctx.beginPath(); ctx.ellipse(x + 4, y + 14, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7f5539';
  ctx.fillRect(x - 4, y, 8, 14);
  ctx.fillStyle = '#2d6a4f';
  ctx.beginPath(); ctx.arc(x, y - 6, 20, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#40916c';
  ctx.beginPath(); ctx.arc(x - 6, y - 11, 11, 0, Math.PI * 2); ctx.fill();
}

function drawBuilding(ctx, b, highlighted, count, t) {
  // ombre
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  roundRect(ctx, b.x + 8, b.y + 10, b.w, b.h, 10); ctx.fill();
  // murs
  ctx.fillStyle = b.wall;
  roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
  // toit (bandeau du côté opposé à la porte)
  ctx.fillStyle = b.roof;
  const roofY = b.door === 'bottom' ? b.y : b.y + b.h - 46;
  roundRect(ctx, b.x - 6, roofY, b.w + 12, 46, 10); ctx.fill();
  // fenêtres
  ctx.fillStyle = b.closed ? '#5c677d' : '#ffe8a3';
  const wy = b.door === 'bottom' ? b.y + 62 : b.y + 70;
  for (let i = 0; i < 4; i++) {
    const wx = b.x + 22 + i * 54;
    if (Math.abs(wx + 14 - (b.x + b.w / 2)) < 34) continue;
    roundRect(ctx, wx, wy, 28, 34, 4); ctx.fill();
  }
  // enseigne
  ctx.font = '700 15px system-ui';
  const label = `${b.icon} ${b.name}`;
  const tw = ctx.measureText(label).width + 22;
  const sy = b.door === 'bottom' ? b.y + 10 : b.y + b.h - 38;
  ctx.fillStyle = 'rgba(20,24,44,.85)';
  roundRect(ctx, b.x + b.w / 2 - tw / 2, sy, tw, 28, 8); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, b.x + b.w / 2, sy + 15);
  // porte
  const d = doorRect(b);
  if (highlighted) {
    ctx.shadowColor = '#ffb703';
    ctx.shadowBlur = 18 + Math.sin(t / 150) * 8;
  }
  ctx.fillStyle = b.closed ? '#5a5a5a' : '#6f4518';
  roundRect(ctx, d.x, d.y, d.w, d.h, b.door === 'bottom' ? [12, 12, 0, 0] : [0, 0, 12, 12]); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3;
  ctx.strokeStyle = highlighted ? '#ffb703' : '#3d2510';
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(d.x + d.w - 10, d.y + d.h / 2, 3, 0, Math.PI * 2); ctx.fill();
  if (b.closed) {
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(d.x - 4, d.y + 8); ctx.lineTo(d.x + d.w + 4, d.y + d.h - 8); ctx.stroke();
  }
  // nombre de joueurs à l'intérieur
  if (count > 0) {
    const bx = b.x + b.w - 8;
    const by = b.y + 8;
    ctx.fillStyle = '#ffb703';
    ctx.beginPath(); ctx.arc(bx, by, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1b1f33';
    ctx.font = '800 14px system-ui';
    ctx.fillText(`👤${count}`, bx, by + 1);
  }
}

function drawPlayer(ctx, p, isMe, t, moving) {
  const bob = moving ? Math.sin(t / 70) * 2 : 0;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + PLAYER_R - 2, PLAYER_R, 5, 0, 0, Math.PI * 2); ctx.fill();
  const y = p.y - bob;
  ctx.fillStyle = p.color;
  ctx.beginPath(); ctx.arc(p.x, y, PLAYER_R, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = isMe ? 3 : 2;
  ctx.strokeStyle = isMe ? '#fff' : 'rgba(0,0,0,.35)';
  ctx.stroke();
  // yeux
  const ex = (p.dir || 1) * 4;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(p.x + ex - 4, y - 3, 3.6, 0, Math.PI * 2); ctx.arc(p.x + ex + 4, y - 3, 3.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath(); ctx.arc(p.x + ex - 3 + (p.dir || 1), y - 3, 1.8, 0, Math.PI * 2); ctx.arc(p.x + ex + 5 + (p.dir || 1), y - 3, 1.8, 0, Math.PI * 2); ctx.fill();
  // nom
  ctx.font = '700 13px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(p.name).width + 12;
  ctx.fillStyle = 'rgba(20,24,44,.75)';
  roundRect(ctx, p.x - w / 2, y - PLAYER_R - 26, w, 19, 6); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(p.name, p.x, y - PLAYER_R - 16);
}

// players: [{x,y,name,color,dir,isMe,moving}], counts: {buildingId: n}
export function drawCity(ctx, view, players, highlightId, counts, t) {
  ctx.save();
  ctx.fillStyle = '#3e6b33';
  ctx.fillRect(0, 0, view.cw, view.ch);
  ctx.translate(view.ox, view.oy);
  ctx.scale(view.scale, view.scale);
  ctx.translate(-view.camX, -view.camY);
  drawGround(ctx, t);
  for (const b of BUILDINGS) drawBuilding(ctx, b, b.id === highlightId, counts[b.id] || 0, t);
  // tri par profondeur : arbres + joueurs
  const items = [
    ...TREES.map(([x, y]) => ({ y, draw: () => drawTree(ctx, x, y) })),
    ...players.map((p) => ({ y: p.y, draw: () => drawPlayer(ctx, p, p.isMe, t, p.moving) })),
  ].sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  ctx.restore();
}
