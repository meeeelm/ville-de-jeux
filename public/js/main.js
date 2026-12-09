import { BUILDINGS, WORLD, PDP, ROADS, buildingAtDoor, doorSpot, collides } from './city.js';
import { City3D } from './city3d.js';
import { GAMES } from './games/index.js';
import { esc } from './util.js';
import { MOSQUE, collidesMosque, mosqueZoneAt } from './mosque/interior.js';
import { buildMosqueScene } from './mosque/scene.js';
import { openZone, isModalOpen, onModalKey, close as closeModal, stopAudio } from './mosque/ui.js';
import { DUAS } from './mosque/content.js';

const $ = (s) => document.querySelector(s);
const socket = io();

/* ----------------------------- Mode tactile ----------------------------- */
// Activé sur téléphone/tablette (ou avec ?touch=1), et dès qu'on touche l'écran.
function setTouch(on) { document.body.classList.toggle('touch', on); }
setTouch(matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch'));
window.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') setTouch(true); }, { capture: true });
const isTouch = () => document.body.classList.contains('touch');

// Réglages de la gifle
const SLAP_COOLDOWN = 450;   // ms
const KNOCK_SPEED = 560;     // vitesse horizontale de l'éjection (unités de carte / s)
const KNOCK_UP = 9.5;        // vitesse verticale (m/s)
const GRAVITY = 24;          // m/s²
const WALK_SPEED = 240;      // unités de carte / s
const RUN_SPEED = 400;       // en courant (Maj, ou joystick poussé à fond)

const state = {
  screen: 'lobby',
  code: null,
  me: null,               // mon joueur (ma position locale fait foi)
  players: new Map(),     // autres joueurs
  keys: new Set(),
  joy: { x: 0, y: 0 },    // joystick tactile (-1..1)
  near: null,
  game: null,
  space: 'city',          // lieu où l'on marche : 'city' ou 'mosquee'
  gameStates: {},
  lastSent: { x: 0, y: 0, h: 0, rot: 0, t: 0 },
  lastSlap: 0,
};

/* ----------------------------- Écrans ----------------------------- */

function show(screen) {
  state.screen = screen;
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === screen));
  $('#chat').classList.toggle('hidden', screen === 'lobby');
  $('#btn-chat').classList.toggle('hidden', screen === 'lobby');
  if (screen !== 'city') $('#door-prompt').classList.add('hidden');
  $('#btn-enter').classList.add('hidden');
  state.near = null;
  state.keys.clear();
  resetJoystick();
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ----------------------------- Son ----------------------------- */

let audio;
function slapSound(volume = 1) {
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const len = 0.18;
    const buf = audio.createBuffer(1, audio.sampleRate * len, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.025));
    const src = audio.createBufferSource();
    src.buffer = buf;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;
    const gain = audio.createGain();
    gain.gain.value = 1.6 * volume;
    src.connect(filter).connect(gain).connect(audio.destination);
    src.start();
  } catch { /* pas de son, tant pis */ }
}

/* ----------------------------- Accueil ----------------------------- */

const params = new URLSearchParams(location.search);
if (params.get('room')) $('#code').value = params.get('room').toUpperCase();
if (params.get('groupe')) $('#group').value = params.get('groupe');

