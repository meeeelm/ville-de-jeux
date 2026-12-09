import { WORLD, BUILDINGS, buildingAtDoor, doorSpot, collides, drawCity } from './city.js';
import { GAMES } from './games/index.js';
import { esc } from './util.js';

const $ = (s) => document.querySelector(s);
const socket = io();

const state = {
  screen: 'lobby',
  code: null,
  me: null,               // mon joueur (position locale faisant foi)
  players: new Map(),     // autres joueurs : {id,name,color,x,y,tx,ty,dir,location,moving}
  keys: new Set(),
  near: null,             // bâtiment devant lequel je suis
  game: null,             // { id, instance }
  gameStates: {},         // dernier état reçu par jeu
  lastSent: { x: 0, y: 0, t: 0 },
};

/* ----------------------------- Écrans ----------------------------- */

function show(screen) {
  state.screen = screen;
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === screen));
  $('#chat').classList.toggle('hidden', screen === 'lobby');
  if (screen !== 'city') $('#door-prompt').classList.add('hidden');
  state.near = null;
  state.keys.clear();
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ----------------------------- Accueil ----------------------------- */

const params = new URLSearchParams(location.search);
if (params.get('room')) $('#code').value = params.get('room').toUpperCase();
$('#name').value = localStorage.getItem('vdj-name') || '';
($('#name').value ? $('#code').value ? $('#btn-join') : $('#btn-create') : $('#name')).focus();

function getName() {
  const name = $('#name').value.trim();
  if (!name) {
    $('#lobby-error').textContent = 'Choisis un pseudo 🙂';
    $('#name').focus();
    return null;
  }
  localStorage.setItem('vdj-name', name);
  return name;
}

function onJoined(res) {
  if (!res.ok) {
    $('#lobby-error').textContent = res.error;
    return;
  }
  state.code = res.code;
  state.me = { ...res.you, moving: false };
  for (const p of res.players) if (p.id !== res.you.id) addPlayer(p);
  $('#room-code').textContent = res.code;
  history.replaceState(null, '', `?room=${res.code}`);
  $('#chat-log').innerHTML = '';
  res.chat.forEach(addChat);
  renderPlayers();
  show('city');
}

$('#btn-create').onclick = () => {
  const name = getName();
  if (name) socket.emit('room:create', { name }, onJoined);
};
$('#btn-join').onclick = () => {
  const name = getName();
  const code = $('#code').value.trim().toUpperCase();
  if (!name) return;
  if (!code) { $('#lobby-error').textContent = 'Entre le code de la session'; return; }
  socket.emit('room:join', { name, code }, onJoined);
};
$('#code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-join').click(); });
$('#name').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') ($('#code').value ? $('#btn-join') : $('#btn-create')).click();
});

$('#btn-invite').onclick = async () => {
  const link = `${location.origin}${location.pathname}?room=${state.code}`;
  try {
    await navigator.clipboard.writeText(link);
    toast('Lien copié ! Envoie-le à tes amis 🎉');
  } catch {
    prompt('Copie ce lien et envoie-le à tes amis :', link);
  }
};

/* ----------------------------- Joueurs ----------------------------- */

function addPlayer(p) {
  state.players.set(p.id, { ...p, tx: p.x, ty: p.y, moving: false });
}

function renderPlayers() {
  const all = [state.me, ...state.players.values()];
  $('#players-list').innerHTML = all.map((p) => {
    const where = p.location === 'city' ? '' : (BUILDINGS.find((b) => b.id === p.location)?.icon || '🏠');
    return `<li><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.id === state.me.id ? ' <span class="muted">(toi)</span>' : ''}<span class="where">${where}</span></li>`;
  }).join('');
}

