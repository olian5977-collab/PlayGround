import * as THREE from '../vendor/three.module.min.js';
import {
  concreteTexture, floorTexture, metalTexture, woodTexture, hazardTexture,
  brickTexture, labelTexture, questionTexture, glowTexture, makeMat
} from './textures.js';
import { buildWeaponModel, getDef } from './weapons.js';
import { buildMetro, buildDocks } from './maps.js';

export const MAP = {
  X_MIN: -27, X_MAX: 27, Z_MIN: -22, Z_MAX: 22,
  WALL_H: 4.8, OUTER_H: 5.6, T: 0.4, DECK_Y: 3.2,
  SPAWN: { x: 0, z: 18.4, yaw: 0 }
};

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const matCache = new Map();

function tiled(baseTex, w, h, color = 0xffffff) {
  const rx = Math.max(1, Math.round(w / 3.2));
  const ry = Math.max(1, Math.round(h / 3.2));
  const key = `${baseTex.uuid}-${rx}-${ry}-${color}`;
  if (matCache.has(key)) return matCache.get(key);
  const t = baseTex.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial({ map: t, color });
  matCache.set(key, m);
  return m;
}

function addCollider(world, x1, x2, z1, z2, y1, y2, extra = {}) {
  const c = {
    x1: Math.min(x1, x2), x2: Math.max(x1, x2),
    z1: Math.min(z1, z2), z2: Math.max(z1, z2),
    y1, y2, ...extra
  };
  world.colliders.push(c);
  return c;
}

function addFloor(world, x1, x2, z1, z2, y, extra = {}) {
  const f = {
    x1: Math.min(x1, x2), x2: Math.max(x1, x2),
    z1: Math.min(z1, z2), z2: Math.max(z1, z2),
    y, heightAt: () => y, ...extra
  };
  world.floors.push(f);
  return f;
}

function addRamp(world, x1, x2, zStart, zEnd, yStart, yEnd) {
  // walkable sloped surface rising linearly from (zStart, yStart) to (zEnd, yEnd)
  const z1 = Math.min(zStart, zEnd), z2 = Math.max(zStart, zEnd);
  const span = zEnd - zStart;
  const f = {
    x1, x2, z1, z2,
    y: Math.min(yStart, yEnd),
    ramp: true,
    heightAt: (x, z) => {
      const t = span === 0 ? 0 : (z - zStart) / span;
      return yStart + THREE.MathUtils.clamp(t, 0, 1) * (yEnd - yStart);
    }
  };
  world.floors.push(f);
  return f;
}

function meshBox(world, parent, w, h, d, mat, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (opts.rotY) m.rotation.y = opts.rotY;
  if (opts.rotX) m.rotation.x = opts.rotX;
  if (opts.rotZ) m.rotation.z = opts.rotZ;
  m.castShadow = opts.castShadow !== false;
  m.receiveShadow = opts.receiveShadow !== false;
  parent.add(m);
  if (opts.detail) world.detail.push(m);
  return m;
}

function labelPlane(world, parent, lines, opts = {}) {
  const tex = labelTexture(lines, opts);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(opts.wm || 2, opts.hm || 1),
    new THREE.MeshBasicMaterial({ map: tex, transparent: false, toneMapped: false })
  );
  m.position.set(opts.x || 0, opts.y || 0, opts.z || 0);
  m.rotation.y = opts.rotY || 0;
  if (opts.rotX) m.rotation.x = opts.rotX;
  parent.add(m);
  return m;
}

function createWorld(scene, quality, def) {
  const world = {
    scene, id: def.id, def, group: new THREE.Group(), skyGroup: new THREE.Group(),
    colliders: [], floors: [], zones: [], gates: {},
    doors: [], barriers: [], interactables: [], detail: [], lights: [], lamps: [],
    quality, powered: false, powerLevel: 0, time: 0,
    elevator: null, box: null, pap: null, perks: [], powerSwitch: null,
    moon: null, moonCore: null, stars: null, city: null,
    gateVersion: 0,
    deckY: MAP.DECK_Y,
    spawn: { ...MAP.SPAWN },
    bounds: { xMin: MAP.X_MIN, xMax: MAP.X_MAX, zMin: MAP.Z_MIN, zMax: MAP.Z_MAX },
    deckNav: [], stairs: [], spawnDoor: null, spawnBarriers: [],
    menuCamera: { radius: 27, height: 12.5, target: [0, 1.2, 2] },
    emergencyLights: [], poweredLights: []
  };
  scene.add(world.group);
  scene.add(world.skyGroup);
  setupMaterials(world);
  return world;
}

function setupMaterials(world) {
  const concrete = concreteTexture(7, '#3b3e43', 2, 2);
  const concreteDark = concreteTexture(31, '#2d3035', 2, 2);
  const brick = brickTexture();
  const metal = metalTexture(3, '#343a42');
  const metalDark = metalTexture(9, '#24282e');
  const wood = woodTexture(5, '#5a4329');
  const hazard = hazardTexture();
  const floorTex = floorTexture(13);

  const matConcrete = makeMat(concrete);
  const matBrick = makeMat(brick);
  const matMetal = makeMat(metal);
  const matMetalDark = makeMat(metalDark);
  const matWood = makeMat(wood);
  const matHazard = makeMat(hazard);
  const matDark = new THREE.MeshLambertMaterial({ color: 0x17191d });
  const matBlack = new THREE.MeshLambertMaterial({ color: 0x0a0b0d });
  const matSand = new THREE.MeshLambertMaterial({ color: 0x6d6652 });
  const matRust = new THREE.MeshLambertMaterial({ color: 0x5c3c28 });
  const matOrange = new THREE.MeshLambertMaterial({ color: 0x9b5b23 });
  const matRed = new THREE.MeshLambertMaterial({ color: 0x7c211c });
  const matGlowRed = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
  const matGlowGreen = new THREE.MeshBasicMaterial({ color: 0x6dff9b, toneMapped: false });
  const matGlowCyan = new THREE.MeshBasicMaterial({ color: 0x61ffe0, toneMapped: false });
  const matGlowYellow = new THREE.MeshBasicMaterial({ color: 0xffd45c, toneMapped: false });

  world.textures = { concrete, concreteDark, brick, metal, metalDark, wood, hazard, floorTex };
  world.materials = {
    concrete: matConcrete, brick: matBrick, metal: matMetal, metalDark: matMetalDark, wood: matWood,
    hazard: matHazard, dark: matDark, black: matBlack, sand: matSand, rust: matRust, orange: matOrange,
    red: matRed, glowRed: matGlowRed, glowGreen: matGlowGreen, glowCyan: matGlowCyan, glowYellow: matGlowYellow
  };
  world.helpers = { meshBox, labelPlane, addCollider, addFloor, addRamp, tiled };
}

