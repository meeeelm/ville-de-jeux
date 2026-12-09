// Fenêtres de la mosquée : prière animée, ablutions illustrées, bibliothèque, Coran.
import { esc } from '../util.js';
import { PRAYER_STEPS, PRAYER_TIMES, WUDU_STEPS, WUDU_FARD, DUAS, HADITHS, TASBIH, SURAHS, AUDIO } from './content.js';

const $ = (s, root = document) => root.querySelector(s);
const modal = $('#modal');
const body = $('#modal-body');
let cleanup = null;
let keyHandler = null;

export const isModalOpen = () => !modal.classList.contains('hidden');

function open(title, render) {
  close();
  $('#modal-title').innerHTML = title;
  modal.classList.remove('hidden');
  body.scrollTop = 0;
  const r = render(body) || {};
  cleanup = r.cleanup || null;
  keyHandler = r.onKey || null;
}

export function close() {
  cleanup?.();
  cleanup = null;
  keyHandler = null;
  modal.classList.add('hidden');
  body.innerHTML = '';
}
$('#modal-close').onclick = close;
modal.addEventListener('pointerdown', (e) => { if (e.target === modal) close(); });

export function onModalKey(e) {
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  keyHandler?.(e);
}

// Bloc arabe + phonétique + traduction
function textBlock(t) {
  if (!t.ar && !t.ph && !t.fr) return '';
  return `<div class="ar-block">
    ${t.ar ? `<p class="ar" dir="rtl" lang="ar">${esc(t.ar)}</p>` : ''}
    ${t.ph ? `<p class="ph">${esc(t.ph)}</p>` : ''}
    ${t.fr ? `<p class="fr">« ${esc(t.fr)} »</p>` : ''}
    ${t.src || t.source ? `<p class="src">📚 ${esc(t.src || t.source)}</p>` : ''}
  </div>`;
}

function tabs(root, list, onPick) {
  const bar = document.createElement('div');
  bar.className = 'm-tabs';
  bar.innerHTML = list.map((t, i) => `<button class="btn small ${i ? '' : 'active'}" data-i="${i}">${t}</button>`).join('');
  root.prepend(bar);
  bar.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    bar.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
    onPick(+b.dataset.i);
  };
}

/* ================================================================== */
/*  Audio (Coran) : continue de jouer quand on ferme la fenêtre         */
/* ================================================================== */
const audio = new Audio();
audio.preload = 'none';
const player = { surah: null, lang: 'ar', chain: true };
const mini = $('#quran-mini');

function playSurah(n, lang = player.lang) {
  player.surah = SURAHS[n - 1];
  player.lang = lang;
  audio.src = lang === 'ar' ? AUDIO.arabic(n) : AUDIO.french(n);
  audio.play().catch(() => {});
  updateMini();
  document.dispatchEvent(new CustomEvent('quran:change'));
}
audio.addEventListener('ended', () => {
  if (player.chain && player.surah && player.surah.n < 114) playSurah(player.surah.n + 1);
  else updateMini();
});
audio.addEventListener('play', updateMini);
audio.addEventListener('pause', updateMini);

function updateMini() {
  if (!player.surah || !audio.src) { mini.classList.add('hidden'); return; }
  mini.classList.remove('hidden');
  mini.querySelector('.mini-title').textContent = `${player.surah.n}. ${player.surah.name} ${player.lang === 'ar' ? '(arabe)' : '(français)'}`;
  mini.querySelector('.mini-play').textContent = audio.paused ? '▶️' : '⏸️';
}
mini.querySelector('.mini-play').onclick = () => (audio.paused ? audio.play().catch(() => {}) : audio.pause());
mini.querySelector('.mini-stop').onclick = () => stopAudio();

export function stopAudio() {
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  player.surah = null;
  updateMini();
}

