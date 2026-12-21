// Data-driven arena builder used by the additional maps (Metro Terminal, Cargo Docks).
// Each map supplies the same world contract as the original Rooftop map:
// floors/colliders, gates (doors + barricades), machines, wall buys, lighting,
// sky, nav metadata (spawn/bounds/decks/stairs) and spawn routing.
import * as THREE from '../vendor/three.module.min.js';
import { questionTexture, glowTexture } from './textures.js';
import { buildWeaponModel, getDef } from './weapons.js';
import { METRO, DOCKS } from './maps-data.js';

const fwd = (rotY) => new THREE.Vector3(Math.sin(rotY), 0, Math.cos(rotY));

// ============================================================
// FLOORS / WALLS / DECKS / STAIRS
// ============================================================

function buildFloor(world, cfg) {
  const { meshBox, addFloor, addCollider } = world.helpers;
  const M = world.materials;
  const th = cfg.theme;
  const floorTex = world.textures.floorTex;
  world.zones = cfg.zones.map(z => ({ ...z, y: 0 }));
  for (const f of cfg.zones) {
    const w = f.x2 - f.x1, d = f.z2 - f.z1;
    const tex = floorTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(w / 4, d / 4);
    const mat = new THREE.MeshLambertMaterial({ map: tex, color: th.floorTint ?? 0xffffff });
    meshBox(world, world.group, w, 0.18, d, mat, (f.x1 + f.x2) / 2, -0.09, (f.z1 + f.z2) / 2, { receiveShadow: true, castShadow: false });
    addFloor(world, f.x1, f.x2, f.z1, f.z2, 0);
    addCollider(world, f.x1, f.x2, f.z1, f.z2, -0.3, 0.005, { floor: true });
    if (th.floorTrim !== false) {
      meshBox(world, world.group, w, 0.09, 0.22, M.hazard, (f.x1 + f.x2) / 2, 0.045, f.z1 + 0.2, { detail: true, castShadow: false });
    }
  }
}

function buildWalls(world, cfg) {
  const { meshBox, addCollider, tiled } = world.helpers;
  const M = world.materials;
  const T = world.textures;
  const th = cfg.theme;
  const H = 4.8, TH = 0.4;
  const baseTex = th.wallTex === 'brick' ? T.brick : th.wallTex === 'concrete' ? T.concrete : T.concreteDark;
  const tint = th.wallTint ?? 0xffffff;

  function wallX(z, x1, x2, opts = {}) {
    const len = x2 - x1;
    if (len <= 0.01) return;
    const h = opts.h ?? H;
    const y0 = opts.y0 ?? 0;
    const m = tiled(baseTex, len, h, opts.color ?? tint);
    meshBox(world, world.group, len, h, TH, m, (x1 + x2) / 2, y0 + h / 2, z);
    if (opts.collide !== false) addCollider(world, x1, x2, z - TH / 2, z + TH / 2, y0, y0 + h, { kind: 'wall' });
    if (opts.trim) {
      meshBox(world, world.group, len, 0.55, 0.08, M.hazard, (x1 + x2) / 2, 0.32, z + TH / 2 + 0.04, { detail: true, castShadow: false });
    }
    meshBox(world, world.group, len, 0.12, TH + 0.12, M.metalDark, (x1 + x2) / 2, y0 + h + 0.06, z, { detail: true, castShadow: false });
  }
  function wallZ(x, z1, z2, opts = {}) {
    const len = z2 - z1;
    if (len <= 0.01) return;
    const h = opts.h ?? H;
    const y0 = opts.y0 ?? 0;
    const m = tiled(baseTex, len, h, opts.color ?? tint);
    meshBox(world, world.group, TH, h, len, m, x, y0 + h / 2, (z1 + z2) / 2);
    if (opts.collide !== false) addCollider(world, x - TH / 2, x + TH / 2, z1, z2, y0, y0 + h, { kind: 'wall' });
    if (opts.trim) {
      meshBox(world, world.group, 0.08, 0.55, len, M.hazard, x + TH / 2 + 0.04, 0.32, (z1 + z2) / 2, { detail: true, castShadow: false });
    }
    meshBox(world, world.group, TH + 0.12, 0.12, len, M.metalDark, x, y0 + h + 0.06, (z1 + z2) / 2, { detail: true, castShadow: false });
  }

  for (const w of cfg.walls) {
    if (w.axis === 'x') wallX(w.z, w.x1, w.x2, w);
    else wallZ(w.x, w.z1, w.z2, w);
  }
}