function buildRooftop(world, quality) {
  const { meshBox, labelPlane, addCollider, addFloor, addRamp, tiled } = world.helpers;
  const M = world.materials;
  const concrete = world.textures.concrete;
  const brick = world.textures.brick;
  const floorTex = world.textures.floorTex;
  const matConcrete = M.concrete, matBrick = M.brick, matMetal = M.metal, matMetalDark = M.metalDark;
  const matWood = M.wood, matHazard = M.hazard, matDark = M.dark, matBlack = M.black;
  const matSand = M.sand, matRust = M.rust, matOrange = M.orange, matRed = M.red;
  const matGlowRed = M.glowRed, matGlowGreen = M.glowGreen, matGlowCyan = M.glowCyan, matGlowYellow = M.glowYellow;

  const floors = [
    { x1: -9, x2: 9, z1: 12.5, z2: 22, name: 'T ROOFTOP' },
    { x1: -14, x2: 14, z1: -6, z2: 12.5, name: 'CONSTRUCTION YARD' },
    { x1: -27, x2: -14, z1: -6, z2: 12.5, name: 'WEST WING' },
    { x1: 14, x2: 27, z1: -6, z2: 12.5, name: 'B SITE' },
    { x1: -27, x2: 27, z1: -22, z2: -6, name: 'A SITE' }
  ];
  world.zones = floors.map(f => ({ ...f, y: 0 }));

  for (const f of floors) {
    const w = f.x2 - f.x1, d = f.z2 - f.z1;
    const mesh = meshBox(world, world.group, w, 0.18, d,
      new THREE.MeshLambertMaterial({ map: (() => { const t = floorTex.clone(); t.needsUpdate = true; t.repeat.set(w / 4, d / 4); return t; })() }),
      (f.x1 + f.x2) / 2, -0.09, (f.z1 + f.z2) / 2, { receiveShadow: true, castShadow: false });
    addFloor(world, f.x1, f.x2, f.z1, f.z2, 0);
    // shootable floor slab
    addCollider(world, f.x1, f.x2, f.z1, f.z2, -0.3, 0.005, { floor: true });
    // hazard trim along some edges
    if (f.name !== 'T ROOFTOP') {
      meshBox(world, world.group, w, 0.09, 0.22, matHazard, (f.x1 + f.x2) / 2, 0.045, f.z1 + 0.2, { detail: true, castShadow: false });
    }
  }

  // ===================== WALLS =====================
  const H = MAP.WALL_H;
  const TH = MAP.T;

  function wallX(z, x1, x2, opts = {}) {
    const len = x2 - x1;
    if (len <= 0.01) return;
    const h = opts.h ?? H;
    const y0 = opts.y0 ?? 0;
    const m = tiled(opts.brick ? brick : concrete, len, h, opts.color ?? 0xffffff);
    meshBox(world, world.group, len, h, TH, m, (x1 + x2) / 2, y0 + h / 2, z);
    if (opts.collide !== false) addCollider(world, x1, x2, z - TH / 2, z + TH / 2, y0, y0 + h, { kind: 'wall' });
    if (opts.trim) {
      meshBox(world, world.group, len, 0.55, 0.08, matHazard, (x1 + x2) / 2, 0.32, z + TH / 2 + 0.04, { detail: true, castShadow: false });
    }
    // top cap
    meshBox(world, world.group, len, 0.12, TH + 0.12, matMetalDark, (x1 + x2) / 2, y0 + h + 0.06, z, { detail: true, castShadow: false });
  }
  function wallZ(x, z1, z2, opts = {}) {
    const len = z2 - z1;
    if (len <= 0.01) return;
    const h = opts.h ?? H;
    const y0 = opts.y0 ?? 0;
    const m = tiled(opts.brick ? brick : concrete, len, h, opts.color ?? 0xffffff);
    meshBox(world, world.group, TH, h, len, m, x, y0 + h / 2, (z1 + z2) / 2);
    if (opts.collide !== false) addCollider(world, x - TH / 2, x + TH / 2, z1, z2, y0, y0 + h, { kind: 'wall' });
    if (opts.trim) {
      meshBox(world, world.group, 0.08, 0.55, len, matHazard, x + TH / 2 + 0.04, 0.32, (z1 + z2) / 2, { detail: true, castShadow: false });
    }
    meshBox(world, world.group, TH + 0.12, 0.12, len, matMetalDark, x, y0 + h + 0.06, (z1 + z2) / 2, { detail: true, castShadow: false });
  }

  // outer south (spawn)
  wallX(22, -9, 9, { h: MAP.OUTER_H });
  // spawn side walls with zombie windows
  wallZ(-9, 12.5, 15.5, { h: MAP.OUTER_H });
  wallZ(-9, 18.5, 22, { h: MAP.OUTER_H });
  wallZ(9, 12.5, 15.5, { h: MAP.OUTER_H });
  wallZ(9, 18.5, 22, { h: MAP.OUTER_H });
  // south boundary of west wing / east wing and spawn-yard
  wallX(12.5, -27, -9, { h: MAP.OUTER_H });
  wallX(12.5, -9, -1.5, { trim: true });
  wallX(12.5, 1.5, 9, { trim: true });
  wallX(12.5, 9, 27, { h: MAP.OUTER_H });
  // west outer wall with barriers at z 2..5 and -18..-15
  wallZ(-27, -22, -18, { h: MAP.OUTER_H, trim: true });
  wallZ(-27, -15, 2, { h: MAP.OUTER_H, trim: true });
  wallZ(-27, 5, 12.5, { h: MAP.OUTER_H, trim: true });
  // east outer wall
  wallZ(27, -22, -18, { h: MAP.OUTER_H, trim: true });
  wallZ(27, -15, 2, { h: MAP.OUTER_H, trim: true });
  wallZ(27, 5, 12.5, { h: MAP.OUTER_H, trim: true });
  // north outer wall with central barrier
  wallX(-22, -27, -1.5, { h: MAP.OUTER_H, trim: true });
  wallX(-22, 1.5, 27, { h: MAP.OUTER_H, trim: true });
  // yard / west divider x=-14: barrier -4.5..-1.5, door 0.5..3.5
  wallZ(-14, -6, -4.5, { trim: true });
  wallZ(-14, -1.5, 0.5);
  wallZ(-14, 3.5, 12.5);
  // yard / east divider
  wallZ(14, -6, -4.5, { trim: true });
  wallZ(14, -1.5, 0.5);
  wallZ(14, 3.5, 12.5);
  // north divider z=-6: open west passage [-23,-19.5], barrier [-11,-8], door [-1.5,1.5], open east [19.5,23]
  wallX(-6, -27, -23, { trim: true });
  wallX(-6, -19.5, -11);
  wallX(-6, -8, -1.5);
  wallX(-6, 1.5, 19.5);
  wallX(-6, 23, 27, { trim: true });

  // brick accent panels near spawn
  meshBox(world, world.group, 6, 2.4, 0.08, matBrick, 0, 1.4, 21.75, { detail: true, castShadow: false });
  labelPlane(world, world.group, 'T ROOFTOP', {
    x: 0, y: 3.5, z: 21.72, rotY: Math.PI, wm: 4.4, hm: 1.1, bg: '#141518', fg: '#d7d1c2', accent: '#a83228', sub: 'VERTIGO // SURVIVE'
  });

  // ===================== UPPER DECKS =====================
  const deckY = MAP.DECK_Y;
  const deckMat = new THREE.MeshLambertMaterial({ color: 0x3a3d42, map: floorTex.clone() });
  deckMat.map.repeat.set(4, 3); deckMat.map.needsUpdate = true;
  const deckSide = matMetalDark;
  const deckRects = {
    west: [{ x1: -27, x2: -14.6, z1: -6, z2: 3.2 }],
    east: [
      { x1: 14.6, x2: 22.5, z1: -6, z2: 3.2 },
      { x1: 22.5, x2: 26.5, z1: -1.5, z2: 3.2 },
      { x1: 26.5, x2: 27, z1: -5.5, z2: -1.5 },
      { x1: 22.5, x2: 26.5, z1: -6, z2: -5.5 }
    ]
  };
  function deckPlatform(r) {
    const w = r.x2 - r.x1, d = r.z2 - r.z1;
    meshBox(world, world.group, w, 0.28, d, deckMat, (r.x1 + r.x2) / 2, deckY - 0.14, (r.z1 + r.z2) / 2, { receiveShadow: true });
    meshBox(world, world.group, w, 0.3, 0.12, deckSide, (r.x1 + r.x2) / 2, deckY - 0.3, r.z2, { detail: true });
    addFloor(world, r.x1, r.x2, r.z1, r.z2, deckY);
    addCollider(world, r.x1, r.x2, r.z1, r.z2, deckY - 0.28, deckY, { floor: true });
  }
  deckRects.west.forEach(deckPlatform);
  deckRects.east.forEach(deckPlatform);

  function railing(x1, z1, x2, z2, baseY = deckY) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    meshBox(world, world.group, horizontal ? len : 0.1, 0.08, horizontal ? 0.1 : len, matMetal, cx, baseY + 1.02, cz, { detail: true });
    meshBox(world, world.group, horizontal ? len : 0.06, 0.06, horizontal ? 0.06 : len, matMetalDark, cx, baseY + 0.55, cz, { detail: true });
    const n = Math.max(2, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      meshBox(world, world.group, 0.075, 1.05, 0.075, matMetal, x1 + (x2 - x1) * t, baseY + 0.52, z1 + (z2 - z1) * t, { detail: true });
    }
    if (horizontal) addCollider(world, x1, x2, cz - 0.1, cz + 0.1, baseY, baseY + 1.1, { kind: 'rail' });
    else addCollider(world, cx - 0.1, cx + 0.1, z1, z2, baseY, baseY + 1.1, { kind: 'rail' });
  }
  railing(-27, -6, -14.6, -6);
  railing(-14.6, -6, -14.6, 3.2);
  railing(-23.5, 3.2, -14.6, 3.2);
  railing(14.6, -6, 27, -6);
  railing(14.6, -6, 14.6, 3.2);
  railing(14.6, 3.2, 23.5, 3.2);
  // hazard trim around the elevator opening on the upper deck (no collision so the lift is usable)
  meshBox(world, world.group, 4.0, 0.04, 0.12, matHazard, 24.5, deckY + 0.02, -1.52, { detail: true, castShadow: false });
  meshBox(world, world.group, 0.12, 0.04, 4.0, matHazard, 22.52, deckY + 0.02, -3.5, { detail: true, castShadow: false });
  meshBox(world, world.group, 0.12, 0.04, 4.0, matHazard, 26.48, deckY + 0.02, -3.5, { detail: true, castShadow: false });
  // deck ceiling strip lights
  for (const [x, z] of [[-20, 7], [20, 7], [-20, -2], [20, -2]]) {
    const tube = meshBox(world, world.group, 1.4, 0.08, 0.16, new THREE.MeshBasicMaterial({ color: 0xd7e9ff, toneMapped: false }), x, 2.95, z, { detail: true, castShadow: false });
    world.lamps.push({ mesh: tube, base: 0x334455, on: 0, flicker: Math.random() * 10 });
  }

  // ===================== STAIRS =====================
  function stairs(cx) {
    const x1 = cx - 1.5, x2 = cx + 1.5;
    const zTop = 3.2, zBottom = 8.4;
    const steps = 16;
    const stepD = (zBottom - zTop) / steps;
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * (deckY / steps);
      const z = zBottom - stepD * (i + 0.5);
      meshBox(world, world.group, 3.0, top, stepD + 0.02, matConcrete, cx, top / 2, z, { receiveShadow: true });
    }
    addRamp(world, x1, x2, zBottom, zTop, 0, deckY);
    // stringers / side walls
    meshBox(world, world.group, 0.16, deckY + 0.9, zBottom - zTop, matConcrete, x1 - 0.08, (deckY + 0.9) / 2, (zTop + zBottom) / 2);
    meshBox(world, world.group, 0.16, deckY + 0.9, zBottom - zTop, matConcrete, x2 + 0.08, (deckY + 0.9) / 2, (zTop + zBottom) / 2);
    addCollider(world, x1 - 0.16, x1, zTop, zBottom, 0, deckY + 0.9, { kind: 'rail' });
    addCollider(world, x2, x2 + 0.16, zTop, zBottom, 0, deckY + 0.9, { kind: 'rail' });
    // handrails
    const ang = Math.atan2(deckY, zBottom - zTop);
    for (const x of [x1 + 0.08, x2 - 0.08]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, Math.hypot(deckY, 5.2), 6), matMetal);
      rail.position.set(x, deckY / 2 + 0.95, (zTop + zBottom) / 2);
      rail.rotation.x = Math.PI / 2 - ang;
      rail.castShadow = true;
      world.group.add(rail);
    }
    labelPlane(world, world.group, 'ROOF ACCESS', {
      x: cx, y: 1.4, z: zBottom + 0.02, rotY: Math.PI, wm: 2.2, hm: 0.5, bg: '#16181a', fg: '#cfc7b8', accent: '#9b2b23', sub: 'STAIRS'
    });
  }
  stairs(-25);
  stairs(25);

  // ===================== EXTERIOR SPAWN LEDGES =====================
  const ledges = [
    [-14, -9, 13.5, 20.5], [9, 14, 13.5, 20.5],
    [-32, -27, 0, 7], [27, 32, 0, 7],
    [-4, 4, -27, -22], [-32, -27, -20.5, -12.5], [27, 32, -20.5, -12.5]
  ];
  for (const [x1, x2, z1, z2] of ledges) {
    const w = x2 - x1, d = z2 - z1;
    meshBox(world, world.group, w, 0.3, d, matConcrete, (x1 + x2) / 2, -0.15, (z1 + z2) / 2, { receiveShadow: true });
    addFloor(world, x1, x2, z1, z2, 0);
    // low parapet on far edge
    if (x2 <= -27) meshBox(world, world.group, 0.35, 0.9, d, matConcrete, x1 + 0.1, 0.45, (z1 + z2) / 2, { detail: true });
    if (x1 >= 27) meshBox(world, world.group, 0.35, 0.9, d, matConcrete, x2 - 0.1, 0.45, (z1 + z2) / 2, { detail: true });
    if (z2 <= -22) meshBox(world, world.group, w, 0.9, 0.35, matConcrete, (x1 + x2) / 2, 0.45, z1 + 0.1, { detail: true });
  }

  world.deckNav = [
    { x1: -27, x2: -14.6, z1: -6, z2: 3.2 },
    { x1: 14.6, x2: 22.5, z1: -6, z2: 3.2 },
    { x1: 22.5, x2: 26.5, z1: -1.5, z2: 3.2 },
    { x1: 26.5, x2: 27, z1: -5.5, z2: -1.5 },
    { x1: 22.5, x2: 26.5, z1: -6, z2: -5.5 }
  ];
  world.stairs = [
    { x: -25, zTop: 3.2, zBottom: 8.4, yTop: deckY },
    { x: 25, zTop: 3.2, zBottom: 8.4, yTop: deckY }
  ];
  world.menuCamera = { radius: 28, height: 13, target: [0, 1.2, 2] };

  buildGates(world);
  world.spawnDoor = world.gates.door_spawn;
  world.spawnBarriers = [world.gates.B_spawn_w, world.gates.B_spawn_e];
  buildProps(world);
  buildMachines(world);
  buildLighting(world, quality);
  buildSky(world.scene, world, quality);
}

export const MAPS = [
  {
    id: 'rooftop', name: 'VERTIGO ROOFTOP', tag: 'CONSTRUCTION SITE', difficulty: 'STANDARD', accent: '#e0a63a',
    desc: 'The original multi-level construction site. Rooftop spawn, twin staircases, upper decks, service lift and A/B bomb sites.',
    build: buildRooftop
  },
  {
    id: 'metro', name: 'METRO TERMINAL', tag: 'UNDERGROUND STATION', difficulty: 'TIGHT QUARTERS', accent: '#4fd1c5',
    desc: 'Abandoned subway terminal with a central concourse, twin platforms, mezzanine decks and dark service tunnels.',
    build: buildMetro
  },
  {
    id: 'docks', name: 'CARGO DOCKS', tag: 'NIGHT HARBOR', difficulty: 'OPEN ARENA', accent: '#ff7a59',
    desc: 'Sprawling harbor yard with warehouses, shipping containers, north pier and catwalk decks under sodium lights.',
    build: buildDocks
  }
];

export function buildWorld(scene, quality = 'high', mapId = 'rooftop') {
  const def = MAPS.find(m => m.id === mapId) || MAPS[0];
  const world = createWorld(scene, quality, def);
  def.build(world, quality);

  world.setQuality = (q) => {
    world.quality = q;
    for (const m of world.detail) m.visible = q !== 'low';
    if (world.stars) world.stars.visible = q !== 'low';
    for (const l of world.lights) l.visible = q !== 'low' || l.userData.essential;
  };

  world.setPowered = (on) => {
    world.powered = on;
    if (on) audioPowerHook(world);
  };

  world.update = (dt, game) => {
    world.time += dt;
    updateGates(world, dt, game);
    updateLights(world, dt);
    updateMachines(world, dt, game);
  };

  attachWorldQueries(world);
  world.setQuality(quality);
  world.nav = buildNav(world);

  return world;
}

export function disposeWorld(scene, world) {
  if (!world) return;
  scene.remove(world.group);
  scene.remove(world.skyGroup);
  for (const l of world.lights) if (l.parent) l.parent.remove(l);
  if (world.dirLight && world.dirLight.target && world.dirLight.target.parent) {
    world.dirLight.target.parent.remove(world.dirLight.target);
  }
  const seen = new Set();
  for (const root of [world.group, world.skyGroup]) {
    root.traverse(o => {
      if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    });
  }
  if (world.stars && world.stars.geometry && !seen.has(world.stars.geometry)) world.stars.geometry.dispose();
}

// audio hook is injected by game to avoid import cycle
let audioPowerHook = () => {};
export function setWorldAudioHooks(hooks) { audioPowerHook = hooks.powerOn || (() => {}); }