/* ================================================================== */
/*  La prière : personnage animé                                        */
/* ================================================================== */
// Coordonnées des articulations (vue de profil, tourné vers la qibla à droite)
const POSES = {
  stand: { head: [110, 38], neck: [110, 57], hip: [110, 112], knee: [111, 146], ankle: [110, 177], toe: [127, 180], elbow: [111, 86], hand: [112, 113], eye: 1 },
  takbir: { head: [110, 38], neck: [110, 57], hip: [110, 112], knee: [111, 146], ankle: [110, 177], toe: [127, 180], elbow: [124, 80], hand: [128, 50], eye: 1 },
  ruku: { head: [178, 114], neck: [162, 111], hip: [104, 111], knee: [107, 146], ankle: [105, 177], toe: [122, 180], elbow: [140, 127], hand: [117, 144], eye: 1 },
  sujud: { head: [167, 168], neck: [150, 163], hip: [92, 138], knee: [113, 177], ankle: [74, 174], toe: [63, 180], elbow: [139, 165], hand: [158, 180], eye: 1 },
  sit: { head: [103, 84], neck: [102, 103], hip: [98, 160], knee: [140, 177], ankle: [98, 180], toe: [86, 176], elbow: [110, 132], hand: [133, 160], eye: 1 },
  tashahhud: { head: [103, 84], neck: [102, 103], hip: [98, 160], knee: [140, 177], ankle: [98, 180], toe: [86, 176], elbow: [112, 132], hand: [135, 157], eye: 1, index: 1 },
  taslim: { head: [103, 84], neck: [102, 103], hip: [98, 160], knee: [140, 177], ankle: [98, 180], toe: [86, 176], elbow: [110, 132], hand: [133, 160], eye: 0, index: 0 },
};
const JOINTS = ['head', 'neck', 'hip', 'knee', 'ankle', 'toe', 'elbow', 'hand'];

function prayerFigure(svg) {
  let cur = structuredClone(POSES.stand);
  let from = cur;
  let to = cur;
  let t0 = 0;
  let raf = 0;
  let wiggle = 0;
  const ln = (a, b, w, c) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
  function draw(time) {
    const u = Math.min(1, (time - t0) / 700);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    for (const j of JOINTS) cur[j] = [from[j][0] + (to[j][0] - from[j][0]) * e, from[j][1] + (to[j][1] - from[j][1]) * e];
    cur.eye = from.eye + (to.eye - from.eye) * e;
    const P = cur;
    const body = '#2a9d8f';
    let html = `
      <rect x="40" y="181" width="170" height="8" rx="3" fill="#8c1c2b"/>
      <text x="228" y="30" font-size="12" text-anchor="end" fill="#a6abc8">Qibla ➜</text>
      ${ln(P.hip, P.knee, 15, body)}${ln(P.knee, P.ankle, 13, body)}${ln(P.ankle, P.toe, 9, '#e9d5b5')}
      ${ln(P.neck, P.hip, 20, body)}
      ${ln(P.neck, P.elbow, 10, body)}${ln(P.elbow, P.hand, 9, body)}
      <circle cx="${P.hand[0]}" cy="${P.hand[1]}" r="5.5" fill="#e9d5b5"/>
      <circle cx="${P.head[0]}" cy="${P.head[1]}" r="14" fill="#e9d5b5"/>
      <path d="M${P.head[0] - 14} ${P.head[1] - 2} a14 14 0 0 1 28 0 z" fill="#f8f9fa"/>`;
    // l'œil suit la direction du regard (à droite = vers la qibla ; tourné = salut final)
    const ex = P.head[0] + 3 + 4 * P.eye;
    html += `<circle cx="${ex}" cy="${P.head[1] + 2}" r="2" fill="#1b1f33"/>`;
    if (to.index && u >= 1) {
      wiggle += 0.08;
      const dx = Math.sin(wiggle * 3) * 2;
      html += ln(P.hand, [P.hand[0] + 11 + dx, P.hand[1] - 4], 3.5, '#e9d5b5');
    }
    svg.innerHTML = html;
    raf = requestAnimationFrame(draw);
  }
  raf = requestAnimationFrame(draw);
  return {
    set(pose) {
      from = structuredClone(cur);
      to = POSES[pose];
      t0 = performance.now();
    },
    stop() { cancelAnimationFrame(raf); },
  };
}

