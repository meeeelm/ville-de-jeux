const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { Server } = require('socket.io');
const GAMES = require('./games');
// Lieux où l'on se promène (pas un jeu) : les joueurs s'y déplacent comme en ville
const SPACES = new Set(['mosquee']);

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));
// Liste des logos présents dans public/logos (le client remplace alors l'enseigne par le logo)
app.get('/logos.json', (req, res) => {
  fs.readdir(path.join(__dirname, 'public/logos'), (err, files) => {
    res.json(err ? [] : files.filter((f) => /\.(png|jpe?g|webp|svg)$/i.test(f)));
  });
});
app.use('/vendor/three', express.static(path.join(__dirname, 'node_modules/three/build')));

const PORT = process.env.PORT || 3000;
const WORLD = { w: 2400, h: 1800 };
const SPAWN = { x: 1000, y: 400 };
const MAX_PLAYERS = 16;
const SLAP_RANGE = 60;      // portée de la gifle (unités de la carte)
const SLAP_COOLDOWN = 450;  // ms entre deux gifles
const COLORS = ['#e63946', '#2a9d8f', '#f4a261', '#457b9d', '#9b5de5', '#f15bb5', '#00bbf9',
  '#8ac926', '#ff7f11', '#06d6a0', '#ef476f', '#118ab2', '#ffd166', '#6a4c93', '#43aa8b', '#577590'];
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const rooms = new Map();
const groups = new Map(); // nom du groupe (minuscules) → code de session

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const pub = (p) => ({ id: p.id, name: p.name, color: p.color, x: p.x, y: p.y, h: p.h, rot: p.rot, slaps: p.slaps, location: p.location });

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

/* Les mini-jeux sont dans games.js */

function newRoom(code) {
  const games = {};
  for (const id of Object.keys(GAMES)) games[id] = GAMES[id].init();
  return { code, players: new Map(), chat: [], games, deleteTimer: null };
}

function gameCtx(room, gameId) {
  return {
    present: () => [...room.players.values()].filter((p) => p.location === gameId),
    player: (id) => {
      const p = room.players.get(id);
      return p ? { id: p.id, name: p.name, color: p.color } : { id, name: '(parti)', color: '#888' };
    },
    emit: () => emitGame(room, gameId),
  };
}

function emitGame(room, gameId) {
  const ctx = gameCtx(room, gameId);
  const state = GAMES[gameId].view(room.games[gameId], ctx);
  state.present = ctx.present().map((p) => ({ id: p.id, name: p.name, color: p.color }));
  io.to(`${room.code}:${gameId}`).emit('game:state', { game: gameId, state });
}

function pushChat(room, msg) {
  room.chat.push(msg);
  if (room.chat.length > 50) room.chat.shift();
  io.to(room.code).emit('chat', msg);
}

/* ------------------------------------------------------------------ */
/*  Connexions                                                         */
/* ------------------------------------------------------------------ */

