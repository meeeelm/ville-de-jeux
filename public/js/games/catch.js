// La Fabbrica : Pizzaiolo — attrape les ingrédients, évite l'ananas
import { soloShell, scoreList, isTouch } from '../util.js';

const W = 360;
const H = 480;
const GOOD = ['🍅', '🧀', '🍄', '🫒', '🌿', '🧅'];

export default {
  create(root, api) {
    const board = soloShell(root, `
      <div class="status" id="ct-status"></div>
      <canvas id="ct-canvas" class="game-canvas" width="${W}" height="${H}"></canvas>
      <div class="muted">${isTouch() ? 'Glisse le doigt pour bouger la pizza' : 'Souris ou flèches ← → pour bouger la pizza'}</div>`);
    const cv = root.querySelector('#ct-canvas');
    const ctx = cv.getContext('2d');
    const status = root.querySelector('#ct-status');
    let st = null;
    let raf = 0;
    const keys = new Set();
    status.textContent = isTouch() ? 'Touche le jeu pour commencer' : 'Clique ou appuie sur Espace pour commencer';

    function start() {
      st = { x: W / 2, items: [], score: 0, lives: 3, spawn: 0, speed: 140, t: 0, last: performance.now(), over: false };
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    }
    function end() {
      st.over = true;
      status.textContent = `Fin ! ${st.score} ingrédients — ${isTouch() ? 'touche' : 'Espace'} pour rejouer`;
      api.action('score', { score: st.score });
    }
    function loop(now) {
      const dt = Math.min(0.05, (now - st.last) / 1000);
      st.last = now;
      st.t += dt;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) st.x -= 380 * dt;
      if (keys.has('ArrowRight') || keys.has('KeyD')) st.x += 380 * dt;
      st.x = Math.max(40, Math.min(W - 40, st.x));
      st.speed = 140 + st.t * 6;
      st.spawn -= dt;
      if (st.spawn <= 0) {
        st.spawn = Math.max(0.35, 0.9 - st.t * 0.012);
        const bad = Math.random() < 0.18 + Math.min(0.12, st.t * 0.002);
        st.items.push({ x: 25 + Math.random() * (W - 50), y: -20, e: bad ? '🍍' : GOOD[Math.floor(Math.random() * GOOD.length)], bad, v: st.speed * (0.8 + Math.random() * 0.5) });
      }
      for (const it of st.items) {
        it.y += it.v * dt;
        if (!it.done && it.y > H - 70 && it.y < H - 30 && Math.abs(it.x - st.x) < 48) {
          it.done = true;
          if (it.bad) st.lives--; else st.score++;
        }
      }
      st.items = st.items.filter((it) => !it.done && it.y < H + 30);
      draw();
      if (st.lives <= 0) return end();
      status.textContent = `🍕 ${st.score}   ${'❤️'.repeat(st.lives)}`;
      raf = requestAnimationFrame(loop);
    }
    function draw() {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#2b1d14');
      g.addColorStop(1, '#5a3a22');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '30px system-ui';
      if (!st) return;
      for (const it of st.items) ctx.fillText(it.e, it.x, it.y);
      ctx.font = '64px system-ui';
      ctx.fillText('🍕', st.x, H - 45);
    }
    draw();

    const tap = () => { if (!st || st.over) start(); };
    cv.addEventListener('pointerdown', (e) => { tap(); move(e); });
    const move = (e) => {
      if (!st) return;
      const r = cv.getBoundingClientRect();
      st.x = ((e.clientX - r.left) / r.width) * W;
    };
    cv.addEventListener('pointermove', move);
    cv.style.touchAction = 'none';

    return {
      onKey(e) {
        if (e.code === 'Space') { e.preventDefault(); tap(); }
        if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { e.preventDefault(); keys.add(e.code); }
      },
      onKeyUp(e) { keys.delete(e.code); },
      onState(s) { board.innerHTML = scoreList(s.scores); },
      destroy() { cancelAnimationFrame(raf); },
    };
  },
};
