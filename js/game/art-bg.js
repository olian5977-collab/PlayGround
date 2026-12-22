/* Happy Farm: Ultimate Farmer — pre-rendered cartoon farm background */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const A = HF.Art;
  const U = HF.Utils;
  const Ly = HF.Layout;
  const t = HF.t;

  function smoothPath(ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i][0] + pts[i + 1][0]) / 2;
      const yc = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }

  function road(ctx, pts, outer, inner, dash) {
    ctx.save();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    smoothPath(ctx, pts);
    ctx.strokeStyle = '#b58b54'; ctx.lineWidth = outer + 8; ctx.stroke();
    ctx.strokeStyle = '#d7b377'; ctx.lineWidth = outer; ctx.stroke();
    ctx.strokeStyle = outer < 36 ? '#dfbd84' : '#e2c18a'; ctx.lineWidth = inner; ctx.stroke();
    if (dash) {
      ctx.setLineDash([2, 14]);
      ctx.strokeStyle = 'rgba(255,240,205,.7)'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function tree(ctx, x, y, s, kind, seed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    A.shadow(ctx, 2, 4, 46, 15, 0.2);
    // trunk
    const tg = ctx.createLinearGradient(-10, 0, 12, 0);
    tg.addColorStop(0, '#8c5a36'); tg.addColorStop(0.5, '#b57b4a'); tg.addColorStop(1, '#7c4c2c');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-11, 2); ctx.quadraticCurveTo(-7, -30, -6, -64); ctx.lineTo(8, -64);
    ctx.quadraticCurveTo(7, -30, 13, 2); ctx.closePath(); ctx.fill();
    // roots
    A.fillEll(ctx, -13, 0, 10, 5, '#8c5a36', -0.25);
    A.fillEll(ctx, 14, 0, 10, 5, '#8c5a36', 0.25);
    // canopy blobs
    const cols = kind === 2 ? ['#2f9350', '#43aa5e', '#62c477'] : ['#3b9d4f', '#4fb763', '#6fd07d'];
    const blobs = [
      [-34, -78, 32], [32, -80, 30], [-6, -108, 38], [-42, -108, 24], [38, -112, 25], [0, -70, 36], [-22, -132, 24], [24, -136, 21],
    ];
    blobs.forEach((b, i) => {
      A.fillCirc(ctx, b[0], b[1], b[2], cols[i % 3]);
    });
    // highlights
    A.fillCirc(ctx, -20, -126, 16, 'rgba(190,240,160,.28)');
    A.fillCirc(ctx, 16, -112, 12, 'rgba(190,240,160,.22)');
    A.fillCirc(ctx, -38, -96, 10, 'rgba(190,240,160,.18)');
    // texture dabs
    for (let i = 0; i < 7; i++) {
      const a = U.hash(seed * 17 + i * 5) * Math.PI * 2;
      const rr = 20 + U.hash(seed * 9 + i * 3) * 25;
      A.fillCirc(ctx, Math.cos(a) * rr, -102 + Math.sin(a) * rr * 0.75, 5 + U.hash(seed + i) * 4, 'rgba(35,120,60,.22)');
    }
    if (kind === 1) {
      // fruit tree
      [[-26, -96], [15, -124], [30, -86], [-5, -74], [-38, -114]].forEach((p) => {
        A.fillCirc(ctx, p[0], p[1], 5.5, '#ff5b4d');
        A.fillCirc(ctx, p[0] - 1.5, p[1] - 1.5, 1.8, 'rgba(255,255,255,.7)');
      });
    }
    if (kind === 2) {
      // slim poplar / pine-ish
      A.fillEll(ctx, 0, -128, 20, 42, cols[1]);
      A.fillEll(ctx, 0, -164, 13, 32, cols[2]);
      A.fillEll(ctx, 0, -88, 27, 30, cols[0]);
    }
    ctx.restore();
  }

  function bush(ctx, x, y, s, berries) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    A.shadow(ctx, 0, 3, 30, 9, 0.16);
    A.fillCirc(ctx, -18, -12, 18, '#4caf58');
    A.fillCirc(ctx, 14, -14, 20, '#42a351');
    A.fillCirc(ctx, 0, -24, 21, '#65c96f');
    A.fillCirc(ctx, -4, -34, 12, 'rgba(190,240,150,.35)');
    if (berries) {
      [[-12, -24, '#ff6b7a'], [8, -28, '#ffd24a'], [20, -12, '#ff6b7a'], [-22, -8, '#fff1a8']].forEach((b) => A.fillCirc(ctx, b[0], b[1], 3.4, b[2]));
    }
    ctx.restore();
  }

  function flower(ctx, x, y, color, s, seed) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = '#3e9b4d'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(seed % 2 ? 4 : -4, 0, 0, -8); ctx.stroke();
    A.fillEll(ctx, seed % 2 ? -5 : 5, 1, 4, 2, '#4fb560', seed % 2 ? 0.5 : -0.5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + seed;
      A.fillCirc(ctx, Math.cos(a) * 4, -9 + Math.sin(a) * 4, 3.3, color);
    }
    A.fillCirc(ctx, 0, -9, 2.6, '#ffe36b');
    ctx.restore();
  }

  function tuft(ctx, x, y, s, color) {
    ctx.save();
    ctx.strokeStyle = color; ctx.lineWidth = 2.2 * s; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 3 * s, y - 7 * s, x - 5 * s, y - 10 * s);
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 1 * s, y - 8 * s, x + 2 * s, y - 12 * s);
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4 * s, y - 6 * s, x + 6 * s, y - 8 * s);
    ctx.stroke();
    ctx.restore();
  }

  function fenceLine(ctx, x1, y1, x2, y2, vertical) {
    ctx.save();
    ctx.lineCap = 'round';
    // soft shadow
    ctx.strokeStyle = 'rgba(40,70,30,.18)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x1 + 2, y1 + 4); ctx.lineTo(x2 + 2, y2 + 4); ctx.stroke();
    // rails
    if (!vertical) {
      [[-5, '#b77d43'], [3, '#d39a5c']].forEach((r) => {
        ctx.strokeStyle = r[1]; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1 + r[0] + 3); ctx.lineTo(x2, y2 + r[0] + 3); ctx.stroke();
      });
    } else {
      [[-4, '#b77d43'], [3, '#d39a5c']].forEach((r) => {
        ctx.strokeStyle = r[1]; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x1 + r[0], y1); ctx.lineTo(x2 + r[0], y2); ctx.stroke();
      });
    }
    // posts
    const len = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(2, Math.round(len / 52));
    for (let i = 0; i <= n; i++) {
      const px = U.lerp(x1, x2, i / n), py = U.lerp(y1, y2, i / n);
      A.fillEll(ctx, px, py + 4, 6, 3, 'rgba(40,60,25,.2)');
      A.fillRR(ctx, px - 5, py - 15, 10, 22, 3, '#b77d43');
      A.fillRR(ctx, px - 5, py - 15, 10, 6, 3, '#e0aa6b');
      A.fillRR(ctx, px - 4, py - 2, 8, 10, 2, '#a36a36');
    }
    ctx.restore();
  }

  function sign(ctx, cx, topY, w, h, label, icon, postLen) {
    ctx.save();
    const postH = postLen || 26;
    A.fillRR(ctx, cx - w * 0.34, topY + h - 8, 8, postH, 3, '#8d5a35');
    A.fillRR(ctx, cx + w * 0.34 - 8, topY + h - 8, 8, postH, 3, '#8d5a35');
    A.fillRR(ctx, cx - w / 2 + 2, topY + 4, w, h, 8, 'rgba(40,60,25,.18)');
    A.fillRR(ctx, cx - w / 2, topY, w, h, 8, '#c88f54');
    A.fillRR(ctx, cx - w / 2 + 3, topY + 3, w - 6, h - 7, 6, '#efc888');
    ctx.strokeStyle = '#a36b3c'; ctx.lineWidth = 2.5; A.rr(ctx, cx - w / 2, topY, w, h, 8); ctx.stroke();
    // nails
    A.fillCirc(ctx, cx - w / 2 + 10, topY + 8, 2.5, '#8d5a35');
    A.fillCirc(ctx, cx + w / 2 - 10, topY + 8, 2.5, '#8d5a35');
    if (icon) A.emoji(ctx, icon, cx - w / 2 + 24, topY + h / 2 + 1, h * 0.62);
    A.text(ctx, label, cx + (icon ? 11 : 0), topY + h / 2 + 1, { size: Math.min(16, h * 0.5), color: '#5a3a20', weight: 700 });
    ctx.restore();
  }

  function drawBarn(ctx) {
    ctx.save();
    ctx.translate(150, 302);
    // ground shadow and courtyard
    A.shadow(ctx, 10, 2, 142, 24, 0.22);
    // silo (right rear)
    const sx = 88, sw = 44, stop = -174, sb = -4;
    const sg = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    sg.addColorStop(0, '#d8cdb9'); sg.addColorStop(0.35, '#fbf4e2'); sg.addColorStop(1, '#b8ab96');
    ctx.fillStyle = sg; ctx.fillRect(sx, stop, sw, sb - stop);
    A.fillRR(ctx, sx - 4, stop - 4, sw + 8, 10, 4, '#b5a58c');
    ctx.beginPath(); ctx.ellipse(sx + sw / 2, stop, sw / 2 + 4, 22, 0, Math.PI, 0); ctx.fillStyle = '#d24a40'; ctx.fill();
    ctx.strokeStyle = '#a33631'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, stop - 8); ctx.lineTo(sx + sw, stop - 8); ctx.stroke();
    A.fillCirc(ctx, sx + sw / 2, stop - 22, 4, '#ffd86b');
    [0.28, 0.55, 0.82].forEach((f) => A.fillRR(ctx, sx, stop + (sb - stop) * f, sw, 4, 1, 'rgba(120,100,80,.25)'));
    // ladder
    A.fillRR(ctx, sx - 12, -120, 3, 110, 1, '#8c5a36'); A.fillRR(ctx, sx - 3, -120, 3, 110, 1, '#8c5a36');
    for (let i = 0; i < 6; i++) A.fillRR(ctx, sx - 12, -112 + i * 17, 12, 3, 1, '#a87344');

    // barn wall
    const wg = ctx.createLinearGradient(0, -160, 0, 0);
    wg.addColorStop(0, '#ea6556'); wg.addColorStop(0.6, '#d94a42'); wg.addColorStop(1, '#bb3735');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.moveTo(-106, 0); ctx.lineTo(-106, -136); ctx.lineTo(-88, -166); ctx.lineTo(88, -166); ctx.lineTo(106, -136); ctx.lineTo(106, 0); ctx.closePath();
    ctx.fill();
    // vertical plank lines
    ctx.strokeStyle = 'rgba(130,30,30,.22)'; ctx.lineWidth = 2;
    for (let x = -84; x <= 84; x += 28) { ctx.beginPath(); ctx.moveTo(x, -164); ctx.lineTo(x, -2); ctx.stroke(); }
    // white trim posts
    [[-106, 8], [98, 8]].forEach((p) => A.fillRR(ctx, p[0], -138, p[1], 138, 2, '#fff2da'));
    // base stone
    A.fillRR(ctx, -112, -8, 224, 12, 4, '#b1a48f');
    for (let i = -4; i <= 4; i++) A.fillRR(ctx, i * 24 - 9, -6, 18, 8, 3, i % 2 ? '#cfc2ab' : '#bfb099');

    // roof
    const rg = ctx.createLinearGradient(0, -228, 0, -140);
    rg.addColorStop(0, '#c4443a'); rg.addColorStop(1, '#8e2b2b');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(-124, -136); ctx.lineTo(-92, -186); ctx.lineTo(0, -228); ctx.lineTo(92, -186); ctx.lineTo(124, -136);
    ctx.lineTo(108, -124); ctx.lineTo(86, -154); ctx.lineTo(0, -190); ctx.lineTo(-86, -154); ctx.lineTo(-108, -124); ctx.closePath();
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#fff2da'; ctx.lineWidth = 7; ctx.stroke();
    // roof shingle lines
    ctx.strokeStyle = 'rgba(90,20,25,.28)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const yy = -214 + i * 16;
      ctx.beginPath(); ctx.moveTo(-70 + i * 12, yy + 10); ctx.quadraticCurveTo(0, yy - 12, 70 - i * 12, yy + 10); ctx.stroke();
    }
    // weather vane
    A.fillRR(ctx, -2, -258, 4, 32, 2, '#8b6b3f');
    A.fillEll(ctx, 0, -260, 15, 8, '#ffd45e');
    ctx.beginPath(); ctx.moveTo(-15, -260); ctx.lineTo(-26, -266); ctx.lineTo(-26, -254); ctx.closePath(); ctx.fillStyle = '#ffd45e'; ctx.fill();
    A.fillCirc(ctx, -27, -260, 3, '#8b6b3f');

    // hayloft
    A.fillRR(ctx, -27, -152, 54, 48, 8, '#fff2da');
    A.fillRR(ctx, -21, -146, 42, 36, 5, '#6e4228');
    // hay poking out
    A.fillEll(ctx, -8, -140, 14, 8, '#f4c84f', -0.2); A.fillEll(ctx, 8, -138, 13, 7, '#ffd96e', 0.15);
    ctx.strokeStyle = '#d9a62c'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-16, -140); ctx.lineTo(-19, -151); ctx.moveTo(2, -142); ctx.lineTo(4, -154); ctx.moveTo(14, -139); ctx.lineTo(19, -150); ctx.stroke();
    A.fillRR(ctx, -52, -132, 18, 24, 4, '#fff2da'); A.fillRR(ctx, 34, -132, 18, 24, 4, '#fff2da');
    A.fillRR(ctx, -49, -129, 12, 18, 2, '#83cde6'); A.fillRR(ctx, 37, -129, 12, 18, 2, '#83cde6');

    // big double doors
    A.fillRR(ctx, -51, -92, 102, 92, 8, '#fff2da');
    A.fillRR(ctx, -45, -86, 90, 86, 5, '#99342f');
    A.fillRR(ctx, -43, -84, 41, 82, 4, '#b84139'); A.fillRR(ctx, 2, -84, 41, 82, 4, '#b84139');
    // white X braces
    ctx.strokeStyle = '#fff2da'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    [-43, 2].forEach((dx) => {
      ctx.beginPath(); ctx.moveTo(dx + 4, -78); ctx.lineTo(dx + 37, -12); ctx.moveTo(dx + 37, -78); ctx.lineTo(dx + 4, -12); ctx.stroke();
    });
    // door windows
    A.fillRR(ctx, -34, -78, 23, 18, 4, '#8ed2ea'); A.fillRR(ctx, 12, -78, 23, 18, 4, '#8ed2ea');
    ctx.strokeStyle = '#fff2da'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-22, -78); ctx.lineTo(-22, -60); ctx.moveTo(23, -78); ctx.lineTo(23, -60); ctx.stroke();
    A.fillCirc(ctx, -5, -42, 3.5, '#ffd86b'); A.fillCirc(ctx, 5, -42, 3.5, '#ffd86b');
    // emblem above door
    A.fillCirc(ctx, 0, -116, 15, '#fff2da');
    A.fillCirc(ctx, 0, -116, 11.5, '#ffcf5c');
    A.emoji(ctx, '🌾', 0, -116, 16);

    // side windows
    [[-86, -106], [70, -106]].forEach((p) => {
      A.fillRR(ctx, p[0], p[1], 22, 26, 4, '#fff2da');
      A.fillRR(ctx, p[0] + 3, p[1] + 3, 16, 20, 2, '#8fd2e8');
      A.line(ctx, p[0] + 11, p[1] + 3, p[0] + 11, p[1] + 23, '#fff2da', 2.5);
      A.line(ctx, p[0] + 3, p[1] + 13, p[0] + 19, p[1] + 13, '#fff2da', 2.5);
    });
    // flower box under left window
    A.fillRR(ctx, -89, -78, 28, 9, 3, '#a5673e');
    [['#ff7f8f', -82], ['#ffd95a', -75], ['#ff9c5a', -68]].forEach((f) => { A.fillCirc(ctx, f[1], -80, 4.2, f[0]); A.fillCirc(ctx, f[1] + 1.5, -78, 2, '#5cb35d'); });

    // hay bales & pumpkins
    A.fillRR(ctx, 100, -28, 44, 28, 8, '#edbf52');
    A.fillRR(ctx, 94, -54, 40, 26, 8, '#f6ce69');
    ctx.strokeStyle = '#c99932'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(112, -28); ctx.lineTo(112, 0); ctx.moveTo(128, -28); ctx.lineTo(128, 0); ctx.moveTo(110, -54); ctx.lineTo(110, -28); ctx.moveTo(122, -54); ctx.lineTo(122, -28); ctx.stroke();
    [[-98, -16, 16], [-122, -8, 12]].forEach((p) => {
      A.fillEll(ctx, p[0], p[1], p[2], p[2] * 0.78, '#f08a2e');
      A.fillEll(ctx, p[0] - p[2] * 0.42, p[1], p[2] * 0.55, p[2] * 0.7, '#f8a13c');
      A.fillEll(ctx, p[0] + p[2] * 0.3, p[1], p[2] * 0.45, p[2] * 0.74, '#e67b25');
      A.fillRR(ctx, p[0] - 2, p[1] - p[2] * 0.94, 4, 8, 2, '#4f8c3c');
    });
    ctx.restore();
  }

  function drawFlowerBed(ctx, cx, cy, w, colors) {
    A.fillEll(ctx, cx, cy + 2, w / 2 + 8, 15, '#a87849');
    A.fillEll(ctx, cx, cy, w / 2 + 4, 12, '#c2925d');
    for (let i = 0; i < 8; i++) {
      const x = cx - w / 2 + 10 + (i / 7) * (w - 20);
      const y = cy - 2 + Math.sin(i * 2.1) * 4;
      flower(ctx, x, y + 6, colors[i % colors.length], 1.15, i * 1.3);
    }
  }

  function buildBackground() {
    const c = A.makeCanvas(Ly.WORLD.w, Ly.WORLD.h);
    const ctx = c.getContext('2d');
    const W = Ly.WORLD.w, H = Ly.WORLD.h;

    // 1. Base grass field
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#a7e37f');
    g.addColorStop(0.35, '#8dd86c');
    g.addColorStop(0.75, '#7bcb5f');
    g.addColorStop(1, '#6fc257');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Soft large color patches
    [[180, 240, 260, 160, 'rgba(255,255,190,.16)'], [820, 520, 330, 220, 'rgba(210,255,170,.14)'], [1380, 330, 200, 190, 'rgba(60,150,70,.10)'], [640, 760, 380, 120, 'rgba(40,130,60,.08)'], [120, 760, 260, 130, 'rgba(255,255,180,.12)']].forEach((p) => {
      A.fillEll(ctx, p[0], p[1], p[2], p[3], p[4]);
    });

    // 2. Distant rolling hills along the top edge
    const h1 = ctx.createLinearGradient(0, 20, 0, 130); h1.addColorStop(0, '#8fd88a'); h1.addColorStop(1, '#7cc971');
    ctx.fillStyle = h1; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 86);
    ctx.bezierCurveTo(1380, 58, 1200, 108, 980, 84); ctx.bezierCurveTo(760, 60, 620, 116, 380, 88); ctx.bezierCurveTo(220, 68, 100, 104, 0, 80); ctx.closePath(); ctx.fill();
    const h2 = ctx.createLinearGradient(0, 40, 0, 140); h2.addColorStop(0, '#7cc973'); h2.addColorStop(1, '#74c168');
    ctx.fillStyle = h2; ctx.beginPath(); ctx.moveTo(0, 98); ctx.bezierCurveTo(170, 66, 300, 104, 470, 94); ctx.bezierCurveTo(700, 80, 900, 118, 1120, 92); ctx.bezierCurveTo(1320, 68, 1480, 100, W, 88); ctx.lineTo(W, 132); ctx.lineTo(0, 132); ctx.closePath(); ctx.fill();
    // tiny distant trees
    for (let i = 0; i < 26; i++) {
      const x = 20 + i * 62 + (U.hash(i * 3) - 0.5) * 26;
      const y = 92 + (U.hash(i * 7) - 0.5) * 10;
      A.fillCirc(ctx, x, y - 16, 15, '#5eb266');
      A.fillCirc(ctx, x + 12, y - 10, 12, '#67bc6c');
      A.fillCirc(ctx, x - 10, y - 10, 11, '#53a75c');
    }

    // 3. Base grass detail: tufts, daisies, clover
    for (let i = 0; i < 520; i++) {
      const x = U.hash(i * 1.37 + 2) * W;
      const y = 118 + U.hash(i * 2.71 + 5) * (H - 118);
      const s = 0.65 + U.hash(i * 4.3) * 0.6;
      tuft(ctx, x, y, s, i % 3 === 0 ? 'rgba(50,140,58,.38)' : 'rgba(190,240,150,.45)');
    }
    for (let i = 0; i < 90; i++) {
      const x = 16 + U.hash(i * 5.1 + 1) * (W - 32);
      const y = 130 + U.hash(i * 7.7 + 3) * (H - 150);
      // keep most flowers out of the central play area
      if (x > 470 && x < 1180 && y > 330 && y < 725) continue;
      const colors = ['#ffffff', '#ffe066', '#ff9fb2', '#c7a6ff', '#ffd0e0'];
      flower(ctx, x, y, colors[i % colors.length], 0.75 + U.hash(i) * 0.45, i * 1.7);
    }
    for (let i = 0; i < 40; i++) {
      const x = 500 + U.hash(i * 3.3 + 9) * 660;
      const y = 360 + U.hash(i * 4.1 + 7) * 340;
      A.fillCirc(ctx, x, y, 3 + U.hash(i) * 2, 'rgba(255,255,255,.22)');
    }

    // 4. Pond on the right
    ctx.save();
    A.fillEll(ctx, 1436, 444, 104, 66, '#d8c38f');
    A.fillEll(ctx, 1436, 441, 98, 60, '#e9d7a6');
    ctx.beginPath(); ctx.ellipse(1436, 441, 88, 52, 0, 0, Math.PI * 2);
    const pg = ctx.createRadialGradient(1410, 424, 8, 1436, 441, 92);
    pg.addColorStop(0, '#b6edf6'); pg.addColorStop(0.55, '#79cfe8'); pg.addColorStop(1, '#4eb3d8');
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(1420, 432, 44, 18, -0.2, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(1456, 458, 38, 12, 0.1, 0.1, Math.PI * 0.85); ctx.stroke();
    // lily pads
    [[1392, 452, 11], [1448, 428, 9], [1470, 460, 12], [1418, 478, 8]].forEach((p, i) => {
      ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2], p[2] * 0.62, i * 0.4, 0.25, Math.PI * 2 - 0.1); ctx.lineTo(p[0], p[1]); ctx.closePath();
      ctx.fillStyle = i % 2 ? '#69bf6b' : '#7ccb70'; ctx.fill();
      if (i === 0) { A.fillCirc(ctx, p[0] - 2, p[1] - 3, 3.2, '#ffb7cf'); A.fillCirc(ctx, p[0] - 2, p[1] - 3, 1.4, '#ffe36e'); }
    });
    // reeds
    [[1352, 450, 28], [1360, 446, 22], [1516, 448, 26], [1522, 454, 20]].forEach((r) => {
      A.line(ctx, r[0], r[1] + 8, r[0] - 3, r[1] - r[2], '#4d9a4d', 3);
      A.fillEll(ctx, r[0] - 3, r[1] - r[2], 4, 8, '#8a5b36');
    });
    // little wooden dock edge / stones
    [[1352, 430], [1358, 444], [1510, 470], [1500, 482], [1380, 482], [1460, 400]].forEach((p, i) => A.fillEll(ctx, p[0], p[1], 9 + (i % 3) * 2, 6, i % 2 ? '#bdb6a5' : '#d0c9b8'));
    ctx.restore();

    // 5. Dirt roads
    road(ctx, [[172, 298], [178, 318], [260, 322], [520, 322], [880, 322], [1290, 322], [1302, 342], [1303, 520], [1312, 620], [1338, 670]], 36, 27, true);
    road(ctx, [[-20, 772], [300, 772], [700, 772], [1100, 772], [1620, 772]], 62, 50, true);
    road(ctx, [[1436, 738], [1436, 776]], 40, 30, false);
    // pebbles along top road
    for (let i = 0; i < 26; i++) {
      const x = 250 + U.hash(i * 2.3) * 1000;
      const y = 322 + (U.hash(i * 4.1) - 0.5) * 24;
      A.fillEll(ctx, x, y, 3 + U.hash(i) * 3, 2, 'rgba(160,120,75,.35)');
    }

    // 6. Crop field bed
    A.fillRR(ctx, 34, 344, 336, 354, 22, 'rgba(60,80,30,.16)');
    A.fillRR(ctx, 34, 340, 336, 354, 22, '#b48251');
    A.fillRR(ctx, 40, 346, 324, 342, 18, '#c8955f');
    ctx.strokeStyle = 'rgba(125,85,45,.4)'; ctx.lineWidth = 3; A.rr(ctx, 40, 346, 324, 342, 18); ctx.stroke();
    // tiny pebbles in the border
    for (let i = 0; i < 22; i++) {
      const side = i % 4;
      let x, y;
      if (side === 0) { x = 48 + U.hash(i * 3) * 300; y = 342 + U.hash(i) * 6; }
      else if (side === 1) { x = 48 + U.hash(i * 3) * 300; y = 690 + U.hash(i) * 5; }
      else { x = side === 2 ? 37 + U.hash(i) * 5 : 360 + U.hash(i) * 5; y = 356 + U.hash(i * 9) * 320; }
      A.fillEll(ctx, x, y, 3.5, 2.2, 'rgba(235,200,150,.5)');
    }

    // 7. Central meadow
    ctx.save();
    A.fillRR(ctx, 486, 340, 684, 384, 28, 'rgba(50,120,50,.2)');
    A.fillRR(ctx, 486, 336, 684, 384, 28, '#93df70');
    const mg = ctx.createLinearGradient(0, 336, 0, 720);
    mg.addColorStop(0, 'rgba(190,245,150,.35)'); mg.addColorStop(0.5, 'rgba(150,230,120,.2)'); mg.addColorStop(1, 'rgba(70,170,80,.15)');
    A.fillRR(ctx, 486, 336, 684, 384, 28, mg);
    ctx.restore();
    // meadow tufts & tiny flowers inside
    for (let i = 0; i < 95; i++) {
      const x = 505 + U.hash(i * 2.7 + 11) * 646;
      const y = 355 + U.hash(i * 3.9 + 13) * 345;
      tuft(ctx, x, y, 0.6 + U.hash(i * 1.1) * 0.35, i % 2 ? 'rgba(60,155,70,.28)' : 'rgba(210,250,170,.4)');
    }
    for (let i = 0; i < 22; i++) {
      const x = 512 + U.hash(i * 5.3 + 21) * 632;
      const y = 360 + U.hash(i * 6.1 + 23) * 336;
      flower(ctx, x, y, i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#ffe27a' : '#ffb3c7', 0.72, i * 1.9);
    }
    // decorative trough at bottom-left inside meadow
    ctx.save();
    A.shadow(ctx, 552, 690, 44, 10, 0.18);
    A.fillRR(ctx, 510, 668, 86, 18, 6, '#a36b3a');
    A.fillRR(ctx, 515, 660, 76, 14, 5, '#d39a58');
    A.fillRR(ctx, 520, 664, 66, 5, 2, '#8f5c32');
    ctx.restore();

    // 8. Meadow fence with gates
    const mx1 = 478, mx2 = 1168, my1 = 328, my2 = 722;
    fenceLine(ctx, mx1, my1, 762, my1, false);
    fenceLine(ctx, 844, my1, mx2, my1, false);
    fenceLine(ctx, mx1, my2, 762, my2, false);
    fenceLine(ctx, 844, my2, mx2, my2, false);
    fenceLine(ctx, mx1, my1 + 8, mx1, 490, true);
    fenceLine(ctx, mx1, 566, mx1, my2, true);
    fenceLine(ctx, mx2, my1 + 8, mx2, 514, true);
    fenceLine(ctx, mx2, 592, mx2, my2, true);
    // gate posts even if segment short
    [[762, my1], [844, my1], [762, my2], [844, my2]].forEach((p) => A.fillRR(ctx, p[0] - 6, p[1] - 17, 12, 26, 4, '#c58b4e'));

    // 9. Factory pads
    Ly.FACTORY_SLOTS.forEach((s) => {
      A.fillEll(ctx, s.cx, s.baseY + 4, 98, 24, 'rgba(45,85,35,.18)');
      A.fillRR(ctx, s.cx - 90, s.baseY - 26, 180, 40, 14, '#b98d56');
      A.fillRR(ctx, s.cx - 86, s.baseY - 28, 172, 34, 12, '#d5b37c');
      for (let i = 0; i < 5; i++) A.fillEll(ctx, s.cx - 66 + i * 32, s.baseY - 4 + (i % 2) * 4, 5, 2.5, 'rgba(150,110,65,.35)');
    });

    // 10. Barn yard and barn
    A.fillEll(ctx, 150, 294, 152, 44, 'rgba(230,196,130,.75)');
    A.fillEll(ctx, 150, 291, 140, 36, 'rgba(244,214,155,.8)');
    // scattered straw at barn yard
    for (let i = 0; i < 10; i++) {
      const x = 60 + U.hash(i * 3.1) * 190, y = 284 + U.hash(i * 4.7) * 18;
      A.line(ctx, x, y, x + 8, y - 3, 'rgba(214,165,60,.6)', 2);
    }
    drawBarn(ctx);

    // 11. Truck parking pad
    A.fillRR(ctx, 1310, 586, 256, 164, 18, 'rgba(55,70,35,.2)');
    A.fillRR(ctx, 1308, 582, 256, 162, 18, '#b8a486');
    A.fillRR(ctx, 1313, 587, 246, 152, 15, '#d4c3a6');
    ctx.save();
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = 'rgba(255,246,220,.65)'; ctx.lineWidth = 3;
    A.rr(ctx, 1321, 595, 230, 136, 11); ctx.stroke();
    ctx.setLineDash([]);
    // parking bay corners
    A.fillRR(ctx, 1323, 690, 34, 8, 4, '#94826a'); A.fillRR(ctx, 1516, 690, 34, 8, 4, '#94826a');
    for (let i = 0; i < 9; i++) A.fillEll(ctx, 1330 + U.hash(i * 2.2) * 208, 600 + U.hash(i * 6.4) * 120, 2.5, 1.6, 'rgba(120,105,85,.4)');
    ctx.restore();
    // sign post for truck
    sign(ctx, 1560, 548, 82, 27, 'MARKET', '🚚', 22);

    // 12. Crop field sign
    sign(ctx, 98, 306, 124, 30, t('Crop Field').toUpperCase(), '🌱', 22);

    // 13. Trees, bushes, flower beds (drawn after roads/pads so they feel grounded)
    tree(ctx, 30, 96, 0.95, 0, 1);
    tree(ctx, 282, 102, 0.82, 1, 2);
    tree(ctx, 530, 96, 0.82, 0, 3);
    tree(ctx, 690, 104, 0.76, 2, 4);
    tree(ctx, 888, 98, 0.8, 0, 5);
    tree(ctx, 1078, 104, 0.76, 1, 6);
    tree(ctx, 1576, 106, 0.92, 0, 7);
    tree(ctx, 1552, 520, 0.74, 2, 8);
    tree(ctx, 24, 726, 0.92, 1, 9);
    tree(ctx, 612, 832, 0.86, 0, 10);
    tree(ctx, 1018, 838, 0.8, 2, 11);
    tree(ctx, 1578, 826, 0.85, 0, 12);

    bush(ctx, 330, 118, 0.8, true);
    bush(ctx, 424, 130, 0.68, false);
    bush(ctx, 1294, 116, 0.8, true);
    bush(ctx, 452, 748, 0.85, true);
    bush(ctx, 1246, 540, 0.8, false);
    bush(ctx, 1322, 566, 0.55, true);
    bush(ctx, 398, 722, 0.6, false);
    bush(ctx, 1192, 260, 0.7, true);

    drawFlowerBed(ctx, 350, 296, 78, ['#ff8fa3', '#ffe066', '#c8a6ff']);
    drawFlowerBed(ctx, 1280, 556, 80, ['#ff9fb2', '#ffd766', '#b6a6ff']);
    drawFlowerBed(ctx, 462, 726, 86, ['#ffffff', '#ffe066', '#ff9fb2']);
    drawFlowerBed(ctx, 1196, 736, 84, ['#ffb3c7', '#ffe27a', '#b3d9ff']);
    drawFlowerBed(ctx, 28, 788, 78, ['#ffe066', '#ff9fb2', '#ffffff']);

    // 14. Soft sunlight beams & vignette
    ctx.save();
    const sun = ctx.createRadialGradient(1180, 20, 30, 1180, 20, 760);
    sun.addColorStop(0, 'rgba(255,248,190,.28)'); sun.addColorStop(0.5, 'rgba(255,248,190,.07)'); sun.addColorStop(1, 'rgba(255,248,190,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.48, W / 2, H / 2, H * 0.86);
    vg.addColorStop(0, 'rgba(20,60,20,0)'); vg.addColorStop(1, 'rgba(20,60,20,.2)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 15. little grass tufts over road edges for integration (non-critical)
    for (let i = 0; i < 60; i++) {
      const x = U.hash(i * 7.7 + 31) * W;
      const y = (i % 2 === 0) ? 300 + U.hash(i) * 8 : 748 + U.hash(i) * 10;
      tuft(ctx, x, y, 0.6, 'rgba(80,165,75,.5)');
    }
    return c;
  }

  A.buildBackground = buildBackground;
  A._tree = tree; A._bush = bush; A._flower = flower; A._tuft = tuft; A._fenceLine = fenceLine; A._sign = sign; A._road = road;
})();
