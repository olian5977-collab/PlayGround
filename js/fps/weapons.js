import * as THREE from 'three';
import { makeFlashTexture } from './textures.js';

/* ─────────────────────────────────────────────────────────────
   WEAPONS — hitscan arsenal with original low-poly viewmodels.
   ───────────────────────────────────────────────────────────── */

export const WEAPONS = {
  pistol: {
    id: 'pistol', name: 'M9 SERVICE PISTOL', short: 'M9', type: 'SIDEARM', kind: 'pistol',
    damage: 34, head: 2.6, rpm: 330, mag: 15, reserveMax: 120, reload: 1.25,
    spread: 0.013, adsSpread: 0.0035, auto: false, pellets: 1, recoil: 0.017,
    range: 90, adsFov: 60, scoped: false, speed: 1.0, ammoPrice: 100, price: 0,
    tracer: 0xffe1a0, shake: 0.012,
  },
  smg: {
    id: 'smg', name: 'MP5 SUBMACHINE GUN', short: 'MP5', type: 'SMG', kind: 'smg',
    damage: 23, head: 2.2, rpm: 800, mag: 30, reserveMax: 210, reload: 1.7,
    spread: 0.021, adsSpread: 0.0085, auto: true, pellets: 1, recoil: 0.011,
    range: 75, adsFov: 58, scoped: false, speed: 1.03, ammoPrice: 250, price: 900,
    tracer: 0xffdda0, shake: 0.009,
  },
  shotgun: {
    id: 'shotgun', name: 'M1912 TRENCH GUN', short: 'M1912', type: 'SHOTGUN', kind: 'shotgun',
    damage: 17, head: 1.8, rpm: 82, mag: 6, reserveMax: 48, reload: 2.45,
    spread: 0.075, adsSpread: 0.05, auto: false, pellets: 9, recoil: 0.055,
    range: 34, adsFov: 62, scoped: false, speed: 0.97, ammoPrice: 300, price: 1400,
    tracer: 0xffc982, shake: 0.03,
  },
  rifle: {
    id: 'rifle', name: 'AK-47 ASSAULT RIFLE', short: 'AK-47', type: 'RIFLE', kind: 'rifle',
    damage: 48, head: 2.5, rpm: 600, mag: 30, reserveMax: 180, reload: 2.15,
    spread: 0.019, adsSpread: 0.0055, auto: true, pellets: 1, recoil: 0.024,
    range: 120, adsFov: 55, scoped: false, speed: 0.95, ammoPrice: 400, price: 2000,
    tracer: 0xffd28a, shake: 0.018,
  },
  sniper: {
    id: 'sniper', name: 'AWP PRECISION RIFLE', short: 'AWP', type: 'SNIPER', kind: 'sniper',
    damage: 165, head: 3.0, rpm: 48, mag: 5, reserveMax: 30, reload: 2.9,
    spread: 0.05, adsSpread: 0.0006, auto: false, pellets: 1, recoil: 0.075,
    range: 200, adsFov: 24, scoped: true, speed: 0.88, ammoPrice: 500, price: 2800,
    tracer: 0xfff0c0, shake: 0.04,
  },
  lmg: {
    id: 'lmg', name: 'M249 SQUAD AUTOMATIC', short: 'M249', type: 'LMG', kind: 'lmg',
    damage: 36, head: 2.0, rpm: 700, mag: 100, reserveMax: 300, reload: 4.2,
    spread: 0.027, adsSpread: 0.011, auto: true, pellets: 1, recoil: 0.019,
    range: 100, adsFov: 57, scoped: false, speed: 0.84, ammoPrice: 600, price: 3200,
    tracer: 0xffd090, shake: 0.016,
  },
};

export const WEAPON_ORDER = ['smg', 'shotgun', 'rifle', 'sniper', 'lmg'];