function buildGates(world) {
  const { meshBox, labelPlane, addCollider } = world.helpers;
  const M = world.materials;
  const g = world.group;

  // ---------------- doors ----------------
  const doorDefs = [
    { id: 'door_spawn', label: 'ROOFTOP ACCESS', cost: 500, x: 0, z: 12.5, axis: 'x', width: 3.0, face: 1 },
    { id: 'door_west', label: 'WEST WING', cost: 750, x: -14, z: 2.0, axis: 'z', width: 3.0, face: 1 },
    { id: 'door_east', label: 'B SITE', cost: 750, x: 14, z: 2.0, axis: 'z', width: 3.0, face: -1 },
    { id: 'door_north', label: 'A SITE', cost: 1000, x: 0, z: -6, axis: 'x', width: 3.0, face: 1 }
  ];
  for (const d of doorDefs) {
    const grp = new THREE.Group();
    grp.position.set(d.x, 0, d.z);
    g.add(grp);
    const alongX = d.axis === 'x';
    const slab = meshBox(world, grp, alongX ? d.width : 0.16, 3.75, alongX ? 0.16 : d.width, M.metalDark, 0, 1.88, 0);
    // hazard band
    meshBox(world, grp, alongX ? d.width : 0.18, 0.3, alongX ? 0.18 : d.width, M.hazard, 0, 0.55, 0, { detail: true });
    // bars
    for (let i = -1; i <= 1; i++) {
      if (alongX) meshBox(world, grp, 0.1, 2.8, 0.2, M.metal, i * d.width * 0.28, 1.9, 0, { detail: true });
      else meshBox(world, grp, 0.2, 2.8, 0.1, M.metal, 0, 1.9, i * d.width * 0.28, { detail: true });
    }
    const signRot = alongX ? (d.face > 0 ? 0 : Math.PI) : (d.face > 0 ? Math.PI / 2 : -Math.PI / 2);
    const signOff = alongX ? (d.face > 0 ? 0.1 : -0.1) : (d.face > 0 ? 0.1 : -0.1);
    labelPlane(world, grp, d.label, {
      x: alongX ? 0 : signOff, y: 2.45, z: alongX ? signOff : 0, rotY: signRot,
      wm: Math.min(2.2, d.width * 0.82), hm: 0.62, bg: '#171a1c', fg: '#e6dfcf', accent: '#b58c2c',
      sub: `$${d.cost} // LOCKED`
    });
    // red status lamp
    const lamp = meshBox(world, grp, 0.09, 0.09, 0.09, M.glowRed, alongX ? d.width * 0.36 : signOff * 1.3, 2.95, alongX ? signOff * 1.3 : d.width * 0.36, { detail: true, castShadow: false });
    lamp.userData.essential = true;

    const door = {
      id: d.id, kind: 'door', label: d.label, cost: d.cost, open: false, openT: 0,
      group: grp, slab, lamp, axis: d.axis,
      position: new THREE.Vector3(d.x, 1.5, d.z),
      isOpen() { return this.open; },
      collider: null
    };
    const half = d.width / 2;
    if (alongX) door.collider = addCollider(world, d.x - half, d.x + half, d.z - 0.22, d.z + 0.22, 0, 3.8, { gate: door, kind: 'door' });
    else door.collider = addCollider(world, d.x - 0.22, d.x + 0.22, d.z - half, d.z + half, 0, 3.8, { gate: door, kind: 'door' });
    world.doors.push(door);
    world.gates[d.id] = door;
    world.interactables.push({
      id: d.id, kind: 'door', position: door.position.clone(), radius: 3.0,
      getPrompt: () => door.open ? null : `Open ${door.label}  •  $${door.cost}`,
      use: (game) => game.openDoor(door),
      mesh: slab
    });
  }

  // ---------------- zombie barricades ----------------
  const barrierDefs = [
    { id: 'B_spawn_w', axis: 'z', x: -9, z1: 15.5, z2: 18.5, out: [-1, 0], inside: [-7.2, 17], outside: [-11.6, 17] },
    { id: 'B_spawn_e', axis: 'z', x: 9, z1: 15.5, z2: 18.5, out: [1, 0], inside: [7.2, 17], outside: [11.6, 17] },
    { id: 'B_yard_w', axis: 'z', x: -14, z1: -4.5, z2: -1.5, out: [-1, 0], inside: [-12.1, -3], outside: [-16.0, -3] },
    { id: 'B_yard_e', axis: 'z', x: 14, z1: -4.5, z2: -1.5, out: [1, 0], inside: [12.1, -3], outside: [16.0, -3] },
    { id: 'B_yard_n', axis: 'x', x1: -11, x2: -8, z: -6, out: [0, -1], inside: [-9.5, -4.2], outside: [-9.5, -8.4] },
    { id: 'B_west_w', axis: 'z', x: -27, z1: 2, z2: 5, out: [-1, 0], inside: [-25.2, 3.5], outside: [-29.4, 3.5] },
    { id: 'B_east_e', axis: 'z', x: 27, z1: 2, z2: 5, out: [1, 0], inside: [25.2, 3.5], outside: [29.4, 3.5] },
    { id: 'B_north_n', axis: 'x', x1: -1.5, x2: 1.5, z: -22, out: [0, -1], inside: [0, -20.2], outside: [0, -24.2] },
    { id: 'B_north_w', axis: 'z', x: -27, z1: -18, z2: -15, out: [-1, 0], inside: [-25.2, -16.5], outside: [-29.4, -16.5] },
    { id: 'B_north_e', axis: 'z', x: 27, z1: -18, z2: -15, out: [1, 0], inside: [25.2, -16.5], outside: [29.4, -16.5] }
  ];

  for (const b of barrierDefs) {
    const alongX = b.axis === 'x';
    const x1 = alongX ? b.x1 : b.x - 0.25;
    const x2 = alongX ? b.x2 : b.x + 0.25;
    const z1 = alongX ? b.z - 0.25 : b.z1;
    const z2 = alongX ? b.z + 0.25 : b.z2;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const gap = alongX ? (b.x2 - b.x1) : (b.z2 - b.z1);
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    g.add(grp);
    const planks = [];
    for (let i = 0; i < 6; i++) {
      const y = 0.38 + i * 0.45;
      let m;
      if (alongX) {
        m = meshBox(world, grp, gap + 0.45, 0.34, 0.1, M.wood, (Math.random() - 0.5) * 0.18, y, (Math.random() - 0.5) * 0.09, { detail: true });
        m.rotation.z = (Math.random() - 0.5) * 0.12;
      } else {
        m = meshBox(world, grp, 0.1, 0.34, gap + 0.45, M.wood, (Math.random() - 0.5) * 0.09, y, (Math.random() - 0.5) * 0.18, { detail: true });
        m.rotation.x = (Math.random() - 0.5) * 0.12;
      }
      m.userData.baseRot = m.rotation.clone();
      planks.push(m);
    }
    // side splinter boards
    for (const s of [-1, 1]) {
      if (alongX) meshBox(world, grp, 0.22, 3.2, 0.18, M.woodDark || M.wood, s * gap / 2, 1.6, 0, { detail: true });
      else meshBox(world, grp, 0.18, 3.2, 0.22, M.wood, 0, 1.6, s * gap / 2, { detail: true });
    }
    const barrier = {
      id: b.id, kind: 'barrier', axis: b.axis, planks: 6, maxPlanks: 6,
      gap: { x1, x2, z1, z2 }, center: new THREE.Vector3(cx, 1.4, cz),
      out: new THREE.Vector3(b.out[0], 0, b.out[1]),
      insidePos: new THREE.Vector3(b.inside[0], 0, b.inside[1]),
      outsidePos: new THREE.Vector3(b.outside[0], 0, b.outside[1]),
      group: grp, plankMeshes: planks, hitTimer: 0,
      isOpen() { return this.planks <= 0; },
      collider: null
    };
    if (alongX) barrier.collider = addCollider(world, x1, x2, cz - 0.28, cz + 0.28, 0, 3.4, { gate: barrier, kind: 'barrier' });
    else barrier.collider = addCollider(world, cx - 0.28, cx + 0.28, z1, z2, 0, 3.4, { gate: barrier, kind: 'barrier' });
    world.barriers.push(barrier);
    world.gates[b.id] = barrier;
    world.interactables.push({
      id: b.id, kind: 'barrier', position: barrier.center.clone().add(new THREE.Vector3(0, -0.2, 0)), radius: 3.1,
      getPrompt: () => barrier.planks < barrier.maxPlanks ? `Rebuild Barrier  •  ${barrier.planks}/6` : null,
      use: (game) => game.repairBarrier(barrier),
      mesh: planks[0]
    });
  }
}