socket.on('player:joined', (p) => { addPlayer(p); renderPlayers(); });
socket.on('player:left', (id) => { state.players.delete(id); renderPlayers(); });
socket.on('player:moved', ({ id, x, y, dir }) => {
  const p = state.players.get(id);
  if (!p) return;
  p.tx = x; p.ty = y; p.dir = dir;
  p.lastMove = performance.now();
});
socket.on('player:location', ({ id, location, x, y }) => {
  const p = id === state.me?.id ? state.me : state.players.get(id);
  if (!p) return;
  p.location = location;
  if (x !== undefined && p !== state.me) { p.x = p.tx = x; p.y = p.ty = y; }
  renderPlayers();
});

socket.on('disconnect', () => {
  if (state.screen === 'lobby') return;
  toast('Connexion perdue… rechargement');
  setTimeout(() => location.reload(), 1500);
});

/* ----------------------------- Chat ----------------------------- */

function addChat(m) {
  const log = $('#chat-log');
  const div = document.createElement('div');
  if (m.sys) {
    div.className = 'sys';
    div.textContent = m.text;
  } else {
    div.innerHTML = `<b style="color:${m.color}">${esc(m.name)}</b> : ${esc(m.text)}`;
  }
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}
socket.on('chat', addChat);
$('#chat-input').addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    const text = e.target.value.trim();
    if (text) socket.emit('chat', text);
    e.target.value = '';
    e.target.blur();
  } else if (e.key === 'Escape') {
    e.target.blur();
  }
});

/* ----------------------------- Clavier ----------------------------- */

const MOVE_KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], // = ZQSD sur clavier AZERTY
};

window.addEventListener('keydown', (e) => {
  if (document.activeElement?.tagName === 'INPUT') return;
  if (state.screen === 'city') {
    if (MOVE_KEYS[e.code]) { state.keys.add(e.code); e.preventDefault(); }
    else if (e.key === 'Enter' && state.near) { e.preventDefault(); enterBuilding(state.near); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); $('#chat-input').focus(); }
  } else if (state.screen === 'game') {
    if (e.key === 'Escape') { e.preventDefault(); leaveBuilding(); return; }
    state.game?.instance.onKey?.(e);
  }
});
window.addEventListener('keyup', (e) => state.keys.delete(e.code));
window.addEventListener('blur', () => state.keys.clear());

/* ----------------------------- Bâtiments ----------------------------- */

const TIPS = {
  ttt: 'Aligne 3 symboles avant ton adversaire. Les autres joueurs regardent la partie.',
  reflex: "Attends que l'écran devienne VERT puis clique (ou Espace) le plus vite possible !",
  rps: 'Le gagnant reste, le perdant retourne dans la file.',
  snake: 'Mange les pommes, ne te mords pas la queue. Meilleur score de la session !',
};

function enterBuilding(b) {
  if (b.closed) { toast('🚧 Ce bâtiment est encore en construction !'); return; }
  const def = GAMES[b.id];
  show('loading');
  $('#loading-icon').textContent = b.icon;
  $('#loading-title').textContent = `Chargement de ${b.name}…`;
  $('#loading-tip').textContent = TIPS[b.id] || '';
  const bar = $('#loading-bar');
  bar.style.transition = 'none';
  bar.style.width = '0%';
  bar.offsetWidth; // force le reflow pour relancer l'animation
  bar.style.transition = 'width 1.1s ease-in-out';
  bar.style.width = '100%';

  state.gameStates[b.id] = null;
  state.me.location = b.id;
  socket.emit('building:enter', b.id);

  setTimeout(() => {
    if (state.screen !== 'loading') return;
    show('game');
    $('#game-title').textContent = `${b.icon} ${b.name}`;
    const root = $('#game-root');
    root.innerHTML = '';
    const api = {
      me: state.me,
      action: (type, data = {}) => socket.emit('game:action', { game: b.id, type, ...data }),
    };
    state.game = { id: b.id, building: b, instance: def.create(root, api) };
    const s = state.gameStates[b.id];
    if (s) applyGameState(s);
  }, 1200);
}

