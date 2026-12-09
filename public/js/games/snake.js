import { esc } from '../util.js';

const N = 20;      // cases
const SIZE = 22;   // px par case

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="snake-layout">
        <div class="game-box">
          <div class="status" id="sn-status"></div>
          <canvas id="snake-canvas" width="${N * SIZE}" height="${N * SIZE}"></canvas>
          <div class="muted desktop-only">Flèches / ZQSD pour diriger</div>
          <div class="dpad touch-only">
            <button class="btn" data-d="up">▲</button><button class="btn" data-d="left">◀</button>
            <button class="btn" data-d="down">▼</button><button class="btn" data-d="right">▶</button>
          </div>
        </div>
        <div><h3>🏆 Meilleurs scores de la session</h3><ol class="scores" id="sn-scores"></ol></div>
      </div>`;
    const cv = root.querySelector('#snake-canvas');
    const ctx = cv.getContext('2d');
    const statusEl = root.querySelector('#sn-status');
    const touch = () => document.body.classList.contains('touch');
    const startMsg = () => (touch() ? 'Touche le jeu pour commencer' : 'Appuie sur Espace pour commencer');
    statusEl.textContent = startMsg();

    let snake, dir, nextDirs, apple, score, running = false, timer = null;

    function placeApple() {
      do apple = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) };
      while (snake.some((s) => s.x === apple.x && s.y === apple.y));
    }

    function start() {
      snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
      dir = { x: 1, y: 0 };
      nextDirs = [];
      score = 0;
      placeApple();
      running = true;
      statusEl.textContent = 'Score : 0';
      clearInterval(timer);
      timer = setInterval(tick, 110);
    }

    function tick() {
      const nd = nextDirs.shift();
      if (nd) dir = nd;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      const dead = head.x < 0 || head.y < 0 || head.x >= N || head.y >= N
        || snake.slice(0, -1).some((s) => s.x === head.x && s.y === head.y);
      if (dead) {
        running = false;
        clearInterval(timer);
        statusEl.textContent = `Perdu ! Score : ${score} — ${touch() ? 'touche pour rejouer' : 'Espace pour rejouer'}`;
        api.action('score', { score });
        draw();
        return;
      }
      snake.unshift(head);
      if (head.x === apple.x && head.y === apple.y) {
        score++;
        statusEl.textContent = `Score : ${score}`;
        placeApple();
      } else snake.pop();
      draw();
    }

    function draw() {
      ctx.fillStyle = '#0f1424';
      ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = '#161d33';
      for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) ctx.fillRect(x * SIZE, y * SIZE, SIZE, SIZE);
      if (!snake) return;
      ctx.font = `${SIZE - 4}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍎', apple.x * SIZE + SIZE / 2, apple.y * SIZE + SIZE / 2 + 1);
      snake.forEach((s, i) => {
        ctx.fillStyle = api.me.color;
        ctx.globalAlpha = i === 0 ? 1 : 0.75;
        ctx.beginPath();
        ctx.roundRect(s.x * SIZE + 1, s.y * SIZE + 1, SIZE - 2, SIZE - 2, 6);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
    }
    draw();

    const DIRS = {
      ArrowUp: { x: 0, y: -1 }, KeyW: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }, KeyS: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, KeyA: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 }, KeyD: { x: 1, y: 0 },
    };

    function steer(d) {
      if (!running) return;
      const last = nextDirs[nextDirs.length - 1] || dir;
      if (d.x === -last.x && d.y === -last.y) return; // pas de demi-tour
      if (d.x === last.x && d.y === last.y) return;
      if (nextDirs.length < 3) nextDirs.push(d);
    }

    // tactile : boutons fléchés + glisser le doigt sur le jeu
    const PAD = { up: DIRS.ArrowUp, down: DIRS.ArrowDown, left: DIRS.ArrowLeft, right: DIRS.ArrowRight };
    root.querySelectorAll('.dpad [data-d]').forEach((b) => b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!running) start();
      else steer(PAD[b.dataset.d]);
    }));
    let swipe = null;
    cv.addEventListener('pointerdown', (e) => {
      swipe = { x: e.clientX, y: e.clientY };
      if (!running) { start(); swipe = null; }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!swipe) return;
      const dx = e.clientX - swipe.x;
      const dy = e.clientY - swipe.y;
      if (Math.hypot(dx, dy) < 24) return;
      steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? PAD.right : PAD.left) : (dy > 0 ? PAD.down : PAD.up));
      swipe = { x: e.clientX, y: e.clientY };
    });
    cv.addEventListener('pointerup', () => { swipe = null; });

    return {
      onKey(e) {
        if (e.code === 'Space') {
          e.preventDefault();
          if (!running) start();
          return;
        }
        const d = DIRS[e.code];
        if (!d) return;
        e.preventDefault();
        steer(d);
      },
      onState(s) {
        root.querySelector('#sn-scores').innerHTML = s.scores.length
          ? s.scores.map((r) => `<li><span class="dot" style="background:${r.color}"></span>${esc(r.name)}<b>${r.score}</b></li>`).join('')
          : '<li class="muted">Aucun score pour l\'instant</li>';
      },
      destroy() { clearInterval(timer); },
    };
  },
};