function buildProps(world) {
  const { meshBox, labelPlane, addCollider } = world.helpers;
  const M = world.materials;
  const g = world.group;

  function crate(x, z, size = 1.2, y = 0, rotY = 0, stack = 1) {
    for (let i = 0; i < stack; i++) {
      const s = size * (1 - i * 0.12);
      meshBox(world, g, s, s, s, M.wood, x, y + s / 2 + i * size * 0.95, z, { rotY, detail: true });
      meshBox(world, g, s + 0.04, 0.08, s + 0.04, M.metalDark, x, y + s + i * size * 0.95, z, { rotY, detail: true });
    }
    addCollider(world, x - size / 2, x + size / 2, z - size / 2, z + size / 2, y, y + size * stack, { kind: 'crate' });
  }
  function barrel(x, z, y = 0) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.95, 10), M.rust);
    m.position.set(x, y + 0.475, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.035, 4, 10), M.metalDark);
    ring.rotation.x = Math.PI / 2; ring.position.set(x, y + 0.7, z); g.add(ring);
    addCollider(world, x - 0.34, x + 0.34, z - 0.34, z + 0.34, y, y + 0.95, { kind: 'barrel' });
  }
  function sandbags(x, z, len = 2, rotY = 0) {
    for (let i = 0; i < 4; i++) {
      const xx = x + (i % 2 ? 0.22 : -0.22) * Math.cos(rotY);
      const zz = z + (i % 2 ? 0.22 : -0.22) * Math.sin(rotY);
      meshBox(world, g, 0.8, 0.28, 0.48, M.sand, xx, 0.15 + i * 0.27, zz, { rotY: rotY + (Math.random() - 0.5) * 0.2, detail: true });
    }
    addCollider(world, x - 0.7, x + 0.7, z - 0.45, z + 0.45, 0, 1.1, { kind: 'sandbag' });
  }
  function pillar(x, z, h = 4.8, size = 0.7) {
    meshBox(world, g, size, h, size, M.concrete, x, h / 2, z);
    meshBox(world, g, size + 0.16, 0.2, size + 0.16, M.metalDark, x, 0.1, z, { detail: true });
    // exposed rebar on top
    for (let i = 0; i < 3; i++) {
      meshBox(world, g, 0.035, 0.5, 0.035, M.rust, x + (i - 1) * 0.18, h + 0.22, z + 0.1, { detail: true });
    }
    addCollider(world, x - size / 2, x + size / 2, z - size / 2, z + size / 2, 0, h, { kind: 'pillar' });
  }
  function scaffold(x, z, w = 4, d = 2.5, h = 4.6) {
    const poleMat = M.metal;
    const xs = [x - w / 2, x + w / 2];
    const zs = [z - d / 2, z + d / 2];
    for (const px of xs) for (const pz of zs) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 6), poleMat);
      m.position.set(px, h / 2, pz); m.castShadow = true; g.add(m);
    }
    for (const y of [1.2, 2.4, 3.6]) {
      meshBox(world, g, w, 0.07, 0.07, poleMat, x, y, zs[0], { detail: true });
      meshBox(world, g, w, 0.07, 0.07, poleMat, x, y, zs[1], { detail: true });
      meshBox(world, g, 0.07, 0.07, d, poleMat, xs[0], y, z, { detail: true });
      meshBox(world, g, 0.07, 0.07, d, poleMat, xs[1], y, z, { detail: true });
    }
    meshBox(world, g, w, 0.12, d, M.wood, x, 3.1, z, { detail: true });
    for (const px of xs) for (const pz of zs) addCollider(world, px - 0.1, px + 0.1, pz - 0.1, pz + 0.1, 0, h, { kind: 'scaffold' });
  }
  function pipes(x, z, len, rotY = 0, y = 3.6) {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, len, 6), M.rust);
      m.rotation.z = Math.PI / 2; m.rotation.y = rotY;
      m.position.set(x, y + i * 0.18, z + i * 0.02);
      g.add(m);
    }
  }
  function hangingBulb(x, z, y = 3.0) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false }));
    bulb.position.set(x, y, z); g.add(bulb);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 4), M.black);
    wire.position.set(x, y + 0.6, z); g.add(wire);
    world.lamps.push({ mesh: bulb, base: 0xffd58a, on: 0, flicker: Math.random() * 10, point: true });
  }

  // ===== T ROOFTOP =====
  // AC units
  for (const [x, z] of [[-5.6, 20.5], [5.6, 20.5]]) {
    meshBox(world, g, 1.9, 1.25, 1.25, M.metalDark, x, 0.63, z);
    meshBox(world, g, 1.5, 0.06, 1.0, M.metal, x, 1.28, z, { detail: true });
    for (let i = 0; i < 5; i++) meshBox(world, g, 0.06, 0.9, 1.0, M.metal, x - 0.6 + i * 0.3, 0.68, z, { detail: true });
    addCollider(world, x - 0.95, x + 0.95, z - 0.63, z + 0.63, 0, 1.3, { kind: 'ac' });
  }
  meshBox(world, g, 0.8, 0.7, 2.2, M.metalDark, 0, 0.35, 21.2, { detail: true });
  crate(-7.4, 14.2, 0.9, 0, 0.2);
  barrel(7.3, 20.6);
  barrel(6.7, 19.9);
  sandbags(-1.8, 14.1, 2, 0.3);
  meshBox(world, g, 1.3, 0.75, 0.7, M.orange, 4.6, 0.38, 14.3, { detail: true });
  labelPlane(world, g, 'ROOFTOP', { x: 8.82, y: 2.3, z: 12.9, rotY: -Math.PI / 2, wm: 1.8, hm: 0.5, bg: '#1a1b1d', fg: '#cfc8b8', accent: '#a83228', sub: 'VERTIGO CONSTRUCTION' });

  // ===== CONSTRUCTION YARD =====
  pillar(-6, 2.2, 4.8, 0.7);
  pillar(6, 2.2, 4.8, 0.7);
  pillar(-11.8, 11.4, 4.8, 0.65);
  scaffold(-10.4, -1.0, 4.6, 2.4, 4.4);
  scaffold(8.6, 6.4, 4.0, 2.2, 4.2);
  crate(-11.2, 5.4, 1.15, 0, 0.2, 2);
  crate(10.8, 4.9, 1.05, 0, -0.3, 2);
  crate(9.7, 5.8, 0.85, 0, 0.5);
  barrel(-7.6, 7.4);
  barrel(-6.8, 7.9);
  barrel(11.7, 9.6);
  sandbags(-4.4, 11.0, 2.6, 0.15);
  sandbags(4.3, 11.2, 2.6, -0.1);
  // crane mast and jib
  meshBox(world, g, 0.85, 9.2, 0.85, M.orange, -12.0, 4.6, 10.2);
  for (let y = 0.8; y < 9.0; y += 0.9) meshBox(world, g, 1.0, 0.08, 1.0, M.metalDark, -12.0, y, 10.2, { detail: true });
  meshBox(world, g, 15, 0.55, 0.55, M.orange, -5.0, 9.0, 10.2, { detail: true });
  meshBox(world, g, 0.08, 3.6, 0.08, M.metalDark, 0.5, 7.2, 10.2, { detail: true });
  meshBox(world, g, 0.55, 0.5, 0.55, M.metalDark, 0.5, 5.3, 10.2, { detail: true });
  addCollider(world, -12.5, -11.5, 9.7, 10.7, 0, 9.2, { kind: 'crane' });
  // concrete mixer
  const mixer = new THREE.Group(); mixer.position.set(9.4, 0, -2.6); g.add(mixer);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.75, 1.4, 10), M.orange);
  drum.rotation.z = 1.0; drum.position.y = 1.25; drum.castShadow = true; mixer.add(drum);
  meshBox(world, mixer, 1.3, 0.55, 1.4, M.metalDark, 0, 0.28, 0, { detail: true });
  addCollider(world, 8.7, 10.1, -3.3, -1.9, 0, 1.9, { kind: 'mixer' });
  // unfinished floor patch
  meshBox(world, g, 4.0, 0.05, 3.0, M.hazard, 0, 0.035, 7.0, { detail: true, castShadow: false });
  for (let i = 0; i < 8; i++) meshBox(world, g, 0.04, 0.35, 0.04, M.rust, -1.7 + i * 0.48, 0.2, 6.2 + (i % 3) * 0.55, { detail: true });
  // wall pipes and cables
  pipes(-13.7, 10.0, 4.2, Math.PI / 2, 3.5);
  // overhead cables
  for (let i = 0; i < 3; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13.7, 4.3 - i * 0.2, 2 + i * 2),
      new THREE.Vector3(-4, 3.3 - i * 0.25, 4 + i * 2.5),
      new THREE.Vector3(13.7, 4.2 - i * 0.2, 3 + i * 2)
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.025, 4, false), M.black);
    tube.castShadow = false; g.add(tube);
  }
  labelPlane(world, g, 'CONSTRUCTION', { x: -13.76, y: 3.4, z: 10.2, rotY: Math.PI / 2, wm: 2.6, hm: 0.7, bg: '#191a1c', fg: '#d8d0bf', accent: '#c19b2b', sub: 'AUTHORIZED PERSONNEL ONLY' });
  labelPlane(world, g, 'A SITE', { x: 4.6, y: 0.02, z: -16.5, rotX: -Math.PI / 2, wm: 3.2, hm: 3.2, bg: '#1c1b19', fg: '#c9c2b2', accent: '#a12d25', sub: 'BOMB SITE A' });
  labelPlane(world, g, 'B SITE', { x: 20.0, y: 0.02, z: 5.6, rotX: -Math.PI / 2, wm: 3.0, hm: 3.0, bg: '#1c1b19', fg: '#c9c2b2', accent: '#a12d25', sub: 'BOMB SITE B' });
  labelPlane(world, g, 'VERTIGO', { x: -13.76, y: 2.2, z: 6.2, rotY: Math.PI / 2, wm: 1.5, hm: 0.55, bg: '#111315', fg: '#c3bdae', accent: '#7b2620', sub: 'FLOOR 63' });

  // ===== WEST WING =====
  crate(-16.6, 9.4, 1.0, 0, 0.3, 2);
  crate(-22.6, 6.6, 0.9, 0, -0.2);
  barrel(-16.4, 5.0);
  barrel(-17.1, 4.4);
  sandbags(-20.6, 11.0, 2.4, 0);
  // lockers
  for (let i = 0; i < 4; i++) {
    meshBox(world, g, 0.55, 2.0, 0.8, M.metalDark, -26.55, 1.0, -1.0 + i * 0.9, { detail: true });
    meshBox(world, g, 0.04, 1.7, 0.65, M.metal, -26.25, 1.0, -1.0 + i * 0.9, { detail: true });
  }
  addCollider(world, -26.85, -26.2, -1.45, 2.35, 0, 2.0, { kind: 'locker' });
  pipes(-26.5, 6.5, 3.2, Math.PI / 2, 3.3);
  hangingBulb(-20.5, 6.0, 2.75);
  labelPlane(world, g, 'WEST WING', { x: -13.76, y: 3.5, z: 6.2, rotY: -Math.PI / 2, wm: 2.2, hm: 0.6, bg: '#181a1c', fg: '#d5cebd', accent: '#a83228', sub: 'SERVICE CORRIDOR' });

  // ===== EAST WING / B SITE =====
  crate(19.2, 5.4, 1.3, 0, 0.1, 2);
  crate(21.0, 6.4, 0.9, 0, -0.4);
  crate(16.5, 10.0, 0.95, 0, 0.3);
  barrel(16.6, 3.9);
  barrel(17.3, 4.5);
  sandbags(18.4, 10.6, 2.4, 0.1);
  meshBox(world, g, 2.2, 0.9, 0.8, M.wood, 16.2, 0.45, -3.2, { detail: true });
  addCollider(world, 15.1, 17.3, -3.6, -2.8, 0, 0.9, { kind: 'table' });
  pipes(26.5, 6.5, 3.2, Math.PI / 2, 3.3);
  hangingBulb(20.5, 6.0, 2.75);
  labelPlane(world, g, 'B SITE', { x: 13.76, y: 3.5, z: 6.2, rotY: Math.PI / 2, wm: 2.0, hm: 0.6, bg: '#181a1c', fg: '#d5cebd', accent: '#a83228', sub: 'UPPER EAST WING' });

  // ===== NORTH A SITE =====
  crate(-12.0, -15.2, 1.3, 0, 0.2, 2);
  crate(-10.4, -14.5, 0.9, 0, -0.3);
  crate(13.0, -19.0, 1.2, 0, 0.1, 2);
  crate(14.3, -18.2, 0.9, 0, 0.4);
  barrel(-5.8, -20.0);
  barrel(-4.9, -20.6);
  barrel(18.8, -9.4);
  sandbags(-19.0, -12.0, 2.8, 0.2);
  sandbags(4.0, -12.0, 2.8, -0.2);
  pillar(-20.0, -18.0, 4.8, 0.8);
  pillar(20.0, -18.0, 4.8, 0.8);
  // generator
  meshBox(world, g, 2.2, 1.4, 1.2, M.metalDark, -20.8, 0.7, -21.0, { detail: true });
  meshBox(world, g, 1.8, 0.1, 0.9, M.metal, -20.8, 1.45, -21.0, { detail: true });
  addCollider(world, -21.9, -19.7, -21.6, -20.4, 0, 1.5, { kind: 'generator' });
  pipes(-26.5, -11.0, 5.0, Math.PI / 2, 3.4);
  pipes(26.5, -11.0, 5.0, Math.PI / 2, 3.4);
  hangingBulb(-8, -13.5, 3.0);
  hangingBulb(8, -13.5, 3.0);
  labelPlane(world, g, 'A SITE', { x: 0, y: 3.55, z: -21.76, rotY: 0, wm: 2.6, hm: 0.8, bg: '#181a1c', fg: '#d5cebd', accent: '#a83228', sub: 'POWER STATION // RESTRICTED' });

  // ===== UPPER DECK PROPS =====
  crate(-21.5, -2.2, 0.9, 3.2, 0.2);
  crate(-24.6, 1.8, 0.8, 3.2, -0.3);
  barrel(-16.2, -4.8, 3.2);
  barrel(-17.0, -4.1, 3.2);
  crate(20.8, -2.4, 0.95, 3.2, 0.2);
  crate(24.2, 1.2, 0.8, 3.2, 0.4);
  barrel(16.4, 2.2, 3.2);
  sandbags(15.6, -4.8, 2.0, 0, 3.2);
  // wooden pallets
  for (let i = 0; i < 4; i++) {
    meshBox(world, g, 1.1, 0.12, 0.9, M.wood, -20.0 + i * 0.15, 3.26 + i * 0.13, 1.6, { detail: true });
  }
  labelPlane(world, g, 'PACK-A-PUNCH', { x: -18.5, y: 5.1, z: -6, rotY: 0, wm: 2.4, hm: 0.6, bg: '#171a18', fg: '#8dffd8', accent: '#32a98b', sub: 'REQUIRES POWER' });
  labelPlane(world, g, 'JUGGERNOG', { x: 17.5, y: 5.1, z: -6, rotY: 0, wm: 2.0, hm: 0.55, bg: '#1b1212', fg: '#ff9b8a', accent: '#b02a1f', sub: 'PERK MACHINE' });
}

