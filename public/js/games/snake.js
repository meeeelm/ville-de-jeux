import { esc } from '../util.js';
import { stage, box, ball, cyl, THREE } from './kit3d.js';

const N = 20;      // cases
const SIZE = 22;   // px par case

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="snake-layout">
        <div class="game-box">
          <div class="status" id="sn-status"></div>
          <div id="sn-3d"></div>
          <div class="muted desktop-only">Flèches / ZQSD pour diriger</div>
          <div class="dpad touch-only">
            <button class="btn" data-d="up">▲</button><button class="btn" data-d="left">◀</button>
            <button class="btn" data-d="down">▼</button><button class="btn" data-d="right">▶</button>
          </div>
        </div>
        <div><h3>🏆 Meilleurs scores de la session</h3><ol class="scores" id="sn-scores"></ol></div>
      </div>`;
    const g = stage(root.querySelector('#sn-3d'), { w: 440, h: 440, bg: '#0f1424', cam: [0, 13, 7.5], look: [0, -0.5, 0.8] });
    const cv = g.canvas;
    const C = 0.5; // taille d'une case
    const at = (x, y) => [(x - N / 2 + 0.5) * C, (y - N / 2 + 0.5) * C];
    for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) {
      const t = box(C, 0.1, C, (x + y) % 2 ? '#1c2541' : '#161d33');
      const [px, pz] = at(x, y);
      t.position.set(px, -0.05, pz);
      g.scene.add(t);
    }
    const wall = (w, d, x, z) => { const m = box(w, 0.5, d, '#3a506b'); m.position.set(x, 0.15, z); g.scene.add(m); };
    const E = (N * C) / 2 + 0.15;
    wall(N * C + 0.6, 0.3, 0, -E); wall(N * C + 0.6, 0.3, 0, E); wall(0.3, N * C, -E, 0); wall(0.3, N * C, E, 0);
    const appleM = ball(0.22, '#e63946');
    const leaf = cyl(0.02, 0.02, 0.15, '#2d6a4f');
    leaf.position.y = 0.25;
    appleM.add(leaf);
    appleM.visible = false;
    g.scene.add(appleM);
    const segs = [];
    const segMat = new THREE.MeshStandardMaterial({ color: api.me.color, roughness: 0.4 });
    const eyes = new THREE.Group();
    for (const s of [-1, 1]) { const e = ball(0.06, '#fff'); e.position.set(s * 0.1, 0.18, 0); eyes.add(e); }
    g.onFrame((dt, t) => { appleM.rotation.y += dt * 2; appleM.position.y = 0.25 + Math.sin(t * 4) * 0.06; });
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
      if (!snake) return;
      const [ax, az] = at(apple.x, apple.y);
      appleM.position.x = ax; appleM.position.z = az; appleM.visible = true;
      while (segs.length < snake.length) { const m = new THREE.Mesh(new THREE.BoxGeometry(C * 0.9, 0.4, C * 0.9), segMat); m.castShadow = true; g.scene.add(m); segs.push(m); }
      segs.forEach((m, i) => {
        m.visible = i < snake.length;
        if (!m.visible) return;
        const [px, pz] = at(snake[i].x, snake[i].y);
        m.position.set(px, 0.2, pz);
        const k = i === 0 ? 1 : 0.85 - Math.min(0.25, i * 0.01);
        m.scale.set(k, i === 0 ? 1.15 : 1, k);
      });
      segs[0].add(eyes);
      eyes.rotation.y = Math.atan2(-dir.x, -dir.y);
      eyes.position.set(dir.x * 0.12, 0, dir.y * 0.12);
    }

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
      destroy() { clearInterval(timer); g.destroy(); },
    };
  },
};