function openPrayer() {
  open('🕋 Apprendre la prière <span class="muted">· école malikite</span>', (root) => {
    root.innerHTML = `<div id="m-content"></div>`;
    const content = $('#m-content', root);
    let fig = null;
    let auto = null;
    let i = 0;

    function stepsView() {
      content.innerHTML = `
        <div class="prayer">
          <div class="prayer-anim"><svg viewBox="0 0 240 200" id="pr-svg"></svg>
            <div class="step-dots">${PRAYER_STEPS.map((_, k) => `<span data-k="${k}"></span>`).join('')}</div>
          </div>
          <div class="prayer-text">
            <div class="muted" id="pr-count"></div>
            <h3 id="pr-title"></h3>
            <p id="pr-text"></p>
            <div id="pr-ar"></div>
            <p class="note" id="pr-note"></p>
            <div class="row wrap">
              <button class="btn" id="pr-prev">◀ Précédent</button>
              <button class="btn primary" id="pr-next">Suivant ▶</button>
              <button class="btn" id="pr-auto">⏯️ Lecture auto</button>
            </div>
          </div>
        </div>`;
      fig?.stop();
      fig = prayerFigure($('#pr-svg', content));
      $('#pr-prev', content).onclick = () => go(i - 1);
      $('#pr-next', content).onclick = () => go(i + 1);
      $('#pr-auto', content).onclick = () => {
        if (auto) { clearInterval(auto); auto = null; }
        else auto = setInterval(() => go(i + 1 < PRAYER_STEPS.length ? i + 1 : 0), 7000);
        $('#pr-auto', content).classList.toggle('primary', !!auto);
      };
      $('.step-dots', content).onclick = (e) => { if (e.target.dataset.k) go(+e.target.dataset.k); };
      go(i);
    }
    function go(k) {
      i = Math.max(0, Math.min(PRAYER_STEPS.length - 1, k));
      const s = PRAYER_STEPS[i];
      fig.set(s.pose);
      $('#pr-count', content).textContent = `Étape ${i + 1} / ${PRAYER_STEPS.length}`;
      $('#pr-title', content).textContent = s.title;
      $('#pr-text', content).textContent = s.text;
      $('#pr-ar', content).innerHTML = textBlock(s) + (s.audio ? `<button class="btn small" id="pr-listen">🔊 Écouter la Fâtiha (${AUDIO.reciter})</button>` : '');
      $('#pr-listen', content)?.addEventListener('click', () => playSurah(s.audio, 'ar'));
      $('#pr-note', content).textContent = s.note ? `ℹ️ ${s.note}` : '';
      content.querySelectorAll('.step-dots span').forEach((d, k2) => d.classList.toggle('on', k2 === i));
      const card = $('.prayer-text', content);
      card.classList.remove('pop');
      void card.offsetWidth;
      card.classList.add('pop');
    }
    function timesView() {
      fig?.stop();
      content.innerHTML = `
        <table class="m-table">
          <tr><th>Prière</th><th>Moment</th><th>Rak'as</th><th>Récitation</th></tr>
          ${PRAYER_TIMES.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(p.when)}</td><td class="center">${p.rakas}</td><td>${esc(p.loud)}</td></tr>`).join('')}
        </table>
        <p class="note">ℹ️ Dans les 3ᵉ et 4ᵉ rak'as, on récite seulement la Fâtiha. On s'assoit pour le tashahhud après la 2ᵉ rak'a, et à la fin de la prière.</p>
        <p class="note">ℹ️ Au Subh, l'école malikite recommande l'invocation du qunût, à voix basse, avant l'inclinaison de la 2ᵉ rak'a.</p>`;
    }
    root.insertAdjacentHTML('beforeend', `<p class="disclaimer">Résumé simplifié pour apprendre. Pour les détails et en cas de doute, rapproche-toi d'un imam ou d'une personne de confiance.</p>`);
    tabs(root, ['🧎 Étapes de la prière', "🕐 Les 5 prières et leurs rak'as"], (k) => (k ? timesView() : stepsView()));
    stepsView();
    return {
      cleanup: () => { fig?.stop(); clearInterval(auto); },
      onKey: (e) => {
        if (e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowLeft') go(i - 1);
      },
    };
  });
}

/* ================================================================== */
/*  Les ablutions : illustrations                                       */
/* ================================================================== */
const SKIN = '#e9d5b5';
const HL = '#38bdf8';
function wuduIllustration(icon) {
  const drops = `<g class="drops">${[0, 1, 2].map((k) => `<circle class="drop d${k}" cx="${78 + k * 6}" cy="58" r="4" fill="${HL}"/>`).join('')}</g>`;
  const tap = `<path d="M40 30 h40 v14 h-6 v8 h-12 v-8 h-22 z" fill="#94a3b8"/><rect x="34" y="22" width="12" height="28" rx="4" fill="#64748b"/>`;
  const face = (extra = '') => `<circle cx="120" cy="112" r="42" fill="${SKIN}"/><circle cx="106" cy="104" r="4" fill="#1b1f33"/><circle cx="134" cy="104" r="4" fill="#1b1f33"/>${extra}`;
  const parts = {
    intention: `<path d="M100 150 C40 110 60 60 100 88 C140 60 160 110 100 150 Z" fill="#ef4444"/><text x="100" y="185" font-size="16" text-anchor="middle" fill="#f1f2f8">Bismillâh</text>`,
    hands: `${tap}${drops}<g fill="${SKIN}"><rect x="58" y="96" width="34" height="56" rx="14"/><rect x="96" y="96" width="34" height="56" rx="14"/></g><path d="M66 100 v18 M75 98 v20 M84 100 v18 M104 100 v18 M113 98 v20 M122 100 v18" stroke="#c9a77c" stroke-width="3"/>`,
    mouth: `${face(`<ellipse cx="120" cy="132" rx="14" ry="8" fill="#b91c1c"/><path d="M106 160 q14 14 30 0" stroke="${HL}" stroke-width="6" fill="none"/>`)}${'<circle class="drop d0" cx="120" cy="150" r="4" fill="' + HL + '"/>'}`,
    nose: `${face(`<path d="M120 104 l-8 22 h16 z" fill="#d4a373" stroke="${HL}" stroke-width="4"/><path d="M112 128 q8 6 16 0" stroke="#7f1d1d" stroke-width="3" fill="none"/>`)}${'<circle class="drop d1" cx="120" cy="140" r="4" fill="' + HL + '"/>'}`,
    face: `${face(`<circle cx="120" cy="112" r="47" fill="none" stroke="${HL}" stroke-width="6" stroke-dasharray="10 7"/><path d="M110 130 q10 8 20 0" stroke="#7f1d1d" stroke-width="3" fill="none"/>`)}`,
    arms: `${tap}${drops}<path d="M60 90 L150 160" stroke="${SKIN}" stroke-width="26" stroke-linecap="round"/><circle cx="150" cy="160" r="15" fill="${SKIN}"/><path d="M60 90 L150 160" stroke="${HL}" stroke-width="5" stroke-dasharray="8 8"/><text x="160" y="190" font-size="13" fill="#f1f2f8">coude</text>`,
    head: `<circle cx="120" cy="130" r="45" fill="${SKIN}"/><path d="M78 118 a42 42 0 0 1 84 0" fill="#3f2a1c"/><path d="M85 85 q35 -35 70 0" stroke="${HL}" stroke-width="5" fill="none" marker-end="url(#arr)"/><path d="M155 72 q-35 -30 -70 0" stroke="${HL}" stroke-width="3" fill="none" stroke-dasharray="6 5"/>`,
    ears: `${face()}<ellipse cx="76" cy="112" rx="9" ry="16" fill="${SKIN}" stroke="${HL}" stroke-width="5"/><ellipse cx="164" cy="112" rx="9" ry="16" fill="${SKIN}" stroke="${HL}" stroke-width="5"/>`,
    feet: `${tap}${drops}<path d="M70 110 q-6 40 20 50 h60 q16 0 14 -14 q-2 -10 -30 -14 l-30 -22 z" fill="${SKIN}"/><path d="M92 112 v8" stroke="${HL}" stroke-width="5"/><circle cx="96" cy="152" r="0"/><text x="120" y="188" font-size="13" text-anchor="middle" fill="#f1f2f8">jusqu'aux chevilles</text>`,
    dua: `<rect x="96" y="70" width="18" height="70" rx="9" fill="${SKIN}"/><rect x="80" y="110" width="50" height="60" rx="20" fill="${SKIN}"/><text x="105" y="58" font-size="26" text-anchor="middle">☝️</text>`,
  };
  return `<svg viewBox="0 0 200 200" class="wudu-svg"><defs><marker id="arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="${HL}"/></marker></defs><circle cx="100" cy="105" r="92" fill="#1e3a5f"/>${parts[icon] || ''}</svg>`;
}

