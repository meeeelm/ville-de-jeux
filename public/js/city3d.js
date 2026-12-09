// Rendu 3D de la ville avec Three.js.
import * as THREE from 'three';
import { WORLD, BUILDINGS, TREES, FOUNTAIN } from './city.js';

export const S = 1 / 20; // 1 unité de carte = 5 cm  →  la ville fait 60 m × 40 m
export const toX = (x) => (x - WORLD.w / 2) * S;
export const toZ = (y) => (y - WORLD.h / 2) * S;

/* ----------------------------- Textes ----------------------------- */

function textCanvas(text, { font = '700 52px system-ui, sans-serif', color = '#fff', bg = 'rgba(20,24,44,.85)', height = 84, pad = 26 } = {}) {
  const c = document.createElement('canvas');
  let ctx = c.getContext('2d');
  ctx.font = font;
  const w = Math.ceil(ctx.measureText(text).width + pad * 2);
  c.width = w;
  c.height = height;
  ctx = c.getContext('2d');
  ctx.font = font;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(0, 0, w, height, height / 3);
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (!bg) {
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1b1f33';
    ctx.strokeText(text, w / 2, height / 2 + 3);
  }
  ctx.fillText(text, w / 2, height / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, aspect: w / height };
}

function makeSprite(text, heightM, opts) {
  const { tex, aspect } = textCanvas(text, opts);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(heightM * aspect, heightM, 1);
  return sprite;
}

/* ----------------------------- Personnage ----------------------------- */

const SLAP_TIME = 0.35;

class Avatar {
  constructor(p) {
    this.group = new THREE.Group(); // position + orientation
    this.body = new THREE.Group();  // saut, roulade quand on vole
    this.group.add(this.body);

    const mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.45 });
    const handMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(p.color).lerp(new THREE.Color('#ffffff'), 0.45), roughness: 0.5 });
    const white = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
    const black = new THREE.MeshStandardMaterial({ color: '#111111', roughness: 0.2 });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.55, 8, 20), mat);
    torso.position.y = 0.7;
    torso.castShadow = true;
    this.body.add(torso);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), white);
      eye.position.set(sx * 0.15, 1.0, 0.34);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), black);
      pupil.position.set(sx * 0.15, 1.0, 0.45);
      this.body.add(eye, pupil);
    }

    // bras : le droit sert à gifler
    const makeArm = (side) => {
      const pivot = new THREE.Group();
      pivot.rotation.order = 'YXZ';
      pivot.position.set(side * 0.4, 0.88, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 10), mat);
      arm.position.y = -0.22;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), handMat);
      hand.position.y = -0.46;
      arm.castShadow = hand.castShadow = true;
      pivot.add(arm, hand);
      pivot.rotation.z = side * 0.25;
      this.body.add(pivot);
      return pivot;
    };
    this.armR = makeArm(1);
    this.armL = makeArm(-1);
    // le personnage regarde vers +Z ; le bras « droit » est côté -X vu de face → on le met côté gauche de l'écran
    this.armR.position.x = -0.4;
    this.armR.rotation.z = -0.25;
    this.armL.position.x = 0.4;
    this.armL.rotation.z = 0.25;

    this.label = makeSprite(p.name, 0.42);
    this.label.position.y = 1.85;
    this.group.add(this.label);

    this.slapT = 0;
    this.walk = 0;
  }

  slap() { this.slapT = 0.0001; }

  update(dt, p) {
    this.group.position.set(toX(p.x), 0, toZ(p.y));
    this.group.rotation.y = p.rot;
    const airborne = p.h > 0.05;
    this.body.position.y = p.h;

    // marche : petit rebond
    if (p.moving && !airborne) {
      this.walk += dt * 14;
      this.body.position.y += Math.abs(Math.sin(this.walk)) * 0.12;
    } else this.walk = 0;

    // roulade en l'air
    if (airborne) this.body.rotation.x += dt * 13;
    else {
      let r = this.body.rotation.x % (Math.PI * 2);
      if (r > Math.PI) r -= Math.PI * 2;
      this.body.rotation.x = r * Math.exp(-dt * 18);
    }

    // animation de gifle (bras droit qui balaie devant)
    if (this.slapT > 0) {
      this.slapT += dt;
      const u = Math.min(1, this.slapT / SLAP_TIME);
      this.armR.rotation.x = -Math.PI / 2 * Math.min(1, Math.sin(Math.PI * u) * 1.8);
      this.armR.rotation.y = -1.3 + 2.5 * Math.min(1, u * 1.6);
      if (u >= 1) this.slapT = 0;
    } else {
      this.armR.rotation.x *= Math.exp(-dt * 15);
      this.armR.rotation.y *= Math.exp(-dt * 15);
    }
    // les bras se balancent en marchant
    const swing = p.moving && !airborne ? Math.sin(this.walk) * 0.5 : 0;
    this.armL.rotation.x = swing;
    if (this.slapT === 0) this.armR.rotation.x += (-swing - this.armR.rotation.x) * 0.3;
  }

  dispose(scene) {
    scene.remove(this.group);
    this.group.traverse((o) => {
      o.geometry?.dispose();
      if (o.material) { o.material.map?.dispose(); o.material.dispose(); }
    });
  }
}

