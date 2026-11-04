import * as THREE from '../../vendor/three.module.js';

const MAX_PARTICLES = 620;

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.count = MAX_PARTICLES;
    this.cursor = 0;
    this.positions = new Float32Array(MAX_PARTICLES * 3);
    this.colors = new Float32Array(MAX_PARTICLES * 3);
    this.sizes = new Float32Array(MAX_PARTICLES);
    this.alphas = new Float32Array(MAX_PARTICLES);
    this.vel = new Float32Array(MAX_PARTICLES * 3);
    this.life = new Float32Array(MAX_PARTICLES);
    this.maxLife = new Float32Array(MAX_PARTICLES);
    this.gravity = new Float32Array(MAX_PARTICLES);
    this.drag = new Float32Array(MAX_PARTICLES);
    this.grow = new Float32Array(MAX_PARTICLES);
    this.baseSize = new Float32Array(MAX_PARTICLES);
    this.active = 0;

    for (let i = 0; i < MAX_PARTICLES; i++) this.positions[i * 3 + 1] = -999;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1));
    geo.setDrawRange(0, MAX_PARTICLES);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * (340.0 / max(0.4, -mv.z));
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.12, d) * vAlpha;
          gl_FragColor = vec4(vColor, a);
        }
      `,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    scene.add(this.points);
    this.geo = geo;
  }

  spawn(pos, options = {}) {
    const {
      color = 0xffd9a0,
      count = 1,
      speed = 2,
      spread = 0.4,
      size = 0.11,
      life = 0.7,
      gravity = 4,
      drag = 1.8,
      grow = 0.2,
      dir = null,
    } = options;
    const c = new THREE.Color(color);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % MAX_PARTICLES;
      const p = i * 3;
      this.positions[p] = pos.x + (Math.random() - 0.5) * spread;
      this.positions[p + 1] = pos.y + (Math.random() - 0.5) * spread;
      this.positions[p + 2] = pos.z + (Math.random() - 0.5) * spread;
      const rx = Math.random() * 2 - 1;
      const ry = Math.random() * 2 - 1;
      const rz = Math.random() * 2 - 1;
      const len = Math.hypot(rx, ry, rz) || 1;
      const sp = speed * (0.45 + Math.random() * 0.85);
      this.vel[p] = (rx / len) * sp + (dir ? dir.x * sp * 0.8 : 0);
      this.vel[p + 1] = (ry / len) * sp + (dir ? dir.y * sp * 0.8 : 0);
      this.vel[p + 2] = (rz / len) * sp + (dir ? dir.z * sp * 0.8 : 0);
      this.colors[p] = c.r;
      this.colors[p + 1] = c.g;
      this.colors[p + 2] = c.b;
      this.baseSize[i] = size * (0.65 + Math.random() * 0.8);
      this.sizes[i] = this.baseSize[i];
      this.alphas[i] = 1;
      this.life[i] = life * (0.7 + Math.random() * 0.6);
      this.maxLife[i] = this.life[i];
      this.gravity[i] = gravity;
      this.drag[i] = drag;
      this.grow[i] = grow;
    }
  }

  blood(pos, dir, headshot = false) {
    this.spawn(pos, {
      color: headshot ? 0x8e1f18 : 0x7a2018,
      count: headshot ? 16 : 10,
      speed: headshot ? 3.8 : 2.6,
      spread: 0.22,
      size: 0.09,
      life: 0.6,
      gravity: 8,
      drag: 2.2,
      dir,
    });
    this.spawn(pos, {
      color: 0xd8b0a0,
      count: 4,
      speed: 1.2,
      spread: 0.3,
      size: 0.18,
      life: 0.45,
      gravity: 2,
      drag: 2,
    });
  }

  dust(pos, dir, big = false) {
    this.spawn(pos, {
      color: 0xcbb080,
      count: big ? 12 : 6,
      speed: big ? 2.2 : 1.3,
      spread: 0.3,
      size: big ? 0.22 : 0.13,
      life: 0.8,
      gravity: 1.2,
      drag: 2.5,
      grow: 0.5,
      dir,
    });
  }

  sparks(pos, dir) {
    this.spawn(pos, {
      color: 0xffcc78,
      count: 7,
      speed: 4.5,
      spread: 0.1,
      size: 0.045,
      life: 0.28,
      gravity: 9,
      drag: 1.2,
      dir,
    });
  }

  muzzle(pos, dir) {
    this.spawn(pos, {
      color: 0xffd27a,
      count: 3,
      speed: 2.4,
      spread: 0.08,
      size: 0.16,
      life: 0.09,
      gravity: 0,
      drag: 5,
      dir,
    });
  }

  update(dt) {
    let any = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (this.life[i] <= 0) continue;
      any = true;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.positions[i * 3 + 1] = -999;
        this.alphas[i] = 0;
        continue;
      }
      const p = i * 3;
      const drag = Math.max(0, 1 - this.drag[i] * dt);
      this.vel[p] *= drag;
      this.vel[p + 2] *= drag;
      this.vel[p + 1] = this.vel[p + 1] * drag - this.gravity[i] * dt;
      this.positions[p] += this.vel[p] * dt;
      this.positions[p + 1] += this.vel[p + 1] * dt;
      this.positions[p + 2] += this.vel[p + 2] * dt;
      if (this.positions[p + 1] < 0.02) {
        this.positions[p + 1] = 0.02;
        this.vel[p + 1] *= -0.2;
      }
      const t = this.life[i] / this.maxLife[i];
      this.alphas[i] = Math.min(1, t * 1.8);
      this.sizes[i] = this.baseSize[i] * (1 + (1 - t) * this.grow[i]);
    }
    if (any) {
      this.geo.attributes.position.needsUpdate = true;
      this.geo.attributes.aColor.needsUpdate = true;
      this.geo.attributes.aSize.needsUpdate = true;
      this.geo.attributes.aAlpha.needsUpdate = true;
    }
  }
}

export class TracerPool {
  constructor(scene, size = 20) {
    this.items = [];
    this.scene = scene;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < size; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffdf9e,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.items.push({ mesh, mat, life: 0 });
    }
    this.cursor = 0;
    this.zAxis = new THREE.Vector3(0, 0, 1);
  }

  spawn(start, end, color = 0xffd89a) {
    const item = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 0.05) return;
    dir.normalize();
    item.mesh.position.copy(start).addScaledVector(dir, len * 0.5);
    item.mesh.quaternion.setFromUnitVectors(this.zAxis, dir);
    item.mesh.scale.set(0.013, 0.013, len);
    item.mat.color.setHex(color);
    item.mat.opacity = 0.9;
    item.mesh.visible = true;
    item.life = 0.07;
  }

  update(dt) {
    for (const item of this.items) {
      if (item.life <= 0) continue;
      item.life -= dt;
      if (item.life <= 0) {
        item.mesh.visible = false;
        item.mat.opacity = 0;
      } else {
        item.mat.opacity = Math.min(0.9, item.life / 0.07);
      }
    }
  }
}

export function createDustMotes(scene) {
  const count = 850;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 120;
    pos[i * 3 + 1] = Math.random() * 12 + 0.3;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,244,215,0.9)');
  g.addColorStop(0.4, 'rgba(255,238,200,0.35)');
  g.addColorStop(1, 'rgba(255,230,190,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.PointsMaterial({
    size: 0.16,
    map: tex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    sizeAttenuation: true,
    color: 0xf6e3b8,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 4;
  scene.add(points);
  return {
    points,
    update(t) {
      points.rotation.y = Math.sin(t * 0.02) * 0.02;
      points.position.y = Math.sin(t * 0.25) * 0.08;
    },
  };
}
