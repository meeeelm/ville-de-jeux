// Petit moteur 3D commun aux mini-jeux (Three.js)
import * as THREE from 'three';

export { THREE };

// Crée une scène 3D dans un <div>. Retourne des outils pour construire le jeu.
export function stage(el, { w = 420, h = 420, bg = '#141a2e', cam = [0, 8, 9], look = [0, 0, 0], fov = 45 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(w, h, false);
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const cv = renderer.domElement;
  cv.className = 'game-canvas g3d';
  cv.style.aspectRatio = `${w} / ${h}`;
  cv.style.width = `min(${w}px, 92vw)`;
  cv.style.touchAction = 'none';
  el.appendChild(cv);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(bg);
  const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200);
  camera.position.set(...cam);
  camera.lookAt(...look);
  scene.add(new THREE.HemisphereLight('#ffffff', '#445', 1.6));
  const sun = new THREE.DirectionalLight('#fff', 2.2);
  sun.position.set(5, 12, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
  scene.add(sun);

  const frames = [];
  let raf = 0;
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const f of frames) f(dt, now / 1000);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  const ray = new THREE.Raycaster();
  const ndc = (e) => {
    const r = cv.getBoundingClientRect();
    return new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };

  return {
    scene, camera, renderer, canvas: cv,
    onFrame: (f) => frames.push(f),
    // clic / doigt sur un objet : cb(objetTouché, event). L'objet porte userData.
    onPick(getTargets, cb) {
      cv.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        ray.setFromCamera(ndc(e), camera);
        const hit = ray.intersectObjects(getTargets(), true)[0];
        let o = hit?.object;
        while (o && o.userData.pick === undefined) o = o.parent;
        cb(o || null, e);
      });
    },
    // position du pointeur projetée sur le plan horizontal y = planeY
    pointerOnPlane(e, planeY = 0) {
      ray.setFromCamera(ndc(e), camera);
      const p = new THREE.Vector3();
      ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY), p);
      return p;
    },
    destroy() {
      cancelAnimationFrame(raf);
      scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material || []).forEach((m) => { m.map?.dispose(); m.dispose(); }); });
      renderer.dispose();
      cv.remove();
    },
  };
}

export const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

export function box(w, h, d, color, extra) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'object' ? color : mat(color, extra));
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function cyl(rt, rb, h, color, seg = 32, extra) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function ball(r, color, extra) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat(color, extra));
  m.castShadow = true;
  return m;
}

// Texture dessinée sur un canvas (texte, emoji…)
export function textTexture(text, { size = 256, w = size, h = size, bg = null, color = '#fff', font = 'bold', px = Math.round(h * 0.7) } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const lines = String(text).split('\n');
  let fpx = px;
  g.font = `${font} ${fpx}px system-ui, "Segoe UI Emoji", sans-serif`;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  if (widest > w * 0.92) fpx = Math.floor(fpx * (w * 0.92) / widest);
  if (fpx * lines.length * 1.15 > h * 0.95) fpx = Math.floor((h * 0.95) / (lines.length * 1.15));
  g.font = `${font} ${fpx}px system-ui, "Segoe UI Emoji", sans-serif`;
  lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fpx * 1.15 + fpx * 0.05));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Emoji / texte toujours face à la caméra
export function sprite(text, scale = 1, opts) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(text, opts), transparent: true }));
  s.scale.set(scale * ((opts?.w || 256) / (opts?.h || opts?.w || 256)), scale, 1);
  return s;
}

// Panneau plat avec texte (tableau, étiquette…), modifiable avec .set(text)
export function label(w, h, opts = {}) {
  const ratio = w / h;
  const th = 256;
  const tw = Math.round(th * ratio);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true }));
  let cur = null;
  m.set = (text) => {
    if (text === cur) return;
    cur = text;
    m.material.map?.dispose();
    m.material.map = textTexture(text, { w: tw, h: th, ...opts });
    m.material.needsUpdate = true;
  };
  m.set(opts.text ?? '');
  return m;
}

export const sol = (w, d, color) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(color));
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = true;
  return m;
};
