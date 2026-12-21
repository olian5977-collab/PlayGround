import * as THREE from '../vendor/three.module.min.js';
import { glowTexture } from './textures.js';

// All stats are tuned for round-based play. Distances in metres, angles in radians.
export const WEAPONS = {
  m1911: {
    id: 'm1911', name: 'M1911', type: 'Pistol', cost: 0, damage: 46, rpm: 430, auto: false,
    mag: 8, reserve: 80, reload: 1.45, spread: 0.008, adsSpread: 0.0025, recoil: 0.032,
    pellets: 1, range: 70, pen: 0, color: '#9aa0a6', desc: 'Reliable sidearm. 8 rounds.'
  },
  mp5: {
    id: 'mp5', name: 'MP5', type: 'SMG', cost: 1000, damage: 52, rpm: 800, auto: true,
    mag: 30, reserve: 150, reload: 2.0, spread: 0.024, adsSpread: 0.007, recoil: 0.013,
    pellets: 1, range: 55, pen: 0, color: '#7d8790', desc: 'Fast, controllable fire.'
  },
  ak47: {
    id: 'ak47', name: 'AK-47', type: 'Assault Rifle', cost: 1200, damage: 92, rpm: 600, auto: true,
    mag: 30, reserve: 180, reload: 2.35, spread: 0.021, adsSpread: 0.006, recoil: 0.026,
    pellets: 1, range: 85, pen: 0, color: '#9a6b3c', desc: 'Hard-hitting automatic rifle.'
  },
  m16: {
    id: 'm16', name: 'M16', type: 'Assault Rifle', cost: 1200, damage: 78, rpm: 720, auto: true,
    mag: 30, reserve: 180, reload: 2.2, spread: 0.016, adsSpread: 0.004, recoil: 0.018,
    pellets: 1, range: 88, pen: 0, color: '#5b6067', desc: 'Accurate burst-capable rifle.'
  },
  spas12: {
    id: 'spas12', name: 'SPAS-12', type: 'Shotgun', cost: 1500, damage: 24, rpm: 175, auto: false,
    mag: 8, reserve: 48, reload: 2.6, spread: 0.075, adsSpread: 0.055, recoil: 0.06,
    pellets: 8, range: 32, pen: 0, color: '#43474c', desc: 'Devastating at close range.'
  },
  rpd: {
    id: 'rpd', name: 'RPD', type: 'Light Machine Gun', cost: 1500, damage: 82, rpm: 660, auto: true,
    mag: 100, reserve: 200, reload: 4.0, spread: 0.03, adsSpread: 0.008, recoil: 0.019,
    pellets: 1, range: 90, pen: 0, color: '#4b5157', desc: '100-round belt-fed power.'
  },
  raygun: {
    id: 'raygun', name: 'Ray Gun', type: 'Wonder Weapon', cost: 0, damage: 320, rpm: 300, auto: false,
    mag: 20, reserve: 120, reload: 2.8, spread: 0.006, adsSpread: 0.002, recoil: 0.04,
    pellets: 1, range: 100, pen: 0, color: '#65ff9e', desc: 'Alien technology. Splash damage.',
    splash: 260, splashRadius: 3.6
  }
};

const PAP_NAMES = {
  m1911: 'Mustang & Sally', mp5: 'MP115 Kollider', ak47: 'Anarchist',
  m16: 'Skullcrusher', spas12: 'Synthesizer', rpd: 'Predator', raygun: 'Ray Gun Mark II'
};

export function getDef(inst) {
  const base = WEAPONS[inst.id];
  if (!inst.upgraded) return base;
  const key = `pap-${inst.id}`;
  if (base._pap) return base._pap;
  const up = {
    ...base,
    name: PAP_NAMES[inst.id] || `Upgraded ${base.name}`,
    upgraded: true,
    damage: Math.round(base.damage * (base.splash ? 2.1 : 2.5)),
    mag: Math.ceil(base.mag * 1.5),
    reserve: Math.ceil(base.reserve * 2),
    reload: base.reload * 0.85,
    recoil: base.recoil * 0.8,
    spread: base.spread * 0.72,
    adsSpread: base.adsSpread * 0.7,
    splash: base.splash ? base.splash * 2.2 : 0,
    splashRadius: base.splashRadius ? base.splashRadius * 1.25 : 0,
    desc: 'Pack-a-Punched. ' + base.desc
  };
  Object.defineProperty(base, '_pap', { value: up, enumerable: false });
  return up;
}