function buildMachines(world) {
  const { meshBox, labelPlane, addCollider } = world.helpers;
  const M = world.materials;
  const g = world.group;
  const fwd = (rotY) => new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));

  // ================= PERK MACHINES =================
  const perkDefs = [
    { id: 'quickrevive', name: 'QUICK REVIVE', cost: 500, color: '#5ab0ff', hex: 0x2b7fff, x: 8.35, y: 0, z: 14.3, rotY: -Math.PI / 2, sub: 'SELF REVIVE • SOLO' },
    { id: 'speedcola', name: 'SPEED COLA', cost: 3000, color: '#6be87a', hex: 0x2fbf4a, x: 26.35, y: 0, z: 10.3, rotY: -Math.PI / 2, sub: 'FASTER RELOAD' },
    { id: 'doubletap', name: 'DOUBLE TAP', cost: 2000, color: '#ffb45c', hex: 0xff8c1a, x: -26.35, y: 0, z: 10.3, rotY: Math.PI / 2, sub: 'DOUBLE FIRE RATE' },
    { id: 'juggernog', name: 'JUGGERNOG', cost: 2500, color: '#ff6a5e', hex: 0xff2a1f, x: 17.5, y: 3.2, z: -5.2, rotY: 0, sub: 'EXTRA HEALTH' }
  ];
  for (const d of perkDefs) {
    const grp = new THREE.Group();
    grp.position.set(d.x, d.y, d.z);
    grp.rotation.y = d.rotY;
    g.add(grp);
    const bodyMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(d.hex).multiplyScalar(0.22).getHex() });
    meshBox(world, grp, 1.2, 2.15, 0.78, bodyMat, 0, 1.075, 0);
    const glowMat = new THREE.MeshBasicMaterial({ color: d.hex, toneMapped: false });
    meshBox(world, grp, 0.96, 1.22, 0.05, glowMat, 0, 1.32, 0.39, { castShadow: false });
    labelPlane(world, grp, d.name, {
      x: 0, y: 1.34, z: 0.425, wm: 0.94, hm: 1.12, bg: '#101214', fg: d.color, accent: d.color,
      sub: `${d.sub} • $${d.cost}`, border: true, w: 512, h: 512
    });
    for (const s of [-1, 1]) meshBox(world, grp, 0.07, 1.95, 0.07, glowMat, s * 0.57, 1.08, 0.34, { castShadow: false, detail: true });
    meshBox(world, grp, 1.28, 0.16, 0.86, M.metalDark, 0, 2.22, 0);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), glowMat);
    orb.position.set(0, 2.46, 0.1); grp.add(orb);
    const f = fwd(d.rotY);
    const ex = Math.abs(Math.cos(d.rotY)) * 0.62 + Math.abs(Math.sin(d.rotY)) * 0.42;
    const ez = Math.abs(Math.sin(d.rotY)) * 0.62 + Math.abs(Math.cos(d.rotY)) * 0.42;
    addCollider(world, d.x - ex, d.x + ex, d.z - ez, d.z + ez, d.y, d.y + 2.2, { kind: 'perk' });
    const pos = new THREE.Vector3(d.x + f.x * 0.95, d.y + 1.3, d.z + f.z * 0.95);
    const perk = {
      id: d.id, name: d.name, cost: d.cost, color: d.color, hex: d.hex, group: grp, glowMat, orb,
      position: pos, baseY: d.y, owned: false
    };
    world.perks.push(perk);
    world.interactables.push({
      id: 'perk_' + d.id, kind: 'perk', position: pos, radius: 2.4,
      getPrompt: (game) => {
        if (perk.owned) return null;
        if (d.id === 'quickrevive' && !game.quickReviveAvailable) return null;
        return `Buy ${d.name}  •  $${d.cost}`;
      },
      use: (game) => game.buyPerk(perk)
    });
  }

  // ================= WALL BUYS =================
  const wallDefs = [
    { id: 'mp5', cost: 1000, x: -13.77, y: 1.75, z: 6.6, rotY: Math.PI / 2 },
    { id: 'm16', cost: 1200, x: 13.77, y: 1.75, z: 8.6, rotY: -Math.PI / 2 },
    { id: 'ak47', cost: 1200, x: -26.77, y: 1.75, z: -3.6, rotY: Math.PI / 2 },
    { id: 'spas12', cost: 1500, x: 26.77, y: 1.75, z: 0.5, rotY: -Math.PI / 2 },
    { id: 'rpd', cost: 1500, x: 8, y: 1.75, z: -21.77, rotY: 0 }
  ];
  world.wallBuys = [];
  for (const d of wallDefs) {
    const def = getDef({ id: d.id, upgraded: false });
    const f = fwd(d.rotY);
    const grp = new THREE.Group();
    grp.position.set(d.x, d.y, d.z);
    grp.rotation.y = d.rotY;
    g.add(grp);
    meshBox(world, grp, 1.85, 1.0, 0.07, M.metalDark, 0, 0, 0.01, { castShadow: false });
    meshBox(world, grp, 1.95, 0.09, 0.11, M.hazard, 0, 0.56, 0.02, { castShadow: false, detail: true });
    meshBox(world, grp, 1.3, 0.06, 0.09, M.glowYellow, 0, 0.56, 0.06, { castShadow: false, detail: true });
    labelPlane(world, grp, def.name, {
      x: 0, y: 0.02, z: 0.06, wm: 1.72, hm: 0.86, bg: '#14171a', fg: '#e3dccb', accent: '#d8b24a',
      sub: `${def.type.toUpperCase()} • $${d.cost}`
    });
    const pos = new THREE.Vector3(d.x + f.x * 0.55, d.y, d.z + f.z * 0.55);
    const wb = { id: d.id, cost: d.cost, position: pos, group: grp };
    world.wallBuys.push(wb);
    world.interactables.push({
      id: 'wall_' + d.id, kind: 'wallbuy', position: pos, radius: 2.5,
      getPrompt: (game) => game.getWallBuyPrompt(d.id, d.cost),
      use: (game) => game.buyWallWeapon(d.id, d.cost)
    });
  }

  // ================= POWER SWITCH =================
  {
    const px = -15, pz = -21.72;
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    g.add(grp);
    meshBox(world, grp, 1.3, 1.65, 0.32, M.metalDark, 0, 1.55, 0.16);
    meshBox(world, grp, 1.42, 0.12, 0.4, M.hazard, 0, 2.4, 0.18, { detail: true });
    labelPlane(world, grp, 'POWER', { x: 0, y: 2.12, z: 0.33, wm: 1.05, hm: 0.34, bg: '#16181a', fg: '#ffd35a', accent: '#c0392b', sub: 'MAIN BREAKER' });
    const indicatorMat = new THREE.MeshBasicMaterial({ color: 0xff2a1e, toneMapped: false });
    meshBox(world, grp, 0.2, 0.2, 0.08, indicatorMat, -0.38, 1.72, 0.35, { castShadow: false });
    meshBox(world, grp, 0.2, 0.2, 0.08, indicatorMat, -0.38, 1.38, 0.35, { castShadow: false });
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0.18, 1.55, 0.33);
    grp.add(leverPivot);
    meshBox(world, leverPivot, 0.14, 0.5, 0.14, M.metal, 0, 0.22, 0.05, { detail: true });
    meshBox(world, leverPivot, 0.26, 0.14, 0.26, M.red, 0, 0.5, 0.05);
    leverPivot.rotation.x = 0.9;
    addCollider(world, px - 0.7, px + 0.7, pz, pz + 0.42, 0.6, 2.5, { kind: 'breaker' });
    world.powerSwitch = {
      group: grp, lever: leverPivot, indicatorMat, position: new THREE.Vector3(px, 1.6, pz + 0.75),
      activated: false
    };
    world.interactables.push({
      id: 'power', kind: 'power', position: new THREE.Vector3(px, 1.6, pz + 0.85), radius: 2.6,
      getPrompt: (game) => game.world.powered ? null : 'Activate Power',
      use: (game) => game.activatePower()
    });
  }

  // ================= MYSTERY BOX =================
  {
    const px = -10.2, pz = 9.6, rotY = Math.PI / 2;
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    grp.rotation.y = rotY;
    g.add(grp);
    meshBox(world, grp, 1.5, 0.78, 1.0, M.wood, 0, 0.39, 0);
    for (const s of [-1, 1]) meshBox(world, grp, 0.1, 0.82, 1.04, M.metal, s * 0.55, 0.39, 0);
    meshBox(world, grp, 1.54, 0.07, 1.04, M.metalDark, 0, 0.08, 0, { detail: true });
    // lid
    const lid = new THREE.Group();
    lid.position.set(0, 0.78, -0.5);
    grp.add(lid);
    meshBox(world, lid, 1.5, 0.16, 1.0, M.wood, 0, 0.08, 0.5);
    meshBox(world, lid, 1.56, 0.05, 0.12, M.metal, 0, 0.17, 0.95, { detail: true });
    // glow strips inside
    const innerGlow = new THREE.MeshBasicMaterial({ color: 0x7dffb0, toneMapped: false });
    meshBox(world, grp, 1.3, 0.04, 0.08, innerGlow, 0, 0.8, 0.42, { castShadow: false, detail: true });
    meshBox(world, grp, 1.3, 0.04, 0.08, innerGlow, 0, 0.8, -0.42, { castShadow: false, detail: true });
    const qTex = questionTexture();
    const qMat = new THREE.MeshBasicMaterial({ map: qTex, transparent: true, depthWrite: false, toneMapped: false, color: 0xa8ffb8 });
    const qSprites = [];
    const qf = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), qMat);
    qf.position.set(0, 0.48, 0.515); grp.add(qf); qSprites.push(qf);
    for (const s of [-1, 1]) {
      const qs = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), qMat);
      qs.position.set(s * 0.76, 0.48, 0); qs.rotation.y = s * Math.PI / 2; grp.add(qs); qSprites.push(qs);
    }
    const qTop = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), qMat);
    qTop.position.set(0, 1.45, 0); qTop.rotation.x = -0.25; grp.add(qTop); qSprites.push(qTop);
    addCollider(world, px - 0.56, px + 0.56, pz - 0.8, pz + 0.8, 0, 1.0, { kind: 'box' });
    world.box = {
      group: grp, lid, qSprites, qMat, qTop, innerGlow,
      state: 'idle', timer: 0, cooldown: 0, uses: 0, weaponId: null, weaponMesh: null,
      position: new THREE.Vector3(px + 0.95, 1.15, pz), center: new THREE.Vector3(px, 0.8, pz)
    };
    world.interactables.push({
      id: 'mysterybox', kind: 'box', position: world.box.position, radius: 2.7,
      getPrompt: (game) => game.getBoxPrompt(),
      use: (game) => game.useMysteryBox()
    });
    world.setBoxWeapon = (id) => {
      const b = world.box;
      if (b.weaponMesh) { b.group.remove(b.weaponMesh); b.weaponMesh = null; }
      if (!id) return;
      const m = buildWeaponModel(id, false);
      m.scale.setScalar(1.7);
      m.position.set(0, 1.5, 0);
      m.rotation.y = Math.PI / 2;
      m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.userData.boxWeapon = true; } });
      b.weaponMesh = m;
      b.group.add(m);
    };
  }

  // ================= PACK-A-PUNCH =================
  {
    const px = -18.5, py = 3.2, pz = -5.15;
    const grp = new THREE.Group();
    grp.position.set(px, py, pz);
    g.add(grp);
    meshBox(world, grp, 2.5, 0.95, 1.25, M.metalDark, 0, 0.48, 0);
    meshBox(world, grp, 0.52, 2.0, 1.1, M.metalDark, -1.0, 1.35, 0);
    meshBox(world, grp, 0.52, 2.0, 1.1, M.metalDark, 1.0, 1.35, 0);
    meshBox(world, grp, 2.5, 0.5, 1.15, M.metalDark, 0, 2.5, 0);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x5affe0, toneMapped: false });
    const glowMat2 = new THREE.MeshBasicMaterial({ color: 0xb9ff4f, toneMapped: false });
    meshBox(world, grp, 1.45, 1.55, 0.08, new THREE.MeshBasicMaterial({ color: 0x0e3a34, toneMapped: false }), 0, 1.55, -0.48, { castShadow: false });
    meshBox(world, grp, 1.3, 0.08, 0.1, glowMat, 0, 2.15, 0.38, { castShadow: false });
    for (const s of [-1, 1]) {
      meshBox(world, grp, 0.08, 1.8, 0.08, glowMat, s * 0.72, 1.42, 0.58, { castShadow: false, detail: true });
      meshBox(world, grp, 0.3, 0.08, 0.08, glowMat2, s * 1.0, 2.18, 0.56, { castShadow: false, detail: true });
    }
    const rollers = [];
    for (const s of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.15, 10), M.metal);
      r.rotation.z = Math.PI / 2;
      r.position.set(s * 0.3, 1.1, 0.05);
      grp.add(r); rollers.push(r);
    }
    labelPlane(world, grp, 'PACK-A-PUNCH', { x: 0, y: 0.5, z: 0.635, wm: 1.7, hm: 0.62, bg: '#0f1413', fg: '#9fffe2', accent: '#2bd9b4', sub: 'WEAPON UPGRADE • $5000' });
    labelPlane(world, grp, 'PACK-A-PUNCH', { x: 0, y: 2.5, z: 0.585, wm: 2.2, hm: 0.42, bg: '#101413', fg: '#9fffe2', accent: '#2bd9b4', sub: 'REQUIRES POWER', border: false });
    addCollider(world, px - 1.3, px + 1.3, pz - 0.65, pz + 0.65, py, py + 2.8, { kind: 'pap' });
    world.pap = {
      group: grp, rollers, glowMat, glowMat2, active: 0,
      position: new THREE.Vector3(px, py + 1.3, pz + 1.25)
    };
    world.interactables.push({
      id: 'pap', kind: 'pap', position: world.pap.position, radius: 2.9,
      getPrompt: (game) => game.getPapPrompt(),
      use: (game) => game.packAPunch()
    });
  }

  // ================= ELEVATOR =================
  {
    const ex1 = 22.5, ex2 = 26.5, ez1 = -5.5, ez2 = -1.5;
    const cx = (ex1 + ex2) / 2, cz = (ez1 + ez2) / 2;
    const grp = new THREE.Group();
    grp.position.set(cx, 0, cz);
    g.add(grp);
    meshBox(world, grp, 4.0, 0.22, 4.0, M.metal, 0, -0.11, 0);
    meshBox(world, grp, 3.7, 0.03, 3.7, M.hazard, 0, 0.005, 0, { castShadow: false, detail: true });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      meshBox(world, grp, 0.1, 2.35, 0.1, M.orange, sx * 1.9, 1.17, sz * 1.9);
      addCollider(world, cx + sx * 1.9 - 0.08, cx + sx * 1.9 + 0.08, cz + sz * 1.9 - 0.08, cz + sz * 1.9 + 0.08, 0, 2.4, { gate: null, kind: 'liftpost', lift: true });
    }
    meshBox(world, grp, 3.9, 0.1, 0.1, M.orange, 0, 2.33, 1.9, { detail: true });
    meshBox(world, grp, 3.9, 0.1, 0.1, M.orange, 0, 2.33, -1.9, { detail: true });
    meshBox(world, grp, 0.1, 0.1, 3.9, M.orange, 1.9, 2.33, 0, { detail: true });
    meshBox(world, grp, 0.1, 0.1, 3.9, M.orange, -1.9, 2.33, 0, { detail: true });
    labelPlane(world, grp, 'ELEVATOR', { x: 0, y: 1.35, z: -1.93, rotY: Math.PI, wm: 2.2, hm: 0.55, bg: '#15181a', fg: '#ffd35a', accent: '#d08a20', sub: 'SERVICE LIFT' });

    const elevFloor = { x1: ex1, x2: ex2, z1: ez1, z2: ez2, heightAt: () => world.elevator.y, dynamic: true };
    world.floors.push(elevFloor);
    const elevator = {
      y: 0, target: 0, moving: false, speed: 1.3, group: grp, floor: elevFloor,
      justArrived: false, top: 3.2, bottom: 0, panels: [], lightMats: []
    };
    world.elevator = elevator;

    // control panels (base + upper deck)
    for (const py of [1.55, 4.75]) {
      const p = new THREE.Group();
      p.position.set(26.63, py, -0.6);
      p.rotation.y = -Math.PI / 2;
      g.add(p);
      meshBox(world, p, 0.62, 0.85, 0.14, M.metalDark, 0, 0, 0);
      const lm = new THREE.MeshBasicMaterial({ color: 0x7a2a22, toneMapped: false });
      meshBox(world, p, 0.26, 0.26, 0.05, lm, 0, 0.18, 0.085, { castShadow: false });
      labelPlane(world, p, 'LIFT', { x: 0, y: -0.16, z: 0.085, wm: 0.5, hm: 0.3, bg: '#131517', fg: '#ffd35a', accent: '#d08a20', sub: 'CALL', border: false });
      elevator.panels.push(p);
      elevator.lightMats.push(lm);
      const pos = new THREE.Vector3(26.15, py, -0.6);
      world.interactables.push({
        id: 'elevator_' + py, kind: 'elevator', position: pos, radius: 3.9,
        getPrompt: (game) => game.getElevatorPrompt(),
        use: (game) => game.useElevator()
      });
    }
    world.elevatorBase = new THREE.Vector3(24.5, 0, -3.5);
  }

  // per-door status lamp materials
  for (const d of world.doors) {
    d.lamp.material = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
  }
}