// Groupes enregistrés sur cet appareil : un clic pour rejoindre
const savedGroups = () => JSON.parse(localStorage.getItem('vdj-groups') || '[]');
function renderGroups() {
  $('#groups').innerHTML = savedGroups().map((g) =>
    `<span class="group-chip"><button class="btn small" data-g="${esc(g)}">👥 ${esc(g)}</button><button class="btn small" data-del="${esc(g)}" aria-label="Oublier">✕</button></span>`).join('');
}
renderGroups();
function joinGroup(group) {
  const name = getName();
  if (!name) return;
  if (!group) { $('#lobby-error').textContent = 'Donne un nom au groupe'; return; }
  socket.emit('room:group', { name, group }, onJoined);
}
$('#groups').onclick = (e) => {
  const b = e.target.closest('button');
  if (b?.dataset.g) joinGroup(b.dataset.g);
  if (b?.dataset.del) {
    localStorage.setItem('vdj-groups', JSON.stringify(savedGroups().filter((g) => g !== b.dataset.del)));
    renderGroups();
  }
};
$('#btn-group').onclick = () => joinGroup($('#group').value.trim());
$('#group').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#btn-group').click(); });
$('#name').value = localStorage.getItem('vdj-name') || '';
if (!isTouch()) ($('#name').value ? $('#code').value ? $('#btn-join') : $('#btn-create') : $('#name')).focus();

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
  state.group = res.group;
  if (res.group) localStorage.setItem('vdj-groups', JSON.stringify([res.group, ...savedGroups().filter((g) => g.toLowerCase() !== res.group.toLowerCase())].slice(0, 6)));
  state.me = { ...res.you, vx: 0, vy: 0, vz: 0, moving: false };
  for (const p of res.players) if (p.id !== res.you.id) addPlayer(p);
  $('#room-code').textContent = res.group ? `👥 ${res.group}` : res.code;
  history.replaceState(null, '', res.group ? `?groupe=${encodeURIComponent(res.group)}` : `?room=${res.code}`);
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
  const link = `${location.origin}${location.pathname}` + (state.group ? `?groupe=${encodeURIComponent(state.group)}` : `?room=${state.code}`);
  try {
    await navigator.clipboard.writeText(link);
    toast('Lien copié ! Envoie-le à tes amis 🎉');
  } catch {
    prompt('Copie ce lien et envoie-le à tes amis :', link);
  }
};

/* ----------------------------- Joueurs ----------------------------- */

function addPlayer(p) {
  state.players.set(p.id, { ...p, tx: p.x, ty: p.y, th: p.h || 0, trot: p.rot || 0, moving: false });
}

function renderPlayers() {
  const all = [state.me, ...state.players.values()];
  $('#players-title').textContent = `👥 En ville (${all.length})`;
  $('#players-list').innerHTML = all.map((p) => {
    const where = p.location === 'city' ? '' : (BUILDINGS.find((b) => b.id === p.location)?.icon || '🏠');
    return `<li><span class="dot" style="background:${p.color}"></span>${esc(p.name)}${p.id === state.me.id ? ' <span class="muted">(toi)</span>' : ''}`
      + `<span class="where">${where} ${p.slaps ? `👋${p.slaps}` : ''}</span></li>`;
  }).join('');
}

socket.on('player:joined', (p) => { addPlayer(p); renderPlayers(); });
socket.on('player:left', (id) => { state.players.delete(id); renderPlayers(); });
socket.on('player:moved', ({ id, x, y, h, rot }) => {
  const p = state.players.get(id);
  if (!p) return;
  p.tx = x; p.ty = y; p.th = h; p.trot = rot;
  p.lastMove = performance.now();
});
socket.on('player:location', ({ id, location, x, y }) => {
  const p = id === state.me?.id ? state.me : state.players.get(id);
  if (!p) return;
  p.location = location;
  if (x !== undefined && p !== state.me) { p.x = p.tx = x; p.y = p.ty = y; p.h = p.th = 0; }
  renderPlayers();
});

socket.on('disconnect', () => {
  if (state.screen === 'lobby') return;
  toast('Connexion perdue… rechargement');
  setTimeout(() => location.reload(), 1500);
});

/* ----------------------------- Gifles ----------------------------- */

function trySlap() {
  const now = performance.now();
  if (now - state.lastSlap < SLAP_COOLDOWN || state.me.h > 0.05 || state.space !== 'city') return;
  state.lastSlap = now;
  city.avatar(state.me.id)?.slap();
  socket.emit('slap');
}