export function makeWeaponInstance(id, upgraded = false) {
  const def = getDef({ id, upgraded });
  return { id, upgraded, ammo: def.mag, reserve: def.reserve };
}

const MAT = {
  metal: new THREE.MeshStandardMaterial({ color: 0x25282d, metalness: 0.8, roughness: 0.36 }),
  metalLight: new THREE.MeshStandardMaterial({ color: 0x4a5058, metalness: 0.72, roughness: 0.42 }),
  black: new THREE.MeshStandardMaterial({ color: 0x121417, metalness: 0.35, roughness: 0.6 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x5c3d23, metalness: 0.05, roughness: 0.85 }),
  woodDark: new THREE.MeshStandardMaterial({ color: 0x3b2717, metalness: 0.05, roughness: 0.9 }),
  polymer: new THREE.MeshStandardMaterial({ color: 0x1a1d20, metalness: 0.15, roughness: 0.72 }),
  skin: new THREE.MeshStandardMaterial({ color: 0xa9795e, metalness: 0.0, roughness: 0.86 }),
  glove: new THREE.MeshStandardMaterial({ color: 0x232323, metalness: 0.1, roughness: 0.9 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xb58c3c, metalness: 0.9, roughness: 0.3 }),
  green: new THREE.MeshStandardMaterial({ color: 0x2c4a35, metalness: 0.3, roughness: 0.6 }),
  papMetal: new THREE.MeshStandardMaterial({ color: 0x2b4a44, metalness: 0.85, roughness: 0.3, emissive: 0x0a2b24, emissiveIntensity: 0.8 }),
  glowGreen: new THREE.MeshStandardMaterial({ color: 0x72ff9f, emissive: 0x2bff77, emissiveIntensity: 3.2, metalness: 0.2, roughness: 0.3 }),
  glowCyan: new THREE.MeshStandardMaterial({ color: 0x67ffe0, emissive: 0x18ffd0, emissiveIntensity: 2.5, metalness: 0.3, roughness: 0.3 })
};