function buildDecks(world, cfg) {
  const { meshBox, addFloor, addCollider } = world.helpers;
  const M = world.materials;
  const deckY = world.deckY;
  const tex = world.textures.floorTex.clone();
  tex.needsUpdate = true;
  tex.repeat.set(4, 3);
  const deckMat = new THREE.MeshLambertMaterial({ map: tex, color: cfg.theme.deckTint ?? 0x9aa0a8 });
  for (const r of (cfg.decks || [])) {
    const w = r.x2 - r.x1, d = r.z2 - r.z1;
    meshBox(world, world.group, w, 0.28, d, deckMat, (r.x1 + r.x2) / 2, deckY - 0.14, (r.z1 + r.z2) / 2, { receiveShadow: true });
    meshBox(world, world.group, w, 0.3, 0.12, M.metalDark, (r.x1 + r.x2) / 2, deckY - 0.3, r.z2, { detail: true });
    addFloor(world, r.x1, r.x2, r.z1, r.z2, deckY);
    addCollider(world, r.x1, r.x2, r.z1, r.z2, deckY - 0.28, deckY, { floor: true });
    world.deckNav.push({ x1: r.x1, x2: r.x2, z1: r.z1, z2: r.z2 });
  }
  const railing = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const horizontal = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    meshBox(world, world.group, horizontal ? len : 0.1, 0.08, horizontal ? 0.1 : len, M.metal, cx, deckY + 1.02, cz, { detail: true });
    meshBox(world, world.group, horizontal ? len : 0.06, 0.06, horizontal ? 0.06 : len, M.metalDark, cx, deckY + 0.55, cz, { detail: true });
    const n = Math.max(2, Math.round(len / 1.5));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      meshBox(world, world.group, 0.075, 1.05, 0.075, M.metal, x1 + (x2 - x1) * t, deckY + 0.52, z1 + (z2 - z1) * t, { detail: true });
    }
    if (horizontal) addCollider(world, x1, x2, cz - 0.1, cz + 0.1, deckY, deckY + 1.1, { kind: 'rail' });
    else addCollider(world, cx - 0.1, cx + 0.1, z1, z2, deckY, deckY + 1.1, { kind: 'rail' });
  };
  for (const r of (cfg.railings || [])) railing(r[0], r[1], r[2], r[3]);
}

function buildStairs(world, cfg) {
  const { meshBox, addCollider, addRamp, labelPlane } = world.helpers;
  const M = world.materials;
  const th = cfg.theme;
  for (const st of (cfg.stairs || [])) {
    const cx = st.x, topY = st.yTop ?? world.deckY;
    const x1 = cx - 1.5, x2 = cx + 1.5;
    const zTop = st.zTop, zBottom = st.zBottom;
    const steps = 16;
    const stepD = (zBottom - zTop) / steps;
    const stepMat = new THREE.MeshLambertMaterial({ map: world.textures.concrete, color: th.wallTint ?? 0xffffff });
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * (topY / steps);
      const z = zBottom - stepD * (i + 0.5);
      meshBox(world, world.group, 3.0, top, stepD + 0.02, stepMat, cx, top / 2, z, { receiveShadow: true });
    }
    addRamp(world, x1, x2, zBottom, zTop, 0, topY);
    meshBox(world, world.group, 0.16, topY + 0.9, zBottom - zTop, stepMat, x1 - 0.08, (topY + 0.9) / 2, (zTop + zBottom) / 2);
    meshBox(world, world.group, 0.16, topY + 0.9, zBottom - zTop, stepMat, x2 + 0.08, (topY + 0.9) / 2, (zTop + zBottom) / 2);
    addCollider(world, x1 - 0.16, x1, zTop, zBottom, 0, topY + 0.9, { kind: 'rail' });
    addCollider(world, x2, x2 + 0.16, zTop, zBottom, 0, topY + 0.9, { kind: 'rail' });
    const len = zBottom - zTop;
    const ang = Math.atan2(topY, len);
    for (const x of [x1 + 0.08, x2 - 0.08]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, Math.hypot(topY, len), 6), M.metal);
      rail.position.set(x, topY / 2 + 0.95, (zTop + zBottom) / 2);
      rail.rotation.x = Math.PI / 2 - ang;
      rail.castShadow = true;
      world.group.add(rail);
    }
    labelPlane(world, world.group, st.label || 'UPPER LEVEL', {
      x: cx, y: 1.4, z: zBottom + 0.02, rotY: Math.PI, wm: 2.2, hm: 0.5,
      bg: '#16181a', fg: '#cfc7b8', accent: th.accent || '#9b2b23', sub: 'STAIRS'
    });
    world.stairs.push({ x: cx, zTop, zBottom, yTop: topY });
  }
}

