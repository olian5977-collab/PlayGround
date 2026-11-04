import * as THREE from 'three';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import {
  makeSandTexture, makeStoneTexture, makeStuccoTexture, makeCrateTexture,
  makeMetalTexture, makeConcreteTexture, makeSandbagTexture, makeBombDecal,
  makeChalkTexture, makeSignTexture, makeRadialSprite, makeSmokeTexture,
} from './textures.js';

/* ─────────────────────────────────────────────────────────────
   DEADSAND — BLACKSITE 07
   A Dust-Basin depot built from a handful of lanes: CT spawn,
   mid, the courtyard, upper tunnel, A site, B site, long corridor
   and the covered B tunnel. Original low-poly geometry, AABB
   collision and a generated 1.4 m navigation grid for the dead.
   ───────────────────────────────────────────────────────────── */

const WALL_H = 4.3;
const T = 0.8;

function scaleBoxUV(geo, w, h, d, tile) {
  const uv = geo.attributes.uv;
  const f = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let face = 0; face < 6; face++) {
    for (let i = 0; i < 4; i++) {
      const idx = face * 4 + i;
      uv.setXY(idx, uv.getX(idx) * f[face][0] / tile, uv.getY(idx) * f[face][1] / tile);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.batches = new Map();
    this.buyStations = [];
    this.spawnPoints = [];
    this.bombSites = [
      { letter: 'A', x: 22, z: -24 },
      { letter: 'B', x: -24, z: -24 },
    ];
    this.nav = null;
    this.dust = null;
    this.lamps = [];
    this.time = 0;
    this._mats = {};
    this._tex = {};
    this._buildMaterials();
    this._buildSky();
    this._buildLights();
    this._buildGround();
    this._buildArchitecture();
    this._buildProps();
    this._buildBuyStations();
    this._buildDecals();
    this._buildAtmosphere();
    this._flushBatches();
    this._buildNav();
    this._buildMinimapBase();
    this.spawnPoints = [
      { x: -24, z: -26 }, { x: 26, z: -26 }, { x: 0, z: -31 },
      { x: -24, z: 20 }, { x: 30, z: 24 }, { x: 0, z: 20 },
      { x: 20, z: -2 }, { x: -20, z: 0 }, { x: -26, z: 32 },
    ].filter(p => !this.isBlocked(p.x, p.z, 0.5));
  }

  /* ── materials ─────────────────────────────────────────────── */
  _buildMaterials() {
    const stone = makeStoneTexture('#c8b184');
    const stucco = makeStuccoTexture();
    const crate = makeCrateTexture();
    const metal = makeMetalTexture('#565a52');
    const rust = makeMetalTexture('#6b5138');
    const concrete = makeConcreteTexture();
    const sandbag = makeSandbagTexture();
    this._tex = { stone, stucco, crate, metal, rust, concrete, sandbag };

    const std = (o) => new THREE.MeshStandardMaterial(o);
    this._mats = {
      stone: std({ map: stone, roughness: 0.94, metalness: 0.02 }),
      stoneWarm: std({ map: stone, color: 0xe5cda4, roughness: 0.96 }),
      stucco: std({ map: stucco, roughness: 0.95 }),
      stuccoWarm: std({ map: stucco, color: 0xe2cba4, roughness: 0.97 }),
      stuccoDark: std({ map: stucco, color: 0xb59a73, roughness: 0.98 }),
      concrete: std({ map: concrete, roughness: 0.92 }),
      crate: std({ map: crate, roughness: 0.85 }),
      crateDark: std({ map: crate, color: 0xb59a78, roughness: 0.9 }),
      metal: std({ map: metal, roughness: 0.55, metalness: 0.45 }),
      rust: std({ map: rust, roughness: 0.72, metalness: 0.28 }),
      sandbag: std({ map: sandbag, roughness: 1 }),
      wood: std({ color: 0x7a5a33, roughness: 0.88 }),
      woodDark: std({ color: 0x4e3a22, roughness: 0.9 }),
      cloth: std({ color: 0xb3a07b, roughness: 1, side: THREE.DoubleSide }),
      tarp: std({ color: 0x6c6b52, roughness: 1, side: THREE.DoubleSide }),
      darkMetal: std({ color: 0x2c2d28, roughness: 0.6, metalness: 0.5 }),
      glass: std({ color: 0x6f8a8c, roughness: 0.2, metalness: 0.6, transparent: true, opacity: 0.45 }),
      tire: std({ color: 0x1c1a16, roughness: 0.95 }),
      olive: std({ color: 0x5b5f3f, roughness: 0.85 }),
      palm: std({ color: 0x6d5a37, roughness: 1 }),
      leaf: std({ color: 0x6d7141, roughness: 1, side: THREE.DoubleSide }),
      rock: std({ color: 0x9a815f, roughness: 1, flatShading: true }),
      lamp: std({ color: 0x3a3325, emissive: 0xffd58a, emissiveIntensity: 2.5 }),
      marker: new THREE.MeshBasicMaterial({ color: 0xff5b38, transparent: true, opacity: 0.9 }),
    };
  }

  /* ── sky & lights ──────────────────────────────────────────── */
  _buildSky() {
    const geo = new THREE.SphereGeometry(260, 32, 18);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        top: { value: new THREE.Color(0x4a7ea6) },
        mid: { value: new THREE.Color(0x9ec0cf) },
        horizon: { value: new THREE.Color(0xe9cda1) },
        bottom: { value: new THREE.Color(0xc3a477) },
        sunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
        sunColor: { value: new THREE.Color(0xffe9bf) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main(){
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        }`,
      fragmentShader: `
        uniform vec3 top, mid, horizon, bottom, sunColor;
        uniform vec3 sunDir;
        varying vec3 vDir;
        void main(){
          float h = vDir.y;
          vec3 sky = mix(horizon, mid, smoothstep(-0.02, 0.26, h));
          sky = mix(sky, top, smoothstep(0.22, 0.78, h));
          sky = mix(bottom, sky, smoothstep(-0.22, 0.02, h));
          float d = max(dot(normalize(vDir), sunDir), 0.0);
          sky += sunColor * pow(d, 220.0) * 1.6;
          sky += sunColor * pow(d, 12.0) * 0.12;
          float glow = pow(max(0.0, 1.0 - abs(h - 0.02) * 5.0), 4.0);
          sky += vec3(0.06, 0.045, 0.02) * glow;
          gl_FragColor = vec4(sky, 1.0);
        }`,
    });
    const sky = new THREE.Mesh(geo, mat);
    sky.frustumCulled = false;
    this.scene.add(sky);

    // sun
    const sunTex = makeRadialSprite('rgba(255,246,218,1)', 'rgba(255,180,80,0)', 128);
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({
      map: sunTex, color: 0xfff2cd, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false, opacity: 0.9,
    }));
    sun.position.copy(new THREE.Vector3(0.55, 0.42, -0.72).normalize().multiplyScalar(230));
    sun.scale.setScalar(46);
    this.scene.add(sun);
  }

  _buildLights() {
    const hemi = new THREE.HemisphereLight(0xbdd8e8, 0xa98b5e, 0.95);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe4b8, 2.55);
    sun.position.set(46, 58, -62);
    sun.target.position.set(0, 0, 0);
    this.scene.add(sun, sun.target);

    const fill = new THREE.DirectionalLight(0x9db5c8, 0.42);
    fill.position.set(-40, 22, 45);
    this.scene.add(fill);

    const amb = new THREE.AmbientLight(0x7a6a50, 0.42);
    this.scene.add(amb);
  }

  /* ── ground ────────────────────────────────────────────────── */
  _buildGround() {
    const sand = makeSandTexture();
    sand.repeat.set(54, 60);
    const mat = new THREE.MeshStandardMaterial({ map: sand, roughness: 1, metalness: 0 });
    const geo = new THREE.PlaneGeometry(320, 340, 1, 1);
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = false;
    this.scene.add(ground);

    // faint playfield tint / worn paths
    const pathMat = new THREE.MeshBasicMaterial({ color: 0x8c7148, transparent: true, opacity: 0.08, depthWrite: false });
    const lanes = [
      [0, 31, 24, 13], [0, 16, 9, 20], [0, -1, 24, 13], [0, -22, 24, 27],
      [27, 14, 10, 44], [-24, 14, 12, 44], [20, -1, 6, 13], [26, -22, 18, 26],
      [-24, -22, 14, 26],
    ];
    for (const [x, z, w, d] of lanes) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pathMat);
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z);
      this.scene.add(m);
    }
  }

  /* ── static geometry helpers ───────────────────────────────── */
  _addStatic(geo, mat, x, y, z, rotY = 0) {
    if (rotY) geo.rotateY(rotY);
    geo.translate(x, y, z);
    if (!this.batches.has(mat)) this.batches.set(mat, []);
    this.batches.get(mat).push(geo);
  }

  _flushBatches() {
    for (const [mat, geos] of this.batches) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      this.scene.add(mesh);
      geos.forEach(g => g.dispose());
    }
    this.batches.clear();
  }

  addCollider(cx, cy, cz, w, h, d, rotY = 0, blockNav = true) {
    const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY));
    const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
    const col = {
      minX: cx - hx, maxX: cx + hx,
      minY: cy - h / 2, maxY: cy + h / 2,
      minZ: cz - hz, maxZ: cz + hz,
      blockNav,
    };
    this.colliders.push(col);
    return col;
  }

  box(w, h, d, x, y, z, mat, { rot = 0, collide = false, blockNav = true, tile = 2.4, uv = true } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    if (uv && mat.map) scaleBoxUV(geo, w, h, d, tile);
    this._addStatic(geo, mat, x, y, z, rot);
    if (collide) this.addCollider(x, y, z, w, h, d, rot, blockNav);
    return this;
  }

  cyl(r, h, x, y, z, mat, seg = 10, { collide = false, blockNav = true } = {}) {
    const geo = new THREE.CylinderGeometry(r, r * 1.02, h, seg, 1);
    this._addStatic(geo, mat, x, y, z, 0);
    if (collide) this.addCollider(x, y, z, r * 1.7, h, r * 1.7, 0, blockNav);
    return this;
  }

  wall(x1, z1, x2, z2, h = WALL_H, t = T, mat = this._mats.stone, opts = {}) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    if (len < 0.01) return this;
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const rot = Math.atan2(z2 - z1, x2 - x1);
    this.box(len, h, t, cx, h / 2, cz, mat, { rot, collide: true, blockNav: opts.blockNav !== false, tile: 2.6 });
    if (opts.trim !== false) {
      this.box(len + 0.12, 0.2, t + 0.18, cx, h + 0.1, cz, this._mats.concrete, { rot, tile: 1.2, uv: true });
    }
    if (opts.pilasters) {
      const n = Math.max(1, Math.floor(len / 7));
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        const px = x1 + (x2 - x1) * f, pz = z1 + (z2 - z1) * f;
        this.box(t + 0.35, h + 0.2, t + 0.35, px, (h + 0.2) / 2, pz, this._mats.concrete, { tile: 1.4 });
      }
    }
    return this;
  }

  lintel(cx, cz, width, alongX, y = 2.55, h = 0.8, mat = this._mats.stone) {
    const w = alongX ? width : T + 0.2;
    const d = alongX ? T + 0.2 : width;
    this.box(w, h, d, cx, y + h / 2, cz, mat, { tile: 2.4 });
    // posts
    const px = alongX ? width / 2 : 0, pz = alongX ? 0 : width / 2;
    if (alongX) {
      this.box(T, y, T, cx - width / 2 - T / 2, y / 2, cz, mat, { tile: 2.4 });
      this.box(T, y, T, cx + width / 2 + T / 2, y / 2, cz, mat, { tile: 2.4 });
    } else {
      this.box(T, y, T, cx, y / 2, cz - width / 2 - T / 2, mat, { tile: 2.4 });
      this.box(T, y, T, cx, y / 2, cz + width / 2 + T / 2, mat, { tile: 2.4 });
    }
    return this;
  }

  /* ── architecture ──────────────────────────────────────────── */
  _buildArchitecture() {
    const M = this._mats;
    const S = M.stone, SW = M.stoneWarm, ST = M.stucco, STW = M.stuccoWarm;

    /* outer perimeter */
    this.wall(-32, -36, 36, -36, 6.2, 1.1, S, { trim: true, pilasters: true });
    this.wall(-32, 38, 36, 38, 6.2, 1.1, S, { trim: true, pilasters: true });
    this.wall(-32, -36, -32, 38, 6.2, 1.1, S, { trim: true, pilasters: true });
    this.wall(36, -36, 36, 38, 6.2, 1.1, S, { trim: true, pilasters: true });

    /* spawn plaza — south */
    this.wall(-16, 24, -6, 24, 4.6, T, STW, { pilasters: true });
    this.wall(6, 24, 16, 24, 4.6, T, STW, { pilasters: true });
    this.wall(-16, 24, -16, 28, 4.6, T, ST, { trim: false });
    this.wall(-16, 34, -16, 38, 4.6, T, ST, { trim: false });
    this.wall(16, 24, 16, 28, 4.6, T, ST, { trim: false });
    this.wall(16, 34, 16, 38, 4.6, T, ST, { trim: false });
    this.lintel(0, 24, 12, true, 2.7, 1.0, STW);
    this.lintel(-16, 31, 6, false, 2.7, 0.9, ST);
    this.lintel(16, 31, 6, false, 2.7, 0.9, ST);

    /* mid corridor */
    this.wall(-6, 8, -6, 24, 4.0, 0.7, STW, { pilasters: true });
    this.wall(6, 8, 6, 24, 4.0, 0.7, STW, { pilasters: true });
    this.wall(-6, 14, -2, 14, 4.0, 0.7, STW, { trim: false });
    this.wall(2, 14, 6, 14, 4.0, 0.7, STW, { trim: false });
    this.lintel(0, 14, 4, true, 3.0, 0.8, ST);
    this.lintel(0, 24, 12, true, 2.9, 0.9, STW);
    this.lintel(0, 8, 12, true, 2.9, 0.9, STW);

    /* courtyard */
    this.wall(-16, 6, -6, 6, 3.8, 0.7, ST, { trim: false });
    this.wall(6, 6, 16, 6, 3.8, 0.7, ST, { trim: false });
    this.wall(-16, -8, -8, -8, 4.3, T, SW, { pilasters: true });
    this.wall(8, -8, 16, -8, 4.3, T, SW, { pilasters: true });
    this.wall(-16, -8, -16, -2, 4.3, T, SW, { trim: false });
    this.wall(-16, 2, -16, 6, 4.3, T, SW, { trim: false });
    this.wall(16, -8, 16, 0, 4.3, T, SW, { trim: false });
    this.wall(16, 4, 16, 6, 4.3, T, SW, { trim: false });
    this.lintel(0, -8, 16, true, 3.0, 1.1, SW);
    this.lintel(-16, 0, 4, false, 2.8, 0.9, SW);
    this.lintel(16, 2, 4, false, 2.8, 0.9, SW);
    this.lintel(0, 6, 12, true, 2.9, 0.9, ST);

    /* upper tunnel / north lane */
    this.wall(-16, -36, -16, -20, 4.6, T, STW, { trim: false });
    this.wall(-16, -14, -16, -8, 4.6, T, STW, { trim: false });
    this.wall(16, -36, 16, -20, 4.6, T, STW, { trim: false });
    this.wall(16, -14, 16, -8, 4.6, T, STW, { trim: false });
    this.lintel(-16, -17, 6, false, 3.0, 1.0, STW);
    this.lintel(16, -17, 6, false, 3.0, 1.0, STW);

    /* A site south face */
    this.wall(30, -8, 36, -8, 4.3, T, SW, { trim: false });
    this.wall(22, -8, 24, -8, 4.3, T, SW, { trim: false });
    this.lintel(19, -8, 6, true, 2.9, 1.0, SW);
    this.lintel(27, -8, 6, true, 3.0, 1.0, SW);

    /* A short connector */
    this.wall(16, 4, 24, 4, 3.8, 0.7, ST, { trim: false });
    this.wall(24, 4, 24, 6, 3.8, 0.7, ST, { trim: false });
    this.wall(24, -8, 24, 0, 4.1, 0.7, STW, { trim: false });
    this.lintel(24, 2, 4, false, 2.8, 0.9, ST);
    this.lintel(24, -8, 8, true, 2.9, 0.9, STW);

    /* long corridor */
    this.wall(24, 6, 24, 28, 4.1, 0.7, STW, { pilasters: false });
    this.wall(24, 34, 24, 36, 4.1, 0.7, STW, { trim: false });
    this.wall(24, 36, 36, 36, 4.6, T, S, { trim: false });
    this.lintel(24, 31, 6, false, 2.9, 0.9, STW);
    this.wall(16, 6, 24, 6, 3.8, 0.7, ST, { trim: false });

    /* B tunnel — covered lane */
    this.wall(-32, 36, -16, 36, 4.6, T, S, { trim: false });
    this.wall(-16, 6, -16, 28, 4.1, 0.7, ST, { trim: false });
    this.wall(-16, 34, -16, 36, 4.1, 0.7, ST, { trim: false });
    this.lintel(-16, -8, 16, false, 3.2, 1.2, SW); // B arch
    this.lintel(-16, 31, 6, false, 2.9, 0.9, ST);

    /* B site south face — the tunnel opens through it */
    this.wall(-32, -8, -28, -8, 4.3, T, SW, { trim: true });
    this.wall(-20, -8, -16, -8, 4.3, T, SW, { trim: true });
    this.lintel(-24, -8, 8, true, 3.2, 1.2, SW);

    /* tunnel roof sections */
    const roof = M.concrete;
    for (const [z0, z1] of [[-8, 3], [7, 19], [23, 35]]) {
      const len = z1 - z0, cz = (z0 + z1) / 2;
      this.box(16.4, 0.4, len, -24, 4.25, cz, roof, { tile: 2 });
      this.box(16.6, 0.16, 0.5, -24, 3.96, z0 + 0.4, M.woodDark, { tile: 1 });
      this.box(16.6, 0.16, 0.5, -24, 3.96, z1 - 0.4, M.woodDark, { tile: 1 });
    }
    // roof beams
    for (let z = -6; z <= 34; z += 5) {
      const covered = (z > -8 && z < 3) || (z > 7 && z < 19) || (z > 23 && z < 35);
      if (!covered) continue;
      this.box(16.2, 0.24, 0.24, -24, 3.86, z, M.woodDark, { tile: 1 });
      this.box(1.1, 0.3, 1.1, -25.5, 3.7, z, M.woodDark, { tile: 1 });
    }
    // tunnel columns / pilasters
    for (const z of [-2, 10, 22, 32]) {
      this.box(0.8, 4.1, 0.8, -28.8, 2.05, z, ST, { collide: true, tile: 2.4 });
      this.box(0.9, 0.25, 0.9, -28.8, 4.2, z, M.concrete, { tile: 1 });
    }

    /* awnings & canopies */
    const awning = M.tarp;
    // cargo awning tucked against the east wall (keeps the spawn sky open)
    for (const [x, z] of [[9.4, 29.4], [9.4, 34.4]]) {
      this.box(0.16, 3.1, 0.16, x, 1.55, z, M.darkMetal, { tile: 1 });
    }
    this.box(4.6, 0.12, 5.4, 11.7, 3.15, 31.9, awning, { tile: 3 });
    this.box(4.6, 0.5, 0.1, 11.7, 2.8, 29.15, M.cloth, { tile: 1 });

    /* site header signs */
    this._addSign('A SITE', 'BOMB TARGET ALPHA', 16.44, 3.0, -26, Math.PI / 2, 6.6, 2.1);
    this._addSign('B SITE', 'BOMB TARGET BRAVO', -16.44, 3.0, -26, -Math.PI / 2, 6.6, 2.1);
    this._addSign('BLACKSITE 07', 'DUST BASIN — RESTRICTED', -11.2, 3.72, 24.44, 0, 4.4, 1.05);
    this._addSign('LONG A', 'SECTOR 04', 35.56, 3.1, 12, -Math.PI / 2, 5.5, 1.7);
    this._addSign('B TUNNEL', 'NO LIGHT AHEAD', -16.44, 3.0, 22, -Math.PI / 2, 6, 1.9);
    this._addSign('MID', 'SECTOR 02', -5.56, 2.9, 18, Math.PI / 2, 3.2, 1.0);
  }

  _addSign(text, sub, x, y, z, rot, w = 6, h = 1.9) {
    const t = makeSignTexture(text, sub);
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = rot;
    this.scene.add(m);
  }

  /* ── props ─────────────────────────────────────────────────── */
  _buildProps() {
    const M = this._mats;

    /* crates */
    const crates = [
      // spawn
      [-12.5, 1.05, 32, 1.4, 0.12], [-11.2, 1.05, 33.4, 1.4, -0.2],
      [12.5, 1.05, 29.5, 1.3, 0.3], [11.2, 1.05, 28.2, 1.1, 0],
      [10.2, 2.2, 28.2, 1.1, 0.16],
      // mid
      [-3.4, 1.0, 20.5, 1.2, 0.3], [3.6, 1.0, 10.8, 1.2, -0.18],
      // courtyard
      [-10.5, 1.0, 1.5, 1.25, 0.2], [9.7, 1.0, -2.8, 1.2, -0.32],
      [-7.5, 1.0, -5, 1.0, 0.1], [12.8, 1.0, 3.2, 1.1, 0],
      [-12.6, 1.0, 4.3, 0.9, 0.5],
      // upper lane
      [-7.5, 1.0, -12, 1.2, 0.2], [8.5, 1.0, -14.5, 1.3, -0.1],
      [-2.5, 1.0, -30.5, 1.2, 0.4], [5.5, 1.0, -28, 1.1, 0],
      [-10, 1.0, -26, 1.1, 0.3], [11.5, 1.0, -22.5, 1.2, -0.2],
      [-12.5, 1.0, -20, 1.0, 0.1],
      // A site
      [31.2, 1.05, -31, 1.5, 0.05], [29.7, 1.05, -29.8, 1.5, -0.08],
      [31.1, 2.35, -30.9, 1.4, 0.12], [18.2, 1.0, -33.5, 1.1, 0.2],
      [33.5, 1.0, -18, 1.2, 0], [27.5, 1.0, -12.5, 1.2, 0.3],
      [19.5, 1.0, -25.5, 1.0, -0.25],
      // B site
      [-30.2, 1.05, -31.5, 1.5, -0.1], [-28.7, 1.05, -30.4, 1.5, 0.15],
      [-30, 2.35, -31.4, 1.4, 0.2], [-17.8, 1.0, -33.2, 1.1, 0.3],
      [-20.5, 1.0, -13, 1.2, 0.1], [-29.5, 1.0, -17, 1.2, -0.2],
      // long
      [27.3, 1.0, 15, 1.3, 0.15], [33, 1.0, 24, 1.2, -0.1],
      [31.5, 1.0, 32, 1.1, 0.1], [26.5, 1.0, 3.5, 1.2, 0.25],
      // tunnel
      [-18.5, 1.0, 12, 1.2, 0.2], [-29.8, 1.0, 6.5, 1.1, -0.15],
      [-20.2, 1.0, 27.5, 1.2, 0.1], [-26, 1.0, 30.5, 1.0, 0.4],
    ];
    for (const [x, y, z, s, r] of crates) this.addCrate(x, z, s, y - s / 2, r);

    /* barrels */
    const barrels = [
      [-13.5, 30, 0], [12.2, 34.5, 0], [-9.5, 18.5, 0], [5.3, 4.5, 0],
      [-14.3, -10.8, 0], [14.6, -6.8, 0], [33.8, -12.5, 0], [20.5, -9.5, 0],
      [-30.8, -11.5, 0], [-21.5, -27, 0], [-28.8, 27.5, 0], [-19.2, 20.5, 0],
      [28.5, 8.5, 0], [34.2, 16, 0], [-10.5, -33, 0], [6.5, -33.5, 0],
      [11, -18.5, 0], [-2.2, -17.5, 0],
    ];
    for (const [x, z] of barrels) this.addBarrel(x, z);

    /* sandbag lines */
    this.addSandbags(-5.2, 29.2, 4, 'x');
    this.addSandbags(-14.2, -12, 5, 'z');
    this.addSandbags(14.4, -22, 4, 'z');
    this.addSandbags(0, -10.5, 6, 'x');
    this.addSandbags(-19.5, 34.5, 5, 'x');
    this.addSandbags(27.8, 20, 4, 'z');
    this.addSandbags(-28.5, -14, 4, 'x');

    /* jersey barriers */
    for (const [x, z, r] of [[-5.5, -24, 0], [5, -15, 0], [21, 20, 0.1], [31.5, -6.8, 0], [-12, 2.5, 0], [20, -4.5, 0]]) {
      this.addJersey(x, z, r);
    }

    /* vehicles */
    this.addTruck(-2, -19, 0.12, true);
    this.addTruck(30.8, 30.5, -1.52, false);

    /* containers */
    this.addContainer(33.2, 10.2, Math.PI / 2);
    this.addContainer(-28.5, 16.5, Math.PI / 2);

    /* tables / small furniture */
    this.addTable(7.6, 33.2, 0.2);
    this.addTable(-19.5, -31, 0);

    /* dead palms + shrubs */
    for (const [x, z, s] of [[-14.8, 36.5, 1], [14.5, 36.6, 0.85], [34.6, -33.5, 1.1], [-31.2, -34, 0.9]]) {
      this.addPalm(x, z, s);
    }
    for (const [x, z] of [[13.6, -30], [-14.6, -29], [4, -33.3], [-27.8, 33.2], [34.3, 34.4], [-31, 3], [19.5, 32.7], [-33, -20]]) {
      this.addShrub(x, z);
    }

    /* rocks at the edges */
    for (let i = 0; i < 22; i++) {
      const side = i % 4;
      let x, z;
      if (side === 0) { x = -34 - Math.random() * 2.5; z = -34 + Math.random() * 70; }
      else if (side === 1) { x = 38 + Math.random() * 2.5; z = -34 + Math.random() * 70; }
      else if (side === 2) { x = -31 + Math.random() * 66; z = -38 - Math.random() * 2; }
      else { x = -31 + Math.random() * 66; z = 40 + Math.random() * 2; }
      this.addRock(x, z, 0.5 + Math.random() * 1.4);
    }

    /* far mesas */
    this._buildMesas();

    /* tunnel hanging lamps */
    for (const [x, z] of [[-24, -2], [-24, 10], [-24, 26]]) {
      const g = new THREE.Group();
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.5, 0.28, 8, 1, true), M.darkMetal);
      shade.position.y = 3.5; g.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 5), M.lamp);
      bulb.position.y = 3.34; g.add(bulb);
      const light = new THREE.PointLight(0xffbe6e, 8, 15, 2);
      light.position.set(0, 3.2, 0); g.add(light);
      g.position.set(x, 0, z);
      this.scene.add(g);
      this.lamps.push({ light, base: 8, phase: Math.random() * 9 });
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 4), M.darkMetal);
      cord.position.set(x, 3.9, z); this.scene.add(cord);
    }
  }

  addCrate(x, z, s = 1.2, y = 0, rot = 0) {
    const M = this._mats;
    const h = s;
    // The prop table stores an approximate centre height. Ground-level
    // crates sit on the sand; stacked crates rest on the box below.
    const base = y < 0.8 ? 0 : y - 0.25;
    this.box(s, h, s, x, base + h / 2, z, M.crate, { rot, collide: true, tile: 1.25 });
    // edge straps
    this.box(s * 1.02, 0.07, s * 1.02, x, base + h * 0.2, z, M.darkMetal, { rot, tile: 1 });
    this.box(s * 1.02, 0.07, s * 1.02, x, base + h * 0.8, z, M.darkMetal, { rot, tile: 1 });
  }

  addBarrel(x, z) {
    const M = this._mats;
    this.cyl(0.42, 1.15, x, 0.575, z, M.rust, 10, { collide: true });
    this.cyl(0.44, 0.07, x, 0.98, z, M.metal, 10);
    this.cyl(0.44, 0.07, x, 0.18, z, M.metal, 10);
  }

  addSandbags(x, z, n, dir) {
    const M = this._mats;
    for (let i = 0; i < n; i++) {
      const off = (i - (n - 1) / 2) * 0.62;
      const bx = dir === 'x' ? x + off : x;
      const bz = dir === 'z' ? z + off : z;
      const layer = i % 2;
      const rot = dir === 'x' ? 0 : Math.PI / 2;
      this.box(0.66, 0.34, 0.5, bx, 0.18 + layer * 0.33, bz, M.sandbag, { rot, tile: 0.8 });
      this.box(0.62, 0.3, 0.48, bx + (dir === 'x' ? 0.03 : 0), 0.62 + layer * 0.3, bz + (dir === 'z' ? 0.03 : 0), M.sandbag, { rot, tile: 0.8 });
    }
    const w = dir === 'x' ? n * 0.63 : 0.9;
    const d = dir === 'z' ? n * 0.63 : 0.9;
    this.addCollider(x, 0.6, z, w, 1.2, d, 0, true);
  }

  addJersey(x, z, rot = 0) {
    const M = this._mats;
    this.box(2.4, 0.45, 0.72, x, 0.225, z, M.concrete, { rot, collide: true, tile: 1.5 });
    this.box(2.4, 0.55, 0.42, x, 0.72, z, M.concrete, { rot, collide: true, tile: 1.5 });
    this.box(2.4, 0.14, 0.3, x, 1.05, z, M.stoneWarm, { rot, tile: 1.2 });
  }

  addTable(x, z, rot = 0) {
    const M = this._mats;
    this.box(1.8, 0.1, 0.8, x, 0.92, z, M.wood, { rot, collide: true, tile: 1 });
    for (const [dx, dz] of [[-0.75, -0.28], [0.75, -0.28], [-0.75, 0.28], [0.75, 0.28]]) {
      const c = Math.cos(rot), s = Math.sin(rot);
      this.box(0.1, 0.9, 0.1, x + dx * c - dz * s, 0.45, z + dx * s + dz * c, M.woodDark, { rot, tile: 1 });
    }
  }

  addTruck(x, z, rot = 0, mounted = false) {
    const M = this._mats;
    const c = Math.cos(rot), s = Math.sin(rot);
    const at = (dx, dz) => [x + dx * c - dz * s, z + dx * s + dz * c];
    // chassis + cargo bed
    this.box(5.4, 0.5, 2.25, x, 0.72, z, M.olive, { rot, collide: true, tile: 2 });
    this.box(2.1, 1.05, 2.2, ...this._yz(at(-1.55, 0), 1.25), M.olive, { rot, collide: true, tile: 1.5 });
    this.box(1.25, 0.8, 2.05, ...this._yz(at(0.55, 0), 1.55), M.olive, { rot, collide: false, tile: 1.2 });
    this.box(2.1, 0.22, 2.1, ...this._yz(at(-1.9, 0), 1.85), M.tarp, { rot, tile: 1.4 });
    // windshield
    this.box(0.08, 0.62, 1.8, ...this._yz(at(-0.5, 0), 1.72), M.glass, { rot, tile: 1 });
    // wheels
    for (const [dx, dz] of [[-1.65, -1.12], [-1.65, 1.12], [1.45, -1.12], [1.45, 1.12]]) {
      const [wx, wz] = at(dx, dz);
      this.cyl(0.52, 0.38, wx, 0.5, wz, M.tire, 10, {});
      this.cyl(0.23, 0.4, wx, 0.5, wz, M.metal, 8, {});
    }
    // bumper / grille
    this.box(0.18, 0.38, 2.2, ...this._yz(at(-2.72, 0), 0.72), M.darkMetal, { rot, tile: 1 });
    if (mounted) {
      this.cyl(0.06, 0.9, ...this._yz(at(0.35, 0), 2.25), M.darkMetal, 6, {});
      this.box(0.18, 0.18, 1.35, ...this._yz(at(0.35, 0.45), 2.65), M.darkMetal, { rot, tile: 1 });
      this.box(0.55, 0.2, 0.85, ...this._yz(at(0.35, 0), 2.0), M.olive, { rot, tile: 1 });
    }
  }

  _yz([x, z], y) { return [x, y, z]; }

  addContainer(x, z, rot = 0) {
    const M = this._mats;
    this.box(6.2, 2.6, 2.5, x, 1.3, z, M.rust, { rot, collide: true, tile: 2.2 });
    this.box(6.25, 0.12, 2.55, x, 2.65, z, M.metal, { rot, tile: 1 });
    for (let i = -2; i <= 2; i++) {
      const c = Math.cos(rot), s = Math.sin(rot);
      const dx = i * 1.2;
      this.box(0.12, 2.5, 2.52, x + dx * c, 1.3, z + dx * s, M.metal, { rot, tile: 1 });
    }
  }

  addPalm(x, z, s = 1) {
    const M = this._mats;
    const segs = 6;
    for (let i = 0; i < segs; i++) {
      const yy = (i + 0.5) * 0.95 * s;
      const bend = Math.sin(i * 0.6) * 0.25 * s;
      this.cyl(0.18 * s * (1 - i * 0.06), 0.98 * s, x + bend, yy, z, M.palm, 6, {});
    }
    const top = new THREE.Vector3(x + Math.sin(segs * 0.6) * 0.25 * s, segs * 0.95 * s, z);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + 0.3;
      const len = (1.8 + (i % 3) * 0.5) * s;
      const geo = new THREE.ConeGeometry(0.24 * s, len, 4, 1);
      geo.rotateZ(Math.PI / 2 + 0.35);
      geo.rotateY(a);
      geo.translate(top.x + Math.cos(a) * len * 0.42, top.y + 0.3, top.z + Math.sin(a) * len * 0.42);
      this._addStatic(geo, M.palm, 0, 0, 0, 0);
    }
    this.addCollider(x, 1.1, z, 0.55, 2.2, 0.55, 0, true);
  }

  addShrub(x, z) {
    const M = this._mats;
    const g = new THREE.IcosahedronGeometry(0.55, 0);
    g.scale(1.1, 0.6, 1);
    g.translate(x, 0.42, z);
    this._addStatic(g, M.leaf, 0, 0, 0, 0);
  }

  addRock(x, z, s) {
    const g = new THREE.DodecahedronGeometry(s, 0);
    g.scale(1.3, 0.65, 1);
    g.rotateY(Math.random() * 3);
    g.translate(x, s * 0.3, z);
    this._addStatic(g, this._mats.rock, 0, 0, 0, 0);
  }

  _buildMesas() {
    const mats = [
      new THREE.MeshStandardMaterial({ color: 0xa78a63, roughness: 1, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0x94775a, roughness: 1, flatShading: true }),
      new THREE.MeshStandardMaterial({ color: 0xb19670, roughness: 1, flatShading: true }),
    ];
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * Math.PI * 2 + Math.random() * 0.2;
      const r = 70 + Math.random() * 95;
      const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9;
      const g = new THREE.DodecahedronGeometry(1, 0);
      const sx = 12 + Math.random() * 34, sy = 7 + Math.random() * 26, sz = 10 + Math.random() * 28;
      g.scale(sx, sy, sz);
      g.rotateY(Math.random() * 3);
      const m = new THREE.Mesh(g, mats[i % 3]);
      m.position.set(x, sy * 0.22, z);
      this.scene.add(m);
    }
  }

  /* ── buy stations & decals ─────────────────────────────────── */
  _buildBuyStations() {
    const stations = [
      { id: 'mp5', label: 'MP5', price: 900, kind: 'smg', x: 8, z: 24.44, rot: 0, title: 'MP5 · CLOSE QUARTERS' },
      { id: 'ak47', label: 'AK-47', price: 2000, kind: 'rifle', x: 16.44, z: -28, rot: Math.PI / 2, title: 'AK-47 · ASSAULT' },
      { id: 'shotgun', label: 'M1912', price: 1400, kind: 'shotgun', x: -16.44, z: -20, rot: -Math.PI / 2, title: 'M1912 · BREACH' },
      { id: 'awp', label: 'AWP', price: 2800, kind: 'sniper', x: 35.56, z: 20, rot: -Math.PI / 2, title: 'AWP · OVERWATCH' },
      { id: 'lmg', label: 'M249', price: 3200, kind: 'lmg', x: -2, z: -35.56, rot: 0, title: 'M249 · SUPPRESSION' },
    ];
    for (const s of stations) {
      const chalk = makeChalkTexture(s.label, s.price, s.kind);
      const mat = new THREE.MeshBasicMaterial({ map: chalk, transparent: true, toneMapped: false, side: THREE.DoubleSide });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), mat);
      plane.position.set(s.x, 1.85, s.z);
      plane.rotation.y = s.rot;
      this.scene.add(plane);
      // little shelf / lamp
      this.addCollider(s.x, 1.2, s.z, 0.2, 0.2, 0.2, s.rot, false);
      const n = new THREE.Vector3(Math.sin(s.rot + Math.PI / 2), 0, Math.cos(s.rot + Math.PI / 2));
      const px = s.x + Math.sin(s.rot) * 0.55, pz = s.z + Math.cos(s.rot) * 0.55;
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeRadialSprite('rgba(240,190,100,.18)', 'rgba(240,190,100,0)', 64),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      glow.position.set(px, 1.9, pz); glow.scale.set(3.8, 1.8, 1);
      this.scene.add(glow);
      s.worldX = px; s.worldZ = pz;
      this.buyStations.push(s);
    }
  }

  _buildDecals() {
    for (const site of this.bombSites) {
      const tex = makeBombDecal(site.letter);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.72, depthWrite: false, toneMapped: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 7.4), mat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = Math.random() * 0.25;
      m.position.set(site.x, 0.025, site.z);
      this.scene.add(m);
    }
    // painted route arrows
    const arrowTex = makeSignTexture('◀  A', 'LONG CORRIDOR / 40 m', '#2c281f', 'rgba(230,205,150,.8)');
    const arrowMat = new THREE.MeshBasicMaterial({ map: arrowTex, transparent: true, opacity: 0.55, toneMapped: false });
    for (const [x, z, rot] of [[12.2, 30.8, 0], [9, 37.45, Math.PI]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.1), arrowMat);
      p.position.set(x, 3.4, z); p.rotation.y = rot;
      this.scene.add(p);
    }
  }

  /* ── atmosphere ────────────────────────────────────────────── */
  _buildAtmosphere() {
    const count = window.matchMedia('(pointer:coarse)').matches ? 320 : 620;
    const pos = new Float32Array(count * 3);
    const seedArr = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 90;
      pos[i * 3 + 1] = Math.random() * 9 + 0.4;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 90;
      seedArr[i] = Math.random() * 10;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xf0ddb5, size: 0.075, map: makeRadialSprite('rgba(255,240,205,.75)', 'rgba(255,240,205,0)', 32),
      transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true,
      blending: THREE.AdditiveBlending,
    });
    this.dust = new THREE.Points(geo, mat);
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
    this._dustSeeds = seedArr;

    // low drifting sand sheets (large soft sprites near ground)
    const sheetMat = new THREE.SpriteMaterial({
      map: makeSmokeTexture(), color: 0xd8bd8d, transparent: true, opacity: 0.1,
      depthWrite: false,
    });
    this.sandSheets = [];
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(sheetMat.clone());
      sp.material.opacity = 0.045 + Math.random() * 0.06;
      sp.scale.set(18 + Math.random() * 16, 3 + Math.random() * 3, 1);
      sp.position.set((Math.random() - 0.5) * 70, 0.8 + Math.random() * 1.4, (Math.random() - 0.5) * 70);
      sp.userData.v = 0.25 + Math.random() * 0.3;
      this.scene.add(sp); this.sandSheets.push(sp);
    }
  }

  update(dt, playerPos) {
    this.time += dt;
    if (this.dust) {
      const arr = this.dust.geometry.attributes.position.array;
      const n = arr.length / 3;
      for (let i = 0; i < n; i++) {
        arr[i * 3] += dt * (0.55 + Math.sin(this.time * 0.4 + this._dustSeeds[i]) * 0.15);
        arr[i * 3 + 1] += dt * 0.08 * Math.sin(this.time * 0.7 + this._dustSeeds[i]);
        arr[i * 3 + 2] += dt * 0.22;
        if (arr[i * 3] - playerPos.x > 45) arr[i * 3] -= 90;
        if (arr[i * 3] - playerPos.x < -45) arr[i * 3] += 90;
        if (arr[i * 3 + 2] - playerPos.z > 45) arr[i * 3 + 2] -= 90;
        if (arr[i * 3 + 2] - playerPos.z < -45) arr[i * 3 + 2] += 90;
        if (arr[i * 3 + 1] > 9) arr[i * 3 + 1] = 0.4;
      }
      this.dust.geometry.attributes.position.needsUpdate = true;
      this.dust.position.set(0, 0, 0);
    }
    for (const sp of this.sandSheets || []) {
      sp.position.x += dt * sp.userData.v;
      if (sp.position.x > 50) sp.position.x = -50;
    }
    for (const l of this.lamps) {
      l.light.intensity = l.base * (0.82 + Math.sin(this.time * 9 + l.phase) * 0.06 + Math.random() * 0.05);
    }
  }

  /* ── navigation grid ───────────────────────────────────────── */
  _buildNav() {
    const cell = 1.4;
    const minX = -31.2, maxX = 35.2, minZ = -35.2, maxZ = 37.2;
    const W = Math.floor((maxX - minX) / cell);
    const H = Math.floor((maxZ - minZ) / cell);
    const nodes = [];
    const grid = new Int32Array(W * H).fill(-1);
    const blocked = (x, z) => {
      for (const c of this.colliders) {
        if (!c.blockNav) continue;
        if (x > c.minX - 0.46 && x < c.maxX + 0.46 && z > c.minZ - 0.46 && z < c.maxZ + 0.46) return true;
      }
      return false;
    };
    for (let gz = 0; gz < H; gz++) {
      for (let gx = 0; gx < W; gx++) {
        const x = minX + (gx + 0.5) * cell;
        const z = minZ + (gz + 0.5) * cell;
        if (blocked(x, z)) continue;
        grid[gz * W + gx] = nodes.length;
        nodes.push({ x, z, gx, gz, edges: [] });
      }
    }
    const clear = (a, b) => {
      const dx = b.x - a.x, dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const steps = Math.ceil(dist / 0.4);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (blocked(a.x + dx * t, a.z + dz * t)) return false;
      }
      return true;
    };
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      for (const [dx, dz] of dirs) {
        const nx = n.gx + dx, nz = n.gz + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
        const j = grid[nz * W + nx];
        if (j < 0) continue;
        // prevent corner cutting through diagonal walls
        if (dx && dz) {
          const a = grid[n.gz * W + nx], b = grid[nz * W + n.gx];
          if (a < 0 || b < 0) continue;
        }
        const o = nodes[j];
        if (clear(n, o)) n.edges.push(j);
      }
    }
    this.nav = { cell, minX, minZ, W, H, grid, nodes, blocked, clear };
  }

  nearestNode(x, z) {
    const n = this.nav;
    let best = -1, bd = Infinity;
    const gx = Math.floor((x - n.minX) / n.cell);
    const gz = Math.floor((z - n.minZ) / n.cell);
    for (let r = 0; r < 5; r++) {
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const cx = gx + dx, cz = gz + dz;
          if (cx < 0 || cz < 0 || cx >= n.W || cz >= n.H) continue;
          const i = n.grid[cz * n.W + cx];
          if (i < 0) continue;
          const d = (n.nodes[i].x - x) ** 2 + (n.nodes[i].z - z) ** 2;
          if (d < bd) { bd = d; best = i; }
        }
      }
      if (best >= 0) break;
    }
    return best;
  }

  findPath(sx, sz, tx, tz) {
    const start = this.nearestNode(sx, sz);
    const goal = this.nearestNode(tx, tz);
    if (start < 0 || goal < 0) return null;
    if (start === goal) return [{ x: tx, z: tz }];
    const nodes = this.nav.nodes;
    const open = [start];
    const g = new Map([[start, 0]]);
    const f = new Map([[start, Math.hypot(nodes[start].x - nodes[goal].x, nodes[start].z - nodes[goal].z)]]);
    const came = new Map();
    const closed = new Set();
    while (open.length) {
      // binary heap would be nicer; the grid is small and this is throttled
      let bi = 0;
      for (let i = 1; i < open.length; i++) if ((f.get(open[i]) ?? 1e9) < (f.get(open[bi]) ?? 1e9)) bi = i;
      const cur = open.splice(bi, 1)[0];
      if (cur === goal) {
        const path = [];
        let c = cur;
        while (c !== undefined && c !== start) {
          path.push({ x: nodes[c].x, z: nodes[c].z });
          c = came.get(c);
        }
        path.reverse();
        path.push({ x: tx, z: tz });
        return path;
      }
      closed.add(cur);
      for (const nxt of nodes[cur].edges) {
        if (closed.has(nxt)) continue;
        const cost = (g.get(cur) ?? 1e9) + Math.hypot(nodes[nxt].x - nodes[cur].x, nodes[nxt].z - nodes[cur].z);
        if (cost >= (g.get(nxt) ?? 1e9)) continue;
        came.set(nxt, cur);
        g.set(nxt, cost);
        f.set(nxt, cost + Math.hypot(nodes[nxt].x - nodes[goal].x, nodes[nxt].z - nodes[goal].z));
        if (!open.includes(nxt)) open.push(nxt);
      }
      if (f.size > 5000) break;
    }
    return null;
  }

  isBlocked(x, z, r = 0.36) {
    for (const c of this.colliders) {
      if (!c.blockNav) continue;
      if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
    }
    return false;
  }

  lineClear(x1, z1, x2, z2, r = 0.3) {
    const dx = x2 - x1, dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(1, Math.ceil(dist / 0.5));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isBlocked(x1 + dx * t, z1 + dz * t, r)) return false;
    }
    return true;
  }

  /* ── minimap ───────────────────────────────────────────────── */
  _buildMinimapBase() {
    const S = 220;
    const c = document.createElement('canvas'); c.width = c.height = S;
    const x = c.getContext('2d');
    x.fillStyle = '#0c0b08'; x.fillRect(0, 0, S, S);
    const minX = -33, maxX = 37, minZ = -37, maxZ = 39;
    const pad = 9;
    const sc = Math.min((S - pad * 2) / (maxX - minX), (S - pad * 2) / (maxZ - minZ));
    const ox = (S - (maxX - minX) * sc) / 2 - minX * sc;
    const oz = (S - (maxZ - minZ) * sc) / 2 - minZ * sc;
    const tx = (wx) => wx * sc + ox;
    const tz = (wz) => wz * sc + oz;
    // grid
    x.strokeStyle = 'rgba(226,190,120,.055)'; x.lineWidth = 1;
    for (let gx = minX; gx <= maxX; gx += 8) {
      x.beginPath(); x.moveTo(tx(gx), tz(minZ)); x.lineTo(tx(gx), tz(maxZ)); x.stroke();
    }
    for (let gz = minZ; gz <= maxZ; gz += 8) {
      x.beginPath(); x.moveTo(tx(minX), tz(gz)); x.lineTo(tx(maxX), tz(gz)); x.stroke();
    }
    // walkable fill
    x.fillStyle = 'rgba(214,190,145,.10)';
    for (let gz = -35; gz <= 37; gz += 2) {
      for (let gx = -31; gx <= 35; gx += 2) {
        if (!this.isBlocked(gx, gz, 0.1)) x.fillRect(tx(gx) - 1.4, tz(gz) - 1.4, 2.8, 2.8);
      }
    }
    // colliders
    x.fillStyle = 'rgba(225,199,150,.36)';
    for (const col of this.colliders) {
      const w = (col.maxX - col.minX) * sc, h = (col.maxZ - col.minZ) * sc;
      if (w < 0.7 && h < 0.7) continue;
      x.fillRect(tx(col.minX), tz(col.minZ), Math.max(0.7, w), Math.max(0.7, h));
    }
    // sites
    for (const site of this.bombSites) {
      x.fillStyle = 'rgba(226,80,60,.85)';
      x.font = '700 12px monospace'; x.textAlign = 'center';
      x.fillText(site.letter, tx(site.x), tz(site.z) + 4);
    }
    // border
    x.strokeStyle = 'rgba(227,180,95,.18)'; x.lineWidth = 1;
    x.strokeRect(tx(minX), tz(minZ), (maxX - minX) * sc, (maxZ - minZ) * sc);
    this.minimap = { canvas: c, tx, tz, sc };
  }

  drawMinimap(ctx, player, zombies, yaw) {
    const S = 220;
    const m = this.minimap;
    ctx.clearRect(0, 0, S, S);
    ctx.drawImage(m.canvas, 0, 0);
    // buy stations
    for (const st of this.buyStations) {
      ctx.fillStyle = 'rgba(239,190,96,.9)';
      ctx.fillRect(m.tx(st.worldX) - 1.5, m.tz(st.worldZ) - 1.5, 3, 3);
    }
    // zombies
    for (const z of zombies) {
      if (!z.alive) continue;
      ctx.fillStyle = z.type === 'brute' ? 'rgba(255,120,60,.95)' : 'rgba(214,72,52,.9)';
      ctx.beginPath();
      ctx.arc(m.tx(z.root.position.x), m.tz(z.root.position.z), z.type === 'brute' ? 3.2 : 2.1, 0, 6.28);
      ctx.fill();
    }
    // player
    const px = m.tx(player.x), pz = m.tz(player.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-yaw);
    ctx.fillStyle = '#f6d491';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 3); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.restore();
    // view cone
    ctx.save();
    ctx.translate(px, pz); ctx.rotate(-yaw);
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
    grad.addColorStop(0, 'rgba(246,212,145,.16)');
    grad.addColorStop(1, 'rgba(246,212,145,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 34, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  getSpawnPoint(playerPos) {
    const options = this.spawnPoints.filter(p => Math.hypot(p.x - playerPos.x, p.z - playerPos.z) > 14);
    const pool = options.length ? options : this.spawnPoints;
    return pool[Math.floor(Math.random() * pool.length)];
  }
}