function openWudu() {
  open('💧 Les ablutions (wudû’) <span class="muted">· école malikite</span>', (root) => {
    root.innerHTML = `<div id="m-content"></div><p class="disclaimer">Résumé simplifié. En cas de doute, demande à un imam ou à une personne de confiance.</p>`;
    const content = $('#m-content', root);
    let i = 0;
    function stepsView() {
      content.innerHTML = `
        <div class="wudu">
          <div class="wudu-card" id="wd-card"></div>
          <div class="step-dots">${WUDU_STEPS.map((_, k) => `<span data-k="${k}"></span>`).join('')}</div>
          <div class="row wrap center-row">
            <button class="btn" id="wd-prev">◀ Précédent</button>
            <button class="btn primary" id="wd-next">Suivant ▶</button>
          </div>
        </div>`;
      $('#wd-prev', content).onclick = () => go(i - 1);
      $('#wd-next', content).onclick = () => go(i + 1);
      $('.step-dots', content).onclick = (e) => { if (e.target.dataset.k) go(+e.target.dataset.k); };
      go(i);
    }
    function go(k) {
      i = Math.max(0, Math.min(WUDU_STEPS.length - 1, k));
      const s = WUDU_STEPS[i];
      const card = $('#wd-card', content);
      card.innerHTML = `
        ${wuduIllustration(s.icon)}
        <div>
          <div class="muted">Étape ${i + 1} / ${WUDU_STEPS.length} ${s.times ? `<span class="badge">${s.times}</span>` : ''} ${s.fard ? '<span class="badge fard">Obligatoire</span>' : '<span class="badge">Sunna</span>'}</div>
          <h3>${esc(s.title)}</h3>
          <p>${esc(s.text)}</p>
          ${textBlock(s)}
        </div>`;
      card.classList.remove('pop');
      void card.offsetWidth;
      card.classList.add('pop');
      content.querySelectorAll('.step-dots span').forEach((d, k2) => d.classList.toggle('on', k2 === i));
    }
    function fardView() {
      content.innerHTML = `<h3>Les 7 obligations des ablutions (école malikite)</h3>
        <ol class="m-list">${WUDU_FARD.map((f) => `<li>${esc(f)}</li>`).join('')}</ol>
        <p class="note">ℹ️ Les autres gestes (mains, bouche, nez, oreilles, répéter 3 fois…) sont sunna : fortement recommandés.</p>`;
    }
    tabs(root, ['💧 Étape par étape', '✅ Les obligations'], (k) => (k ? fardView() : stepsView()));
    stepsView();
    return {
      onKey: (e) => {
        if (e.key === 'ArrowRight') go(i + 1);
        if (e.key === 'ArrowLeft') go(i - 1);
      },
    };
  });
}