// ============================================================
// GATES (doors + barricades) with exterior spawn ledges
// ============================================================

function buildGates(world, cfg) {
  const { meshBox, labelPlane, addCollider, addFloor } = world.helpers;
  const M = world.materials;
  const g = world.group;
  const th = cfg.theme;

  for (const d of (cfg.doors || [])) {
    const grp = new THREE.Group();
    grp.position.set(d.x, 0, d.z);
    g.add(grp);
    const alongX = d.axis === 'x';
    const slab = meshBox(world, grp, alongX ? d.width : 0.16, 3.75, alongX ? 0.16 : d.width, M.metalDark, 0, 1.88, 0);
    meshBox(world, grp, alongX ? d.width : 0.18, 0.3, alongX ? 0.18 : d.width, M.hazard, 0, 0.55, 0, { detail: true });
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
    door.lamp.material = new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false });
    world.doors.push(door);
    world.gates[d.id] = door;
    world.interactables.push({
      id: d.id, kind: 'door', position: door.position.clone(), radius: 3.0,
      getPrompt: () => door.open ? null : `Open ${door.label}  •  $${door.cost}`,
      use: (game) => game.openDoor(door),
      mesh: slab
    });
  }

  const ledgeMat = new THREE.MeshLambertMaterial({ map: world.textures.concrete, color: th.wallTint ?? 0xffffff });
  for (const b of (cfg.barriers || [])) {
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
    for (const s of [-1, 1]) {
      if (alongX) meshBox(world, grp, 0.22, 3.2, 0.18, M.wood, s * gap / 2, 1.6, 0, { detail: true });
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

    // exterior ledge so zombies can stand / approach outside the wall
    if (cfg.exteriorLedges !== false) {
      const ox = b.out[0], oz = b.out[1];
      const pad = gap / 2 + 2.8;
      let lx1, lx2, lz1, lz2;
      if (ox !== 0) {
        const wallX = (b.axis === 'z') ? b.x : cx;
        lx1 = ox < 0 ? wallX - 5.6 : wallX - 0.2;
        lx2 = ox < 0 ? wallX + 0.2 : wallX + 5.6;
        lz1 = cz - pad; lz2 = cz + pad;
      } else {
        const wallZ = (b.axis === 'x') ? b.z : cz;
        lz1 = oz < 0 ? wallZ - 5.6 : wallZ - 0.2;
        lz2 = oz < 0 ? wallZ + 0.2 : wallZ + 5.6;
        lx1 = cx - pad; lx2 = cx + pad;
      }
      meshBox(world, g, lx2 - lx1, 0.3, lz2 - lz1, ledgeMat, (lx1 + lx2) / 2, -0.15, (lz1 + lz2) / 2, { receiveShadow: true });
      addFloor(world, lx1, lx2, lz1, lz2, 0);
    }
  }
}

// ============================================================
// MACHINES / WALL BUYS
// ============================================================

