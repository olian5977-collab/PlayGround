import * as THREE from '../../vendor/three.module.js';

// ─────────────────────────────────────────────────────────────
// DUSTFALL // DEAD SANDS — procedural low-poly desert map
// Original geometry and textures, built entirely at runtime.
// ─────────────────────────────────────────────────────────────

function makeCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return c;
}

function makeTexture(renderer, size, paint, repeat = null) {
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  paint(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeat) tex.repeat.set(repeat, repeat);
  return tex;
}

function noise(ctx, size, count, alpha, light = true) {
  for (let i = 0; i < count; i++) {
    const v = Math.floor(Math.random() * 70) + (light ? 120 : 20);
    ctx.fillStyle = `rgba(${v},${v - 8},${v - 20},${alpha})`;
    const s = Math.random() * 2.4 + 0.4;
    ctx.fillRect(Math.random() * size, Math.random() * size, s, s);
  }
}

function makeSandTexture(renderer) {
  return makeTexture(renderer, 512, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, s);
    g.addColorStop(0, '#d9b57c');
    g.addColorStop(0.5, '#cfaa70');
    g.addColorStop(1, '#d6b17a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 32; i++) {
      ctx.strokeStyle = `rgba(120,86,49,${0.05 + Math.random() * 0.06})`;
      ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath();
      const y = Math.random() * s;
      for (let x = 0; x <= s; x += 14) {
        ctx.lineTo(x, y + Math.sin((x + i * 33) * 0.03) * 5 + Math.sin(x * 0.11) * 2);
      }
      ctx.stroke();
    }
    noise(ctx, s, 2600, 0.09);
    for (let i = 0; i < 140; i++) {
      ctx.fillStyle = `rgba(105,75,42,${Math.random() * 0.18})`;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function makeWallTexture(renderer) {
  return makeTexture(renderer, 512, (ctx, s) => {
    ctx.fillStyle = '#c8a36b';
    ctx.fillRect(0, 0, s, s);
    const rowH = 54;
    for (let row = 0; row < 10; row++) {
      const y = row * rowH;
      ctx.fillStyle = row % 2 ? 'rgba(112,80,44,0.10)' : 'rgba(255,231,184,0.05)';
      ctx.fillRect(0, y, s, rowH);
      ctx.strokeStyle = 'rgba(95,67,37,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
      const off = row % 2 ? 44 : 0;
      for (let x = off; x < s; x += 88) {
        ctx.strokeStyle = 'rgba(95,67,37,0.18)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
    // Weathering and bullet chips
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = Math.random() * 8 + 2;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(82,57,30,0.18)');
      g.addColorStop(1, 'rgba(82,57,30,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    noise(ctx, s, 1400, 0.08);
  });
}

function makeStoneTexture(renderer) {
  return makeTexture(renderer, 512, (ctx, s) => {
    ctx.fillStyle = '#a98a5d';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 62) {
      const off = (y / 62) % 2 ? 36 : 0;
      for (let x = -off; x < s; x += 72) {
        const w = 62 + Math.random() * 16;
        ctx.fillStyle = `rgba(${155 + Math.random() * 35},${127 + Math.random() * 26},${84 + Math.random() * 22},0.75)`;
        ctx.fillRect(x + 3, y + 3, w, 54);
        ctx.strokeStyle = 'rgba(72,52,30,0.3)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 3, y + 3, w, 54);
      }
    }
    noise(ctx, s, 1700, 0.12);
  });
}

function makeWoodTexture(renderer) {
  return makeTexture(renderer, 256, (ctx, s) => {
    ctx.fillStyle = '#8a5b34';
    ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 32) {
      ctx.fillStyle = `rgba(${70 + Math.random() * 40},${42 + Math.random() * 25},${18 + Math.random() * 20},0.22)`;
      ctx.fillRect(x, 0, 30, s);
      ctx.strokeStyle = 'rgba(45,26,12,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, s);
      ctx.stroke();
    }
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = `rgba(40,22,10,${Math.random() * 0.24})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const x = Math.random() * s;
      ctx.moveTo(x, Math.random() * s);
      ctx.bezierCurveTo(x + 8, 80, x - 6, 150, x + 4, s);
      ctx.stroke();
    }
    // nail heads
    for (let y = 24; y < s; y += 64) {
      for (let x = 16; x < s; x += 64) {
        ctx.fillStyle = 'rgba(35,30,25,0.8)';
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function makeMetalTexture(renderer) {
  return makeTexture(renderer, 256, (ctx, s) => {
    ctx.fillStyle = '#4e5652';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 80; i++) {
      ctx.strokeStyle = `rgba(${160 + Math.random() * 50},${130 + Math.random() * 30},${90 + Math.random() * 20},${Math.random() * 0.15})`;
      ctx.lineWidth = Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(Math.random() * s, Math.random() * s);
      ctx.lineTo(Math.random() * s, Math.random() * s);
      ctx.stroke();
    }
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = `rgba(120,65,30,${Math.random() * 0.25})`;
      ctx.beginPath();
      ctx.arc(Math.random() * s, Math.random() * s, Math.random() * 9, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 16; y < s; y += 48) {
      for (let x = 16; x < s; x += 48) {
        ctx.fillStyle = 'rgba(22,25,24,0.65)';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

function makeSandbagTexture(renderer) {
  return makeTexture(renderer, 256, (ctx, s) => {
    ctx.fillStyle = '#b99a67';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 36) {
      ctx.strokeStyle = 'rgba(80,58,32,0.4)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s, y);
      ctx.stroke();
    }
    noise(ctx, s, 1200, 0.15);
  });
}

function makeGlowTexture(renderer, color = '255,90,60') {
  return makeTexture(renderer, 128, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, `rgba(${color},0.9)`);
    g.addColorStop(0.3, `rgba(${color},0.45)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

function makeDecalTexture(text, color = '#f5e6c8', sub = '') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 250px "Arial Black", Impact, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,15,10,0.55)';
  ctx.strokeText(text, 256, 232);
  ctx.fillStyle = color;
  ctx.fillText(text, 256, 232);
  if (sub) {
    ctx.font = '700 42px Arial, sans-serif';
    ctx.fillStyle = 'rgba(245,230,200,0.8)';
    ctx.fillText(sub, 256, 392);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function makeSignTexture(title, sub, accent = '#ffb648', kind = 'buy') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(15,13,10,0.94)';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, 496, 240);
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, 468, 212);
  ctx.fillStyle = accent;
  ctx.font = '800 27px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(kind === 'buy' ? 'FIELD SUPPLY' : 'SITE', 38, 62);
  ctx.fillStyle = '#f7ead0';
  ctx.font = '900 62px "Arial Black", Impact, sans-serif';
  ctx.fillText(title, 36, 128);
  ctx.fillStyle = 'rgba(245,230,200,0.65)';
  ctx.font = '600 25px Arial, sans-serif';
  ctx.fillText(sub, 38, 166);
  if (kind === 'buy') {
    ctx.fillStyle = accent;
    ctx.font = '900 39px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('BUY', 468, 205);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillText('HOLD POSITION', 468, 232);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function adjustBoxUV(geo, w, h, d, scale) {
  const uv = geo.attributes.uv;
  const normal = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(normal.getX(i));
    const ny = Math.abs(normal.getY(i));
    let su;
    let sv;
    if (nx > 0.5) {
      su = d * scale;
      sv = h * scale;
    } else if (ny > 0.5) {
      su = w * scale;
      sv = d * scale;
    } else {
      su = w * scale;
      sv = h * scale;
    }
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
}

function mergeGeometries(geos) {
  let vertexCount = 0;
  let indexCount = 0;
  for (const g of geos) {
    vertexCount += g.attributes.position.count;
    indexCount += g.index ? g.index.count : g.attributes.position.count;
  }
  const pos = new Float32Array(vertexCount * 3);
  const nor = new Float32Array(vertexCount * 3);
  const uv = new Float32Array(vertexCount * 2);
  const idx = vertexCount > 65535 ? new Uint32Array(indexCount) : new Uint16Array(indexCount);
  let vo = 0;
  let io = 0;
  for (const g of geos) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv.array;
    pos.set(p, vo * 3);
    nor.set(n, vo * 3);
    uv.set(u, vo * 2);
    const count = g.attributes.position.count;
    if (g.index) {
      const gi = g.index.array;
      for (let i = 0; i < gi.length; i++) idx[io++] = gi[i] + vo;
    } else {
      for (let i = 0; i < count; i++) idx[io++] = i + vo;
    }
    vo += count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  merged.setIndex(new THREE.BufferAttribute(idx, 1));
  merged.computeBoundingSphere();
  return merged;
}

export class DesertMap {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this.batches = new Map();
    this.colliders = [];
    this.buyStations = [];
    this.spawnPoints = [];
    this.decorGroup = new THREE.Group();
    this.decorGroup.name = 'map-decor';
    this.scene.add(this.decorGroup);

    this.materials = {};
    this.textures = {};

    this._makeMaterials();
    this._sky();
    this._ground();
    this._layout();
    this._outerDecor();
    this._finalizeBatches();
    this._siteMarkers();
    this._signs();
    this._spawnGates();
  }

  _makeMaterials() {
    const r = this.renderer;
    this.textures.sand = makeSandTexture(r);
    this.textures.wall = makeWallTexture(r);
    this.textures.stone = makeStoneTexture(r);
    this.textures.wood = makeWoodTexture(r);
    this.textures.metal = makeMetalTexture(r);
    this.textures.sandbag = makeSandbagTexture(r);
    this.textures.glowRed = makeGlowTexture(r, '255,72,48');
    this.textures.glowAmber = makeGlowTexture(r, '255,182,72');

    const lam = (color, map = null, extra = {}) =>
      new THREE.MeshLambertMaterial({ color, map, ...extra });

    this.materials.sand = lam(0xffffff, this.textures.sand);
    this.materials.wall = lam(0xffffff, this.textures.wall);
    this.materials.wallDark = lam(0xb08a58, this.textures.wall);
    this.materials.stone = lam(0xffffff, this.textures.stone);
    this.materials.wood = lam(0xffffff, this.textures.wood);
    this.materials.metal = lam(0xffffff, this.textures.metal);
    this.materials.sandbag = lam(0xffffff, this.textures.sandbag);
    this.materials.trim = lam(0x6b5133);
    this.materials.dark = lam(0x2d2b27);
    this.materials.rust = lam(0x8a4b2f);
    this.materials.green = lam(0x4f6d3b);
    this.materials.trunk = lam(0x6e5330);
    this.materials.rock = lam(0x9a7a52);
    this.materials.redLight = new THREE.MeshBasicMaterial({ color: 0xff4d33 });
    this.materials.amberLight = new THREE.MeshBasicMaterial({ color: 0xffb648 });
  }

  _sky() {
    const scene = this.scene;
    scene.fog = new THREE.FogExp2(0xd6bd92, 0.0062);

    const skyGeo = new THREE.SphereGeometry(420, 28, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x4d86b6) },
        midColor: { value: new THREE.Color(0x9ec0d4) },
        horizonColor: { value: new THREE.Color(0xefd6a7) },
        sunDir: { value: new THREE.Vector3(-0.55, 0.62, 0.42).normalize() },
        sunColor: { value: new THREE.Color(0xffe3b0) },
      },
      vertexShader: `
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorld;
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        uniform vec3 sunColor;
        void main() {
          vec3 dir = normalize(vWorld);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.34, h));
          col = mix(col, topColor, smoothstep(0.26, 0.92, h));
          float glow = pow(max(dot(dir, sunDir), 0.0), 18.0);
          float core = pow(max(dot(dir, sunDir), 0.0), 220.0);
          col += sunColor * (glow * 0.22 + core * 1.1);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.frustumCulled = false;
    scene.add(sky);

    const sunTex = makeGlowTexture(this.renderer, '255,226,170');
    const sunMat = new THREE.SpriteMaterial({
      map: sunTex,
      color: 0xfff0c8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.95,
      fog: false,
    });
    const sun = new THREE.Sprite(sunMat);
    sun.position.set(-190, 230, 150);
    sun.scale.set(120, 120, 1);
    scene.add(sun);

    const hemi = new THREE.HemisphereLight(0xa8c7e0, 0x8a6a3f, 1.05);
    scene.add(hemi);

    const sunLight = new THREE.DirectionalLight(0xffd9a3, 2.15);
    sunLight.position.set(-70, 95, 55);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(
      this.renderer.capabilities.isWebGL2 ? 2048 : 1024,
      2048
    );
    sunLight.shadow.camera.left = -72;
    sunLight.shadow.camera.right = 72;
    sunLight.shadow.camera.top = 72;
    sunLight.shadow.camera.bottom = -72;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 220;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);
    this.sunLight = sunLight;

    const fill = new THREE.DirectionalLight(0x8eb9d9, 0.32);
    fill.position.set(60, 40, -80);
    scene.add(fill);
  }

  _ground() {
    const tex = this.textures.sand.clone();
    tex.needsUpdate = true;
    tex.repeat.set(34, 34);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(190, 190, 1, 1), mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    ground.receiveShadow = true;
    this.scene.add(ground);

    // A worn road down the middle of the map
    const roadTex = this.textures.sand.clone();
    roadTex.needsUpdate = true;
    roadTex.repeat.set(3, 22);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 96),
      new THREE.MeshLambertMaterial({
        color: 0xa98655,
        map: roadTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.012, 6);
    this.scene.add(road);
  }

  _addBatch(key, geo) {
    if (!this.batches.has(key)) this.batches.set(key, []);
    this.batches.get(key).push(geo);
  }

  _box(cx, cz, w, d, h, mat, opts = {}) {
    const { y = 0, collide = true, uvScale = 0.32 } = opts;
    const geo = new THREE.BoxGeometry(w, h, d);
    adjustBoxUV(geo, w, h, d, uvScale);
    geo.translate(cx, y + h / 2, cz);
    this._addBatch(mat, geo);
    if (collide) {
      this.colliders.push({
        minX: cx - w / 2,
        maxX: cx + w / 2,
        minZ: cz - d / 2,
        maxZ: cz + d / 2,
        baseY: y,
        topY: y + h,
      });
    }
    return this;
  }

  _cyl(cx, cz, radius, height, mat, opts = {}) {
    const { y = 0, collide = true, segments = 8 } = opts;
    const geo = new THREE.CylinderGeometry(radius, radius * 1.03, height, segments);
    geo.translate(cx, y + height / 2, cz);
    this._addBatch(mat, geo);
    if (collide) {
      this.colliders.push({
        minX: cx - radius,
        maxX: cx + radius,
        minZ: cz - radius,
        maxZ: cz + radius,
        baseY: y,
        topY: y + height,
      });
    }
    return this;
  }

  _transformed(mat, geo, matrix) {
    const g = geo.clone();
    g.applyMatrix4(matrix);
    this._addBatch(mat, g);
  }

  _wallH(x1, x2, z, h = 4.6, thick = 0.7, mat = 'wall', trim = true) {
    this._box((x1 + x2) / 2, z, x2 - x1, thick, h, mat);
    if (trim) {
      this._box((x1 + x2) / 2, z, x2 - x1 + 0.06, thick + 0.1, 0.28, 'trim', {
        collide: false,
      });
      this._box((x1 + x2) / 2, z, x2 - x1 + 0.04, thick + 0.08, 0.2, 'trim', {
        y: h - 0.2,
        collide: false,
      });
    }
    return this;
  }

  _wallV(z1, z2, x, h = 4.6, thick = 0.7, mat = 'wall', trim = true) {
    this._box(x, (z1 + z2) / 2, thick, z2 - z1, h, mat);
    if (trim) {
      this._box(x, (z1 + z2) / 2, thick + 0.1, z2 - z1 + 0.06, 0.28, 'trim', {
        collide: false,
      });
      this._box(x, (z1 + z2) / 2, thick + 0.08, z2 - z1 + 0.04, 0.2, 'trim', {
        y: h - 0.2,
        collide: false,
      });
    }
    return this;
  }

  _crate(cx, cz, size = 1.7, y = 0, opts = {}) {
    this._box(cx, cz, size, size, size, 'wood', { y, ...opts });
    // dark metal corner bands
    const t = size * 0.075;
    const h = size;
    const cy = y + size / 2;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        this._box(cx + sx * (size / 2 - t / 2), cz + sz * (size / 2 - t / 2), t, t, h, 'metal', {
          y,
          collide: false,
          uvScale: 0.8,
        });
      }
    }
    this._box(cx, cz, size + 0.02, size + 0.02, t, 'metal', {
      y: cy - t / 2,
      collide: false,
      uvScale: 0.8,
    });
  }

  _sandbags(cx, cz, length = 3, rot = 0) {
    const count = Math.max(1, Math.round(length / 0.9));
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < count; i++) {
        const off = (i - (count - 1) / 2) * 0.92 + (row % 2 ? 0.45 : 0);
        const x = cx + (rot ? 0 : off);
        const z = cz + (rot ? off : 0);
        this._box(x, z, rot ? 0.85 : 0.9, rot ? 0.9 : 0.85, 0.46, 'sandbag', {
          y: row * 0.44,
          collide: row === 0,
          uvScale: 1.1,
        });
      }
    }
  }

  _barrel(cx, cz, y = 0) {
    this._cyl(cx, cz, 0.46, 1.12, 'rust', { y, segments: 10 });
    this._cyl(cx, cz, 0.5, 0.08, 'metal', { y: y + 0.15, collide: false, segments: 10 });
    this._cyl(cx, cz, 0.5, 0.08, 'metal', { y: y + 0.9, collide: false, segments: 10 });
  }

  _palm(cx, cz, scale = 1) {
    const trunkH = 5.2 * scale;
    this._cyl(cx, cz, 0.23 * scale, trunkH, 'trunk', { collide: true, segments: 6 });
    for (let i = 0; i < 7; i++) {
      const geo = new THREE.BoxGeometry(0.18 * scale, 0.09 * scale, 2.6 * scale);
      geo.translate(0, 0, -1.3 * scale);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(0.22 + Math.random() * 0.16, (i / 7) * Math.PI * 2, 0)
      );
      m.compose(
        new THREE.Vector3(cx, trunkH + 0.08, cz),
        q,
        new THREE.Vector3(1, 1, 1)
      );
      this._transformed('green', geo, m);
    }
  }

  _layout() {
    // ── Outer perimeter ───────────────────────────────────────
    this._wallH(-58, 58, -56, 7.2, 1.2, 'wallDark');
    this._wallH(-58, 58, 56, 7.2, 1.2, 'wallDark');
    this._wallV(-56, 56, -58, 7.2, 1.2, 'wallDark');
    this._wallV(-56, 56, 58, 7.2, 1.2, 'wallDark');

    // ── Player spawn courtyard ────────────────────────────────
    this._wallH(-20, 20, 52, 5.2, 0.8);
    this._wallV(30, 34, 20, 5.2, 0.8);
    this._wallV(40, 52, 20, 5.2, 0.8);
    this._wallV(30, 34, -20, 5.2, 0.8);
    this._wallV(40, 52, -20, 5.2, 0.8);
    this._wallH(-20, -7, 30, 5.2, 0.8);
    this._wallH(7, 20, 30, 5.2, 0.8);
    this._box(20, 37, 0.8, 6.2, 1.2, 'wall', { y: 3.9, collide: false });
    this._box(-20, 37, 0.8, 6.2, 1.2, 'wall', { y: 3.9, collide: false });

    this._sandbags(-8, 50.6, 4.2);
    this._sandbags(10, 50.6, 3.4);
    this._sandbags(-15, 43, 3.2, 1);
    this._crate(14, 46, 1.8);
    this._crate(14, 46, 1.6, 1.8);
    this._crate(-13, 48, 1.7);
    this._barrel(16, 39.5);
    this._barrel(17.1, 40.1);

    // Spawn corridor into mid
    this._wallV(12, 30, 8, 4.8, 0.7);
    this._wallV(12, 30, -8, 4.8, 0.7);
    for (const z of [17.5, 24.5]) {
      this._box(0, z, 16.6, 0.35, 0.35, 'trim', { y: 4.3, collide: false });
    }
    this._crate(5.4, 26, 1.6);
    this._sandbags(-5.6, 21, 2.4, 1);
    this._barrel(-5.5, 16);

    // ── Mid plaza ─────────────────────────────────────────────
    this._wallH(-18, -8, 12, 4.8, 0.7);
    this._wallH(8, 18, 12, 4.8, 0.7);
    this._wallH(-18, -6, -10, 4.8, 0.7);
    this._wallH(6, 18, -10, 4.8, 0.7);
    this._wallV(-10, -4, 18, 4.8, 0.7);
    this._wallV(2, 12, 18, 4.8, 0.7);
    this._wallV(-4, 12, -18, 4.8, 0.7);

    // Mid arch frames
    for (const x of [-8, 8]) {
      this._box(x, 12, 0.7, 0.9, 5.0, 'stone', { collide: false });
    }
    this._box(0, 12, 17.2, 0.7, 0.6, 'stone', { y: 4.5, collide: false });
    for (const x of [-6, 6]) {
      this._box(x, -10, 0.7, 0.9, 5.0, 'stone', { collide: false });
    }
    this._box(0, -10, 13, 0.7, 0.6, 'stone', { y: 4.5, collide: false });

    this._crate(-11, 4, 1.8);
    this._crate(-11.2, 4.2, 1.6, 1.8);
    this._crate(9, -3, 1.7);
    this._crate(12, 7, 1.8);
    this._sandbags(3, 5, 3.4, 1);
    this._barrel(-14, -7);
    this._barrel(-15.1, -6.4);
    this._palm(15.6, 10.5, 0.9);

    // ── Long A corridor ───────────────────────────────────────
    this._wallV(-8, 33, 33, 5.2, 0.8);
    this._wallV(41, 44, 33, 5.2, 0.8);
    this._wallV(-8, 44, 49, 5.2, 0.8);
    this._wallH(33, 49, 44, 5.2, 0.8);
    this._crate(38, 30, 1.8);
    this._crate(38, 30, 1.5, 1.8);
    this._crate(44.5, 18, 1.8);
    this._sandbags(37, 9, 3.6, 1);
    this._barrel(45.5, 2);
    this._barrel(44.3, 2.5);
    this._crate(39, -3.2, 1.6);

    // Connector from spawn to Long
    this._wallH(20, 34, 32, 4.8, 0.7);
    this._wallH(20, 34, 42, 4.8, 0.7);
    this._crate(27, 37, 1.7);
    this._sandbags(23.5, 34.2, 2.6);
    this._palm(30, 44.8, 1.1);

    // ── A short corridor ──────────────────────────────────────
    this._wallH(18, 36, -5, 4.8, 0.7);
    this._wallH(18, 28, 3, 4.8, 0.7);
    this._wallV(-5, 3, 36, 4.8, 0.7);
    this._wallV(-8, -4, 28, 4.8, 0.7);
    this._box(32, -4.5, 8, 0.7, 0.5, 'stone', { y: 4.2, collide: false });
    this._crate(24, 0, 1.5);
    this._sandbags(31.5, 2.3, 2.6);
    this._barrel(21, 1.5);

    // ── A site ────────────────────────────────────────────────
    this._wallH(24, 52, -36, 5.6, 0.8);
    this._wallV(-36, -8, 52, 5.6, 0.8);
    this._wallH(24, 28, -8, 5.2, 0.8);
    this._wallH(48, 52, -8, 5.2, 0.8);
    this._wallV(-36, -30, 24, 5.2, 0.8);
    this._wallV(-22, -8, 24, 5.2, 0.8);
    this._box(24, -26, 0.8, 8.2, 1.2, 'wall', { y: 3.9, collide: false });
    this._box(38, -36, 7, 0.8, 0.7, 'stone', { y: 4.8, collide: false });

    // raised A platform
    this._box(43, -27, 11, 11, 0.4, 'stone', { collide: true, uvScale: 0.5 });
    this._crate(46.5, -30.5, 1.8, 0.4);
    this._crate(46.7, -30.2, 1.5, 2.2);
    this._crate(40, -25, 1.8, 0.4);
    this._crate(29, -32, 1.8);
    this._crate(29, -32, 1.5, 1.8);
    this._sandbags(33, -14, 3.6);
    this._barrel(50, -14);
    this._barrel(49, -12.8);
    this._palm(50.2, -34.2, 1.1);

    // ── B site & tunnel ──────────────────────────────────────
    this._wallV(-26, 10, -52, 5.6, 0.8);
    this._wallH(-52, -24, -26, 5.6, 0.8);
    this._wallH(-52, -38, 10, 5.2, 0.8);
    this._wallH(-26, -24, 10, 5.2, 0.8);
    this._wallV(-18, -10, -24, 5.2, 0.8);
    this._wallV(-4, 10, -24, 5.2, 0.8);
    this._box(-24, -22, 0.8, 8.2, 1.2, 'wall', { y: 3.9, collide: false });

    this._box(-45, -19, 10, 8, 0.4, 'stone', { collide: true, uvScale: 0.5 });
    this._crate(-49, -22, 1.8, 0.4);
    this._crate(-49, -22, 1.5, 2.2);
    this._crate(-42, -16, 1.8, 0.4);
    this._crate(-34, -22, 1.8);
    this._sandbags(-38, -2, 3.8);
    this._barrel(-30, 6);
    this._barrel(-31.2, 6.4);
    this._palm(-49, 6, 1.0);

    // Upper tunnel from spawn
    this._wallH(-34, -20, 32, 4.8, 0.7);
    this._wallH(-34, -20, 42, 4.8, 0.7);
    this._wallV(10, 41, -40, 5.4, 0.8);
    this._wallV(10, 33, -26, 5.4, 0.8);
    this._wallH(-40, -26, 41, 5.4, 0.8);
    // tunnel roof & ribs
    this._box(-33, 25.5, 14, 33, 0.45, 'stone', { y: 4.1, collide: false });
    for (let z = 14; z < 39; z += 7) {
      this._box(-33, z, 14.4, 0.35, 0.4, 'trim', { y: 3.75, collide: false });
    }
    this._crate(-36, 30, 1.6);
    this._crate(-30, 24, 1.6);
    this._sandbags(-35.5, 14.5, 3.2, 1);
    this._barrel(-28, 18);
    // red tunnel lamps
    for (const z of [15, 26, 36]) {
      const lamp = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.3),
        new THREE.MeshBasicMaterial({ color: 0xff5a3a })
      );
      lamp.position.set(-39.55, 3.2, z);
      lamp.rotation.y = Math.PI / 2;
      this.decorGroup.add(lamp);
    }

    // Lower tunnel from mid to B
    this._wallH(-24, -18, -11, 3.8, 0.6);
    this._wallH(-24, -18, -3, 3.8, 0.6);
    this._box(-21, -7, 6, 8, 0.4, 'stone', { y: 3.3, collide: false });
    this._crate(-21, -8.5, 1.3);
    this._barrel(-23, -4.2);

    // ── CT / north yard ───────────────────────────────────────
    this._wallH(-24, 24, -50, 5.6, 0.8);
    this._wallV(-50, -36, 24, 5.2, 0.8);
    this._wallV(-50, -26, -24, 5.2, 0.8);
    this._wallH(-24, -6, -10, 5.2, 0.8);
    this._wallH(6, 24, -10, 5.2, 0.8);
    this._box(24, -26, 0.8, 8.2, 1.2, 'wall', { y: 3.9, collide: false });
    this._box(-24, -22, 0.8, 8.2, 1.2, 'wall', { y: 3.9, collide: false });

    this._truck(13, -40);
    this._sandbags(-3, -46, 4.4);
    this._sandbags(18, -44, 3.6, 1);
    this._crate(-18, -32, 1.8);
    this._crate(-18, -32, 1.5, 1.8);
    this._crate(21, -24, 1.6);
    this._barrel(4, -36);
    this._barrel(5.1, -36.4);
    this._palm(-22, -44, 1.0);
    this._palm(22, -18, 0.9);

    // ── Buy stations ─────────────────────────────────────────
    this._buyStation({
      id: 'ammo-spawn',
      type: 'ammo',
      label: 'AMMO CACHE',
      sub: 'REFILL CURRENT WEAPON',
      price: 400,
      panelX: 8,
      panelZ: 51.55,
      rotY: Math.PI,
    });
    this._buyStation({
      id: 'health-spawn',
      type: 'health',
      label: 'FIELD MEDIC',
      sub: 'RESTORE HEALTH',
      price: 500,
      panelX: -19.55,
      panelZ: 45,
      rotY: Math.PI / 2,
    });
    this._buyStation({
      id: 'smg',
      type: 'weapon',
      weapon: 'smg',
      label: 'MP5',
      sub: 'SUBMACHINE GUN',
      price: 1000,
      panelX: 19.55,
      panelZ: 45,
      rotY: -Math.PI / 2,
    });
    this._buyStation({
      id: 'shotgun',
      type: 'weapon',
      weapon: 'shotgun',
      label: 'OLYMPIA',
      sub: 'DOUBLE BARREL',
      price: 800,
      panelX: -11,
      panelZ: 30.45,
      rotY: 0,
    });
    this._buyStation({
      id: 'rifle',
      type: 'weapon',
      weapon: 'rifle',
      label: 'AK-74',
      sub: 'ASSAULT RIFLE',
      price: 1500,
      panelX: 39,
      panelZ: -35.55,
      rotY: 0,
    });
    this._buyStation({
      id: 'lmg',
      type: 'weapon',
      weapon: 'lmg',
      label: 'RPD',
      sub: 'LIGHT MACHINE GUN',
      price: 2200,
      panelX: -51.55,
      panelZ: -14,
      rotY: Math.PI / 2,
    });
    this._buyStation({
      id: 'ammo-b',
      type: 'ammo',
      label: 'AMMO CACHE',
      sub: 'REFILL CURRENT WEAPON',
      price: 400,
      panelX: -45,
      panelZ: 9.55,
      rotY: Math.PI,
    });
    this._buyStation({
      id: 'health-ct',
      type: 'health',
      label: 'FIELD MEDIC',
      sub: 'RESTORE HEALTH',
      price: 500,
      panelX: 18,
      panelZ: -49.55,
      rotY: 0,
    });

    // Spawn points (inside accessible areas, away from the player start)
    this.spawnPoints = [
      { x: 0, z: -46.5, name: 'NORTH GATE' },
      { x: 33, z: -32, name: 'A SITE' },
      { x: -34, z: -18, name: 'B SITE' },
      { x: 42, z: 38, name: 'LONG GATE' },
      { x: -32, z: 20, name: 'TUNNEL GATE' },
      { x: 20, z: -44, name: 'CT EAST' },
      { x: -21, z: 36, name: 'WEST GATE' },
    ];
  }

  _truck(cx, cz) {
    // Original low-poly cargo truck, built from boxes
    this._box(cx, cz, 5.4, 2.4, 1.05, 'rust', { y: 0.45 });
    this._box(cx - 0.6, cz, 3.0, 2.3, 1.9, 'rust', { y: 1.45 });
    this._box(cx + 1.8, cz, 1.8, 2.2, 1.35, 'metal', { y: 1.25 });
    this._box(cx + 2.72, cz, 0.12, 1.9, 0.85, 'dark', { y: 1.55, collide: false });
    for (const sx of [-1.7, 1.7]) {
      for (const sz of [-1.05, 1.05]) {
        const geo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 10);
        geo.rotateX(Math.PI / 2);
        geo.translate(cx + sx, 0.55, cz + sz);
        this._addBatch('dark', geo);
      }
    }
    this.colliders.push({
      minX: cx - 2.8,
      maxX: cx + 2.8,
      minZ: cz - 1.3,
      maxZ: cz + 1.3,
      baseY: 0,
      topY: 2.4,
    });
  }

  _buyStation(def) {
    const panelY = 1.72;
    const tex = makeSignTexture(def.label, def.sub, def.type === 'health' ? '#7fdb8d' : '#ffb648');
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 1.18),
      new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    );
    panel.position.set(def.panelX, panelY, def.panelZ);
    panel.rotation.y = def.rotY;
    this.decorGroup.add(panel);

    const back = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 1.38, 0.14),
      new THREE.MeshLambertMaterial({ color: 0x1d1a15 })
    );
    back.position.set(
      def.panelX - Math.sin(def.rotY) * 0.09,
      panelY,
      def.panelZ - Math.cos(def.rotY) * 0.09
    );
    back.rotation.y = def.rotY;
    this.decorGroup.add(back);

    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 0.055),
      new THREE.MeshBasicMaterial({
        color: def.type === 'health' ? 0x74d884 : 0xffb648,
        toneMapped: false,
      })
    );
    strip.position.set(
      def.panelX + Math.sin(def.rotY) * 0.02,
      panelY - 0.64,
      def.panelZ + Math.cos(def.rotY) * 0.02
    );
    strip.rotation.y = def.rotY;
    this.decorGroup.add(strip);

    const nx = Math.sin(def.rotY);
    const nz = Math.cos(def.rotY);
    this.buyStations.push({
      ...def,
      x: def.panelX + nx * 1.55,
      z: def.panelZ + nz * 1.55,
      radius: 2.7,
    });
  }

  _siteMarkers() {
    const add = (text, x, z, size, color, sub = '') => {
      const tex = makeDecalTexture(text, color, sub);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.035, z);
      this.scene.add(mesh);
    };
    add('A', 36, -20, 7.2, '#ff5b42', 'BOMBSITE');
    add('B', -40, -10, 7.2, '#ffb648', 'BOMBSITE');
    add('MID', 0, 1.5, 5.5, 'rgba(245,230,200,0.55)', '');
    add('LONG', 41, 22, 5.0, 'rgba(245,230,200,0.45)', 'A');
    add('TUNNEL', -33, 27, 5.2, 'rgba(245,230,200,0.4)', '');
    add('SPAWN', 0, 46, 4.8, 'rgba(245,230,200,0.3)', '');
  }

  _signs() {
    const addSign = (title, sub, x, y, z, w, h, rotY, accent = '#ffb648') => {
      const tex = makeSignTexture(title, sub, accent, 'site');
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
      );
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotY;
      this.decorGroup.add(mesh);
    };
    addSign('A SITE', 'HOSTILE CONTROL', 38, 3.6, -35.55, 4.2, 2.1, 0, '#ff5b42');
    addSign('B SITE', 'TUNNEL NETWORK', -51.55, 3.6, -10, 4.2, 2.1, Math.PI / 2, '#ffb648');
    addSign('LONG A', 'EAST APPROACH', 48.55, 3.5, 20, 3.8, 1.9, -Math.PI / 2, '#f2dfba');
    addSign('TUNNELS', 'WEST APPROACH', -39.55, 3.5, 28, 3.8, 1.9, Math.PI / 2, '#f2dfba');
    addSign('CT SPAWN', 'NORTH YARD', 0, 3.5, -49.55, 4.2, 2.1, 0, '#9fc4d8');
  }

  _spawnGates() {
    const glowTex = this.textures.glowRed;
    for (const p of this.spawnPoints) {
      const mat = new THREE.MeshLambertMaterial({ color: 0x37322c });
      for (const sx of [-1.5, 1.5]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), mat);
        post.position.set(p.x + sx, 1.6, p.z);
        post.castShadow = true;
        this.decorGroup.add(post);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 0.25), mat);
      top.position.set(p.x, 3.2, p.z);
      this.decorGroup.add(top);
      const glow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 2.5),
        new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
          opacity: 0.55,
        })
      );
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(p.x, 0.06, p.z);
      this.decorGroup.add(glow);
    }
  }

  _outerDecor() {
    // Distant mesas and dunes beyond the playable perimeter
    const rockGeo = new THREE.IcosahedronGeometry(1, 0);
    const placements = [
      [-95, -85, 20], [-60, -105, 26], [20, -110, 30], [85, -95, 22],
      [110, -35, 26], [112, 35, 20], [80, 100, 28], [25, 115, 22],
      [-45, 110, 25], [-105, 70, 30], [-115, 5, 24], [-100, -35, 18],
      [65, 70, 16], [-70, 80, 14],
    ];
    for (const [x, z, r] of placements) {
      const geo = rockGeo.clone();
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(Math.random() * 0.3, Math.random() * Math.PI, Math.random() * 0.2)
      );
      m.compose(
        new THREE.Vector3(x, r * 0.16, z),
        q,
        new THREE.Vector3(r * 1.5, r * 0.55, r)
      );
      this._transformed('rock', geo, m);
    }
    // A few scrub bushes
    for (const [x, z] of [[-50, 30], [55, -45], [-58, -42], [30, 55], [-30, -58], [55, 52]]) {
      const geo = new THREE.IcosahedronGeometry(1, 0);
      const m = new THREE.Matrix4();
      m.compose(
        new THREE.Vector3(x, 0.45, z),
        new THREE.Quaternion(),
        new THREE.Vector3(1.6, 0.6, 1.3)
      );
      this._transformed('green', geo, m);
    }
  }

  _finalizeBatches() {
    for (const [key, geos] of this.batches.entries()) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos);
      const mesh = new THREE.Mesh(merged, this.materials[key] || this.materials.wall);
      mesh.castShadow = key !== 'sand';
      mesh.receiveShadow = true;
      mesh.name = `batch-${key}`;
      this.scene.add(mesh);
      for (const g of geos) g.dispose();
    }
    this.batches.clear();
  }

  dispose() {
    // Intentionally left for a future hot-reload path.
  }
}
