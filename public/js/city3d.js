// Rendu 3D de la ville avec Three.js.
import * as THREE from 'three';
import { WORLD, BUILDINGS, TREES, FOUNTAIN, PDP, ROADS, SIDEWALKS, ROAD_LINES, PARKS, FIELD } from './city.js';

export const S = 1 / 20; // 1 unité de carte = 5 cm
export const toX = (x) => (x - WORLD.w / 2) * S;
export const toZ = (y) => (y - WORLD.h / 2) * S;

/* ----------------------------- Textes ----------------------------- */

export function textCanvas(text, { font = '700 52px system-ui, sans-serif', color = '#fff', bg = 'rgba(20,24,44,.85)', height = 84, pad = 26 } = {}) {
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

const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  return `#${c.multiplyScalar(k).getHexString()}`;
};

// Enseigne texte : fond dégradé aux couleurs du bâtiment, liseré, pictogramme et nom
function signTexture(b, aspect, accent) {
  const W = 1024;
  const H = Math.round(W / aspect);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const base = b.style?.type === 'mosque' ? '#1b4332' : b.style?.roof || '#333';
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, shade(base, 1.25));
  g.addColorStop(1, shade(base, 0.7));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(16, 16, W - 32, H - 32, 26);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(32, 32, W - 64, H - 64, 18);
  ctx.stroke();
  // pastille avec le pictogramme
  const r = H * 0.3;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(60 + r, H / 2, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = `${Math.round(r * 1.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(b.icon, 60 + r, H / 2 + 4);
  // nom
  const left = 60 + r * 2 + 30;
  const maxW = W - left - 60;
  const sub = b.style?.type === 'mosque' ? 'مسجد' : b.game ? `🎮 ${b.game}` : '';
  let size = Math.round(H * (sub ? 0.36 : 0.46));
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  while (ctx.measureText(b.name.toUpperCase()).width > maxW && size > 20) ctx.font = `900 ${--size}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  const ty = sub ? H * 0.42 : H / 2;
  ctx.fillText(b.name.toUpperCase(), left + 4, ty + 5);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(b.name.toUpperCase(), left, ty);
  if (sub) {
    ctx.font = `700 ${Math.round(H * 0.2)}px system-ui, sans-serif`;
    ctx.fillStyle = accent;
    ctx.fillText(sub, left + 2, H * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Enseigne logo : fond clair et logo centré sans déformation
function logoTexture(img, aspect) {
  const H = 512;
  const W = Math.round(H * aspect);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, W, H);
  const pad = 24;
  const k = Math.min((W - pad * 2) / img.width, (H - pad * 2) / img.height);
  ctx.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function makeSprite(text, heightM, opts) {
  const { tex, aspect } = textCanvas(text, opts);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sprite.scale.set(heightM * aspect, heightM, 1);
  return sprite;
}

/* ----------------------------- Personnage ----------------------------- */

const SLAP_TIME = 0.35;

class Avatar {
  constructor(p) {
    this.group = new THREE.Group();
    this.body = new THREE.Group();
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
    const makeArm = (x) => {
      const pivot = new THREE.Group();
      pivot.rotation.order = 'YXZ';
      pivot.position.set(x, 0.88, 0);
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 10), mat);
      arm.position.y = -0.22;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), handMat);
      hand.position.y = -0.46;
      arm.castShadow = hand.castShadow = true;
      pivot.add(arm, hand);
      pivot.rotation.z = Math.sign(x) * 0.25;
      this.body.add(pivot);
      return pivot;
    };
    this.armR = makeArm(-0.4); // bras droit du personnage (il regarde vers +Z)
    this.armL = makeArm(0.4);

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
    if (p.moving && !airborne) {
      this.walk += dt * (p.running ? 20 : 14);
      this.body.position.y += Math.abs(Math.sin(this.walk)) * 0.12;
    } else this.walk = 0;
    if (airborne) this.body.rotation.x += dt * 13;
    else {
      let r = this.body.rotation.x % (Math.PI * 2);
      if (r > Math.PI) r -= Math.PI * 2;
      this.body.rotation.x = r * Math.exp(-dt * 18);
    }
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
    const swing = p.moving && !airborne ? Math.sin(this.walk) * 0.5 : 0;
    this.armL.rotation.x = swing;
    if (this.slapT === 0) this.armR.rotation.x += (-swing - this.armR.rotation.x) * 0.3;
  }
}

/* ----------------------------- Ville ----------------------------- */