socket.on('slap', ({ from, to, dx, dy, slaps }) => {
  if (from !== state.me?.id) city.avatar(from)?.slap();
  if (!to) return;
  const attacker = from === state.me.id ? state.me : state.players.get(from);
  if (attacker) attacker.slaps = slaps;
  renderPlayers();

  if (to === state.me.id) {
    // c'est moi qui prends la gifle → je m'envole !
    const me = state.me;
    me.vx = dx * KNOCK_SPEED;
    me.vy = dy * KNOCK_SPEED;
    me.vz = KNOCK_UP;
    me.h = Math.max(me.h, 0.06);
    city.shake(1.3);
    navigator.vibrate?.([60, 40, 120]);
    city.pop(me, 'PAF !');
    slapSound(1);
    toast(`👋 ${attacker?.name ?? 'Quelqu’un'} t'a giflé·e !`);
  } else {
    const victim = state.players.get(to);
    if (!victim) return;
    city.pop(victim, 'PAF !');
    const d = Math.hypot(victim.x - state.me.x, victim.y - state.me.y);
    slapSound(Math.max(0.15, 1 - d / 700));
    if (from === state.me.id) city.shake(0.4);
  }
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
  if (isTouch() && !document.body.classList.contains('chat-open') && !m.sys) $('#chat-dot').classList.remove('hidden');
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

/* ----------------------------- Contrôles tactiles ----------------------------- */

const joyEl = $('#joystick');
const knob = $('#joy-knob');
let joyId = null;

function moveJoy(e) {
  const r = joyEl.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const max = r.width / 2 - 12;
  const d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }
  knob.style.transform = `translate(${dx}px, ${dy}px)`;
  let x = dx / max;
  let y = dy / max;
  if (Math.hypot(x, y) < 0.18) x = y = 0; // zone morte
  state.joy = { x, y };
}
function resetJoystick() {
  joyId = null;
  state.joy = { x: 0, y: 0 };
  knob.style.transform = '';
}
joyEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joyId = e.pointerId;
  joyEl.setPointerCapture(e.pointerId);
  moveJoy(e);
});
joyEl.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) moveJoy(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  joyEl.addEventListener(ev, (e) => { if (e.pointerId === joyId) resetJoystick(); });
}

$('#btn-slap').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (state.screen === 'city') trySlap();
  navigator.vibrate?.(15);
});
const tapEnter = (e) => {
  e.preventDefault();
  interact();
};
$('#btn-enter').addEventListener('pointerdown', tapEnter);
$('#door-prompt').addEventListener('click', tapEnter);

$('#btn-chat').onclick = () => {
  const open = document.body.classList.toggle('chat-open');
  $('#chat-dot').classList.add('hidden');
  if (open) setTimeout(() => $('#chat-log').scrollTop = 1e9);
};
$('#players-title').onclick = () => $('#players-panel').classList.toggle('open');

if (document.documentElement.requestFullscreen) {
  const fs = $('#btn-fullscreen');
  fs.classList.remove('hidden');
  fs.onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  };
}

/* ----------------------------- Clavier ----------------------------- */

// [droite, avant] relatifs à la caméra
const MOVE_KEYS = {
  ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  KeyW: [0, 1], KeyS: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], // = ZQSD sur clavier AZERTY
};

window.addEventListener('keydown', (e) => {
  state.shift = e.shiftKey;
  if (isModalOpen()) {
    // fenêtre de la mosquée ouverte : Échap la ferme, les autres touches lui reviennent
    if (e.key !== 'Escape' && document.activeElement?.tagName === 'INPUT') return;
    onModalKey(e);
    return;
  }
  if (state.screen === 'game' && e.key === 'Escape' && document.activeElement?.id !== 'chat-input') {
    e.preventDefault();
    document.activeElement?.blur();
    leaveBuilding();
    return;
  }
  if (document.activeElement?.tagName === 'INPUT') return;
  if (state.screen === 'city') {
    if (MOVE_KEYS[e.code]) { state.keys.add(e.code); e.preventDefault(); }
    else if (e.code === 'Space' || e.code === 'KeyF') { e.preventDefault(); if (!e.repeat) trySlap(); }
    else if (e.key === 'Enter' && state.near) { e.preventDefault(); interact(); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); $('#chat-input').focus(); }
  } else if (state.screen === 'game') {
    if (e.key === 'Escape') { e.preventDefault(); leaveBuilding(); return; }
    state.game?.instance.onKey?.(e);
  }
});
window.addEventListener('keyup', (e) => {
  state.shift = e.shiftKey;
  state.keys.delete(e.code);
  if (state.screen === 'game') state.game?.instance.onKeyUp?.(e);
});
window.addEventListener('blur', () => state.keys.clear());