const PALETTE = {
  gun: new THREE.MeshStandardMaterial({ color: 0x41443e, roughness: 0.52, metalness: 0.34 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xa3a79d, roughness: 0.34, metalness: 0.52 }),
  black: new THREE.MeshStandardMaterial({ color: 0x272a25, roughness: 0.78, metalness: 0.16 }),
  polymer: new THREE.MeshStandardMaterial({ color: 0x35382e, roughness: 0.9, metalness: 0.05 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x7c542e, roughness: 0.65, metalness: 0.02 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x54371d, roughness: 0.72 }),
  glove: new THREE.MeshStandardMaterial({ color: 0x454637, roughness: 0.92 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xa97a57, roughness: 0.85 }),
  sleeve: new THREE.MeshStandardMaterial({ color: 0x727356, roughness: 0.96 }),
  glass: new THREE.MeshStandardMaterial({ color: 0x7fa5a0, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.35 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc09a46, roughness: 0.34, metalness: 0.9 }),
};

let flashTex = null;

function part(group, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  group.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, h, s = 8) => new THREE.CylinderGeometry(r, r, h, s, 1);

function hand(group, x, y, z, rx = 0, ry = 0, rz = 0, scale = 1) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(box(0.085, 0.07, 0.11), PALETTE.glove);
  g.add(palm);
  const wrist = new THREE.Mesh(box(0.075, 0.075, 0.14), PALETTE.skin);
  wrist.position.set(0, -0.015, 0.11); g.add(wrist);
  const sleeve = new THREE.Mesh(box(0.1, 0.1, 0.2), PALETTE.sleeve);
  sleeve.position.set(0, -0.02, 0.24); g.add(sleeve);
  g.position.set(x, y, z); g.rotation.set(rx, ry, rz); g.scale.setScalar(scale);
  group.add(g);
  return g;
}