function box(parent, w, h, d, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function cyl(parent, r1, r2, len, mat, x, y, z, rx = Math.PI / 2, ry = 0, rz = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function buildHands(group, leftZ = -0.2, leftY = -0.06, pap = false) {
  const handMat = pap ? MAT.glove : MAT.skin;
  // right hand on grip
  box(group, 0.075, 0.105, 0.105, handMat, 0.01, -0.105, 0.03, -0.15, 0.05, -0.08);
  box(group, 0.04, 0.055, 0.09, handMat, -0.035, -0.09, 0.005, -0.1, 0.1, -0.2);
  // left support hand
  box(group, 0.085, 0.085, 0.13, handMat, -0.005, leftY, leftZ, -0.08, 0.06, 0.1);
  box(group, 0.035, 0.06, 0.075, handMat, 0.035, leftY + 0.015, leftZ + 0.025, -0.1, 0, 0.15);
  // forearm
  box(group, 0.095, 0.095, 0.24, pap ? MAT.black : MAT.skin, 0.03, -0.17, 0.18, 0.35, 0, 0.02);
}

export function buildWeaponModel(id, upgraded = false) {
  const g = new THREE.Group();
  const metal = upgraded ? MAT.papMetal : MAT.metal;
  const light = upgraded ? MAT.papMetal : MAT.metalLight;
  const accent = upgraded ? MAT.glowCyan : MAT.brass;
  let muzzle, mag, pump = null, slide = null, leftZ = -0.2, leftY = -0.06;

  if (id === 'm1911') {
    box(g, 0.055, 0.062, 0.27, metal, 0, 0.015, -0.11);
    slide = box(g, 0.052, 0.026, 0.285, light, 0, 0.058, -0.12);
    cyl(g, 0.012, 0.012, 0.28, MAT.black, 0, 0.02, -0.15);
    box(g, 0.052, 0.11, 0.075, MAT.woodDark, 0, -0.085, 0.015, -0.18);
    mag = box(g, 0.032, 0.1, 0.045, MAT.metalLight, 0, -0.1, 0.01, -0.18);
    box(g, 0.02, 0.025, 0.04, MAT.black, 0, 0.03, 0.01);
    box(g, 0.012, 0.02, 0.018, MAT.metalLight, 0, 0.082, -0.25);
    box(g, 0.03, 0.018, 0.02, MAT.metalLight, 0, 0.082, 0.02);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, -0.3); g.add(muzzle);
    leftZ = -0.01; leftY = -0.1;
  } else if (id === 'mp5') {
    box(g, 0.075, 0.085, 0.34, metal, 0, 0, -0.1);
    cyl(g, 0.021, 0.021, 0.3, MAT.black, 0, 0.012, -0.28);
    cyl(g, 0.034, 0.034, 0.17, light, 0, 0.012, -0.25);
    box(g, 0.045, 0.06, 0.11, MAT.polymer, 0, -0.07, -0.02, -0.1);
    mag = box(g, 0.04, 0.15, 0.065, MAT.metalLight, 0, -0.12, -0.12, 0.16);
    box(g, 0.05, 0.04, 0.16, MAT.polymer, 0, -0.02, -0.26);
    box(g, 0.03, 0.05, 0.2, MAT.black, 0, -0.01, 0.14);
    box(g, 0.05, 0.09, 0.03, MAT.black, 0, -0.03, 0.25);
    box(g, 0.03, 0.035, 0.045, MAT.metalLight, 0, 0.065, -0.1);
    box(g, 0.018, 0.03, 0.02, MAT.metalLight, 0, 0.07, 0.02);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.012, -0.44); g.add(muzzle);
    leftZ = -0.25; leftY = -0.055;
  } else if (id === 'ak47') {
    box(g, 0.07, 0.095, 0.36, metal, 0, 0, -0.06);
    box(g, 0.065, 0.075, 0.2, MAT.wood, 0, 0.005, -0.29);
    cyl(g, 0.014, 0.014, 0.42, MAT.black, 0, 0.025, -0.42);
    cyl(g, 0.02, 0.02, 0.16, light, 0, 0.058, -0.36);
    mag = box(g, 0.048, 0.18, 0.08, upgraded ? MAT.glowCyan : MAT.metalLight, 0, -0.13, -0.13, 0.35);
    box(g, 0.04, 0.1, 0.055, MAT.woodDark, 0, -0.1, 0.02, -0.12);
    box(g, 0.055, 0.11, 0.28, MAT.wood, 0, -0.02, 0.25, 0.04);
    box(g, 0.05, 0.065, 0.12, MAT.black, 0, 0.005, 0.08);
    box(g, 0.02, 0.04, 0.02, MAT.metalLight, 0, 0.075, -0.53);
    box(g, 0.026, 0.03, 0.03, MAT.metalLight, 0, 0.08, 0.02);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.025, -0.64); g.add(muzzle);
    leftZ = -0.33; leftY = -0.03;
  } else if (id === 'm16') {
    box(g, 0.07, 0.095, 0.34, MAT.polymer, 0, 0, -0.08);
    box(g, 0.062, 0.065, 0.23, MAT.polymer, 0, -0.005, -0.3);
    cyl(g, 0.013, 0.013, 0.34, MAT.black, 0, 0.02, -0.48);
    box(g, 0.035, 0.055, 0.22, MAT.black, 0, 0.085, -0.12);
    box(g, 0.025, 0.03, 0.14, MAT.black, 0, 0.13, -0.1);
    mag = box(g, 0.045, 0.16, 0.075, MAT.metalLight, 0, -0.13, -0.11, 0.12);
    box(g, 0.05, 0.09, 0.06, MAT.polymer, 0, -0.09, 0.03, -0.15);
    box(g, 0.055, 0.09, 0.25, MAT.polymer, 0, 0.0, 0.22);
    box(g, 0.02, 0.035, 0.02, MAT.metalLight, 0, 0.075, -0.63);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, -0.66); g.add(muzzle);
    leftZ = -0.34; leftY = -0.02;
  } else if (id === 'spas12') {
    box(g, 0.08, 0.09, 0.32, MAT.metalLight, 0, 0, -0.06);
    cyl(g, 0.022, 0.022, 0.5, MAT.black, 0, 0.028, -0.4);
    cyl(g, 0.02, 0.02, 0.38, MAT.metal, 0, -0.02, -0.36);
    box(g, 0.07, 0.07, 0.16, MAT.polymer, 0, -0.005, -0.32);
    pump = box(g, 0.085, 0.075, 0.18, MAT.polymer, 0, -0.005, -0.32);
    box(g, 0.055, 0.09, 0.055, MAT.polymer, 0, -0.08, 0.0, -0.12);
    box(g, 0.065, 0.1, 0.28, MAT.polymer, 0, -0.015, 0.2);
    box(g, 0.02, 0.025, 0.02, MAT.metalLight, 0, 0.06, -0.6);
    box(g, 0.05, 0.03, 0.1, MAT.metal, 0, 0.06, -0.16);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.028, -0.66); g.add(muzzle);
    leftZ = -0.34; leftY = -0.02;
  } else if (id === 'rpd') {
    box(g, 0.09, 0.11, 0.4, MAT.metal, 0, 0, -0.08);
    cyl(g, 0.016, 0.016, 0.48, MAT.black, 0, 0.02, -0.46);
    cyl(g, 0.028, 0.028, 0.14, MAT.metalLight, 0, 0.02, -0.4);
    const drum = cyl(g, 0.105, 0.105, 0.075, MAT.metalLight, 0, -0.11, -0.12, 0, 0, Math.PI / 2, 14);
    drum.rotation.z = Math.PI / 2;
    mag = drum;
    box(g, 0.06, 0.09, 0.06, MAT.polymer, 0, -0.1, 0.04, -0.15);
    box(g, 0.07, 0.1, 0.24, MAT.polymer, 0, -0.01, 0.24);
    box(g, 0.035, 0.045, 0.14, MAT.black, 0, 0.08, -0.1);
    box(g, 0.02, 0.16, 0.02, MAT.metal, -0.03, -0.12, -0.44, 0, 0, 0.2);
    box(g, 0.02, 0.16, 0.02, MAT.metal, 0.03, -0.12, -0.44, 0, 0, -0.2);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.02, -0.72); g.add(muzzle);
    leftZ = -0.32; leftY = -0.03;
  } else if (id === 'raygun') {
    box(g, 0.1, 0.09, 0.3, MAT.metalLight, 0, 0, -0.06);
    box(g, 0.075, 0.07, 0.18, upgraded ? MAT.papMetal : MAT.green, 0, 0.01, -0.25);
    cyl(g, 0.045, 0.06, 0.16, MAT.metal, 0, 0.01, -0.38);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), MAT.glowGreen);
    bulb.position.set(0, 0.01, -0.47); g.add(bulb);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06 + i * 0.012, 0.008, 6, 12), MAT.glowCyan);
      ring.position.set(0, 0.01, -0.3 - i * 0.055);
      g.add(ring);
    }
    cyl(g, 0.024, 0.024, 0.16, MAT.metal, 0, 0.055, -0.1);
    box(g, 0.05, 0.12, 0.06, MAT.polymer, 0, -0.09, 0.01, -0.12);
    box(g, 0.06, 0.09, 0.2, MAT.green, 0, -0.015, 0.19);
    muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.01, -0.52); g.add(muzzle);
    leftZ = -0.2; leftY = -0.05;
  }

  buildHands(g, leftZ, leftY, upgraded);

  // muzzle flash card
  const flashMat = new THREE.MeshBasicMaterial({
    map: glowTexture('#ffd9a0'), transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  });
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), flashMat);
  flash.position.copy(muzzle.position);
  flash.position.z -= 0.02;
  flash.visible = false;
  g.add(flash);

  g.userData = { id, upgraded, muzzle, mag, pump, slide, flash, flashMat, hands: true };
  return g;
}