function buildMachines(world, cfg) {
  const { meshBox, labelPlane, addCollider } = world.helpers;
  const M = world.materials;
  const g = world.group;

  // ---- perks ----
  for (const d of (cfg.perks || [])) {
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

  // ---- wall buys ----
  world.wallBuys = [];
  for (const d of (cfg.wallBuys || [])) {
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

  // ---- power switch ----
  if (cfg.power) {
    const { x: px, z: pz, rotY = 0 } = cfg.power;
    const f = fwd(rotY);
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    grp.rotation.y = rotY;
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
    const ex = Math.abs(Math.cos(rotY)) * 0.7 + Math.abs(Math.sin(rotY)) * 0.25;
    const ez = Math.abs(Math.sin(rotY)) * 0.7 + Math.abs(Math.cos(rotY)) * 0.25;
    const ccx = px + f.x * 0.21, ccz = pz + f.z * 0.21;
    addCollider(world, ccx - ex, ccx + ex, ccz - ez, ccz + ez, 0.6, 2.5, { kind: 'breaker' });
    world.powerSwitch = {
      group: grp, lever: leverPivot, indicatorMat,
      position: new THREE.Vector3(px + f.x * 0.75, 1.6, pz + f.z * 0.75),
      activated: false
    };
    world.interactables.push({
      id: 'power', kind: 'power', position: new THREE.Vector3(px + f.x * 0.85, 1.6, pz + f.z * 0.85), radius: 2.6,
      getPrompt: (game) => game.world.powered ? null : 'Activate Power',
      use: (game) => game.activatePower()
    });
  }

  // ---- mystery box ----
  if (cfg.box) {
    const { x: px, z: pz, rotY = 0 } = cfg.box;
    const f = fwd(rotY);
    const grp = new THREE.Group();
    grp.position.set(px, 0, pz);
    grp.rotation.y = rotY;
    g.add(grp);
    meshBox(world, grp, 1.5, 0.78, 1.0, M.wood, 0, 0.39, 0);
    for (const s of [-1, 1]) meshBox(world, grp, 0.1, 0.82, 1.04, M.metal, s * 0.55, 0.39, 0);
    meshBox(world, grp, 1.54, 0.07, 1.04, M.metalDark, 0, 0.08, 0, { detail: true });
    const lid = new THREE.Group();
    lid.position.set(0, 0.78, -0.5);
    grp.add(lid);
    meshBox(world, lid, 1.5, 0.16, 1.0, M.wood, 0, 0.08, 0.5);
    meshBox(world, lid, 1.56, 0.05, 0.12, M.metal, 0, 0.17, 0.95, { detail: true });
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
    const ex = Math.abs(Math.cos(rotY)) * 0.56 + Math.abs(Math.sin(rotY)) * 0.8;
    const ez = Math.abs(Math.sin(rotY)) * 0.56 + Math.abs(Math.cos(rotY)) * 0.8;
    addCollider(world, px - ex, px + ex, pz - ez, pz + ez, 0, 1.0, { kind: 'box' });
    world.box = {
      group: grp, lid, qSprites, qMat, qTop, innerGlow,
      state: 'idle', timer: 0, cooldown: 0, uses: 0, weaponId: null, weaponMesh: null,
      position: new THREE.Vector3(px + f.x * 0.95, 1.15, pz + f.z * 0.95),
      center: new THREE.Vector3(px, 0.8, pz)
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

  // ---- Pack-a-Punch ----
  if (cfg.pap) {
    const { x: px, y: py, z: pz, rotY = 0 } = cfg.pap;
    const f = fwd(rotY);
    const grp = new THREE.Group();
    grp.position.set(px, py, pz);
    grp.rotation.y = rotY;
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
    const ex = Math.abs(Math.cos(rotY)) * 1.3 + Math.abs(Math.sin(rotY)) * 0.65;
    const ez = Math.abs(Math.sin(rotY)) * 1.3 + Math.abs(Math.cos(rotY)) * 0.65;
    addCollider(world, px - ex, px + ex, pz - ez, pz + ez, py, py + 2.8, { kind: 'pap' });
    world.pap = {
      group: grp, rollers, glowMat, glowMat2, active: 0,
      position: new THREE.Vector3(px + f.x * 1.25, py + 1.3, pz + f.z * 1.25)
    };
    world.interactables.push({
      id: 'pap', kind: 'pap', position: world.pap.position, radius: 2.9,
      getPrompt: (game) => game.getPapPrompt(),
      use: (game) => game.packAPunch()
    });
  }
}

// ============================================================
// PROPS
// ============================================================

function buildProps(world, cfg) {
  const { meshBox, labelPlane, addCollider } = world.helpers;
  const M = world.materials;
  const g = world.group;

  function crate(x, z, size = 1.2, stack = 1, rotY = 0, y = 0) {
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
  function sandbags(x, z, len = 2, rotY = 0, y = 0) {
    for (let i = 0; i < 4; i++) {
      const xx = x + (i % 2 ? 0.22 : -0.22) * Math.cos(rotY);
      const zz = z + (i % 2 ? 0.22 : -0.22) * Math.sin(rotY);
      meshBox(world, g, 0.8, 0.28, 0.48, M.sand, xx, y + 0.15 + i * 0.27, zz, { rotY: rotY + (Math.random() - 0.5) * 0.2, detail: true });
    }
    addCollider(world, x - 0.7, x + 0.7, z - 0.45, z + 0.45, y, y + 1.1, { kind: 'sandbag' });
  }
  function pillar(x, z, h = 4.8, size = 0.7) {
    meshBox(world, g, size, h, size, M.concrete, x, h / 2, z);
    meshBox(world, g, size + 0.16, 0.2, size + 0.16, M.metalDark, x, 0.1, z, { detail: true });
    for (let i = 0; i < 3; i++) {
      meshBox(world, g, 0.035, 0.5, 0.035, M.rust, x + (i - 1) * 0.18, h + 0.22, z + 0.1, { detail: true });
    }
    addCollider(world, x - size / 2, x + size / 2, z - size / 2, z + size / 2, 0, h, { kind: 'pillar' });
  }
  function scaffold(x, z, w = 4, d = 2.5, h = 4.6) {
    const xs = [x - w / 2, x + w / 2];
    const zs = [z - d / 2, z + d / 2];
    for (const px of xs) for (const pz of zs) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, h, 6), M.metal);
      m.position.set(px, h / 2, pz); m.castShadow = true; g.add(m);
    }
    for (const y of [1.2, 2.4, 3.6]) {
      meshBox(world, g, w, 0.07, 0.07, M.metal, x, y, zs[0], { detail: true });
      meshBox(world, g, w, 0.07, 0.07, M.metal, x, y, zs[1], { detail: true });
      meshBox(world, g, 0.07, 0.07, d, M.metal, xs[0], y, z, { detail: true });
      meshBox(world, g, 0.07, 0.07, d, M.metal, xs[1], y, z, { detail: true });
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
  function container(x, z, w, d, h, matKey = 'rust') {
    const mat = M[matKey] || M.rust;
    meshBox(world, g, w, h, d, mat, x, h / 2, z);
    // corrugation ribs
    const alongX = w >= d;
    if (alongX) {
      for (let i = -2; i <= 2; i++) meshBox(world, g, w + 0.04, h - 0.4, 0.08, M.metalDark, x, h / 2, z + i * (d / 5.5), { detail: true });
    } else {
      for (let i = -2; i <= 2; i++) meshBox(world, g, 0.08, h - 0.4, d + 0.04, M.metalDark, x + i * (w / 5.5), h / 2, z, { detail: true });
    }
    meshBox(world, g, w + 0.06, 0.14, d + 0.06, M.metalDark, x, h + 0.02, z, { detail: true });
    addCollider(world, x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, h, { kind: 'container' });
  }

  for (const c of (cfg.crates || [])) crate(c[0], c[1], c[2] ?? 1.1, c[3] ?? 1, c[4] ?? 0, c[5] ?? 0);
  for (const b of (cfg.barrels || [])) barrel(b[0], b[1], b[2] ?? 0);
  for (const s of (cfg.sandbags || [])) sandbags(s[0], s[1], s[2] ?? 2, s[3] ?? 0, s[4] ?? 0);
  for (const p of (cfg.pillars || [])) pillar(p[0], p[1], p[2] ?? 4.8, p[3] ?? 0.7);
  for (const s of (cfg.scaffolds || [])) scaffold(s[0], s[1], s[2] ?? 4, s[3] ?? 2.5, s[4] ?? 4.6);
  for (const p of (cfg.pipes || [])) pipes(p[0], p[1], p[2], p[3] ?? 0, p[4] ?? 3.6);
  for (const b of (cfg.bulbs || [])) hangingBulb(b[0], b[1], b[2] ?? 3.0);
  for (const c of (cfg.containers || [])) container(c.x, c.z, c.w, c.d, c.h, c.mat);
  for (const l of (cfg.labels || [])) {
    labelPlane(world, g, l.text, {
      x: l.x, y: l.y, z: l.z, rotY: l.rotY ?? 0, rotX: l.rotX ?? 0,
      wm: l.wm ?? 2.2, hm: l.hm ?? 0.6, bg: l.bg ?? '#181a1c', fg: l.fg ?? '#d5cebd',
      accent: l.accent ?? (cfg.theme.accent || '#a83228'), sub: l.sub ?? ''
    });
  }
  if (cfg.customProps) cfg.customProps(world, { meshBox, labelPlane, addCollider, container, crate, barrel, sandbags, pillar, hangingBulb, pipes });
}

// ============================================================
// LIGHTING / SKY
// ============================================================

function buildLighting(world, cfg, quality) {
  const scene = world.scene;
  const th = cfg.theme;
  scene.background = new THREE.Color(th.bg ?? 0x05070d);
  world.fog = new THREE.FogExp2(th.fog ?? 0x070b12, th.fogDensity ?? 0.017);
  scene.fog = world.fog;

  const hemi = new THREE.HemisphereLight(th.hemiSky ?? 0x6074a2, th.hemiGround ?? 0x241c16, th.hemiInt ?? 0.82);
  hemi.userData.essential = true;
  scene.add(hemi);
  world.lights.push(hemi);

  const dir = new THREE.DirectionalLight(th.dirColor ?? 0xa8bdec, th.dirInt ?? 1.18);
  const dp = th.dirPos || [-32, 48, -22];
  dir.position.set(dp[0], dp[1], dp[2]);
  dir.target.position.set(0, 0, 0);
  dir.castShadow = quality === 'high';
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.left = -38; dir.shadow.camera.right = 38;
  dir.shadow.camera.top = 38; dir.shadow.camera.bottom = -38;
  dir.shadow.camera.near = 5; dir.shadow.camera.far = 120;
  dir.shadow.bias = -0.0008;
  dir.userData.essential = true;
  scene.add(dir); scene.add(dir.target);
  world.lights.push(dir);
  world.dirLight = dir;

  world.emergencyLights = [];
  for (const d of (cfg.emergencyLights || [])) {
    const l = new THREE.PointLight(d.color ?? 0xff3a26, 0, d.dist ?? 18, 1.8);
    l.position.set(d.x, d.y, d.z);
    l.userData.essential = !!d.essential;
    scene.add(l);
    world.lights.push(l);
    world.emergencyLights.push({ light: l, phase: 0, essential: false, ...d });
  }

  world.poweredLights = [];
  for (const d of (cfg.poweredLights || [])) {
    const l = new THREE.PointLight(d.color ?? 0xffd6a0, 0, d.dist ?? 22, 1.8);
    l.position.set(d.x, d.y, d.z);
    l.visible = false;
    l.userData.essential = false;
    scene.add(l);
    world.lights.push(l);
    world.poweredLights.push({ light: l, ...d });
  }
}

function buildSky(world, cfg, quality) {
  const sky = world.skyGroup;
  const th = cfg.theme;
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
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({ color: th.stars ?? 0x9fb6de, size: 0.9, sizeAttenuation: true, fog: false, transparent: true, opacity: 0.8, depthWrite: false }));
  sky.add(stars);
  world.stars = stars;

  const mp = th.moonPos || [-70, 62, -115];
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('#cfe0ff'), color: th.moonColor ?? 0xbfd4ff, fog: false, transparent: true, opacity: 0.95, depthWrite: false }));
  moon.position.set(mp[0], mp[1], mp[2]);
  moon.scale.set(34, 34, 1);
  sky.add(moon);
  const moonCore = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 12), new THREE.MeshBasicMaterial({ color: th.moonColor ?? 0xd8e4ff, fog: false, toneMapped: false }));
  moonCore.position.copy(moon.position);
  sky.add(moonCore);
  world.moon = moon;
  world.moonCore = moonCore;

  // distant skyline ring around the arena
  const city = new THREE.Group();
  const towerMat = new THREE.MeshBasicMaterial({ color: th.towerColor ?? 0x090d16, fog: true });
  const winMat = new THREE.MeshBasicMaterial({ color: th.winColor ?? 0xffc66b, fog: true, toneMapped: false });
  const b = cfg.bounds;
  const cx = (b.xMin + b.xMax) / 2, cz = (b.zMin + b.zMax) / 2;
  const n = th.skylineCount ?? 16;
  let seed = 1337 + (cfg.id || '').length * 97;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rnd() * 0.2;
    const r = 70 + rnd() * 38;
    const w = 10 + rnd() * 8, d = 10 + rnd() * 8, h = (th.skylineHeight ?? 44) + rnd() * 34;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat);
    m.position.set(x, h / 2 - 8, z);
    city.add(m);
    if (quality !== 'low') {
      for (let k = 0; k < 8; k++) {
        if (rnd() > 0.5) continue;
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.1), winMat);
        const side = (rnd() * 4) | 0;
        const wy = 4 + rnd() * (h - 12) - 8;
        if (side === 0) { win.position.set(x + (rnd() - 0.5) * (w - 2), wy, z + d / 2 + 0.02); }
        else if (side === 1) { win.position.set(x + (rnd() - 0.5) * (w - 2), wy, z - d / 2 - 0.02); win.rotation.y = Math.PI; }
        else if (side === 2) { win.position.set(x + w / 2 + 0.02, wy, z + (rnd() - 0.5) * (d - 2)); win.rotation.y = Math.PI / 2; }
        else { win.position.set(x - w / 2 - 0.02, wy, z + (rnd() - 0.5) * (d - 2)); win.rotation.y = -Math.PI / 2; }
        city.add(win);
      }
    }
  }
  sky.add(city);
  world.city = city;
}