function buildLighting(world, quality) {
  const scene = world.scene;
  scene.background = new THREE.Color(0x05070d);
  world.fog = new THREE.FogExp2(0x070b12, 0.017);
  scene.fog = world.fog;

  const hemi = new THREE.HemisphereLight(0x6074a2, 0x241c16, 0.82);
  hemi.userData.essential = true;
  scene.add(hemi);
  world.lights.push(hemi);

  const dir = new THREE.DirectionalLight(0xa8bdec, 1.18);
  dir.position.set(-32, 48, -22);
  dir.target.position.set(0, 0, 0);
  dir.castShadow = quality === 'high';
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -34; dir.shadow.camera.right = 34;
  dir.shadow.camera.top = 34; dir.shadow.camera.bottom = -34;
  dir.shadow.camera.near = 5; dir.shadow.camera.far = 110;
  dir.shadow.bias = -0.0008;
  dir.userData.essential = true;
  scene.add(dir); scene.add(dir.target);
  world.lights.push(dir);
  world.dirLight = dir;

  // flickering emergency lights
  const emergencyDefs = [
    { x: 0, y: 3.9, z: 17.5, color: 0xff3a26, intensity: 16, dist: 18, phase: 0.4, essential: true },
    { x: 0, y: 4.0, z: 2.5, color: 0xff3a26, intensity: 20, dist: 22, phase: 2.1, essential: false },
    { x: 0, y: 4.1, z: -14.0, color: 0xff3a26, intensity: 16, dist: 20, phase: 4.2, essential: false }
  ];
  world.emergencyLights = [];
  for (const d of emergencyDefs) {
    const l = new THREE.PointLight(d.color, 0, d.dist, 1.8);
    l.position.set(d.x, d.y, d.z);
    l.userData.essential = d.essential;
    scene.add(l);
    world.lights.push(l);
    world.emergencyLights.push({ light: l, ...d });
  }

  // powered ceiling lights (only switched on with the breaker)
  const poweredDefs = [
    { x: 0, y: 4.2, z: 6.0, color: 0xffd6a0, intensity: 30, dist: 24 },
    { x: -20, y: 2.9, z: 5.0, color: 0xffd6a0, intensity: 18, dist: 16 },
    { x: 20, y: 2.9, z: 5.0, color: 0xffd6a0, intensity: 18, dist: 16 },
    { x: 0, y: 4.3, z: -14.5, color: 0xffd6a0, intensity: 30, dist: 26 },
    { x: -19, y: 5.9, z: -2.0, color: 0x7dffe0, intensity: 16, dist: 12 },
    { x: 18, y: 5.9, z: -2.0, color: 0xff7a66, intensity: 16, dist: 12 }
  ];
  world.poweredLights = [];
  for (const d of poweredDefs) {
    const l = new THREE.PointLight(d.color, 0, d.dist, 1.8);
    l.position.set(d.x, d.y, d.z);
    l.visible = false;
    l.userData.essential = false;
    scene.add(l);
    world.lights.push(l);
    world.poweredLights.push({ light: l, ...d });
  }
}

function buildSky(scene, world, quality) {
  const sky = world.skyGroup;
  // stars
  const count = quality === 'low' ? 180 : 520;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const e = 0.18 + Math.random() * 1.25;
    const r = 150;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
    pos[i * 3 + 1] = Math.sin(e) * r;
    pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0x9fb6de, size: 0.9, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
  sky.add(stars);
  world.stars = stars;

  // moon
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('#cfe0ff'), color: 0xbfd4ff, fog: false, transparent: true, opacity: 0.95, depthWrite: false }));
  moon.position.set(-70, 62, -115);
  moon.scale.set(34, 34, 1);
  sky.add(moon);
  const moonCore = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xd8e4ff, fog: false, toneMapped: false }));
  moonCore.position.copy(moon.position);
  sky.add(moonCore);
  world.moon = moon;
  world.moonCore = moonCore;

  // distant skyline silhouettes
  const city = new THREE.Group();
  const towerMat = new THREE.MeshBasicMaterial({ color: 0x090d16, fog: true });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xffc66b, fog: true, toneMapped: false });
  const towers = [
    [-62, 34, -40, 14, 70, 14], [-48, 24, -78, 12, 52, 12], [-22, 30, -90, 16, 64, 12],
    [18, 38, -95, 14, 80, 14], [48, 26, -74, 16, 54, 14], [68, 32, -34, 12, 68, 12],
    [76, 20, 10, 14, 42, 14], [-78, 22, 12, 12, 46, 12], [-56, 16, 44, 14, 34, 12], [54, 18, 46, 14, 38, 12]
  ];
  for (const [x, y, z, w, h, d] of towers) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    m.position.set(x, h / 2 - 6, z);
    city.add(m);
    if (quality !== 'low') {
      for (let i = 0; i < 12; i++) {
        if (Math.random() > 0.55) continue;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), winMat);
        const side = (Math.random() * 4) | 0;
        const wy = 4 + Math.random() * (h - 10);
        if (side === 0) { win.position.set(x + (Math.random() - 0.5) * (w - 2), wy - 6, z + d / 2 + 0.02); }
        else if (side === 1) { win.position.set(x + (Math.random() - 0.5) * (w - 2), wy - 6, z - d / 2 - 0.02); win.rotation.y = Math.PI; }
        else if (side === 2) { win.position.set(x + w / 2 + 0.02, wy - 6, z + (Math.random() - 0.5) * (d - 2)); win.rotation.y = Math.PI / 2; }
        else { win.position.set(x - w / 2 - 0.02, wy - 6, z + (Math.random() - 0.5) * (d - 2)); win.rotation.y = -Math.PI / 2; }
        city.add(win);
      }
    }
  }
  sky.add(city);
  world.city = city;
}

function updateGates(world, dt, game) {
  for (const d of world.doors) {
    const target = d.open ? 1 : 0;
    d.openT += (target - d.openT) * Math.min(1, dt * 3.2);
    d.group.position.y = d.openT * 3.9;
    d.lamp.material.color.setHex(d.open ? 0x4dff7a : 0xff3b30);
  }
  for (const b of world.barriers) {
    if (b.hitTimer > 0) {
      b.hitTimer = Math.max(0, b.hitTimer - dt);
      for (let i = 0; i < b.plankMeshes.length; i++) {
        const p = b.plankMeshes[i];
        if (!p.visible) continue;
        const k = b.hitTimer / 0.28;
        p.position.x = (Math.random() - 0.5) * 0.06 * k;
        p.position.z = (Math.random() - 0.5) * 0.06 * k;
      }
    }
    for (let i = 0; i < b.plankMeshes.length; i++) {
      const p = b.plankMeshes[i];
      const vis = i < b.planks;
      if (p.visible !== vis) p.visible = vis;
    }
  }
}

function updateLights(world, dt) {
  const t = world.time;
  world.powerLevel += ((world.powered ? 1 : 0) - world.powerLevel) * Math.min(1, dt * 1.6);
  const pl = world.powerLevel;
  for (const e of world.emergencyLights) {
    const flick = 0.55 + 0.45 * Math.abs(Math.sin(t * 2.7 + e.phase)) * (Math.random() > 0.94 ? 0.35 : 1);
    e.light.intensity = e.intensity * flick * (e.essential ? 1 : 0.9);
  }
  for (const p of world.poweredLights) {
    const low = world.quality === 'low';
    const vis = pl > 0.02 && !(low && p.intensity > 20);
    p.light.visible = vis;
    if (vis) {
      const flick = 0.88 + 0.12 * Math.sin(t * 9 + p.x) * (Math.random() > 0.96 ? 0.3 : 1);
      p.light.intensity = p.intensity * pl * flick;
    }
  }
  for (const l of world.lamps) {
    if (!l.mesh.material || !l.mesh.material.color) continue;
    const c = l._baseColor || (l._baseColor = new THREE.Color(l.base));
    const on = pl * (0.8 + 0.2 * Math.sin(t * 11 + l.flicker)) * (Math.random() > 0.965 ? 0.25 : 1);
    l.mesh.material.color.copy(c).multiplyScalar(0.10 + on * 1.5);
  }
  for (const e of world.emergencyLights) {
    // nothing extra
  }
}

function updateMachines(world, dt, game) {
  const t = world.time;
  const pl = world.powerLevel;
  // perks
  for (const p of world.perks) {
    const k = 0.62 + 0.28 * Math.sin(t * 4 + p.hex);
    const c = p.glowMat.color;
    const base = p._base || (p._base = new THREE.Color(p.hex));
    c.copy(base).multiplyScalar(p.owned ? 1.3 : k);
    p.orb.position.y = 2.46 + Math.sin(t * 3 + p.hex) * 0.05;
  }
  // power switch
  const ps = world.powerSwitch;
  if (ps) {
    const target = world.powered ? -0.95 : 0.95;
    ps.lever.rotation.x += (target - ps.lever.rotation.x) * Math.min(1, dt * 6);
    ps.indicatorMat.color.setHex(world.powered ? 0x55ff7a : 0xff2a1e);
  }
  // pap
  const pap = world.pap;
  if (pap) {
    pap.active = Math.max(0, pap.active - dt);
    const spin = (0.25 + pl * 1.2 + pap.active * 8) * dt;
    for (const r of pap.rollers) r.rotation.x += spin;
    pap.glowMat.color.setHex(pl > 0.5 ? (pap.active > 0 ? 0xffffff : 0x5affe0) : 0x1d5a52);
    pap.glowMat2.color.setHex(pl > 0.5 ? 0xb9ff4f : 0x2c4a1a);
  }
  // mystery box
  const b = world.box;
  if (b) {
    const open = (b.state === 'rolling' || b.state === 'ready') ? 1 : 0;
    b.lid.rotation.x += ((-1.85 * open) - b.lid.rotation.x) * Math.min(1, dt * 6);
    b.qMat.opacity = 0.6 + 0.35 * Math.sin(t * 4);
    for (let i = 0; i < b.qSprites.length; i++) {
      const q = b.qSprites[i];
      if (i < 3) q.position.y = 0.48 + Math.sin(t * 2.5 + i) * 0.04;
    }
    b.qTop.position.y = 1.5 + Math.sin(t * 2.2) * 0.12;
    b.qTop.rotation.y = t * 0.9;
    b.innerGlow.color.setHex(b.state === 'rolling' ? 0xffffff : 0x7dffb0);
    if (b.weaponMesh) {
      b.weaponMesh.position.y = 1.62 + Math.sin(t * 2.8) * 0.07;
      b.weaponMesh.rotation.y = Math.PI / 2 + Math.sin(t * 1.2) * 0.5;
    }
    if (b.state === 'cooldown') {
      b.cooldown -= dt;
      if (b.cooldown <= 0) { b.state = 'idle'; b.cooldown = 0; }
    }
  }
  // elevator
  const e = world.elevator;
  if (e) {
    e.justArrived = false;
    if (e.moving) {
      const dir = Math.sign(e.target - e.y);
      e.y += dir * e.speed * dt;
      if ((dir > 0 && e.y >= e.target) || (dir < 0 && e.y <= e.target)) {
        e.y = e.target; e.moving = false; e.justArrived = true;
      }
      e.group.position.y = e.y;
    }
    for (const m of e.lightMats) {
      if (!world.powered) m.color.setHex(0x7a2a22);
      else m.color.setHex(e.moving ? (Math.sin(t * 14) > 0 ? 0xffd35a : 0x6b5210) : 0x55ff7a);
    }
  }
}