/* ----------------------------- Bâtiments ----------------------------- */

/* ----------------------------- La mosquée ----------------------------- */

let mosqueScene = null;
const DUA_IN = DUAS.find((d) => d.title === 'En entrant à la mosquée');
const DUA_OUT = DUAS.find((d) => d.title === 'En sortant de la mosquée');

// Action selon l'endroit où l'on est : porte d'un bâtiment, ou coin de la mosquée
function interact() {
  if (state.screen !== 'city' || !state.near || state.me.h > 0.05 || isModalOpen()) return;
  if (state.space === 'mosquee') {
    if (state.near.id === 'exit') leaveMosque();
    else {
      state.keys.clear();
      resetJoystick();
      openZone(state.near.id);
    }
  } else if (state.near.interior) enterMosque(state.near);
  else enterBuilding(state.near);
}

function enterMosque(b) {
  show('loading');
  $('#loading-icon').textContent = b.icon;
  $('#loading-title').textContent = 'Entrée dans la mosquée…';
  $('#loading-tip').innerHTML = `On entre du pied droit en disant :<br><span class="ar" dir="rtl" lang="ar">${esc(DUA_IN.ar)}</span><br><i>${esc(DUA_IN.ph)}</i><br>« ${esc(DUA_IN.fr)} »`;
  const bar = $('#loading-bar');
  bar.style.transition = 'none';
  bar.style.width = '0%';
  bar.offsetWidth;
  bar.style.transition = 'width 1.4s ease-in-out';
  bar.style.width = '100%';
  mosqueScene ??= buildMosqueScene();
  setTimeout(() => {
    if (state.screen !== 'loading') return;
    const sp = MOSQUE.spawn;
    Object.assign(state.me, { x: sp.x, y: sp.y, rot: sp.rot, h: 0, vx: 0, vy: 0, vz: 0, location: 'mosquee' });
    state.space = 'mosquee';
    city.yaw = sp.yaw;
    document.body.classList.add('in-mosque');
    socket.emit('building:enter', 'mosquee', { x: sp.x, y: sp.y });
    show('city');
  }, 1500);
}

function leaveMosque() {
  closeModal();
  stopAudio();
  const b = BUILDINGS.find((x) => x.id === 'mosquee');
  const spot = doorSpot(b);
  Object.assign(state.me, { x: spot.x, y: spot.y, rot: spot.rot, h: 0, vx: 0, vy: 0, vz: 0, location: 'city' });
  state.space = 'city';
  city.yaw = spot.yaw;
  document.body.classList.remove('in-mosque');
  socket.emit('building:leave', { x: spot.x, y: spot.y });
  show('city');
  toast(`En sortant : ${DUA_OUT.ph} — « ${DUA_OUT.fr} »`);
}

function enterBuilding(b) {
  const def = GAMES[b.id];
  show('loading');
  $('#loading-icon').textContent = b.icon;
  $('#loading-title').textContent = `${b.name} — chargement de « ${b.game} »…`;
  $('#loading-tip').textContent = b.tip || '';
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
    $('#game-title').innerHTML = `${b.icon} ${esc(b.name)} <span class="muted">· ${esc(b.game)}</span>`;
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
  // on ressort devant la porte, dos au bâtiment
  Object.assign(state.me, { x: spot.x, y: spot.y, rot: spot.rot, h: 0, vx: 0, vy: 0, vz: 0, location: 'city' });
  city.yaw = spot.yaw;
  socket.emit('building:leave', { x: spot.x, y: spot.y });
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

const city = new City3D($('#canvas'), { lowPower: isTouch() });
window.__city = city; // pratique pour déboguer dans la console
window.__state = state;
let lastT = performance.now();

const angleLerp = (a, b, k) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * k;
};