// ============================================================
// ENTRY POINT
// ============================================================

function buildGenericMap(world, cfg, quality) {
  world.spawn = { ...cfg.spawn };
  world.bounds = { ...cfg.bounds };
  world.menuCamera = cfg.menuCamera || {
    radius: 30, height: 13,
    target: [(cfg.bounds.xMin + cfg.bounds.xMax) / 2, 1.2, (cfg.bounds.zMin + cfg.bounds.zMax) / 2]
  };
  const th = cfg.theme;
  if (th.woodTint) world.materials.wood = new THREE.MeshLambertMaterial({ map: world.textures.wood, color: th.woodTint });
  if (th.metalTint) world.materials.metal = new THREE.MeshLambertMaterial({ map: world.textures.metal, color: th.metalTint });

  buildFloor(world, cfg);
  buildWalls(world, cfg);
  buildDecks(world, cfg);
  buildStairs(world, cfg);
  buildGates(world, cfg);
  buildMachines(world, cfg);
  buildProps(world, cfg);
  buildLighting(world, cfg, quality);
  buildSky(world, cfg, quality);

  world.spawnDoor = cfg.spawnDoor ? world.gates[cfg.spawnDoor] : (world.doors[0] || null);
  world.spawnBarriers = (cfg.spawnBarriers || []).map(id => world.gates[id]).filter(Boolean);
}

export function buildMetro(world, quality) {
  buildGenericMap(world, METRO, quality);
}

export function buildDocks(world, quality) {
  buildGenericMap(world, DOCKS, quality);
}
