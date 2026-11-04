// Board-local particle and cinematic effects.
export class FX {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.beams = [];
    this.rings = [];
    this.shakeTime = 0;
    this.shakeDur = 0;
    this.shakeMag = 0;
    this.flash = 0;
    this.flashColor = '#fff';
    this.offset = { x: 0, y: 0 };
    this.time = 0;
  }

  shake(mag = 8, dur = 0.35) {
    // Keep the strongest active shake.
    if (mag >= this.shakeMag || this.shakeTime >= this.shakeDur) {
      this.shakeMag = mag;
      this.shakeDur = dur;
      this.shakeTime = dur;
    }
  }

  screenFlash(color = '#fff', amount = 0.5) {
    this.flash = Math.max(this.flash, amount);
    this.flashColor = color;
  }

  burst(x, y, color, count = 14, power = 1) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (40 + Math.random() * 170) * power;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
        life: 0.4 + Math.random() * 0.6, maxLife: 0.9, size: 1.5 + Math.random() * 4.5,
        color, gravity: 190, kind: Math.random() < 0.18 ? 'shard' : 'spark',
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 8
      });
    }
    this.rings.push({ x, y, r: 6, maxR: 26 + power * 30, life: 0.45, maxLife: 0.45, color, width: 2.4 });
  }

  shard(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 50 + Math.random() * 160;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
        life: 0.5 + Math.random() * 0.5, maxLife: 1, size: 2 + Math.random() * 5,
        color, gravity: 320, kind: 'shard', rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 10
      });
    }
  }

  smoke(x, y, color = 'rgba(30,30,40,.5)', count = 10, size = 14) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20,
        vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 40,
        life: 0.6 + Math.random() * 0.8, maxLife: 1.4, size: size * (0.6 + Math.random()),
        color, gravity: -20, kind: 'smoke', rot: 0, vr: 0.4
      });
    }
  }

  text(x, y, text, color = '#ffe8b0', size = 18, vy = -45) {
    this.texts.push({ x, y, text, color, size, life: 1.05, maxLife: 1.05, vy });
  }

  banner(x, y, text, color = '#fff', size = 26) {
    this.texts.push({ x, y, text, color, size, life: 1.4, maxLife: 1.4, vy: -12, bold: true });
  }

  beam(x1, y1, x2, y2, color = '#ffb347', width = 8, life = 0.35) {
    this.beams.push({ x1, y1, x2, y2, color, width, life, maxLife: life });
  }

  lightning(x1, y1, x2, y2, color = '#9fe8ff') {
    this.beams.push({ x1, y1, x2, y2, color, width: 3, life: 0.28, maxLife: 0.28, jagged: true });
    this.particles.push({ x: x2, y: y2, vx: 0, vy: 0, life: 0.2, maxLife: 0.2, size: 18, color, gravity: 0, kind: 'flash', rot: 0, vr: 0 });
  }

  ring(x, y, maxR, color, life = 0.6, width = 3) {
    this.rings.push({ x, y, r: 4, maxR, life, maxLife: life, color, width });
  }

  update(dt) {
    this.time += dt;
    this.particles = this.particles.filter(p => {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
      p.vx *= 0.985;
      p.rot += p.vr;
      return p.life > 0;
    });
    this.texts = this.texts.filter(t => {
      t.life -= dt;
      t.y += t.vy * dt;
      t.vy *= 0.97;
      return t.life > 0;
    });
    this.beams = this.beams.filter(b => { b.life -= dt; return b.life > 0; });
    this.rings = this.rings.filter(r => {
      r.life -= dt;
      r.r += (r.maxR - r.r) * Math.min(1, dt * 9);
      return r.life > 0;
    });
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      const f = this.shakeTime / this.shakeDur;
      this.offset.x = (Math.random() - 0.5) * 2 * this.shakeMag * f;
      this.offset.y = (Math.random() - 0.5) * 2 * this.shakeMag * f;
    } else { this.offset.x = 0; this.offset.y = 0; }
    this.flash = Math.max(0, this.flash - dt * 2.8);
  }

  draw(ctx, w, h) {
    const t = this.time;
    for (const p of this.particles) {
      const a = Math.max(0, Math.min(1, p.life / p.maxLife));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'smoke') {
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size);
        g.addColorStop(0, p.color); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      } else if (p.kind === 'shard') {
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(-p.size, -p.size * 0.5); ctx.lineTo(p.size, 0); ctx.lineTo(-p.size * 0.4, p.size * 0.7); ctx.closePath(); ctx.fill();
      } else if (p.kind === 'flash') {
        ctx.shadowColor = p.color; ctx.shadowBlur = 24;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.shadowColor = p.color; ctx.shadowBlur = 12;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // rings
    for (const r of this.rings) {
      const a = Math.max(0, r.life / r.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;
      ctx.shadowColor = r.color; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    // beams
    for (const b of this.beams) {
      const a = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.shadowColor = b.color; ctx.shadowBlur = 22;
      ctx.beginPath();
      if (b.jagged) {
        const dx = b.x2 - b.x1, dy = b.y2 - b.y1;
        const len = Math.hypot(dx, dy);
        const segs = Math.max(4, Math.floor(len / 18));
        for (let i = 0; i <= segs; i++) {
          const f = i / segs;
          const jitter = i === 0 || i === segs ? 0 : (Math.random() - 0.5) * 22;
          const x = b.x1 + dx * f + (dy / len) * jitter;
          const y = b.y1 + dy * f - (dx / len) * jitter;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
      } else {
        ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2);
      }
      ctx.stroke();
      ctx.lineWidth = Math.max(1, b.width * 0.35);
      ctx.strokeStyle = '#fff';
      ctx.globalAlpha = a * 0.8;
      ctx.stroke();
      ctx.restore();
    }
    // floating text
    for (const txt of this.texts) {
      const a = Math.max(0, Math.min(1, txt.life / txt.maxLife * 1.4));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `${txt.bold ? 800 : 700} ${txt.size}px Outfit, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(3, txt.size * 0.18);
      ctx.strokeStyle = 'rgba(8,8,14,.8)';
      ctx.strokeText(txt.text, txt.x, txt.y);
      ctx.fillStyle = txt.color;
      ctx.shadowColor = txt.color; ctx.shadowBlur = txt.bold ? 22 : 8;
      ctx.fillText(txt.text, txt.x, txt.y);
      ctx.restore();
    }
    if (this.flash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.7, this.flash);
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
}