/* ----------------------------- Ville ----------------------------- */

export class City3D {
  constructor(canvas, { lowPower = false } = {}) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#9fd3f0');
    this.scene.fog = new THREE.Fog('#9fd3f0', 55, 130);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    this.yaw = 0;      // rotation de la caméra autour du joueur
    this.pitch = 0.75; // inclinaison
    this.dist = 13;    // distance souhaitée (molette)
    this.curDist = 13; // distance réelle (raccourcie si un mur gêne)
    this.curPitch = 0.75; // inclinaison réelle (la caméra monte au-dessus des toits si besoin)
    this.shakeT = 0;
    this.camTarget = new THREE.Vector3();

    const hemi = new THREE.HemisphereLight('#ffffff', '#4f6e3f', 1.3);
    const sun = new THREE.DirectionalLight('#fff2dc', 2.4);
    sun.position.set(18, 35, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 30, bottom: -30, near: 1, far: 100 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.03;
    this.scene.add(hemi, sun);

    this.avatars = new Map();
    this.buildings = [];
    this.effects = [];
    this.buildWorld();
    this.bindInput();
  }

  /* ---------- décor ---------- */

  flat(x, y, w, h, color, elev) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(toX(x + w / 2), elev, toZ(y + h / 2));
    m.receiveShadow = true;
    this.scene.add(m);
    return m;
  }

  buildWorld() {
    // sol
    const far = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#6aa64f', roughness: 1 }));
    far.rotation.x = -Math.PI / 2;
    far.position.y = -0.02;
    far.receiveShadow = true;
    this.scene.add(far);
    this.flat(0, 0, WORLD.w, WORLD.h, '#7cbd5f', 0);

    // trottoirs, routes, marquages
    this.flat(0, 300, WORLD.w, 200, '#cfc8ba', 0.01);
    this.flat(390, 0, 60, WORLD.h, '#cfc8ba', 0.012);
    this.flat(750, 0, 60, WORLD.h, '#cfc8ba', 0.012);
    this.flat(0, 335, WORLD.w, 130, '#4a4e5a', 0.02);
    this.flat(400, 0, 40, WORLD.h, '#4a4e5a', 0.022);
    this.flat(760, 0, 40, WORLD.h, '#4a4e5a', 0.022);
    for (let x = 10; x < WORLD.w; x += 48) {
      if ((x > 380 && x < 460) || (x > 740 && x < 820)) continue;
      this.flat(x, 398, 26, 4, '#f2e8cf', 0.03);
    }
    for (const b of BUILDINGS) {
      const cx = b.x + b.w / 2;
      for (let i = 0; i < 6; i++) this.flat(cx - 38 + i * 14, b.door === 'bottom' ? 345 : 425, 8, 30, '#f4f4f4', 0.03);
    }
    // parc
    this.flat(40, 540, 320, 230, '#5f9e46', 0.008);

    // haies autour de la ville
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2f6b3a', roughness: 0.9 });
    const hedge = (x, y, w, h) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, 0.9, h * S), hedgeMat);
      m.position.set(toX(x + w / 2), 0.45, toZ(y + h / 2));
      m.castShadow = m.receiveShadow = true;
      this.scene.add(m);
    };
    hedge(-12, -12, WORLD.w + 24, 12);
    hedge(-12, WORLD.h, WORLD.w + 24, 12);
    hedge(-12, 0, 12, WORLD.h);
    hedge(WORLD.w, 0, 12, WORLD.h);

    // arbres
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#7f5539', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.8, flatShading: true });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#40916c', roughness: 0.8, flatShading: true });
    for (const [x, y] of TREES) {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8), trunkMat);
      trunk.position.y = 0.75;
      const l1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 0), leafMat);
      l1.position.y = 2.2;
      const l2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), leafMat2);
      l2.position.set(0.2, 3.0, 0.1);
      for (const m of [trunk, l1, l2]) { m.castShadow = true; g.add(m); }
      g.position.set(toX(x), 0, toZ(y));
      g.rotation.y = Math.random() * Math.PI;
      this.scene.add(g);
    }

    // fontaine
    const stone = new THREE.MeshStandardMaterial({ color: '#b8b2a6', roughness: 0.8 });
    const water = new THREE.MeshStandardMaterial({ color: '#4cc9f0', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 });
    const r = FOUNTAIN.r * S;
    const fx = toX(FOUNTAIN.x);
    const fz = toZ(FOUNTAIN.y);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.6, 32), stone);
    basin.position.set(fx, 0.3, fz);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.85, 0.05, 32), water);
    pool.position.set(fx, 0.58, fz);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 12), stone);
    pillar.position.set(fx, 1.0, fz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.3, 0.3, 20), stone);
    bowl.position.set(fx, 1.75, fz);
    this.jet = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), water);
    this.jet.position.set(fx, 2.1, fz);
    for (const m of [basin, pillar, bowl]) { m.castShadow = m.receiveShadow = true; }
    this.scene.add(basin, pool, pillar, bowl, this.jet);

    // lampadaires
    const poleMat = new THREE.MeshStandardMaterial({ color: '#33384d', roughness: 0.5, metalness: 0.4 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd166', emissiveIntensity: 0.8 });
    for (const [x, y] of [[100, 318], [330, 318], [870, 318], [1100, 318], [100, 482], [330, 482], [870, 482], [1100, 482]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8), poleMat);
      pole.position.set(toX(x), 1.7, toZ(y));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), bulbMat);
      bulb.position.set(toX(x), 3.5, toZ(y));
      pole.castShadow = true;
      this.scene.add(pole, bulb);
    }

    for (const b of BUILDINGS) this.buildings.push(this.makeBuilding(b));
  }

  makeBuilding(b) {
    const g = new THREE.Group();
    const W = b.w * S;
    const D = b.h * S;
    const H = b.height * S;
    const cx = toX(b.x + b.w / 2);
    const cz = toZ(b.y + b.h / 2);
    g.position.set(cx, 0, cz);
    const mats = [];
    const mk = (opts) => { const m = new THREE.MeshStandardMaterial({ transparent: true, ...opts }); mats.push(m); return m; };
    const wallMat = mk({ color: b.wall, roughness: 0.85 });
    const roofMat = mk({ color: b.roof, roughness: 0.7 });
    const winMat = mk({ color: b.closed ? '#5c677d' : '#ffe8a3', emissive: b.closed ? '#000000' : '#ffcf66', emissiveIntensity: 0.35, roughness: 0.2 });
    const doorMat = mk({ color: b.closed ? '#5a5a5a' : '#7a4a1c', emissive: '#ffb703', emissiveIntensity: 0, roughness: 0.6 });

    const add = (geo, mat, x, y, z, ry = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.y = ry;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
      return m;
    };

    add(new THREE.BoxGeometry(W, H, D), wallMat, 0, H / 2, 0);
    add(new THREE.BoxGeometry(W + 0.5, 0.35, D + 0.5), roofMat, 0, H + 0.17, 0);
    const roof = add(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4), roofMat, 0, H + 0.35 + 1.4, 0, Math.PI / 4);
    roof.scale.set(W + 0.3, 2.8, D + 0.3);
    roof.rotation.y = 0;
    roof.geometry.rotateY(Math.PI / 4);

    // fenêtres sur les 4 façades
    const doorSide = b.door === 'bottom' ? 1 : -1; // +Z (sud) ou -Z (nord)
    const winGeo = new THREE.BoxGeometry(1.1, 1.3, 0.1);
    const floors = H > 6 ? [2.3, H - 2.2] : [H / 2];
    for (const fy of floors) {
      for (const side of [1, -1]) {
        for (let x = -W / 2 + 1.6; x <= W / 2 - 1.5; x += 2.4) {
          if (side === doorSide && Math.abs(x) < 2 && fy < 4) continue;
          add(winGeo, winMat, x, fy, side * (D / 2 + 0.03));
        }
      }
      for (const side of [1, -1]) {
        for (let z = -D / 2 + 1.6; z <= D / 2 - 1.5; z += 2.4) add(winGeo, winMat, side * (W / 2 + 0.03), fy, z, Math.PI / 2);
      }
    }

    // porte, auvent, enseigne
    const fz = doorSide * (D / 2);
    add(new THREE.BoxGeometry(2.3, 3.0, 0.2), roofMat, 0, 1.5, fz + doorSide * 0.04);
    add(new THREE.BoxGeometry(1.8, 2.7, 0.22), doorMat, 0, 1.35, fz + doorSide * 0.1);
    add(new THREE.SphereGeometry(0.09, 10, 8), mk({ color: '#ffd166', metalness: 0.6, roughness: 0.3 }), 0.6, 1.3, fz + doorSide * 0.24);
    add(new THREE.BoxGeometry(3.2, 0.15, 1.1), roofMat, 0, 3.25, fz + doorSide * 0.55);
    if (b.closed) {
      const plank = mk({ color: '#ffb703', roughness: 0.6 });
      for (const a of [0.6, -0.6]) {
        const p = add(new THREE.BoxGeometry(2.4, 0.25, 0.1), plank, 0, 1.4, fz + doorSide * 0.28);
        p.rotation.z = a;
      }
    }
    const { tex, aspect } = textCanvas(`${b.icon} ${b.name}`, { font: '700 56px system-ui, sans-serif' });
    const signMat = mk({ map: tex, roughness: 0.6 });
    const sh = 1.0;
    const sw = Math.min(sh * aspect, W - 1);
    add(new THREE.PlaneGeometry(sw, sw / aspect), signMat, 0, 4.2, fz + doorSide * 0.06, doorSide > 0 ? 0 : Math.PI).castShadow = false;

    this.scene.add(g);
    const box = new THREE.Box3(new THREE.Vector3(cx - W / 2, 0, cz - D / 2), new THREE.Vector3(cx + W / 2, H + 3.4, cz + D / 2));
    return { def: b, group: g, mats, doorMat, box, H, badge: null, count: 0, opacity: 1 };
  }

  setCount(bd, n) {
    if (bd.count === n) return;
    bd.count = n;
    if (bd.badge) { bd.group.remove(bd.badge); bd.badge.material.map.dispose(); bd.badge.material.dispose(); bd.badge = null; }
    if (n > 0) {
      bd.badge = makeSprite(`👤 ${n}`, 1.1, { bg: 'rgba(255,183,3,.95)', color: '#1b1f33', font: '800 56px system-ui, sans-serif' });
      bd.badge.position.y = bd.H + 4.3;
      bd.group.add(bd.badge);
    }
  }

  /* ---------- caméra ---------- */

  bindInput() {
    // 1 doigt / souris : tourner la caméra — 2 doigts : pincer pour zoomer
    const pts = new Map();
    let pinch = null;
    const spread = () => {
      const [a, b] = [...pts.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.canvas.setPointerCapture(e.pointerId);
      pinch = pts.size === 2 ? spread() : null;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      const prev = pts.get(e.pointerId);
      if (!prev) return;
      const cur = { x: e.clientX, y: e.clientY };
      pts.set(e.pointerId, cur);
      if (pts.size === 1) {
        const k = e.pointerType === 'touch' ? 0.009 : 0.006;
        this.yaw -= (cur.x - prev.x) * k;
        this.pitch = Math.max(0.15, Math.min(1.35, this.pitch + (cur.y - prev.y) * k * 0.7));
      } else if (pts.size === 2 && pinch) {
        const d = spread();
        this.dist = Math.max(5, Math.min(26, this.dist * pinch / d));
        pinch = d;
      }
    });
    const end = (e) => {
      pts.delete(e.pointerId);
      pinch = pts.size === 2 ? spread() : null;
    };
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', end);
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.dist = Math.max(5, Math.min(26, this.dist * (e.deltaY > 0 ? 1.1 : 0.9)));
    }, { passive: false });
  }

  shake(power = 1) { this.shakeT = Math.max(this.shakeT, 0.35 * power); }

  /* ---------- effets ---------- */

  pop(p, text) {
    const sprite = makeSprite(text, 1, { bg: null, color: '#ffd166', font: '900 64px system-ui, sans-serif' });
    sprite.position.set(toX(p.x), (p.h || 0) + 2.4, toZ(p.y));
    this.scene.add(sprite);
    this.effects.push({ obj: sprite, t: 0, life: 0.9, kind: 'text', base: sprite.scale.clone() });
    // étoiles d'impact
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true });
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), mat.clone());
      s.position.set(toX(p.x), (p.h || 0) + 1, toZ(p.y));
      const a = Math.random() * Math.PI * 2;
      const v = new THREE.Vector3(Math.cos(a) * 4, 3 + Math.random() * 4, Math.sin(a) * 4);
      this.scene.add(s);
      this.effects.push({ obj: s, t: 0, life: 0.6, kind: 'star', v });
    }
  }

  updateEffects(dt) {
    this.effects = this.effects.filter((e) => {
      e.t += dt;
      const u = e.t / e.life;
      if (e.kind === 'text') {
        e.obj.position.y += dt * 1.5;
        const k = u < 0.15 ? 0.5 + u / 0.15 * 0.8 : 1.3 - (u - 0.15) * 0.4;
        e.obj.scale.copy(e.base).multiplyScalar(k);
      } else {
        e.v.y -= 15 * dt;
        e.obj.position.addScaledVector(e.v, dt);
        e.obj.rotation.x += dt * 10;
      }
      e.obj.material.opacity = 1 - Math.max(0, (u - 0.6) / 0.4);
      if (u >= 1) {
        this.scene.remove(e.obj);
        e.obj.material.map?.dispose();
        e.obj.material.dispose();
        e.obj.geometry?.dispose();
        return false;
      }
      return true;
    });
  }

  /* ---------- rendu ---------- */

  avatar(id) { return this.avatars.get(id); }

  // players : joueurs visibles en ville {id,name,color,x,y,h,rot,moving}
  render(dt, t, { players, me, nearId, counts }) {
    // taille du canvas
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const size = this.renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.fov = w < h ? 72 : 55; // vue plus large en mode portrait
      this.camera.updateProjectionMatrix();
    }

    // personnages
    const seen = new Set();
    for (const p of players) {
      seen.add(p.id);
      let av = this.avatars.get(p.id);
      if (!av) {
        av = new Avatar(p);
        this.avatars.set(p.id, av);
        this.scene.add(av.group);
      }
      av.group.visible = true;
      av.update(dt, p);
    }
    for (const [id, av] of this.avatars) {
      if (!seen.has(id)) av.group.visible = false;
    }

    // portes et compteurs
    for (const bd of this.buildings) {
      bd.doorMat.emissiveIntensity = bd.def.id === nearId ? 0.35 + Math.sin(t / 150) * 0.25 : 0;
      this.setCount(bd, counts[bd.def.id] || 0);
    }

    this.jet.scale.setScalar(1 + Math.sin(t / 250) * 0.25);
    this.jet.position.y = 2.1 + Math.sin(t / 250) * 0.15;
    this.updateEffects(dt);

    // caméra qui suit le joueur
    const target = new THREE.Vector3(toX(me.x), 1.2 + Math.min(me.h, 3) * 0.5, toZ(me.y));
    this.camTarget.lerp(target, 1 - Math.exp(-dt * 10));
    // Si un bâtiment cache le joueur, la caméra monte au-dessus des toits ;
    // en dernier recours elle se rapproche.
    const dirFor = (pitch) => new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(this.yaw) * Math.cos(pitch),
    );
    const p = new THREE.Vector3();
    const freeDist = (pitch) => {
      const ray = new THREE.Ray(this.camTarget, dirFor(pitch));
      let d = Infinity;
      for (const bd of this.buildings) {
        if (ray.intersectBox(bd.box, p)) d = Math.min(d, p.distanceTo(this.camTarget));
      }
      return d;
    };
    let wantPitch = 1.45;
    let wantDist = this.dist;
    for (let pt = this.pitch; pt <= 1.45; pt += 0.05) {
      if (freeDist(pt) >= this.dist) { wantPitch = pt; break; }
    }
    if (wantPitch === 1.45) wantDist = Math.max(2.5, Math.min(this.dist, freeDist(1.45) - 0.5));
    const kk = 1 - Math.exp(-dt * 5);
    this.curPitch += (wantPitch - this.curPitch) * kk;
    this.curDist = wantDist < this.curDist ? wantDist : this.curDist + (wantDist - this.curDist) * kk;
    // sécurité : jamais à l'intérieur d'un mur
    this.curDist = Math.min(this.curDist, Math.max(2.5, freeDist(this.curPitch) - 0.5));
    this.camera.position.copy(this.camTarget).addScaledVector(dirFor(this.curPitch), this.curDist);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = this.shakeT * 1.2;
      this.camera.position.add(new THREE.Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k));
    }
    this.camera.lookAt(this.camTarget);

    // bâtiments entre la caméra et le joueur → transparents
    const dir = this.camTarget.clone().sub(this.camera.position);
    const len = dir.length();
    const ray = new THREE.Ray(this.camera.position, dir.normalize());
    const hit = new THREE.Vector3();
    for (const bd of this.buildings) {
      const blocking = ray.intersectBox(bd.box, hit) && hit.distanceTo(this.camera.position) < len - 0.5;
      const goal = blocking ? 0.22 : 1;
      bd.opacity += (goal - bd.opacity) * (1 - Math.exp(-dt * 10));
      for (const m of bd.mats) {
        m.opacity = bd.opacity;
        m.depthWrite = bd.opacity > 0.98;
      }
    }

    this.renderer.render(this.scene, this.camera);
  }
}