function moveWithBounce(me, dx, dy, bounce) {
  const hit = state.space === 'mosquee' ? collidesMosque : collides;
  const nx = me.x + dx;
  if (!hit(nx, me.y)) me.x = nx;
  else if (bounce) me.vx = -me.vx * 0.55;
  const ny = me.y + dy;
  if (!hit(me.x, ny)) me.y = ny;
  else if (bounce) me.vy = -me.vy * 0.55;
}

function update(dt) {
  const me = state.me;
  const airborne = me.h > 0 || me.vz > 0;

  if (airborne) {
    // en vol : pas de contrôle, on suit la trajectoire
    me.vz -= GRAVITY * dt;
    me.h += me.vz * dt;
    if (me.h <= 0) {
      me.h = 0;
      me.vz = 0;
      city.shake(0.3);
    }
  }
  const sliding = Math.hypot(me.vx, me.vy) > 5;
  if (airborne || sliding) {
    moveWithBounce(me, me.vx * dt, me.vy * dt, true);
    if (!airborne) {
      const f = Math.exp(-dt * 5); // frottement au sol
      me.vx *= f;
      me.vy *= f;
    }
  } else {
    me.vx = me.vy = 0;
  }

  // déplacement au clavier, relatif à la caméra
  let ix = 0;
  let iy = 0;
  for (const k of state.keys) { ix += MOVE_KEYS[k][0]; iy += MOVE_KEYS[k][1]; }
  ix += state.joy.x;
  iy -= state.joy.y; // vers le haut de l'écran = avancer
  const canWalk = !airborne && Math.hypot(me.vx, me.vy) < 150 && !isModalOpen();
  me.moving = canWalk && !!(ix || iy);
  if (me.moving) {
    const len = Math.hypot(ix, iy);
    if (len > 1) { ix /= len; iy /= len; } // le joystick permet de marcher lentement
    const fwd = [-Math.sin(city.yaw), -Math.cos(city.yaw)];
    const right = [Math.cos(city.yaw), -Math.sin(city.yaw)];
    const mx = right[0] * ix + fwd[0] * iy;
    const my = right[1] * ix + fwd[1] * iy;
    const joyFull = Math.hypot(state.joy.x, state.joy.y) > 0.92;
    me.running = state.shift || joyFull;
    const speed = me.running ? RUN_SPEED : WALK_SPEED;
    moveWithBounce(me, mx * speed * dt, my * speed * dt, false);
    me.rot = angleLerp(me.rot, Math.atan2(mx, my), 1 - Math.exp(-dt * 16));
  }

  // envoi de la position (20 fois / s max)
  const now = performance.now();
  const ls = state.lastSent;
  if (now - ls.t > 50 && (me.x !== ls.x || me.y !== ls.y || me.h !== ls.h || me.rot !== ls.rot)) {
    socket.volatile.emit('move', { x: me.x, y: me.y, h: me.h, rot: me.rot });
    state.lastSent = { x: me.x, y: me.y, h: me.h, rot: me.rot, t: now };
  }

  // interpolation des autres joueurs
  const k = 1 - Math.exp(-dt * 14);
  for (const p of state.players.values()) {
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    p.h = (p.h || 0) + ((p.th || 0) - (p.h || 0)) * k;
    p.rot = angleLerp(p.rot || 0, p.trot || 0, k);
    p.moving = now - (p.lastMove || 0) < 150 && p.h < 0.05;
  }

  // porte à proximité ?
  const inMosque = state.space === 'mosquee';
  const near = (!airborne && (inMosque ? mosqueZoneAt(me.x, me.y) : buildingAtDoor(me.x, me.y))) || null;
  if (near !== state.near) {
    state.near = near;
    const prompt = $('#door-prompt');
    const enterBtn = $('#btn-enter');
    enterBtn.innerHTML = inMosque && near ? `${near.icon}<span>${esc(near.title)}</span>` : '🚪<span>Entrer</span>';
    if (near && inMosque) {
      prompt.innerHTML = isTouch() ? `Touche ${near.icon} ${near.prompt}` : `Appuie sur <kbd>Entrée</kbd> ${near.prompt}`;
      prompt.classList.remove('hidden');
    } else if (near) {
      prompt.innerHTML = near.noGame
        ? `${near.icon} <b>${esc(near.name)}</b> — ${esc(near.message)}`
        : isTouch()
          ? `Touche 🚪 pour entrer dans <b>${near.icon} ${esc(near.name)}</b><br><small>🎮 ${esc(near.game)}</small>`
          : `Appuie sur <kbd>Entrée</kbd> pour entrer dans <b>${near.icon} ${esc(near.name)}</b> <small>· 🎮 ${esc(near.game)}</small>`;
      prompt.classList.remove('hidden');
    } else {
      prompt.classList.add('hidden');
    }
    $('#btn-enter').classList.toggle('hidden', !near || !!near.noGame);
  }
}