export function buildWeaponModel(id) {
  const g = new THREE.Group();
  const P = PALETTE;
  let muzzle = new THREE.Vector3(0, 0.02, -0.5);
  let mag = null, slide = null;

  if (id === 'pistol') {
    part(g, box(0.085, 0.075, 0.29), P.gun, 0, 0.01, -0.16);
    part(g, box(0.075, 0.055, 0.2), P.black, 0, -0.045, -0.1);
    part(g, box(0.078, 0.17, 0.105), P.polymer, 0, -0.15, 0.005, -0.16);
    part(g, box(0.082, 0.012, 0.11), P.black, 0, -0.095, -0.02);
    slide = part(g, box(0.09, 0.028, 0.3), P.steel, 0, 0.06, -0.16);
    part(g, box(0.018, 0.02, 0.03), P.black, 0, 0.085, -0.31);
    part(g, box(0.012, 0.025, 0.02), P.black, 0, 0.085, 0.02);
    part(g, cyl(0.014, 0.08, 6), P.steel, 0, 0.015, -0.3, Math.PI / 2);
    hand(g, 0, -0.22, 0.05, -0.25, 0, 0.05);
    hand(g, 0.02, -0.19, -0.03, -0.3, 0, -0.4, 0.8);
    muzzle.set(0, 0.02, -0.35);
  } else if (id === 'smg') {
    part(g, box(0.09, 0.11, 0.42), P.gun, 0, 0, -0.2);
    part(g, box(0.075, 0.05, 0.3), P.black, 0, 0.085, -0.2);
    part(g, cyl(0.026, 0.26, 8), P.steel, 0, 0.01, -0.55, Math.PI / 2);
    part(g, cyl(0.04, 0.16, 8), P.black, 0, 0.01, -0.69, Math.PI / 2);
    part(g, box(0.065, 0.2, 0.1), P.polymer, 0, -0.15, -0.11, 0.12);
    mag = part(g, box(0.06, 0.26, 0.09), P.black, 0, -0.19, -0.3, 0.24);
    part(g, box(0.04, 0.1, 0.16), P.polymer, 0.0, -0.15, 0.06, -0.25);
    part(g, box(0.07, 0.06, 0.22), P.polymer, 0, -0.02, 0.2);
    part(g, box(0.012, 0.05, 0.012), P.steel, 0, 0.11, -0.72);
    part(g, box(0.012, 0.045, 0.02), P.steel, -0.026, 0.122, 0.028);
    part(g, box(0.012, 0.045, 0.02), P.steel, 0.026, 0.122, 0.028);
    part(g, box(0.064, 0.01, 0.02), P.steel, 0, 0.099, 0.028);
    hand(g, 0.005, -0.21, 0.03, -0.2, 0, 0);
    hand(g, -0.01, -0.16, -0.34, 0, 0.15, 0.2, 0.9);
    muzzle.set(0, 0.01, -0.79);
  } else if (id === 'shotgun') {
    part(g, box(0.085, 0.1, 0.36), P.gun, 0, 0, -0.16);
    part(g, cyl(0.028, 0.7, 8), P.steel, 0, 0.045, -0.48, Math.PI / 2);
    part(g, cyl(0.024, 0.54, 8), P.gun, 0, -0.025, -0.42, Math.PI / 2);
    part(g, box(0.07, 0.07, 0.26), P.wood, 0, -0.055, -0.34);
    mag = part(g, box(0.072, 0.075, 0.24), P.woodDark, 0, -0.085, -0.33);
    part(g, box(0.075, 0.18, 0.1), P.woodDark, 0, -0.15, -0.03, -0.2);
    part(g, box(0.08, 0.12, 0.34), P.wood, 0, -0.045, 0.24, 0.06);
    part(g, box(0.06, 0.09, 0.14), P.woodDark, 0, -0.1, 0.04, -0.2);
    part(g, box(0.014, 0.035, 0.014), P.brass, 0, 0.105, -0.78);
    part(g, box(0.012, 0.042, 0.018), P.steel, -0.026, 0.12, 0.03);
    part(g, box(0.012, 0.042, 0.018), P.steel, 0.026, 0.12, 0.03);
    hand(g, 0, -0.2, 0.04, -0.2, 0, 0);
    hand(g, -0.01, -0.12, -0.36, 0, 0, 0.15, 0.9);
    muzzle.set(0, 0.045, -0.85);
  } else if (id === 'rifle') {
    part(g, box(0.09, 0.11, 0.44), P.gun, 0, 0, -0.2);
    part(g, box(0.07, 0.035, 0.24), P.black, 0, 0.085, -0.19);
    part(g, cyl(0.023, 0.46, 8), P.steel, 0, 0.02, -0.63, Math.PI / 2);
    part(g, box(0.08, 0.07, 0.28), P.wood, 0, -0.02, -0.47);
    part(g, box(0.075, 0.16, 0.09), P.woodDark, 0, -0.13, -0.01, -0.22);
    mag = part(g, box(0.07, 0.3, 0.11), P.black, 0, -0.21, -0.22, 0.35);
    part(g, box(0.07, 0.11, 0.36), P.wood, 0, -0.02, 0.21, 0.1);
    part(g, box(0.03, 0.08, 0.06), P.black, 0, 0.1, -0.64);
    part(g, box(0.014, 0.06, 0.014), P.steel, 0, 0.135, -0.64);
    part(g, box(0.014, 0.05, 0.02), P.steel, -0.027, 0.137, 0.035);
    part(g, box(0.014, 0.05, 0.02), P.steel, 0.027, 0.137, 0.035);
    part(g, box(0.068, 0.01, 0.02), P.steel, 0, 0.112, 0.035);
    part(g, box(0.02, 0.05, 0.02), P.steel, 0, 0.13, -0.01);
    hand(g, 0, -0.2, 0.01, -0.2, 0, 0);
    hand(g, -0.01, -0.12, -0.43, 0, 0, 0.1, 0.92);
    muzzle.set(0, 0.02, -0.86);
  } else if (id === 'sniper') {
    part(g, box(0.085, 0.11, 0.5), P.gun, 0, 0, -0.22);
    part(g, cyl(0.022, 0.85, 8), P.steel, 0, 0.025, -0.78, Math.PI / 2);
    part(g, box(0.06, 0.06, 0.18), P.black, 0, 0.03, -1.2);
    part(g, cyl(0.05, 0.34, 10), P.black, 0, 0.12, -0.3, Math.PI / 2);
    part(g, cyl(0.058, 0.05, 10), P.steel, 0, 0.12, -0.48, Math.PI / 2);
    part(g, cyl(0.058, 0.05, 10), P.steel, 0, 0.12, -0.12, Math.PI / 2);
    part(g, box(0.03, 0.03, 0.18), P.black, 0, 0.08, -0.3);
    part(g, box(0.075, 0.15, 0.11), P.polymer, 0, -0.15, 0.02, -0.2);
    mag = part(g, box(0.07, 0.15, 0.1), P.black, 0, -0.16, -0.2, 0.1);
    part(g, box(0.08, 0.12, 0.44), P.polymer, 0, -0.03, 0.3, 0.08);
    part(g, box(0.02, 0.06, 0.02), P.steel, 0, 0.14, -0.3);
    hand(g, 0, -0.21, 0.03, -0.2, 0, 0);
    hand(g, -0.01, -0.12, -0.55, 0, 0, 0.1, 0.9);
    muzzle.set(0, 0.025, -1.3);
  } else if (id === 'lmg') {
    part(g, box(0.13, 0.16, 0.5), P.gun, 0, 0, -0.2);
    part(g, box(0.1, 0.05, 0.3), P.black, 0, 0.11, -0.2);
    part(g, cyl(0.03, 0.55, 8), P.steel, 0, 0.03, -0.68, Math.PI / 2);
    part(g, cyl(0.045, 0.14, 8), P.black, 0, 0.03, -0.95, Math.PI / 2);
    mag = part(g, box(0.16, 0.2, 0.16), P.olive || P.polymer, 0, -0.19, -0.12, 0.05);
    part(g, box(0.08, 0.18, 0.1), P.polymer, 0, -0.17, 0.06, -0.25);
    part(g, box(0.08, 0.14, 0.42), P.polymer, 0, -0.02, 0.32, 0.06);
    part(g, box(0.02, 0.24, 0.02), P.steel, 0.06, -0.2, -0.7, 0.4);
    part(g, box(0.02, 0.24, 0.02), P.steel, -0.06, -0.2, -0.7, -0.4);
    part(g, box(0.04, 0.06, 0.18), P.black, 0, 0.1, 0.2);
    part(g, box(0.016, 0.055, 0.016), P.steel, 0, 0.135, -0.72);
    part(g, box(0.016, 0.055, 0.02), P.steel, -0.032, 0.14, 0.055);
    part(g, box(0.016, 0.055, 0.02), P.steel, 0.032, 0.14, 0.055);
    part(g, box(0.08, 0.012, 0.02), P.steel, 0, 0.11, 0.055);
    hand(g, 0, -0.24, 0.02, -0.22, 0, 0);
    hand(g, -0.01, -0.14, -0.5, 0, 0, 0.1, 1.05);
    muzzle.set(0, 0.03, -1.03);
  }

  if (!flashTex) flashTex = makeFlashTexture();
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flashTex, color: 0xffe2a0, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, opacity: 0,
  }));
  flash.position.copy(muzzle);
  flash.scale.setScalar(0.34);
  flash.visible = false;
  g.add(flash);

  const flashLight = new THREE.PointLight(0xffc06a, 0, 3.5, 2);
  flashLight.position.copy(muzzle);
  g.add(flashLight);

  g.userData = { muzzle, mag, slide, flash, flashLight, baseMuzzle: muzzle.clone() };
  return g;
}

export const WEAPON_RIG = {
  hip: new THREE.Vector3(0.225, -0.17, -0.78),
  ads: new THREE.Vector3(0.0, -0.08, -0.62),
};