// ================= WORLD QUERIES =================
// Static colliders are indexed in a coarse grid so every movement / steering
// query only touches nearby boxes instead of the whole level.
const COLLIDER_CELL = 2.0;

function buildColliderGrid(world) {
  const grid = new Map();
  for (const c of world.colliders) {
    if (c.floor) continue;
    const ix1 = Math.floor(c.x1 / COLLIDER_CELL);
    const ix2 = Math.floor(c.x2 / COLLIDER_CELL);
    const iz1 = Math.floor(c.z1 / COLLIDER_CELL);
    const iz2 = Math.floor(c.z2 / COLLIDER_CELL);
    for (let ix = ix1; ix <= ix2; ix++) {
      for (let iz = iz1; iz <= iz2; iz++) {
        const key = ix + ':' + iz;
        let list = grid.get(key);
        if (!list) { list = []; grid.set(key, list); }
        list.push(c);
      }
    }
  }
  world.colliderGrid = grid;
  world.colliderCell = COLLIDER_CELL;
}

function collidersNear(world, x, z, radius, out = []) {
  out.length = 0;
  const cell = world.colliderCell || COLLIDER_CELL;
  const grid = world.colliderGrid;
  if (!grid) return out;
  const ix1 = Math.floor((x - radius) / cell);
  const ix2 = Math.floor((x + radius) / cell);
  const iz1 = Math.floor((z - radius) / cell);
  const iz2 = Math.floor((z + radius) / cell);
  for (let ix = ix1; ix <= ix2; ix++) {
    for (let iz = iz1; iz <= iz2; iz++) {
      const list = grid.get(ix + ':' + iz);
      if (!list) continue;
      for (const c of list) {
        if (out.indexOf(c) === -1) out.push(c);
      }
    }
  }
  return out;
}

export function attachWorldQueries(world) {
  buildColliderGrid(world);
  world.collidersNear = (x, z, radius) => collidersNear(world, x, z, radius);
  world.floorAt = (x, z, feetY, stepUp = 0.55) => {
    const limit = feetY + stepUp + 1e-4;
    let best = null;
    for (const f of world.floors) {
      if (x < f.x1 || x > f.x2 || z < f.z1 || z > f.z2) continue;
      const h = f.heightAt(x, z);
      if (h <= limit && (best === null || h > best)) best = h;
    }
    return best;
  };
  world.floorBelow = (x, z, y) => {
    let best = null;
    for (const f of world.floors) {
      if (x < f.x1 || x > f.x2 || z < f.z1 || z > f.z2) continue;
      const h = f.heightAt(x, z);
      if (h <= y + 0.08 && (best === null || h > best)) best = h;
    }
    return best;
  };
  world.collidesAt = (x, z, feetY, radius = 0.38, bodyH = 1.7) => {
    const lo = feetY + 0.3, hi = feetY + bodyH;
    const near = collidersNear(world, x, z, radius);
    for (const c of near) {
      if (c.floor) continue;
      if (c.gate && c.gate.isOpen()) continue;
      if (c.y2 <= lo || c.y1 >= hi) continue;
      if (x > c.x1 - radius && x < c.x2 + radius && z > c.z1 - radius && z < c.z2 + radius) return c;
    }
    return null;
  };
  world.raycast = (origin, dir, maxDist = 120) => {
    let best = maxDist, hit = null;
    const ox = origin.x, oy = origin.y, oz = origin.z;
    const dx = dir.x, dy = dir.y, dz = dir.z;
    for (const c of world.colliders) {
      if (c.gate && c.gate.isOpen()) continue;
      // slab test
      let tmin = 0, tmax = best;
      let ok = true;
      for (let axis = 0; axis < 3 && ok; axis++) {
        const o = axis === 0 ? ox : axis === 1 ? oy : oz;
        const d = axis === 0 ? dx : axis === 1 ? dy : dz;
        const mn = axis === 0 ? c.x1 : axis === 1 ? c.y1 : c.z1;
        const mx = axis === 0 ? c.x2 : axis === 1 ? c.y2 : c.z2;
        if (Math.abs(d) < 1e-8) {
          if (o < mn || o > mx) ok = false;
        } else {
          let t1 = (mn - o) / d, t2 = (mx - o) / d;
          if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
          if (t1 > tmin) tmin = t1;
          if (t2 < tmax) tmax = t2;
          if (tmin > tmax) ok = false;
        }
      }
      if (ok && tmin < best && tmin > 0) { best = tmin; hit = c; }
    }
    return { dist: best, collider: hit };
  };
  world.barrierDamage = (barrier, amount = 1) => {
    if (barrier.planks <= 0) return false;
    barrier.planks = Math.max(0, barrier.planks - amount);
    barrier.hitTimer = 0.28;
    if (barrier.planks <= 0) world.gateVersion++;
    return true;
  };
  world.barrierRepair = (barrier, amount = 1) => {
    if (barrier.planks >= barrier.maxPlanks) return false;
    const wasOpen = barrier.planks <= 0;
    barrier.planks = Math.min(barrier.maxPlanks, barrier.planks + amount);
    barrier.hitTimer = 0.12;
    if (wasOpen) world.gateVersion++;
    return true;
  };
  world.reset = () => {
    world.gateVersion++;
    for (const d of world.doors) { d.open = false; d.openT = 0; d.group.position.y = 0; }
    for (const b of world.barriers) { b.planks = b.maxPlanks; b.hitTimer = 0; }
    world.powered = false; world.powerLevel = 0;
    for (const p of world.perks) p.owned = false;
    const e = world.elevator;
    if (e) { e.y = 0; e.target = 0; e.moving = false; e.justArrived = false; e.group.position.y = 0; }
    const b = world.box;
    if (b) {
      b.state = 'idle'; b.cooldown = 0; b.timer = 0; b.uses = 0; b.weaponId = null;
      b.lid.rotation.x = 0;
      if (b.weaponMesh) { b.group.remove(b.weaponMesh); b.weaponMesh = null; }
    }
    if (world.pap) world.pap.active = 0;
    for (const l of world.poweredLights) { l.light.visible = false; l.light.intensity = 0; }
  };
  world.setQuality = (q) => {
    world.quality = q;
    for (const m of world.detail) m.visible = q !== 'low';
    if (world.stars) world.stars.visible = q !== 'low';
    if (world.city) world.city.visible = true;
    for (const l of world.lights) {
      if (l.isPointLight && !l.userData.essential && q === 'low') l.visible = false;
    }
    const dens = q === 'low' ? 0.025 : q === 'medium' ? 0.018 : 0.014;
    world.fog.density = dens;
    if (world.dirLight) {
      world.dirLight.castShadow = q === 'high';
      world.dirLight.shadow.needsUpdate = true;
    }
  };
}

// ================= NAVIGATION GRAPH =================
// A layered 1m walkable graph with explicit stair chains.  It is a navmesh
// equivalent for this level: every node is a collision-free standing spot,
// edges are swept against static geometry, and gate edges only open when the
// corresponding door/barricade is open.  A* uses reusable scratch buffers so
// many zombies can repath without allocating.
const NAV_CLEAR = 0.46;
const NAV_GRID = 1.0;
const NAV_MAX_EXPAND = 7000;

function segAABB(x1, z1, x2, z2, minx, maxx, minz, maxz) {
  let tmin = 0, tmax = 1;
  const dx = x2 - x1, dz = z2 - z1;
  if (Math.abs(dx) < 1e-9) {
    if (x1 < minx || x1 > maxx) return false;
  } else {
    let a = (minx - x1) / dx, b = (maxx - x1) / dx;
    if (a > b) { const t = a; a = b; b = t; }
    tmin = Math.max(tmin, a); tmax = Math.min(tmax, b);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dz) < 1e-9) {
    if (z1 < minz || z1 > maxz) return false;
  } else {
    let a = (minz - z1) / dz, b = (maxz - z1) / dz;
    if (a > b) { const t = a; a = b; b = t; }
    tmin = Math.max(tmin, a); tmax = Math.min(tmax, b);
    if (tmin > tmax) return false;
  }
  return true;
}

class NavGraph {
  constructor(world) {
    this.world = world;
    this.nodes = [];
    this.grid = new Map();
    this.stairNodes = [];
    this._heap = [];
    this._gen = 0;
    this.build();
    this._allocScratch();
  }

  deckY() { return this.world.deckY ?? MAP.DECK_Y; }
  bounds() { return this.world.bounds || { xMin: MAP.X_MIN, xMax: MAP.X_MAX, zMin: MAP.Z_MIN, zMax: MAP.Z_MAX }; }

  gkey(layer, ix, iz) { return layer + ':' + ix + ':' + iz; }

  // Is a standing spot on this layer free of static geometry?
  walkable(layer, x, z) {
    const y = layer === 0 ? 0 : this.deckY();
    // Keep nodes off the very edge of the walkable bounds: movement clamps at
    // the bounds, so a node sitting exactly on one can never be occupied.
    const b = this.bounds();
    const inset = 0.5;
    if (x < b.xMin + inset || x > b.xMax - inset || z < b.zMin + inset || z > b.zMax - inset) return false;
    if (layer === 0) {
      let inside = false;
      for (const zn of this.world.zones) {
        if (x >= zn.x1 && x <= zn.x2 && z >= zn.z1 && z <= zn.z2) { inside = true; break; }
      }
      if (!inside) return false;
      // Stair footprints rise above the ground layer: ground nodes under a
      // ramp sit below the real floor and would trap zombies mid-stair.
      for (const st of (this.world.stairs || [])) {
        if (Math.abs(x - st.x) <= 1.5 + NAV_CLEAR &&
            z >= st.zTop - NAV_CLEAR && z <= st.zBottom + NAV_CLEAR) return false;
      }
    } else {
      let inside = false;
      for (const r of (this.world.deckNav || [])) {
        if (x >= r.x1 && x <= r.x2 && z >= r.z1 && z <= r.z2) { inside = true; break; }
      }
      if (!inside) return false;
    }
    const lo = y + 0.3, hi = y + 1.68;
    const near = this.world.collidersNear
      ? this.world.collidersNear(x, z, NAV_CLEAR + 0.2)
      : this.world.colliders;
    for (const c of near) {
      if (c.floor || c.gate) continue;
      if (c.y2 <= lo || c.y1 >= hi) continue;
      if (x > c.x1 - NAV_CLEAR && x < c.x2 + NAV_CLEAR &&
          z > c.z1 - NAV_CLEAR && z < c.z2 + NAV_CLEAR) return false;
    }
    return true;
  }

  staticBlocked(n1, n2) {
    const lo = Math.min(n1.y, n2.y) + 0.3;
    const hi = Math.max(n1.y, n2.y) + 1.68;
    const mx = (n1.x + n2.x) * 0.5, mz = (n1.z + n2.z) * 0.5;
    const r = Math.hypot(n2.x - n1.x, n2.z - n1.z) * 0.5 + NAV_CLEAR + 0.2;
    const near = this.world.collidersNear
      ? this.world.collidersNear(mx, mz, r)
      : this.world.colliders;
    for (const c of near) {
      if (c.floor || c.gate) continue;
      if (c.y2 <= lo || c.y1 >= hi) continue;
      const pad = NAV_CLEAR * 0.78;
      if (segAABB(n1.x, n1.z, n2.x, n2.z, c.x1 - pad, c.x2 + pad, c.z1 - pad, c.z2 + pad)) return true;
    }
    return false;
  }

