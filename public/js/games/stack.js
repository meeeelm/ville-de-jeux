// My Smash : Smash Tower — empile les steaks
import { soloShell, scoreList, isTouch } from '../util.js';

const W = 360;
const H = 520;
const LH = 22;
const COLORS = ['#6b3e26', '#ffc300', '#6b3e26', '#80b918', '#6b3e26', '#ffc300', '#e63946'];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="sk-status"></div>
      <canvas id="sk-canvas" class="game-canvas" width="${W}" height="${H}"></canvas>
      <div class="muted">${isTouch() ? 'Touche pour poser le steak' : 'Clic ou Espace pour poser le steak'}</div>`);
    const cv = root.querySelector('#sk-canvas');
    const ctx = cv.getContext('2d');
    const status = root.querySelector('#sk-status');
    let st = null;
    let raf = 0;
    status.textContent = isTouch() ? 'Touche le jeu pour commencer' : 'Clique ou appuie sur Espace pour commencer';

    function start() {
      st = { layers: [{ x: W / 2 - 100, w: 200 }], cur: null, dir: 1, speed: 170, cam: 0, over: false, last: performance.now(), msg: '', msgT: 0, falling: [] };
      next();
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }
    function next() {
      const top = st.layers[st.layers.length - 1];
      st.dir = Math.random() < 0.5 ? 1 : -1;
      st.cur = { x: st.dir > 0 ? -top.w : W, w: top.w };
      st.speed = 170 + st.layers.length * 9;
    }
    function drop() {
      if (!st || st.over) return start();
      const top = st.layers[st.layers.length - 1];
      const c = st.cur;
      let left = Math.max(c.x, top.x);
      let right = Math.min(c.x + c.w, top.x + top.w);
      if (right - left <= 0) {
        st.falling.push({ ...c, y: st.layers.length, vy: 0 });
        st.over = true;
        const score = st.layers.length - 1;
        status.textContent = `Tour de ${score} étage${score > 1 ? 's' : ''} ! ${isTouch() ? 'Touche' : 'Espace'} pour rejouer`;
        if (score > 0) api.action('score', { score });
        return;
      }
      if (Math.abs(c.x - top.x) < 5) { left = top.x; right = top.x + top.w; st.msg = 'PARFAIT !'; st.msgT = 0.8; }
      else {
        const cut = c.x < top.x ? { x: c.x, w: top.x - c.x } : { x: top.x + top.w, w: c.x + c.w - top.x - top.w };
        st.falling.push({ ...cut, y: st.layers.length, vy: 0 });
      }
      st.layers.push({ x: left, w: right - left });
      next();
    }
    function loop(now) {
      const dt = Math.min(0.05, (now - st.last) / 1000);
      st.last = now;
      if (!st.over) {
        st.cur.x += st.dir * st.speed * dt;
        if (st.cur.x > W) st.dir = -1;
        if (st.cur.x + st.cur.w < 0) st.dir = 1;
        status.textContent = `🍔 ${st.layers.length - 1} étage${st.layers.length > 2 ? 's' : ''}`;
      }
      for (const f of st.falling) { f.vy += 900 * dt; f.drop = (f.drop || 0) + f.vy * dt; }
      st.falling = st.falling.filter((f) => f.drop < H);
      st.msgT -= dt;
      const wantCam = Math.max(0, st.layers.length * LH - H * 0.55);
      st.cam += (wantCam - st.cam) * Math.min(1, dt * 6);
      draw();
      if (!st.over || st.falling.length) raf = requestAnimationFrame(loop);
    }
    function layerY(i) { return H - 40 - (i + 1) * LH + st.cam; }
    function rect(x, y, w, color, i) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, w, LH - 2, i === 0 ? [12, 12, 4, 4] : 6);
      ctx.fill();
    }
    function draw() {
      ctx.fillStyle = '#141414';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(0, H - 40 + (st ? st.cam : 0), W, 40);
      if (!st) return;
      // pain du bas
      ctx.fillStyle = '#e9a23b';
      ctx.beginPath();
      ctx.roundRect(st.layers[0].x, layerY(0), st.layers[0].w, LH + 4, [4, 4, 14, 14]);
      ctx.fill();
      st.layers.slice(1).forEach((l, i) => rect(l.x, layerY(i + 1), l.w, COLORS[i % COLORS.length], i + 1));
      if (!st.over) rect(st.cur.x, layerY(st.layers.length), st.cur.w, COLORS[(st.layers.length - 1) % COLORS.length]);
      for (const f of st.falling) rect(f.x, layerY(f.y) + f.drop, f.w, '#6b3e26aa');
      if (st.msgT > 0) {
        ctx.fillStyle = '#ffd60a';
        ctx.font = '900 34px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(st.msg, W / 2, 80);
      }
    }
    draw();
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });

    return {
      onKey(e) { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) drop(); } },
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' 🍔' }); },
      destroy() { cancelAnimationFrame(raf); },
    };
  },
};
