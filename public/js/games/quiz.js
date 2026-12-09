// École : quiz multijoueur 3D (culture générale + calcul mental)
import { esc, chip, countdown } from '../util.js';
import { stage, box, label, sol, THREE } from './kit3d.js';

const COLORS = ['#e63946', '#1d4ed8', '#f59e0b', '#16a34a'];

export default {
  create(root, api) {
    root.innerHTML = `
      <div class="game-box wide">
        <div class="round-head"><span id="qz-index"></span><span id="qz-timer" class="timer"></span></div>
        <div id="qz-3d"></div>
        <div class="status" id="qz-status"></div>
        <button class="btn primary" id="qz-start">▶️ Lancer le quiz (10 questions)</button>
        <ol class="scores" id="qz-scores"></ol>
      </div>`;
    const $ = (s) => root.querySelector(s);
    const g = stage($('#qz-3d'), { w: 620, h: 400, bg: '#f5e6c8', cam: [0, 3.4, 8.2], look: [0, 2.2, 0] });
    g.scene.add(sol(30, 30, '#c8a27a'));
    const wall = box(16, 8, 0.3, '#f1dca7');
    wall.position.set(0, 4, -2.2);
    const frame = box(8.4, 3.4, 0.2, '#6b4226');
    frame.position.set(0, 4.3, -2);
    const boardM = label(8, 3, { bg: '#1f3b2c', color: '#f8f9fa', font: '600', px: 70 });
    boardM.position.set(0, 4.3, -1.88);
    g.scene.add(wall, frame, boardM);
    // 4 pupitres de réponse
    const desks = COLORS.map((c, i) => {
      const grp = new THREE.Group();
      const d = box(1.9, 1.1, 1, c, { roughness: 0.4 });
      d.position.y = 0.55;
      const txt = label(1.8, 0.95, { color: '#fff', font: '700', px: 90 });
      txt.position.set(0, 0.6, 0.51);
      grp.add(d, txt);
      grp.position.set((i - 1.5) * 2.15, 0, 0.6);
      grp.userData.pick = i;
      grp.userData.txt = txt;
      grp.userData.body = d;
      g.scene.add(grp);
      return grp;
    });
    let stopTimer = () => {};
    let myPick = null;
    let lastKey = '';
    let phase = 'idle';
    let reveal = null;
    let picked = null;
    $('#qz-start').onclick = () => api.action('start');
    const choose = (i) => {
      if (phase !== 'play' || myPick !== null || !desks[i].visible) return;
      myPick = i;
      picked = i;
      api.action('answer', { value: i });
    };
    g.onPick(() => desks, (o) => { if (o) choose(o.userData.pick); });
    g.onFrame((dt, t) => desks.forEach((d, i) => {
      const good = phase === 'reveal' && reveal === i;
      const bad = phase === 'reveal' && picked === i && reveal !== i;
      const y = good ? 0.4 + Math.sin(t * 5) * 0.1 : picked === i ? 0.2 : 0;
      d.position.y += (y - d.position.y) * Math.min(1, dt * 10);
      d.userData.body.material.color.set(good ? '#22c55e' : bad ? '#555' : phase === 'reveal' ? '#9ca3af' : COLORS[i]);
    }));

    return {
      onKey(e) {
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(e.code);
        if (n >= 0) choose(n);
      },
      onState(s) {
        const key = `${s.phase}-${s.index}`;
        if (key !== lastKey) { myPick = null; stopTimer(); stopTimer = () => {}; }
        phase = s.phase;
        $('#qz-start').classList.toggle('hidden', s.phase === 'play' || s.phase === 'reveal');
        $('#qz-index').textContent = s.phase === 'play' || s.phase === 'reveal' ? `Question ${s.index} / ${s.total}` : '';
        if (s.phase === 'play' && key !== lastKey) stopTimer = countdown($('#qz-timer'), s.remaining);
        if (s.phase !== 'play') $('#qz-timer').textContent = '';
        lastKey = key;

        if (s.phase === 'idle' || s.phase === 'end') {
          const w = s.scores[0];
          boardM.set(s.phase === 'idle' ? 'Bienvenue en classe !' : w ? `🏆 ${w.name}\npremier de la classe !` : 'Fin du quiz');
          desks.forEach((d) => (d.visible = false));
          picked = null;
          $('#qz-status').textContent = s.phase === 'idle'
            ? 'Tout le monde dans le bâtiment joue en même temps. Réponds juste et vite en touchant un pupitre !'
            : 'Relance une partie quand vous voulez.';
        } else {
          boardM.set(s.round.q);
          const mine = s.answers.find((a) => a.id === api.me.id);
          picked = s.phase === 'reveal' ? (mine?.v ?? null) : myPick;
          reveal = s.reveal?.answer ?? null;
          desks.forEach((d, i) => {
            d.visible = i < s.round.choices.length;
            if (d.visible) d.userData.txt.set(`${i + 1}. ${s.round.choices[i]}`);
          });
          if (s.phase === 'play') $('#qz-status').textContent = `${s.answered.length} / ${s.scores.length} ont répondu`;
          else {
            const who = (i) => s.answers.filter((a) => a.v === i).map((a) => esc(a.name)).join(', ');
            const goodWho = who(reveal);
            $('#qz-status').innerHTML = (mine ? (mine.gain ? `✅ Bonne réponse ! +${mine.gain} points` : '❌ Raté !') : '⏰ Pas de réponse…')
              + (goodWho ? `<br><small>Bonne réponse : ${goodWho}</small>` : '');
          }
        }
        $('#qz-scores').innerHTML = s.scores.map((p) => `<li>${chip(p)}<b>${p.score} pts</b></li>`).join('');
      },
      destroy() { stopTimer(); g.destroy(); },
    };
  },
};