  gateForEdge(n1, n2) {
    for (const id in this.world.gates) {
      const g = this.world.gates[id];
      const c = g.collider;
      if (segAABB(n1.x, n1.z, n2.x, n2.z, c.x1 - 0.2, c.x2 + 0.2, c.z1 - 0.2, c.z2 + 0.2)) return g;
    }
    return null;
  }

  addNode(x, y, z, layer, gridKey = null) {
    const n = { id: this.nodes.length, x, y, z, layer, edges: [] };
    this.nodes.push(n);
    if (gridKey) this.grid.set(gridKey, n);
    return n;
  }

  connect(a, b, gate = null) {
    if (!a || !b || a === b) return;
    if (a.edges.some(e => e.to === b)) return;
    a.edges.push({ to: b, gate });
    b.edges.push({ to: a, gate });
  }

  build() {
    const S = NAV_GRID;
    const b = this.bounds();
    this.nx = Math.ceil((b.xMax - b.xMin) / S);
    this.nz = Math.ceil((b.zMax - b.zMin) / S);
    for (let layer = 0; layer <= 1; layer++) {
      const y = layer === 0 ? 0 : this.deckY();
      for (let iz = 0; iz <= this.nz; iz++) {
        for (let ix = 0; ix <= this.nx; ix++) {
          const x = b.xMin + ix * S, z = b.zMin + iz * S;
          if (this.walkable(layer, x, z)) {
            this.addNode(x, y, z, layer, this.gkey(layer, ix, iz));
          }
        }
      }
    }
    // Connect orthogonal grid neighbours.
    for (let layer = 0; layer <= 1; layer++) {
      for (let iz = 0; iz <= this.nz; iz++) {
        for (let ix = 0; ix <= this.nx; ix++) {
          const a = this.grid.get(this.gkey(layer, ix, iz));
          if (!a) continue;
          const right = this.grid.get(this.gkey(layer, ix + 1, iz));
          if (right && !this.staticBlocked(a, right)) this.connect(a, right, this.gateForEdge(a, right));
          const down = this.grid.get(this.gkey(layer, ix, iz + 1));
          if (down && !this.staticBlocked(a, down)) this.connect(a, down, this.gateForEdge(a, down));
        }
      }
    }
    // Stair chains: ground -> ramp nodes -> upper deck.  Each end is linked
    // to every nearby valid grid node on the matching layer, which makes the
    // transition robust from any approach angle.
    for (const st of (this.world.stairs || [])) {
      const len = st.zBottom - st.zTop;
      if (len <= 0.1) continue;
      const topY = st.yTop ?? this.deckY();
      const steps = Math.max(4, Math.ceil(len / 0.7));
      const chain = [];
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const z = st.zBottom - 0.12 - (len - 0.24) * t;
        const y = topY * t;
        const node = this.addNode(st.x, y, z, 'stair');
        this.stairNodes.push(node);
        chain.push(node);
      }
      for (let k = 0; k < chain.length - 1; k++) this.connect(chain[k], chain[k + 1]);
      const bottom = chain[0], top = chain[chain.length - 1];
      for (const n of this.findGridNodesNear(0, st.x, st.zBottom + 0.35, 2.2).slice(0, 5)) {
        if (this.walkClear(n.x, n.z, n.y, bottom.x, bottom.z, bottom.y, 0.34)) this.connect(n, bottom);
      }
      for (const n of this.findGridNodesNear(1, st.x, st.zTop - 0.35, 2.4).slice(0, 5)) {
        if (this.walkClear(n.x, n.z, n.y, top.x, top.z, top.y, 0.34)) this.connect(n, top);
      }
    }
  }

  findGridNodesNear(layer, x, z, radius) {
    const b = this.bounds();
    const cx = Math.round((x - b.xMin) / NAV_GRID);
    const cz = Math.round((z - b.zMin) / NAV_GRID);
    const ring = Math.max(1, Math.ceil(radius / NAV_GRID));
    const out = [];
    for (let dz = -ring; dz <= ring; dz++) {
      for (let dx = -ring; dx <= ring; dx++) {
        const n = this.grid.get(this.gkey(layer, cx + dx, cz + dz));
        if (!n) continue;
        const d = Math.hypot(n.x - x, n.z - z);
        if (d <= radius) out.push({ n, d });
      }
    }
    out.sort((a, b2) => a.d - b2.d);
    return out.map(o => o.n);
  }

  // Walkability of a straight segment, sampled for floor continuity and
  // collision clearance.  Used for path smoothing and local shortcuts.
  walkClear(x1, z1, y1, x2, z2, y2, radius = 0.38) {
    const dx = x2 - x1, dz = z2 - z1, dy = y2 - y1;
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(2, Math.ceil(dist / 0.34));
    const world = this.world;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = x1 + dx * t, z = z1 + dz * t, y = y1 + dy * t;
      const fl = world.floorAt(x, z, y, 0.8);
      if (fl === null) return false;
      // The surface must actually be underfoot: a loose tolerance lets paths
      // cut sideways into the open space beneath an elevated ramp.
      if (fl < y - 0.45 || fl > y + 0.45) return false;
      if (world.collidesAt(x, z, y, radius, 1.62)) return false;
    }
    return true;
  }

  nearest(x, z, y = 0) {
    const b = this.bounds();
    const deckY = this.deckY();
    const cand = [];
    for (let layer = 0; layer <= 1; layer++) {
      const cx = Math.round((x - b.xMin) / NAV_GRID);
      const cz = Math.round((z - b.zMin) / NAV_GRID);
      const ring = 4;
      for (let dz = -ring; dz <= ring; dz++) {
        for (let dx = -ring; dx <= ring; dx++) {
          const n = this.grid.get(this.gkey(layer, cx + dx, cz + dz));
          if (!n) continue;
          const ddx = n.x - x, ddz = n.z - z, ddy = n.y - y;
          let score = ddx * ddx + ddz * ddz + ddy * ddy * 2.4;
          if (layer === 0 && y > deckY * 0.62) score += 12;
          if (layer === 1 && y < deckY * 0.38) score += 12;
          cand.push({ n, score });
        }
      }
    }
    for (const n of this.stairNodes) {
      const ddx = n.x - x, ddz = n.z - z, ddy = n.y - y;
      cand.push({ n, score: ddx * ddx + ddz * ddz + ddy * ddy * 2.4 });
    }
    cand.sort((a, b2) => a.score - b2.score);
    const limit = Math.min(cand.length, 18);
    for (let i = 0; i < limit; i++) {
      const n = cand[i].n;
      if (this.walkClear(x, z, y, n.x, n.z, n.y, 0.3)) return n;
    }
    return cand.length ? cand[0].n : null;
  }

  _allocScratch() {
    const n = this.nodes.length;
    this._g = new Float32Array(n);
    this._f = new Float32Array(n);
    this._came = new Int32Array(n);
    this._stamp = new Uint32Array(n);
    this._closed = new Uint32Array(n);
    this._gen = 0;
  }

  _heapPush(id) {
    const a = this._heap, f = this._f;
    a.push(id);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (f[a[p]] <= f[a[i]]) break;
      const t = a[p]; a[p] = a[i]; a[i] = t; i = p;
    }
  }

  _heapPop() {
    const a = this._heap, f = this._f;
    const top = a[0];
    const last = a.pop();
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let m = i;
        if (l < a.length && f[a[l]] < f[a[m]]) m = l;
        if (r < a.length && f[a[r]] < f[a[m]]) m = r;
        if (m === i) break;
        const t = a[m]; a[m] = a[i]; a[i] = t; i = m;
      }
    }
    return top;
  }

  astar(start, goal) {
    if (start === goal) return [goal];
    const n = this.nodes.length;
    if (!this._g || this._g.length !== n) this._allocScratch();
    this._gen = (this._gen + 1) >>> 0;
    if (this._gen === 0) {
      this._gen = 1;
      this._stamp.fill(0);
      this._closed.fill(0);
    }
    const gen = this._gen;
    const g = this._g, f = this._f, came = this._came, stamp = this._stamp, closed = this._closed;
    const heap = this._heap;
    heap.length = 0;
    const h = (a, b2) => Math.hypot(a.x - b2.x, a.z - b2.z, a.y - b2.y);
    stamp[start.id] = gen;
    g[start.id] = 0;
    came[start.id] = -1;
    f[start.id] = h(start, goal);
    this._heapPush(start.id);
    let iter = 0;
    while (heap.length && iter++ < NAV_MAX_EXPAND) {
      const curId = this._heapPop();
      if (closed[curId] === gen) continue;
      if (curId === goal.id) {
        const path = [];
        let c = curId;
        let guard = 0;
        while (c !== -1 && guard++ < 5000) { path.push(this.nodes[c]); c = came[c]; }
        path.reverse();
        return path;
      }
      closed[curId] = gen;
      const cur = this.nodes[curId];
      for (const e of cur.edges) {
        if (e.gate && !e.gate.isOpen()) continue;
        const nb = e.to;
        if (closed[nb.id] === gen) continue;
        const cost = Math.hypot(nb.x - cur.x, nb.z - cur.z, nb.y - cur.y) + 0.001;
        const ng = g[curId] + cost;
        if (stamp[nb.id] !== gen || ng < g[nb.id]) {
          stamp[nb.id] = gen;
          g[nb.id] = ng;
          came[nb.id] = curId;
          f[nb.id] = ng + h(nb, goal);
          this._heapPush(nb.id);
        }
      }
    }
    return null;
  }

  smooth(raw, sx, sz, sy, tx, tz, ty) {
    const out = [];
    // Start from the farthest chain node already visible from the zombie so it
    // never backtracks toward the nearest grid cell first.
    let i = 0;
    for (let j = raw.length - 1; j >= 1; j--) {
      if (this.walkClear(sx, sz, sy, raw[j].x, raw[j].z, raw[j].y, 0.34)) { i = j; break; }
    }
    out.push({ x: raw[i].x, y: raw[i].y, z: raw[i].z, layer: raw[i].layer });
    let guard = 0;
    while (i < raw.length - 1 && guard++ < 400) {
      let found = -1;
      for (let j = raw.length - 1; j > i + 1; j--) {
        if (this.walkClear(raw[i].x, raw[i].z, raw[i].y, raw[j].x, raw[j].z, raw[j].y, 0.34)) {
          found = j; break;
        }
      }
      if (found === -1) {
        i++;
        out.push({ x: raw[i].x, y: raw[i].y, z: raw[i].z, layer: raw[i].layer });
      } else {
        i = found;
        out.push({ x: raw[i].x, y: raw[i].y, z: raw[i].z, layer: raw[i].layer });
      }
    }
    const last = out[out.length - 1];
    if (this.walkClear(last.x, last.z, last.y, tx, tz, ty, 0.32)) {
      out.push({ x: tx, y: ty, z: tz, layer: 'target' });
    }
    return out;
  }

  findPath(sx, sz, sy, tx, tz, ty) {
    const s = this.nearest(sx, sz, sy);
    const t = this.nearest(tx, tz, ty);
    if (!s || !t) return null;
    if (this.walkClear(sx, sz, sy, tx, tz, ty, 0.34)) {
      return [{ x: tx, y: ty, z: tz, layer: 'target' }];
    }
    if (s === t) {
      return [{ x: s.x, y: s.y, z: s.z, layer: s.layer }];
    }
    const raw = this.astar(s, t);
    if (!raw || !raw.length) return null;
    return this.smooth(raw, sx, sz, sy, tx, tz, ty);
  }

  // Safe nearby recovery spot: same floor, collision free, not closer to the
  // threat than the current position.
  nearestFree(x, z, y, opts = {}) {
    const maxDist = opts.maxDist ?? 1.9;
    const awayFrom = opts.awayFrom || null;
    const radius = opts.radius ?? 0.4;
    const startDist = awayFrom ? Math.hypot(x - awayFrom.x, z - awayFrom.z) : 0;
    const world = this.world;
    // If the zombie is already overlapping geometry it cannot trace a clear
    // line from its current position; accept any nearby clear spot instead.
    const startBlocked = !!world.collidesAt(x, z, y, radius * 0.8, 1.6);
    const rings = [0.55, 0.85, 1.2, 1.55, 1.9].filter(r => r <= maxDist + 1e-4);
    for (const r of rings) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const px = x + Math.cos(a) * r;
        const pz = z + Math.sin(a) * r;
        if (awayFrom && Math.hypot(px - awayFrom.x, pz - awayFrom.z) < startDist - 0.2) continue;
        const fl = world.floorAt(px, pz, y, 0.7);
        if (fl === null || Math.abs(fl - y) > 0.75) continue;
        if (world.collidesAt(px, pz, fl, radius * 0.95, 1.6)) continue;
        if (!startBlocked && !this.walkClear(x, z, y, px, pz, fl, radius * 0.8)) continue;
        return { x: px, y: fl, z: pz };
      }
    }
    return null;
  }
}

export function buildNav(world) {
  return new NavGraph(world);
}