function leaveBuilding() {
  if (!state.game) return;
  const b = state.game.building;
  state.game.instance.destroy?.();
  state.game = null;
  $('#game-root').innerHTML = '';
  const spot = doorSpot(b);
  state.me.x = spot.x;
  state.me.y = spot.y;
  state.me.location = 'city';
  socket.emit('building:leave', spot);
  show('city');
}
$('#btn-leave').onclick = leaveBuilding;

function applyGameState(s) {
  $('#game-present').innerHTML = s.present
    .map((p) => `<span class="chip"><span class="dot" style="background:${p.color}"></span>${esc(p.name)}</span>`)
    .join('');
  state.game.instance.onState(s);
}

socket.on('game:state', ({ game, state: s }) => {
  state.gameStates[game] = s;
  if (state.game?.id === game) applyGameState(s);
});

/* ----------------------------- Boucle de la ville ----------------------------- */

const canvas = $('#canvas');
const ctx = canvas.getContext('2d');
let lastT = performance.now();

function view() {
  const dpr = window.devicePixelRatio || 1;
  const cw = canvas.clientWidth * dpr;
  const ch = canvas.clientHeight * dpr;
  if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
  // zoom : on veut voir environ 900 px de large de la ville (ou toute la ville si l'écran est grand)
  const scale = Math.max(cw / WORLD.w, Math.min(cw / 900, ch / 600));
  const vw = cw / scale;
  const vh = ch / scale;
  const clamp = (v, size, world) => (size >= world ? (world - size) / 2 : Math.max(0, Math.min(world - size, v)));
  return {
    cw, ch, scale, ox: 0, oy: 0,
    camX: clamp(state.me.x - vw / 2, vw, WORLD.w),
    camY: clamp(state.me.y - vh / 2, vh, WORLD.h),
  };
}

function update(dt) {
  const me = state.me;
  let dx = 0;
  let dy = 0;
  for (const k of state.keys) { dx += MOVE_KEYS[k][0]; dy += MOVE_KEYS[k][1]; }
  me.moving = !!(dx || dy);
  if (me.moving) {
    const len = Math.hypot(dx, dy);
    const speed = 230 * dt;
    const nx = me.x + (dx / len) * speed;
    const ny = me.y + (dy / len) * speed;
    if (!collides(nx, me.y)) me.x = nx;
    if (!collides(me.x, ny)) me.y = ny;
    if (dx) me.dir = Math.sign(dx);
  }
  // envoi de la position (20 fois / s max)
  const now = performance.now();
  if (now - state.lastSent.t > 50 && (me.x !== state.lastSent.x || me.y !== state.lastSent.y)) {
    socket.volatile.emit('move', { x: me.x, y: me.y, dir: me.dir });
    state.lastSent = { x: me.x, y: me.y, t: now };
  }
  // interpolation des autres joueurs
  for (const p of state.players.values()) {
    const k = 1 - Math.exp(-dt * 12);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    p.moving = now - (p.lastMove || 0) < 150;
  }
  // porte à proximité ?
  const near = buildingAtDoor(me.x, me.y) || null;
  if (near !== state.near) {
    state.near = near;
    const prompt = $('#door-prompt');
    if (near) {
      prompt.innerHTML = near.closed
        ? `${near.icon} <b>${esc(near.name)}</b> — revenez bientôt !`
        : `Appuie sur <kbd>Entrée</kbd> pour entrer dans <b>${near.icon} ${esc(near.name)}</b>`;
      prompt.classList.remove('hidden');
    } else {
      prompt.classList.add('hidden');
    }
  }
}

function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  if (state.screen === 'city') {
    update(dt);
    const counts = {};
    const visible = [];
    for (const p of [state.me, ...state.players.values()]) {
      if (p.location === 'city') visible.push({ ...p, isMe: p === state.me });
      else counts[p.location] = (counts[p.location] || 0) + 1;
    }
    drawCity(ctx, view(), visible, state.near?.id, counts, t);
  } else if (state.me) {
    // on continue d'interpoler les autres pendant qu'on est dans un bâtiment
    for (const p of state.players.values()) { p.x = p.tx; p.y = p.ty; }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