/* ================================================================== */
/*  Bibliothèque : douas, hadiths, tasbih                               */
/* ================================================================== */
function openLibrary() {
  open('📚 La bibliothèque', (root) => {
    root.innerHTML = `<div id="m-content"></div>`;
    const content = $('#m-content', root);
    let tasbih = null;

    function duasView() {
      const cats = [...new Set(DUAS.map((d) => d.cat))];
      content.innerHTML = `
        <div class="lib">
          <div class="lib-list">${cats.map((c) => `<h4>${esc(c)}</h4>${DUAS.map((d, k) => (d.cat === c ? `<button class="lib-item" data-k="${k}">${esc(d.title)}</button>` : '')).join('')}`).join('')}</div>
          <div class="lib-detail" id="lib-detail"></div>
        </div>`;
      const show = (k) => {
        const d = DUAS[k];
        content.querySelectorAll('.lib-item').forEach((b) => b.classList.toggle('active', +b.dataset.k === k));
        const det = $('#lib-detail', content);
        det.innerHTML = `<div class="muted">${esc(d.cat)}</div><h3>${esc(d.title)}</h3>${textBlock(d)}`;
        det.classList.remove('pop');
        void det.offsetWidth;
        det.classList.add('pop');
        if (window.innerWidth < 700) det.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
      $('.lib-list', content).onclick = (e) => { const b = e.target.closest('.lib-item'); if (b) show(+b.dataset.k); };
      show(0);
    }
    function hadithsView() {
      content.innerHTML = `<div class="hadiths">${HADITHS.map((h) => `
        <article class="hadith"><div class="muted">${esc(h.theme)}</div>
          ${h.ar ? `<p class="ar" dir="rtl" lang="ar">${esc(h.ar)}</p>` : ''}
          <p class="fr">Le Prophète ﷺ a dit : « ${esc(h.fr)} »</p>
          <p class="src">📚 ${esc(h.src)}</p></article>`).join('')}</div>`;
    }
    function tasbihView() {
      let k = 0;
      let n = 0;
      let total = 0;
      content.innerHTML = `
        <div class="tasbih">
          <p class="muted">Le dhikr après la prière. Touche le gros bouton (ou Espace) à chaque fois.</p>
          <div id="tb-text"></div>
          <button class="tasbih-btn" id="tb-btn"><span id="tb-n">0</span><small id="tb-goal"></small></button>
          <div class="row wrap center-row"><span class="muted" id="tb-total"></span><button class="btn small" id="tb-reset">↺ Recommencer</button></div>
        </div>`;
      const render = () => {
        const d = TASBIH[k];
        $('#tb-text', content).innerHTML = textBlock(d);
        $('#tb-n', content).textContent = n;
        $('#tb-goal', content).textContent = `/ ${d.count}`;
        $('#tb-total', content).textContent = `Total : ${total}`;
        $('#tb-btn', content).style.setProperty('--p', `${(n / d.count) * 100}%`);
      };
      const tap = () => {
        n++;
        total++;
        navigator.vibrate?.(10);
        if (n >= TASBIH[k].count) {
          navigator.vibrate?.([40, 30, 40]);
          if (k < TASBIH.length - 1) { k++; n = 0; }
        }
        render();
      };
      $('#tb-btn', content).onclick = tap;
      $('#tb-reset', content).onclick = () => { k = 0; n = 0; total = 0; render(); };
      tasbih = tap;
      render();
    }
    tabs(root, ['🤲 Douas', '📜 Hadiths', '📿 Tasbih'], (k) => {
      tasbih = null;
      [duasView, hadithsView, tasbihView][k]();
    });
    duasView();
    return { onKey: (e) => { if (e.code === 'Space' && tasbih) { e.preventDefault(); tasbih(); } } };
  });
}

/* ================================================================== */
/*  Le Coran : liste des 114 sourates et récitations                    */
/* ================================================================== */
function openQuran() {
  open('📖 Le Saint Coran', (root) => {
    root.innerHTML = `
      <div class="quran">
        <div class="q-player" id="q-player"></div>
        <input id="q-search" placeholder="🔎 Chercher une sourate (nom ou numéro)…" autocomplete="off">
        <div class="q-list" id="q-list"></div>
        <p class="disclaimer">${esc(AUDIO.credit)} — récitation arabe : ${esc(AUDIO.reciter)}. Une connexion internet est nécessaire pour l'écoute.</p>
      </div>`;
    const list = $('#q-list', root);
    const renderList = (q = '') => {
      const s = q.trim().toLowerCase();
      list.innerHTML = SURAHS.filter((x) => !s || String(x.n) === s || x.name.toLowerCase().includes(s) || x.fr.toLowerCase().includes(s))
        .map((x) => `<button class="q-item ${player.surah?.n === x.n ? 'active' : ''}" data-n="${x.n}"><span class="q-n">${x.n}</span><span><b>${esc(x.name)}</b><br><small>${esc(x.fr)} · ${x.verses} versets</small></span></button>`).join('');
    };
    const renderPlayer = () => {
      const p = $('#q-player', root);
      if (!p) return;
      const s = player.surah;
      p.innerHTML = s ? `
        <div><div class="muted">Sourate ${s.n}</div><h3>${esc(s.name)} <span class="muted">— ${esc(s.fr)}</span></h3></div>
        <div class="row wrap">
          <button class="btn ${player.lang === 'ar' ? 'primary' : ''}" data-lang="ar">🔊 Récitation arabe</button>
          <button class="btn ${player.lang === 'fr' ? 'primary' : ''}" data-lang="fr">🇫🇷 Traduction française</button>
          <button class="btn" id="q-toggle">${audio.paused ? '▶️ Lecture' : '⏸️ Pause'}</button>
          <label class="chk"><input type="checkbox" id="q-chain" ${player.chain ? 'checked' : ''}> enchaîner la suivante</label>
        </div>` : '<p class="muted">Choisis une sourate dans la liste pour l’écouter.</p>';
      p.querySelectorAll('[data-lang]').forEach((b) => (b.onclick = () => playSurah(s.n, b.dataset.lang)));
      $('#q-toggle', p)?.addEventListener('click', () => (audio.paused ? audio.play().catch(() => {}) : audio.pause()));
      $('#q-chain', p)?.addEventListener('change', (e) => { player.chain = e.target.checked; });
    };
    list.onclick = (e) => {
      const b = e.target.closest('.q-item');
      if (!b) return;
      playSurah(+b.dataset.n);
      renderList($('#q-search', root).value);
    };
    $('#q-search', root).oninput = (e) => renderList(e.target.value);
    const refresh = () => { renderPlayer(); renderList($('#q-search', root).value); };
    document.addEventListener('quran:change', refresh);
    audio.addEventListener('play', renderPlayer);
    audio.addEventListener('pause', renderPlayer);
    renderList();
    renderPlayer();
    return {
      cleanup: () => {
        document.removeEventListener('quran:change', refresh);
        audio.removeEventListener('play', renderPlayer);
        audio.removeEventListener('pause', renderPlayer);
      },
    };
  });
}

export function openZone(id) {
  if (id === 'pray') openPrayer();
  else if (id === 'wudu') openWudu();
  else if (id === 'library') openLibrary();
  else if (id === 'quran') openQuran();
}
