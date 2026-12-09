// Scène 3D de l'intérieur de la mosquée.
import * as THREE from 'three';
import { S, toX, toZ, makeSprite } from '../city3d.js';
import { MOSQUE, M_ZONES } from './interior.js';

const WALL_H = 7.5;

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// Tapis de prière : une rangée = une bande avec des arcs tournés vers la qibla
const carpetTex = () => canvasTex(128, 160, (c, w, h) => {
  c.fillStyle = '#8c1c2b';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#a3263a';
  c.beginPath();
  c.moveTo(14, h - 12);
  c.lineTo(14, 52);
  c.quadraticCurveTo(w / 2, -6, w - 14, 52);
  c.lineTo(w - 14, h - 12);
  c.closePath();
  c.fill();
  c.strokeStyle = '#e9c46a';
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = '#e9c46a';
  c.fillRect(0, h - 6, w, 6); // ligne de rangée
  c.fillStyle = '#1b4332';
  c.beginPath();
  c.arc(w / 2, 70, 9, 0, Math.PI * 2);
  c.fill();
}, [30, 20]);

// Zellige / carrelage
const tileTex = (a, b, rep) => canvasTex(128, 128, (c, w, h) => {
  c.fillStyle = a;
  c.fillRect(0, 0, w, h);
  c.fillStyle = b;
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
    c.save();
    c.translate(x, y);
    for (let i = 0; i < 2; i++) {
      c.rotate(Math.PI / 4);
      c.fillRect(-22, -22, 44, 44);
    }
    c.restore();
  }
  c.strokeStyle = 'rgba(255,255,255,.5)';
  c.lineWidth = 2;
  c.strokeRect(0, 0, w, h);
}, rep);