// orientation d'une façade : normale vers l'extérieur
const SIDES = {
  bottom: { rot: 0, axis: 'z', sign: 1 },
  top: { rot: Math.PI, axis: 'z', sign: -1 },
  right: { rot: Math.PI / 2, axis: 'x', sign: 1 },
  left: { rot: -Math.PI / 2, axis: 'x', sign: -1 },
};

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
    this.scene.fog = new THREE.Fog('#9fd3f0', 60, 150);

    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);
    this.yaw = 0;
    this.pitch = 0.75;
    this.dist = 13;
    this.curDist = 13;
    this.curPitch = 0.75;
    this.shakeT = 0;
    this.camTarget = new THREE.Vector3();

    this.scene.add(new THREE.HemisphereLight('#ffffff', '#4f6e3f', 1.3));
    // le soleil suit le joueur pour que les ombres restent nettes partout dans la grande ville
    this.sun = new THREE.DirectionalLight('#fff2dc', 2.4);
    this.sun.castShadow = true;
    const sm = lowPower ? 1024 : 2048;
    this.sun.shadow.mapSize.set(sm, sm);
    Object.assign(this.sun.shadow.camera, { left: -36, right: 36, top: 36, bottom: -36, near: 1, far: 120 });
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.avatars = new Map();
    this.buildings = [];
    this.effects = [];
    this.buildWorld();
    this.bindInput();
    this.loadLogos();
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

  box(w, h, d, color, x, y, z, parent = this.scene, extra = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), extra.material || new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  buildWorld() {
    const far = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: '#6aa64f', roughness: 1 }));
    far.rotation.x = -Math.PI / 2;
    far.position.y = -0.02;
    far.receiveShadow = true;
    this.scene.add(far);
    this.flat(0, 0, WORLD.w, WORLD.h, '#7cbd5f', 0);

    for (const r of SIDEWALKS) this.flat(r.x, r.y, r.w, r.h, '#cfc8ba', 0.01);
    for (const p of PARKS) this.flat(p.x, p.y, p.w, p.h, '#5f9e46', 0.008);
    for (const r of ROADS) this.flat(r.x, r.y, r.w, r.h, '#4a4e5a', 0.02 + (r.w < r.h ? 0.002 : 0));
    for (const l of ROAD_LINES) {
      for (let x = l.x0 + 10; x < l.x1; x += 48) {
        if (ROADS.some((r) => r.w < r.h && x + 26 > r.x - 10 && x < r.x + r.w + 10)) continue;
        this.flat(x, l.y - 2, 26, 4, '#f2e8cf', 0.03);
      }
    }
    // passages piétons devant les bâtiments de l'avenue
    for (const b of BUILDINGS) {
      const cx = b.x + b.w / 2;
      let y = null;
      if (b.door === 'bottom' && b.y + b.h < 300) y = 345;
      if (b.door === 'top' && b.y > 500 && b.y < 800) y = 425;
      if (y !== null) for (let i = 0; i < 6; i++) this.flat(cx - 38 + i * 14, y, 8, 30, '#f4f4f4', 0.03);
    }

    // haies autour de la ville
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#2f6b3a', roughness: 0.9 });
    const hedge = (x, y, w, h) => this.box(w * S, 0.9, h * S, null, toX(x + w / 2), 0.45, toZ(y + h / 2), this.scene, { material: hedgeMat });
    hedge(-12, -12, WORLD.w + 24, 12);
    hedge(-12, WORLD.h, WORLD.w + 24, 12);
    hedge(-12, 0, 12, WORLD.h);
    hedge(WORLD.w, 0, 12, WORLD.h);

    // arbres
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.26, 1.5, 8);
    const leafGeo = new THREE.IcosahedronGeometry(1.2, 0);
    const leafGeo2 = new THREE.IcosahedronGeometry(0.75, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#7f5539', roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.8, flatShading: true });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: '#40916c', roughness: 0.8, flatShading: true });
    const tree = (x, z, s = 1) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.75;
      const l1 = new THREE.Mesh(leafGeo, leafMat);
      l1.position.y = 2.2;
      const l2 = new THREE.Mesh(leafGeo2, leafMat2);
      l2.position.set(0.2, 3.0, 0.1);
      for (const m of [trunk, l1, l2]) { m.castShadow = true; g.add(m); }
      g.position.set(x, 0, z);
      g.scale.setScalar(s);
      g.rotation.y = Math.random() * Math.PI;
      this.scene.add(g);
    };
    for (const [x, y] of TREES) tree(toX(x), toZ(y));
    this.tree = tree;
    this.buildField();
    this.buildRoundabout();

    // fontaine du parc
    const stone = new THREE.MeshStandardMaterial({ color: '#b8b2a6', roughness: 0.8 });
    this.waterMat = new THREE.MeshStandardMaterial({ color: '#4cc9f0', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 });
    const r = FOUNTAIN.r * S;
    const fx = toX(FOUNTAIN.x);
    const fz = toZ(FOUNTAIN.y);
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.6, 32), stone);
    basin.position.set(fx, 0.3, fz);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r * 0.85, 0.05, 32), this.waterMat);
    pool.position.set(fx, 0.58, fz);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 12), stone);
    pillar.position.set(fx, 1.0, fz);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.3, 0.3, 20), stone);
    bowl.position.set(fx, 1.75, fz);
    this.jet = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), this.waterMat);
    this.jet.position.set(fx, 2.1, fz);
    for (const m of [basin, pillar, bowl]) { m.castShadow = m.receiveShadow = true; }
    this.scene.add(basin, pool, pillar, bowl, this.jet);

    // lampadaires le long de l'avenue
    const poleMat = new THREE.MeshStandardMaterial({ color: '#33384d', roughness: 0.5, metalness: 0.4 });
    const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffd166', emissiveIntensity: 0.8 });
    const poleGeo = new THREE.CylinderGeometry(0.07, 0.1, 3.4, 8);
    const bulbGeo = new THREE.SphereGeometry(0.22, 12, 10);
    for (let x = 120; x < WORLD.w; x += 240) {
      if (ROADS.some((rd) => rd.w < rd.h && Math.abs(x - (rd.x + rd.w / 2)) < 70)) continue;
      if (BUILDINGS.some((b) => (b.door === 'bottom' || b.door === 'top') && b.y < 800 && Math.abs(x - (b.x + b.w / 2)) < 70)) continue;
      for (const y of [318, 482]) {
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(toX(x), 1.7, toZ(y));
        pole.castShadow = true;
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(toX(x), 3.5, toZ(y));
        this.scene.add(pole, bulb);
      }
    }

    for (const b of BUILDINGS) this.buildings.push(this.makeBuilding(b));
  }

  buildField() {
    const f = FIELD;
    this.flat(f.x, f.y, f.w, f.h, '#4f9a3a', 0.009);
    const white = '#f4f4f4';
    const line = (x, y, w, h) => this.flat(x, y, w, h, white, 0.012);
    line(f.x, f.y, f.w, 3); line(f.x, f.y + f.h - 3, f.w, 3);
    line(f.x, f.y, 3, f.h); line(f.x + f.w - 3, f.y, 3, f.h);
    line(f.x + f.w / 2 - 1.5, f.y, 3, f.h);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 1.95, 40), new THREE.MeshStandardMaterial({ color: white }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(toX(f.x + f.w / 2), 0.013, toZ(f.y + f.h / 2));
    this.scene.add(ring);
    const postMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
    for (const gx of [f.x + 4, f.x + f.w - 4]) {
      const cz = toZ(f.y + f.h / 2);
      for (const dz of [-1.6, 1.6]) this.box(0.12, 1.4, 0.12, null, toX(gx), 0.7, cz + dz, this.scene, { material: postMat });
      this.box(0.12, 0.12, 3.3, null, toX(gx), 1.4, cz, this.scene, { material: postMat });
    }
  }

  buildRoundabout() {
    const cx = toX(PDP.x);
    const cz = toZ(PDP.y);
    const add = (mesh, y) => {
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(cx, y, cz);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    };
    add(new THREE.Mesh(new THREE.RingGeometry(PDP.ring * S, (PDP.ring + 32) * S, 72), new THREE.MeshStandardMaterial({ color: '#cfc8ba' })), 0.011);
    add(new THREE.Mesh(new THREE.RingGeometry(PDP.island * S, PDP.ring * S, 72), new THREE.MeshStandardMaterial({ color: '#4a4e5a', roughness: 0.95 })), 0.024);
    // pointillés du rond-point
    const mid = ((PDP.island + PDP.ring) / 2) * S;
    const dashMat = new THREE.MeshStandardMaterial({ color: '#f2e8cf' });
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const d = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.18), dashMat);
      d.rotation.x = -Math.PI / 2;
      d.rotation.z = -a + Math.PI / 2;
      d.position.set(cx + Math.cos(a) * mid, 0.03, cz + Math.sin(a) * mid);
      this.scene.add(d);
    }
    // îlot central
    const curb = new THREE.Mesh(new THREE.CylinderGeometry(PDP.island * S, PDP.island * S + 0.1, 0.3, 48), new THREE.MeshStandardMaterial({ color: '#d9d4c7' }));
    curb.position.set(cx, 0.15, cz);
    const grass = new THREE.Mesh(new THREE.CylinderGeometry(PDP.island * S - 0.3, PDP.island * S - 0.3, 0.32, 48), new THREE.MeshStandardMaterial({ color: '#5aa043' }));
    grass.position.set(cx, 0.17, cz);
    curb.receiveShadow = grass.receiveShadow = true;
    this.scene.add(curb, grass);
    // monument PDP : socle + panneaux sur 4 faces
    const base = this.box(2.4, 1.0, 2.4, '#e9e3d5', cx, 0.8, cz);
    base.material.roughness = 0.6;
    this.box(1.6, 3.2, 1.6, '#1b1f33', cx, 2.9, cz);
    const { tex } = textCanvas('PDP', { font: '900 120px system-ui, sans-serif', color: '#ffb703', bg: '#1b1f33', height: 160, pad: 30 });
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
    for (let i = 0; i < 4; i++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), faceMat);
      const a = (i * Math.PI) / 2;
      plane.position.set(cx + Math.sin(a) * 0.81, 3.4, cz + Math.cos(a) * 0.81);
      plane.rotation.y = a;
      this.scene.add(plane);
    }
    const label = makeSprite('⭕ Rond-point PDP', 0.8, { bg: 'rgba(255,183,3,.95)', color: '#1b1f33', font: '800 56px system-ui, sans-serif' });
    label.position.set(cx, 6.2, cz);
    this.scene.add(label);
    this.pdpLabel = label;
    // palmiers / arbres de l'îlot
    for (const a of [0.6, 2.7, 4.6]) {
      this.tree(cx + Math.cos(a) * 3.8, cz + Math.sin(a) * 3.8, 0.8);
    }
  }

  /* ---------- bâtiments ---------- */

  makeBuilding(b) {
    const st = b.style || {};
    const g = new THREE.Group();
    const W = b.w * S;
    const D = b.h * S;
    const H = (st.height || 150) * S;
    const cx = toX(b.x + b.w / 2);
    const cz = toZ(b.y + b.h / 2);
    g.position.set(cx, 0, cz);
    const mats = [];
    const mk = (opts) => { const m = new THREE.MeshStandardMaterial({ transparent: true, ...opts }); mats.push(m); return m; };
    const add = (geo, mat, x, y, z, parent = g) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const mosque = st.type === 'mosque';
    const wallMat = mk({ color: st.wall || '#ccc', roughness: 0.85 });
    const roofMat = mk({ color: st.roof || '#666', roughness: 0.7 });
    const winMat = mk({ color: b.closed ? '#5c677d' : '#ffe8a3', emissive: '#ffcf66', emissiveIntensity: 0.3, roughness: 0.2 });
    const glassMat = mk({ color: '#bde0fe', emissive: '#a2d2ff', emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.2 });
    const doorMat = mk({ color: '#7a4a1c', emissive: '#ffb703', emissiveIntensity: 0, roughness: 0.6 });
    const gold = mk({ color: '#e9c46a', metalness: 0.7, roughness: 0.3 });

    // murs
    add(new THREE.BoxGeometry(W, H, D), wallMat, 0, H / 2, 0);

    // toit
    if (mosque) {
      add(new THREE.BoxGeometry(W + 0.3, 0.4, D + 0.3), wallMat, 0, H + 0.2, 0);
      const r = Math.min(W, D) * 0.3;
      const dome = add(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), roofMat, 0, H + 0.4, 0);
      dome.scale.y = 1.15;
      add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.6, 32), wallMat, 0, H + 0.4, 0);
      add(new THREE.SphereGeometry(0.25, 12, 10), gold, 0, H + 0.4 + r * 1.15 + 0.2, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), gold, 0, H + 0.4 + r * 1.15 + 0.8, 0);
      // minaret
      const mx = W / 2 - 1.3;
      const mz = -D / 2 + 1.3;
      const mh = H * 2.1;
      add(new THREE.CylinderGeometry(0.85, 1.0, mh, 16), wallMat, mx, mh / 2, mz);
      add(new THREE.CylinderGeometry(1.3, 1.3, 0.35, 16), roofMat, mx, mh * 0.78, mz);
      add(new THREE.CylinderGeometry(0.7, 0.85, 1.6, 16), wallMat, mx, mh + 0.8, mz);
      const cap = add(new THREE.SphereGeometry(0.72, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), roofMat, mx, mh + 1.6, mz);
      cap.scale.y = 1.3;
      add(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), gold, mx, mh + 2.9, mz);
    } else if (st.roofType === 'flat') {
      add(new THREE.BoxGeometry(W + 0.3, 0.5, D + 0.3), roofMat, 0, H + 0.25, 0);
      add(new THREE.BoxGeometry(W * 0.3, 1.0, D * 0.25), mk({ color: '#adb5bd', metalness: 0.4, roughness: 0.5 }), -W * 0.2, H + 1.0, -D * 0.15);
    } else {
      add(new THREE.BoxGeometry(W + 0.5, 0.35, D + 0.5), roofMat, 0, H + 0.17, 0);
      const cone = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4);
      cone.rotateY(Math.PI / 4);
      const roof = add(cone, roofMat, 0, H + 0.35 + 1.4, 0);
      roof.scale.set(W + 0.3, 2.8, D + 0.3);
    }

    // façades : fenêtres sur les 4 côtés
    const doorSide = SIDES[b.door];
    const winGeo = new THREE.BoxGeometry(1.1, 1.3, 0.1);
    const archGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.1, 16, 1, false, 0, Math.PI);
    archGeo.rotateX(Math.PI / 2);
    archGeo.rotateZ(Math.PI / 2);
    const floors = H > 6 ? [2.3, H - 2.2] : [H / 2];
    const facade = (side) => {
      const f = new THREE.Group();
      const s = SIDES[side];
      f.rotation.y = s.rot;
      const half = s.axis === 'z' ? D / 2 : W / 2;
      f.position[s.axis] = s.sign * half;
      g.add(f);
      return { f, width: s.axis === 'z' ? W : D };
    };
    const frontWidth = SIDES[b.door].axis === 'z' ? W : D;
    const signZone = Math.min(frontWidth - 2, 7.5) / 2 + 0.9; // demi-largeur réservée à l'enseigne
    for (const side of Object.keys(SIDES)) {
      const { f, width } = facade(side);
      const isDoor = side === b.door;
      for (const fy of floors) {
        for (let x = -width / 2 + 1.6; x <= width / 2 - 1.5; x += 2.4) {
          if (isDoor && fy < 4 && Math.abs(x) < (st.awning ? width / 2 : 2)) continue;
          if (isDoor && fy >= 3.4 && Math.abs(x) < signZone) continue; // pas de fenêtre derrière l'enseigne
          add(winGeo, winMat, x, fy, 0.03, f);
          if (mosque) add(archGeo, winMat, x, fy + 0.65, 0.03, f);
        }
      }
    }

    // façade d'entrée : porte, vitrines, auvent, enseigne
    const { f: front, width: FW } = facade(b.door);
    add(new THREE.BoxGeometry(2.3, 3.0, 0.2), mosque ? gold : roofMat, 0, 1.5, 0.04, front);
    add(new THREE.BoxGeometry(1.8, 2.7, 0.22), doorMat, 0, 1.35, 0.1, front);
    if (mosque) add(new THREE.CylinderGeometry(1.15, 1.15, 0.2, 20, 1, false, -Math.PI / 2, Math.PI), gold, 0, 3.0, 0.04, front).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.09, 10, 8), gold, 0.6, 1.3, 0.24, front);
    if (st.awning) {
      // vitrines de part et d'autre de la porte
      for (const sx of [-1, 1]) add(new THREE.BoxGeometry(Math.min(3, FW / 2 - 2), 1.8, 0.12), glassMat, sx * (1.5 + Math.min(3, FW / 2 - 2) / 2 + 0.3), 1.5, 0.05, front);
      // auvent rayé
      const aw = Math.min(FW - 1, 11);
      const n = Math.max(6, Math.round(aw / 0.8));
      const awning = new THREE.Group();
      for (let i = 0; i < n; i++) {
        const m = mk({ color: st.awning[i % st.awning.length], roughness: 0.8, side: THREE.DoubleSide });
        add(new THREE.BoxGeometry(aw / n, 0.06, 1.4), m, -aw / 2 + (i + 0.5) * (aw / n), 0, 0.7, awning);
      }
      awning.position.set(0, 3.15, 0);
      awning.rotation.x = 0.35;
      front.add(awning);
    } else {
      add(new THREE.BoxGeometry(3.2, 0.15, 1.1), roofMat, 0, 3.25, 0.55, front);
    }

    // enseigne : panneau encadré et éclairé (texte stylisé, ou logo s'il existe)
    const accent = st.awning?.[0] && st.awning[0] !== st.wall ? st.awning[0] : (mosque ? '#e9c46a' : '#ffd166');
    const board = new THREE.Group();
    front.add(board);
    const frameMat = mk({ color: mosque ? '#e9c46a' : st.roof, roughness: 0.4, metalness: 0.3 });
    const frame = add(new THREE.BoxGeometry(1, 1, 0.2), frameMat, 0, 0, 0.1, board);
    const faceMat = mk({ roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.28 });
    const face = add(new THREE.PlaneGeometry(1, 1), faceMat, 0, 0, 0.205, board);
    face.castShadow = false;
    const lampMat = mk({ color: '#fff3c4', emissive: '#ffd166', emissiveIntensity: 0.9 });
    const lamps = [-1, 1].map((sx) => {
      const arm = add(new THREE.BoxGeometry(0.06, 0.06, 0.55), frameMat, 0, 0, 0.3, board);
      const bulb = add(new THREE.SphereGeometry(0.11, 10, 8), lampMat, 0, 0, 0.55, board);
      return { arm, bulb, sx };
    });
    const layoutBoard = (w, h, tex) => {
      faceMat.map?.dispose?.();
      faceMat.map = tex;
      faceMat.emissiveMap = tex;
      faceMat.needsUpdate = true;
      frame.scale.set(w + 0.24, h + 0.24, 1);
      face.scale.set(w, h, 1);
      board.position.set(0, (st.awning ? 4.0 : 3.75) + h / 2, 0.02);
      for (const l of lamps) {
        l.arm.position.set(l.sx * w * 0.3, h / 2 + 0.25, 0.3);
        l.bulb.position.set(l.sx * w * 0.3, h / 2 + 0.2, 0.56);
      }
    };
    const signW = Math.min(FW - 2, 7.5);
    const signH = 1.5;
    layoutBoard(signW, signH, signTexture(b, signW / signH, accent));

    // petite enseigne en drapeau, perpendiculaire à la façade (visible en arrivant par la rue)
    const blade = new THREE.Group();
    blade.position.set(FW / 2 - 0.5, 3.7, 0);
    front.add(blade);
    add(new THREE.BoxGeometry(0.06, 0.06, 0.8), frameMat, 0, 0.62, 0.4, blade);
    const { tex: iconTex } = textCanvas(b.icon, { font: '96px system-ui, sans-serif', bg: accent, height: 140, pad: 22, color: '#fff' });
    const bladeMat = mk({ map: iconTex, roughness: 0.5, emissive: '#ffffff', emissiveMap: iconTex, emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const bladeFace = add(new THREE.PlaneGeometry(1.0, 1.0), bladeMat, 0, 0, 0.8, blade);
    bladeFace.rotation.y = Math.PI / 2;
    bladeFace.castShadow = false;

    // remplace le texte par le logo (appelé quand l'image est chargée)
    const setLogo = (img) => {
      const a = img.width / img.height;
      const h = Math.min(2.6, H - 4.2);
      const w = Math.min(h * a + 0.4, FW - 2);
      layoutBoard(w, h, logoTexture(img, w / h));
    };

    // détails
    const extras = st.extras || [];
    if (extras.includes('flag')) {
      add(new THREE.CylinderGeometry(0.06, 0.08, 7, 8), mk({ color: '#adb5bd', metalness: 0.6, roughness: 0.3 }), FW / 2 + 1.2, 3.5, 1.5, front);
      const colors = ['#0055a4', '#ffffff', '#ef4135'];
      colors.forEach((c, i) => add(new THREE.BoxGeometry(0.55, 1.1, 0.03), mk({ color: c, roughness: 0.8 }), FW / 2 + 1.5 + i * 0.55, 6.3, 1.5, front));
    }
    if (extras.includes('clock')) {
      const clock = add(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 28), mk({ color: '#ffffff', roughness: 0.4 }), 0, H - 1.1, 0.1, front);
      clock.rotation.x = Math.PI / 2;
      add(new THREE.BoxGeometry(0.06, 0.5, 0.04), mk({ color: '#111' }), 0, H - 0.9, 0.18, front);
      const hand = add(new THREE.BoxGeometry(0.4, 0.06, 0.04), mk({ color: '#111' }), 0.18, H - 1.1, 0.18, front);
      hand.castShadow = false;
    }
    if (extras.includes('chimney')) {
      add(new THREE.BoxGeometry(0.9, 2.6, 0.9), mk({ color: '#9c6644', roughness: 0.9 }), W / 2 - 1.6, H + 1.6, 0);
    }
    if (extras.includes('crates')) {
      const cols = ['#e63946', '#2a9d8f', '#ffb703', '#457b9d', '#f77f00', '#06d6a0'];
      let k = 0;
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3 - i; j++) {
            add(new THREE.BoxGeometry(0.9, 0.7, 0.9), mk({ color: cols[k++ % cols.length], roughness: 0.7 }), sx * (FW / 2 - 1.6) + (j - 1) * 0.95 * sx, 0.35 + i * 0.72, 1.4, front);
          }
        }
      }
      // grand rideau métallique de l'entrepôt
      const shutter = add(new THREE.BoxGeometry(4.2, 3.8, 0.15), mk({ color: '#adb5bd', metalness: 0.5, roughness: 0.4 }), -FW / 2 + 4.5, 1.9, 0.05, front);
      shutter.castShadow = false;
    }
    if (extras.includes('fruits')) {
      const fruitCols = ['#e63946', '#f77f00', '#ffd60a', '#80b918', '#9d4edd'];
      for (const sx of [-1, 1]) {
        add(new THREE.BoxGeometry(2.8, 0.8, 1.1), mk({ color: '#a47148', roughness: 0.9 }), sx * 3.2, 0.4, 1.2, front);
        for (let i = 0; i < 12; i++) {
          add(new THREE.SphereGeometry(0.17, 10, 8), mk({ color: fruitCols[(i + (sx > 0 ? 2 : 0)) % fruitCols.length], roughness: 0.5 }),
            sx * 3.2 - 1.15 + (i % 6) * 0.46, 0.92, 0.95 + Math.floor(i / 6) * 0.45, front);
        }
      }
    }

    this.scene.add(g);
    const box = new THREE.Box3(new THREE.Vector3(cx - W / 2, 0, cz - D / 2), new THREE.Vector3(cx + W / 2, H + 3.4, cz + D / 2));
    return { def: b, group: g, mats, doorMat, box, H: mosque ? H * 2.1 : H, badge: null, count: 0, opacity: 1, setLogo };
  }

  // Remplace les enseignes par les logos présents dans public/logos/
  async loadLogos() {
    let available = [];
    try { available = await (await fetch('/logos.json')).json(); } catch { return; }
    for (const bd of this.buildings) {
      const file = available.find((f) => f.replace(/\.[^.]+$/, '').toLowerCase() === bd.def.id);
      if (!file) continue;
      const img = new Image();
      img.onload = () => bd.setLogo(img);
      img.src = `/logos/${file}`;
    }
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
        this.dist = Math.max(5, Math.min(30, this.dist * pinch / d));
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
      this.dist = Math.max(5, Math.min(30, this.dist * (e.deltaY > 0 ? 1.1 : 0.9)));
    }, { passive: false });
  }

  shake(power = 1) { this.shakeT = Math.max(this.shakeT, 0.35 * power); }

  /* ---------- effets ---------- */

  pop(p, text) {
    const sprite = makeSprite(text, 1, { bg: null, color: '#ffd166', font: '900 64px system-ui, sans-serif' });
    sprite.position.set(toX(p.x), (p.h || 0) + 2.4, toZ(p.y));
    this.scene.add(sprite);
    this.effects.push({ obj: sprite, t: 0, life: 0.9, kind: 'text', base: sprite.scale.clone() });
    const mat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true });
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), mat.clone());
      s.position.set(toX(p.x), (p.h || 0) + 1, toZ(p.y));
      const a = Math.random() * Math.PI * 2;
      this.scene.add(s);
      this.effects.push({ obj: s, t: 0, life: 0.6, kind: 'star', v: new THREE.Vector3(Math.cos(a) * 4, 3 + Math.random() * 4, Math.sin(a) * 4) });
    }
  }

  updateEffects(dt) {
    this.effects = this.effects.filter((e) => {
      e.t += dt;
      const u = e.t / e.life;
      if (e.kind === 'text') {
        e.obj.position.y += dt * 1.5;
        const k = u < 0.15 ? 0.5 + (u / 0.15) * 0.8 : 1.3 - (u - 0.15) * 0.4;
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

  // space : 'city' (la ville) ou un intérieur ({ scene, walls, update }) comme la mosquée
  render(dt, t, { players, me, nearId, counts, interior = null }) {
    const scene = interior ? interior.scene : this.scene;
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    const size = this.renderer.getSize(new THREE.Vector2());
    if (size.x !== w || size.y !== h) {
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.fov = w < h ? 72 : 55;
      this.camera.updateProjectionMatrix();
    }

    const seen = new Set();
    for (const p of players) {
      seen.add(p.id);
      let av = this.avatars.get(p.id);
      if (!av) {
        av = new Avatar(p);
        this.avatars.set(p.id, av);
      }
      if (av.group.parent !== scene) scene.add(av.group);
      av.group.visible = true;
      av.update(dt, p);
    }
    for (const [id, av] of this.avatars) if (!seen.has(id)) av.group.visible = false;

    if (interior) interior.update(t);
    else {
      for (const bd of this.buildings) {
        bd.doorMat.emissiveIntensity = bd.def.id === nearId ? 0.35 + Math.sin(t / 150) * 0.25 : 0;
        this.setCount(bd, counts[bd.def.id] || 0);
      }
      this.jet.scale.setScalar(1 + Math.sin(t / 250) * 0.25);
      this.jet.position.y = 2.1 + Math.sin(t / 250) * 0.15;
    }
    this.updateEffects(dt);

    // caméra
    const target = new THREE.Vector3(toX(me.x), 1.2 + Math.min(me.h, 3) * 0.5, toZ(me.y));
    if (this.lastScene !== scene) this.camTarget.copy(target); // changement de lieu : pas de glissement
    this.lastScene = scene;
    this.camTarget.lerp(target, 1 - Math.exp(-dt * 10));
    const occluders = interior ? interior.walls : this.buildings.map((bd) => bd.box);
    const dirFor = (pitch) => new THREE.Vector3(
      Math.sin(this.yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(this.yaw) * Math.cos(pitch),
    );
    const p = new THREE.Vector3();
    const freeDist = (pitch) => {
      const ray = new THREE.Ray(this.camTarget, dirFor(pitch));
      let d = Infinity;
      for (const box of occluders) if (ray.intersectBox(box, p)) d = Math.min(d, p.distanceTo(this.camTarget));
      return d;
    };
    // si un bâtiment cache le joueur, la caméra monte au-dessus des toits ; sinon elle se rapproche
    let wantPitch = 1.45;
    let wantDist = this.dist;
    if (interior) {
      // à l'intérieur : la caméra reste sous le plafond et se rapproche si un mur gêne
      wantPitch = this.pitch;
      wantDist = Math.max(2.2, Math.min(this.dist, freeDist(this.pitch) - 0.4, 5.6 / Math.sin(this.pitch)));
    } else {
      for (let pt = this.pitch; pt <= 1.45; pt += 0.05) {
        if (freeDist(pt) >= this.dist) { wantPitch = pt; break; }
      }
      if (wantPitch === 1.45) wantDist = Math.max(2.5, Math.min(this.dist, freeDist(1.45) - 0.5));
    }
    const kk = 1 - Math.exp(-dt * 5);
    this.curPitch += (wantPitch - this.curPitch) * kk;
    this.curDist = wantDist < this.curDist ? wantDist : this.curDist + (wantDist - this.curDist) * kk;
    this.curDist = Math.min(this.curDist, Math.max(2.5, freeDist(this.curPitch) - 0.5));
    this.camera.position.copy(this.camTarget).addScaledVector(dirFor(this.curPitch), this.curDist);
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const k = this.shakeT * 1.2;
      this.camera.position.add(new THREE.Vector3((Math.random() - 0.5) * k, (Math.random() - 0.5) * k, (Math.random() - 0.5) * k));
    }
    this.camera.lookAt(this.camTarget);

    if (interior) {
      this.renderer.render(scene, this.camera);
      return;
    }

    // le soleil suit le joueur
    this.sun.position.set(this.camTarget.x + 18, 35, this.camTarget.z + 22);
    this.sun.target.position.copy(this.camTarget);

    // bâtiments entre la caméra et le joueur → transparents
    const dir = this.camTarget.clone().sub(this.camera.position);
    const len = dir.length();
    const ray = new THREE.Ray(this.camera.position, dir.normalize());
    const hit = new THREE.Vector3();
    for (const bd of this.buildings) {
      const blocking = ray.intersectBox(bd.box, hit) && hit.distanceTo(this.camera.position) < len - 0.5;
      const goal = blocking ? 0.22 : 1;
      if (Math.abs(goal - bd.opacity) < 0.005 && bd.opacity === goal) continue;
      bd.opacity += (goal - bd.opacity) * (1 - Math.exp(-dt * 10));
      if (Math.abs(goal - bd.opacity) < 0.005) bd.opacity = goal;
      for (const m of bd.mats) {
        m.opacity = bd.opacity;
        m.depthWrite = bd.opacity > 0.98;
      }
    }

    // l'étiquette du rond-point n'apparaît que de loin
    this.pdpLabel.visible = this.camera.position.distanceTo(this.pdpLabel.position) > 22;
    this.renderer.render(this.scene, this.camera);
  }
}