io.on('connection', (socket) => {
  let room = null;
  let me = null;

  function joinRoom(r, name, cb) {
    clearTimeout(r.deleteTimer);
    const used = new Set([...r.players.values()].map((p) => p.color));
    const color = COLORS.find((c) => !used.has(c)) || COLORS[Math.floor(Math.random() * COLORS.length)];
    me = {
      id: socket.id,
      name: clean(name, 16) || 'Joueur',
      color,
      x: SPAWN.x + Math.random() * 120 - 60,
      y: SPAWN.y + Math.random() * 30 - 15,
      h: 0,
      rot: Math.PI,
      slaps: 0,
      lastSlap: 0,
      location: 'city',
    };
    room = r;
    r.players.set(me.id, me);
    socket.join(r.code);
    socket.to(r.code).emit('player:joined', pub(me));
    cb({ ok: true, code: r.code, group: r.group || null, you: pub(me), players: [...r.players.values()].map(pub), chat: r.chat });
    pushChat(r, { sys: true, text: `${me.name} est arrivé·e en ville` });
  }

  socket.on('room:create', (d, cb) => {
    if (room || typeof cb !== 'function') return;
    const r = newRoom(makeCode());
    rooms.set(r.code, r);
    joinRoom(r, d?.name, cb);
  });

  socket.on('room:join', (d, cb) => {
    if (room || typeof cb !== 'function') return;
    const r = rooms.get(clean(d?.code, 8).toUpperCase());
    if (!r) return cb({ ok: false, error: 'Session introuvable. Vérifie le code.' });
    if (r.players.size >= MAX_PLAYERS) return cb({ ok: false, error: 'Cette session est pleine.' });
    joinRoom(r, d?.name, cb);
  });

  // Groupe : un nom fixe qui mène toujours à la même session (créée si besoin), sans code à taper
  socket.on('room:group', (d, cb) => {
    if (room || typeof cb !== 'function') return;
    const group = clean(d?.group, 24);
    const key = group.toLowerCase();
    if (!key) return cb({ ok: false, error: 'Donne un nom au groupe.' });
    let r = rooms.get(groups.get(key));
    if (!r) {
      r = newRoom(makeCode());
      r.group = group;
      rooms.set(r.code, r);
      groups.set(key, r.code);
    }
    if (r.players.size >= MAX_PLAYERS) return cb({ ok: false, error: 'Ce groupe est plein.' });
    joinRoom(r, d?.name, cb);
  });

  socket.on('move', (d) => {
    if (!me || (me.location !== 'city' && !SPACES.has(me.location))) return;
    const x = Number(d?.x);
    const y = Number(d?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    me.x = Math.max(0, Math.min(WORLD.w, x));
    me.y = Math.max(0, Math.min(WORLD.h, y));
    const h = Number(d.h);
    const rot = Number(d.rot);
    me.h = Number.isFinite(h) ? Math.max(0, Math.min(40, h)) : 0;
    if (Number.isFinite(rot)) me.rot = rot;
    socket.volatile.to(room.code).emit('player:moved', { id: me.id, x: me.x, y: me.y, h: me.h, rot: me.rot });
  });

  // Gifle : le serveur choisit la cible la plus proche devant le joueur
  socket.on('slap', () => {
    if (!me || me.location !== 'city') return;
    const now = Date.now();
    if (now - me.lastSlap < SLAP_COOLDOWN) return;
    me.lastSlap = now;
    const fx = Math.sin(me.rot);
    const fy = Math.cos(me.rot);
    let target = null;
    let best = SLAP_RANGE;
    for (const p of room.players.values()) {
      if (p === me || p.location !== 'city') continue;
      const dx = p.x - me.x;
      const dy = p.y - me.y;
      const d = Math.hypot(dx, dy);
      if (d > best) continue;
      if (d > 1 && (dx * fx + dy * fy) / d < 0.25) continue; // doit être devant
      target = p;
      best = d;
    }
    const payload = { from: me.id };
    if (target) {
      let dx = target.x - me.x;
      let dy = target.y - me.y;
      const d = Math.hypot(dx, dy);
      if (d < 1) { dx = fx; dy = fy; } else { dx /= d; dy /= d; }
      me.slaps++;
      Object.assign(payload, { to: target.id, dx, dy, slaps: me.slaps });
    }
    io.to(room.code).emit('slap', payload);
  });

  socket.on('chat', (text) => {
    if (!me) return;
    const t = clean(text, 200);
    if (t) pushChat(room, { name: me.name, color: me.color, text: t });
  });

  socket.on('building:enter', (gameId, pos) => {
    if (!me || me.location !== 'city') return;
    if (SPACES.has(gameId)) {
      // on entre dans un lieu où l'on marche : nouvelle position à l'intérieur
      me.location = gameId;
      if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) { me.x = pos.x; me.y = pos.y; me.h = 0; }
      io.to(room.code).emit('player:location', { id: me.id, location: gameId, x: me.x, y: me.y });
      return;
    }
    if (!Object.hasOwn(GAMES, gameId)) return;
    me.location = gameId;
    socket.join(`${room.code}:${gameId}`);
    GAMES[gameId].enter(room.games[gameId], me, gameCtx(room, gameId));
    io.to(room.code).emit('player:location', { id: me.id, location: gameId });
    emitGame(room, gameId);
  });

  function leaveBuilding(pos) {
    if (!me || me.location === 'city') return;
    const gameId = me.location;
    me.location = 'city';
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) { me.x = pos.x; me.y = pos.y; }
    io.to(room.code).emit('player:location', { id: me.id, location: 'city', x: me.x, y: me.y });
    if (SPACES.has(gameId)) return;
    socket.leave(`${room.code}:${gameId}`);
    GAMES[gameId].leave(room.games[gameId], me, gameCtx(room, gameId));
    emitGame(room, gameId);
  }

  socket.on('building:leave', (pos) => leaveBuilding(pos));

  socket.on('game:action', (d) => {
    if (!me || !d || me.location !== d.game || !Object.hasOwn(GAMES, d.game)) return;
    GAMES[d.game].action(room.games[d.game], me, d, gameCtx(room, d.game));
    emitGame(room, d.game);
  });

  socket.on('disconnect', () => {
    if (!me) return;
    leaveBuilding();
    room.players.delete(me.id);
    io.to(room.code).emit('player:left', me.id);
    pushChat(room, { sys: true, text: `${me.name} a quitté la ville` });
    if (room.players.size === 0) {
      const r = room;
      // On garde la session 2 minutes au cas où quelqu'un recharge la page
      r.deleteTimer = setTimeout(() => {
        if (r.players.size > 0) return;
        for (const g of Object.values(r.games)) clearTimeout(g.timer);
        rooms.delete(r.code);
        if (r.group && groups.get(r.group.toLowerCase()) === r.code) groups.delete(r.group.toLowerCase());
      }, 120_000);
    }
  });
});

server.listen(PORT, () => {
  console.log(`🏙️  Ville de Jeux lancée sur http://localhost:${PORT}`);
});