function calligraphy(text, w = 2048, h = 256) {
  return canvasTex(w, h, (c) => {
    c.fillStyle = '#1b4332';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e9c46a';
    c.lineWidth = 10;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = '#e9c46a';
    c.font = `700 ${Math.round(h * 0.5)}px "Amiri", "Scheherazade New", "Noto Naskh Arabic", "Traditional Arabic", serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.direction = 'rtl';
    c.fillText(text, w / 2, h / 2 + 6);
  });
}

export function buildMosqueScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2b2118');
  const walls = [];
  const markers = [];

  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
  // boîte posée au sol à partir d'un rectangle de la carte
  const box = (x, y, w, h, height, mat, y0 = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, height, h * S), mat);
    m.position.set(toX(x + w / 2), y0 + height / 2, toZ(y + h / 2));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const floor = (x, y, w, h, mat, elev = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(toX(x + w / 2), elev, toZ(y + h / 2));
    scene.add(m);
    return m;
  };
  const at = (x, y) => new THREE.Vector3(toX(x), 0, toZ(y));

  // ---------- lumière ----------
  scene.add(new THREE.HemisphereLight('#fff6e5', '#7a5c3a', 1.7));
  const sun = new THREE.DirectionalLight('#fff1d6', 1.2);
  sun.position.copy(at(700, 200)).add(new THREE.Vector3(0, 20, 0));
  sun.target.position.copy(at(300, 300));
  scene.add(sun, sun.target);

  // ---------- sols ----------
  const H = MOSQUE.hall;
  const carpet = carpetTex();
  carpet.repeat.set(H.w * S, (H.h * S) / 1.25);
  floor(H.x, H.y, H.w, H.h, std('#ffffff', { map: carpet, roughness: 1 }), 0.01);
  floor(212, 480, 388, 220, std('#e8dcc6', { roughness: 0.3, metalness: 0.05 }), 0.005); // entrée en marbre
  box(212, 476, 388, 6, 0.08, std('#7a4a1c'));                                         // bord du tapis
  const wuduFloor = tileTex('#e0f2fe', '#38bdf8', [10, 10]);
  floor(MOSQUE.wudu.x, MOSQUE.wudu.y, MOSQUE.wudu.w, MOSQUE.wudu.h, std('#ffffff', { map: wuduFloor, roughness: 0.4 }), 0.006);
  // tapis spécial devant le mihrab
  floor(270, 60, 60, 90, std('#1b4332', { roughness: 1 }), 0.02);
  floor(276, 66, 48, 78, std('#2d6a4f', { roughness: 1 }), 0.025);

  // ---------- murs ----------
  const wallMat = std('#f3ead7', { roughness: 0.9 });
  const T = 20;
  const wallBox = (x, y, w, h) => {
    const m = box(x, y, w, h, WALL_H, wallMat);
    walls.push(new THREE.Box3().setFromObject(m));
    return m;
  };
  wallBox(-T, -T, MOSQUE.w + 2 * T, T);                                    // nord (qibla)
  wallBox(-T, 0, T, MOSQUE.h);                                             // ouest
  wallBox(MOSQUE.w, 0, T, MOSQUE.h);                                       // est
  wallBox(-T, MOSQUE.h, MOSQUE.door.x + T, T);                             // sud gauche
  wallBox(MOSQUE.door.x + MOSQUE.door.w, MOSQUE.h, MOSQUE.w - MOSQUE.door.x - MOSQUE.door.w + T, T);
  box(MOSQUE.door.x, MOSQUE.h, MOSQUE.door.w, T, WALL_H - 3.2, wallMat, 3.2); // linteau
  // porte
  const door = box(MOSQUE.door.x + 4, MOSQUE.h - 2, MOSQUE.door.w - 8, 4, 3.0, std('#7a4a1c', { roughness: 0.6 }));
  door.position.y = 1.5;

  // soubassement en zellige
  const zellige = tileTex('#0f766e', '#f8fafc', [1, 1]);
  const band = (x, y, w, h, along) => {
    const t = zellige.clone();
    t.needsUpdate = true;
    t.repeat.set((along * S) / 1.2, 1);
    box(x, y, w, h, 1.3, std('#ffffff', { map: t, roughness: 0.3 }));
  };
  band(0, 0, MOSQUE.w, 2, MOSQUE.w);
  band(0, 0, 2, MOSQUE.h, MOSQUE.h);
  band(MOSQUE.w - 2, 0, 2, MOSQUE.h, MOSQUE.h);

  // plafond avec un dôme au-dessus de la salle
  const domeC = at(300, 240);
  const domeR = 5.5;
  const ceiling = new THREE.Mesh(new THREE.RingGeometry(domeR, 40, 64), std('#efe3c8', { side: THREE.DoubleSide }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(domeC.x, WALL_H, domeC.z);
  scene.add(ceiling);
  const domeTex = canvasTex(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0f766e');
    g.addColorStop(1, '#134e4a');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e9c46a';
    c.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      c.beginPath();
      c.moveTo((i * w) / 16, h);
      c.lineTo((i * w) / 16, 0);
      c.stroke();
    }
    for (let y = 30; y < h; y += 50) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(w, y);
      c.stroke();
    }
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(domeR, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', { map: domeTex, side: THREE.BackSide, emissive: '#0f766e', emissiveIntensity: 0.25 }));
  dome.position.set(domeC.x, WALL_H, domeC.z);
  scene.add(dome);
  const gold = std('#e9c46a', { metalness: 0.7, roughness: 0.3 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(domeR, 0.15, 10, 64), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(domeC.x, WALL_H, domeC.z);
  scene.add(rim);

  // lustre
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, WALL_H + domeR - 4.8, 6), gold);
  cable.position.set(domeC.x, (WALL_H + domeR + 4.8) / 2, domeC.z);
  scene.add(cable);
  for (const [r, y] of [[1.9, 4.8], [1.2, 5.4]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 8, 48), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(domeC.x, y, domeC.z);
    scene.add(ring);
    const bulbMat = std('#fff3c4', { emissive: '#ffd166', emissiveIntensity: 1.4 });
    const n = Math.round(r * 8);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat);
      b.position.set(domeC.x + Math.cos(a) * r, y + 0.12, domeC.z + Math.sin(a) * r);
      scene.add(b);
    }
  }
  const lamp = new THREE.PointLight('#ffd9a0', 90, 40, 1.4);
  lamp.position.set(domeC.x, 4.5, domeC.z);
  scene.add(lamp);

  // ---------- colonnes ----------
  for (const [px, py] of MOSQUE.pillars) {
    const p = at(px, py);
    const r = MOSQUE.pillarR * S;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, WALL_H, 20), std('#f8f1e3', { roughness: 0.5 }));
    col.position.set(p.x, WALL_H / 2, p.z);
    scene.add(col);
    for (const y of [0.15, WALL_H - 0.4]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.35, 0.3, 20), gold);
      c.position.set(p.x, y, p.z);
      scene.add(c);
    }
  }

  // ---------- fenêtres en arc ----------
  const winMat = std('#bae6fd', { emissive: '#7dd3fc', emissiveIntensity: 0.7, roughness: 0.1 });
  const archWin = (x, z, rotY) => {
    const g = new THREE.Group();
    const rect = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), winMat);
    rect.position.y = 4.2;
    const top = new THREE.Mesh(new THREE.CircleGeometry(0.7, 20, 0, Math.PI), winMat);
    top.position.y = 5.3;
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 20, Math.PI), gold);
    frame.position.y = 5.3;
    g.add(rect, top, frame);
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    scene.add(g);
  };
  for (const y of [90, 420, 560]) {
    archWin(toX(0) + 0.06, toZ(y), Math.PI / 2);
    archWin(toX(MOSQUE.w) - 0.06, toZ(y), -Math.PI / 2);
  }
  for (const x of [120, 480]) archWin(toX(x), toZ(0) + 0.06, 0);

  // ---------- mihrab ----------
  const m = at(300, 0);
  const mihrab = new THREE.Group();
  mihrab.position.set(m.x, 0, m.z + 0.05);
  scene.add(mihrab);
  const green = std('#1b4332', { roughness: 0.6 });
  const recess = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), green);
  recess.position.y = 1.7;
  const recessTop = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32, 0, Math.PI), green);
  recessTop.position.y = 3.4;
  const arch = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.14, 10, 40, Math.PI), gold);
  arch.position.set(0, 3.4, 0.05);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.4, 0.2), gold);
  sideL.position.set(-1.42, 1.7, 0.05);
  const sideR = sideL.clone();
  sideR.position.x = 1.42;
  const lampM = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), std('#fff3c4', { emissive: '#ffd166', emissiveIntensity: 1.5 }));
  lampM.position.set(0, 3.0, 0.4);
  mihrab.add(recess, recessTop, arch, sideL, sideR, lampM);
  // bandeau calligraphié
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.75), std('#ffffff', { map: calligraphy('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'), emissive: '#ffffff', emissiveIntensity: 0.15 }));
  cal.position.set(m.x, 6.0, m.z + 0.06);
  scene.add(cal);

  // ---------- minbar (escalier vers le nord) ----------
  const wood = std('#8b5a2b', { roughness: 0.6 });
  for (let i = 0; i < 6; i++) {
    const h = 0.35 * (i + 1);
    box(352, 80 - (i + 1) * 12, 46, 12, h, wood);
  }
  box(350, 0, 4, 80, 2.6, wood);
  box(396, 0, 4, 80, 2.6, wood);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), gold);
  canopy.position.set(toX(375), 3.4, toZ(8));
  scene.add(canopy);
  for (const dx of [-0.6, 0.6]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), gold);
    post.position.set(toX(375) + dx, 2.75, toZ(8));
    scene.add(post);
  }

  // ---------- bibliothèque (douas, hadiths) — mur est ----------
  const bookColors = ['#7f1d1d', '#1e3a8a', '#065f46', '#78350f', '#4c1d95', '#0f766e', '#9a3412'];
  const shelf = (x, y, w, h, faceDir, colors) => {
    box(x, y, w, h, 2.8, std('#6b4226', { roughness: 0.7 }));
    const faceX = faceDir < 0 ? toX(x) - 0.01 : toX(x + w) + 0.01;
    // tous les livres d'une étagère en un seul objet (beaucoup plus léger pour les téléphones)
    const books = [];
    for (let level = 0; level < 4; level++) {
      const y0 = 0.25 + level * 0.65;
      let z = toZ(y) + 0.15;
      while (z < toZ(y + h) - 0.2) {
        const bw = 0.09 + Math.random() * 0.08;
        const bh = 0.38 + Math.random() * 0.15;
        books.push({ x: faceX + faceDir * 0.12, y: y0 + bh / 2, z: z + bw / 2, bw, bh, c: colors[Math.floor(Math.random() * colors.length)] });
        z += bw + 0.015;
      }
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, h * S - 0.2), std('#4a2c17'));
      plank.position.set(faceX + faceDir * 0.14, y0 - 0.03, toZ(y + h / 2));
      scene.add(plank);
    }
    const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), std('#ffffff', { roughness: 0.6 }), books.length);
    const mtx = new THREE.Matrix4();
    books.forEach((b, i) => {
      mtx.compose(new THREE.Vector3(b.x, b.y, b.z), new THREE.Quaternion(), new THREE.Vector3(0.28, b.bh, b.bw));
      inst.setMatrixAt(i, mtx);
      inst.setColorAt(i, new THREE.Color(b.c));
    });
    scene.add(inst);
  };
  shelf(575, 180, 25, 160, -1, bookColors);
  // armoire du Coran (mur ouest) : livres verts et dorés, vitrine, porte-Coran
  shelf(0, 180, 25, 160, 1, ['#14532d', '#166534', '#a16207', '#14532d']);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(160 * S - 0.3, 2.5), std('#bfdbfe', { transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.3 }));
  glass.rotation.y = Math.PI / 2;
  glass.position.set(toX(25) + 0.33, 1.45, toZ(260));
  scene.add(glass);
  // porte-Coran (rahla) avec un Coran ouvert
  const rahla = new THREE.Group();
  rahla.position.set(toX(45), 0, toZ(260));
  for (const a of [0.5, -0.5]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.8, 0.45), wood);
    leg.rotation.x = a;
    leg.position.y = 0.35;
    rahla.add(leg);
  }
  for (const s of [-1, 1]) {
    const page = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.3, 0.26), std('#fdf6e3'));
    page.position.set(0.05, 0.78, s * 0.13);
    page.rotation.x = s * 0.35;
    page.rotation.z = 0.5;
    rahla.add(page);
  }
  rahla.rotation.y = 0;
  scene.add(rahla);

  // ---------- coin des ablutions ----------
  const tileMat = std('#ffffff', { map: tileTex('#e0f2fe', '#0ea5e9', [4, 1]), roughness: 0.3 });
  box(0, 480, 140, 12, 1.6, tileMat);
  box(200, 480, 12, 220, 1.6, tileMat);
  box(0, 510, 30, 170, 0.5, std('#cbd5e1', { roughness: 0.4 }));                 // banc
  box(28, 512, 6, 166, 0.12, std('#38bdf8', { roughness: 0.1, metalness: 0.2 }), 0.42); // rigole d'eau
  const steel = std('#d1d5db', { metalness: 0.9, roughness: 0.2 });
  for (let i = 0; i < 6; i++) {
    const y = 525 + i * 28;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 8), steel);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(toX(0) + 0.18, 1.15, toZ(y));
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.18, 8), steel);
    spout.position.set(toX(0) + 0.34, 1.05, toZ(y));
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), steel);
    knob.position.set(toX(0) + 0.1, 1.3, toZ(y));
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.32, 14), std('#64748b'));
    stool.position.set(toX(62), 0.16, toZ(y));
    scene.add(pipe, spout, knob, stool);
  }

  // ---------- étagères à chaussures ----------
  const shoeColors = ['#111827', '#7c2d12', '#e5e7eb', '#1d4ed8', '#9f1239'];
  for (const [x, w] of [[380, 140], [215, 50]]) {
    box(x, 680, w, 20, 1.0, std('#8b5a2b'));
    for (let sx = x + 8; sx < x + w - 8; sx += 16) {
      for (const y0 of [0.25, 0.65]) {
        if (Math.random() < 0.35) continue;
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.1, 0.4), std(shoeColors[Math.floor(Math.random() * shoeColors.length)]));
        shoe.position.set(toX(sx), y0 + 0.08 + 0.32, toZ(686));
        scene.add(shoe);
      }
    }
  }

  // ---------- repères des zones d'action ----------
  const markMat = new THREE.MeshBasicMaterial({ color: '#ffd166', transparent: true, opacity: 0.8 });
  for (const z of M_ZONES) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.85, 40), markMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(toX(z.mark[0]), 0.04, toZ(z.mark[1]));
    scene.add(ring);
    markers.push(ring);
    const label = makeSprite(`${z.icon} ${z.title}`, 0.55, { bg: 'rgba(27,67,50,.92)', color: '#ffe8a3', font: '700 52px system-ui, sans-serif' });
    label.position.set(toX(z.mark[0]), z.id === 'pray' ? 2.5 : 3.3, toZ(z.mark[1]));
    scene.add(label);
  }

  return {
    scene,
    walls,
    update(t) {
      const k = 0.55 + Math.sin(t / 400) * 0.3;
      for (const r of markers) r.material.opacity = k;
    },
  };
}