/* ----------------------------- Mini-carte ----------------------------- */

const mini = $('#minimap');
const mctx = mini.getContext('2d');
const MS = mini.width / WORLD.w;
const miniBg = document.createElement('canvas');
miniBg.width = mini.width;
miniBg.height = mini.height;
{
  const c = miniBg.getContext('2d');
  c.fillStyle = '#6fae55';
  c.fillRect(0, 0, mini.width, mini.height);
  c.fillStyle = '#5a5e6a';
  for (const r of ROADS) c.fillRect(r.x * MS, r.y * MS, Math.max(2, r.w * MS), Math.max(2, r.h * MS));
  c.strokeStyle = '#5a5e6a';
  c.lineWidth = (PDP.ring - PDP.island) * MS;
  c.beginPath();
  c.arc(PDP.x * MS, PDP.y * MS, ((PDP.ring + PDP.island) / 2) * MS, 0, Math.PI * 2);
  c.stroke();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const b of BUILDINGS) {
    c.fillStyle = b.style?.wall || '#999';
    c.fillRect(b.x * MS, b.y * MS, b.w * MS, b.h * MS);
    c.font = `${Math.round(b.h * MS * 0.6)}px system-ui`;
    c.fillText(b.icon, (b.x + b.w / 2) * MS, (b.y + b.h / 2) * MS + 1);
  }
  c.fillStyle = '#ffb703';
  c.font = '800 9px system-ui';
  c.fillText('PDP', PDP.x * MS, PDP.y * MS);
}
let miniT = 0;
function drawMinimap(t) {
  if (t - miniT < 100) return;
  miniT = t;
  mctx.drawImage(miniBg, 0, 0);
  for (const p of state.players.values()) {
    if (p.location !== 'city') continue;
    mctx.fillStyle = p.color;
    mctx.beginPath();
    mctx.arc(p.x * MS, p.y * MS, 3, 0, Math.PI * 2);
    mctx.fill();
  }
  const me = state.me;
  mctx.save();
  mctx.translate(me.x * MS, me.y * MS);
  mctx.rotate(-me.rot + Math.PI);
  mctx.fillStyle = '#fff';
  mctx.strokeStyle = '#1b1f33';
  mctx.lineWidth = 1.5;
  mctx.beginPath();
  mctx.moveTo(0, -6);
  mctx.lineTo(4.5, 5);
  mctx.lineTo(-4.5, 5);
  mctx.closePath();
  mctx.fill();
  mctx.stroke();
  mctx.restore();
}
$('#btn-map').onclick = () => document.body.classList.toggle('map-open');

function frame(t) {
  const dt = Math.min(0.05, (t - lastT) / 1000);
  lastT = t;
  if (state.screen === 'city') {
    update(dt);
    const counts = {};
    const visible = [];
    const here = state.space; // 'city' ou 'mosquee'
    for (const p of [state.me, ...state.players.values()]) {
      if (p.location === here) visible.push(p);
      if (p.location !== 'city') counts[p.location] = (counts[p.location] || 0) + 1;
    }
    const interior = here === 'mosquee' ? mosqueScene : null;
    city.render(dt, t, { players: visible, me: state.me, nearId: state.near?.id, counts, interior });
    if (!interior) drawMinimap(t);
  } else if (state.me) {
    for (const p of state.players.values()) { p.x = p.tx; p.y = p.ty; p.h = p.th || 0; }
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
