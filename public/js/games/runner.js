// Snack Mounir : Livraison express — saute par-dessus les obstacles
import { soloShell, scoreList, isTouch } from '../util.js';

const W = 520;
const H = 240;
const GROUND = H - 40;
const OBST = ['🚧', '🐈', '🛢️', '📦'];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="rn-status"></div>
      <canvas id="rn-canvas" class="game-canvas wide-canvas" width="${W}" height="${H}"></canvas>
      <div class="muted">${isTouch() ? 'Touche pour sauter' : 'Espace, ↑ ou clic pour sauter'}</div>`);
    const cv = root.querySelector('#rn-canvas');
    const ctx = cv.getContext('2d');
    const status = root.querySelector('#rn-status');
    let st = null;
    let raf = 0;
    status.textContent = isTouch() ? 'Touche le jeu pour commencer' : 'Espace pour commencer';

    function start() {
      st = { y: 0, vy: 0, obs: [], dist: 0, speed: 260, next: 1.2, over: false, last: performance.now(), bg: 0 };
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }
    function jump() {
      if (!st || st.over) return start();
      if (st.y <= 0.5) st.vy = 620;
    }
    function loop(now) {
      const dt = Math.min(0.04, (now - st.last) / 1000);
      st.last = now;
      st.speed = 260 + st.dist * 0.04;
      st.dist += st.speed * dt * 0.1;
      st.bg = (st.bg + st.speed * dt * 0.3) % W;
      st.vy -= 1700 * dt;
      st.y = Math.max(0, st.y + st.vy * dt);
      if (st.y === 0) st.vy = Math.max(0, st.vy);
      st.next -= dt;
      if (st.next <= 0) {
        st.obs.push({ x: W + 20, e: OBST[Math.floor(Math.random() * OBST.length)] });
        st.next = 0.8 + Math.random() * 1.1 - Math.min(0.35, st.dist / 4000);
      }
      for (const o of st.obs) o.x -= st.speed * dt;
      st.obs = st.obs.filter((o) => o.x > -40);
      const px = 70;
      const py = GROUND - st.y;
      if (st.obs.some((o) => Math.abs(o.x - px) < 26 && py > GROUND - 26)) {
        st.over = true;
        const score = Math.floor(st.dist);
        status.textContent = `Accident ! ${score} m — ${isTouch() ? 'touche' : 'Espace'} pour rejouer`;
        draw();
        if (score > 0) api.action('score', { score });
        return;
      }
      status.textContent = `🛵 ${Math.floor(st.dist)} m`;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function draw() {
      ctx.fillStyle = '#ffe8a3';
      ctx.fillRect(0, 0, W, H);
      // immeubles qui défilent
      ctx.fillStyle = '#f4c27a';
      const off = st ? st.bg : 0;
      for (let i = -1; i < 7; i++) {
        const x = i * 90 - off * 0.5 % 90;
        ctx.fillRect(x, GROUND - 90 - ((i * 37) % 50), 70, 200);
      }
      ctx.fillStyle = '#4a4e5a';
      ctx.fillRect(0, GROUND + 14, W, H - GROUND);
      ctx.fillStyle = '#f2e8cf';
      for (let x = -off % 60; x < W; x += 60) ctx.fillRect(x, GROUND + 26, 30, 4);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.font = '34px system-ui';
      if (!st) return;
      for (const o of st.obs) ctx.fillText(o.e, o.x, GROUND + 18);
      ctx.save();
      ctx.translate(70, GROUND + 18 - st.y);
      ctx.scale(-1, 1); // le scooter regarde vers la droite
      ctx.font = '44px system-ui';
      ctx.fillText('🛵', 0, 0);
      ctx.restore();
    }
    draw();
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    return {
      onKey(e) { if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); jump(); } },
      onState(s) { board.innerHTML = scoreList(s.scores, { unit: ' m' }); },
      destroy() { cancelAnimationFrame(raf); },
    };
  },
};
