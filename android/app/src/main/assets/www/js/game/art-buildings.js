/* Happy Farm: Ultimate Farmer — well, cage pen, factories and delivery truck artwork */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const A = HF.Art;
  const U = HF.Utils;
  const C = HF.Catalog;
  const Ly = HF.Layout;
  const t = HF.t;

  function outline(ctx, color, width) { ctx.strokeStyle = color || 'rgba(80,45,25,.45)'; ctx.lineWidth = width || 2.4; ctx.lineJoin = 'round'; }

  /* ───────────────────────── WELL ───────────────────────── */
  function drawWell(ctx, time) {
    const wx = Ly.WELL.cx, wy = Ly.WELL.cy;
    ctx.save();
    ctx.translate(wx, wy);
    A.shadow(ctx, 4, 28, 54, 16, 0.24);
    // posts and roof behind bucket
    [-34, 34].forEach((px) => {
      A.fillRR(ctx, px - 5, -78, 10, 86, 4, '#9a653c');
      A.fillRR(ctx, px - 5, -78, 4, 86, 2, '#c18a56');
    });
    // roof
    ctx.beginPath(); ctx.moveTo(-52, -74); ctx.lineTo(-30, -112); ctx.lineTo(30, -112); ctx.lineTo(52, -74); ctx.closePath();
    const rg = ctx.createLinearGradient(0, -112, 0, -74); rg.addColorStop(0, '#e06a4d'); rg.addColorStop(1, '#b84838');
    ctx.fillStyle = rg; ctx.fill(); outline(ctx, '#8e342b', 3); ctx.stroke();
    A.fillRR(ctx, -50, -78, 100, 8, 4, '#8e342b');
    // beam + pulley
    A.fillRR(ctx, -40, -66, 80, 7, 3, '#8b5a36');
    A.fillCirc(ctx, 0, -58, 9, '#6e4a2d'); A.fillCirc(ctx, 0, -58, 5, '#e9bd72'); A.fillCirc(ctx, 0, -58, 2, '#6e4a2d');
    // crank
    ctx.save(); ctx.translate(38, -50); ctx.rotate(Math.sin(time * 1.6) * 0.35);
    A.line(ctx, 0, 0, 14, 0, '#7a512e', 4); A.fillCirc(ctx, 15, 0, 4.5, '#c58a4e');
    ctx.restore();
    // rope + bucket
    const bob = Math.sin(time * 2) * 3;
    A.line(ctx, 0, -50, 0, -16 + bob, '#e6cf9a', 2.4);
    ctx.save(); ctx.translate(0, -7 + bob);
    ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.lineTo(10, 20); ctx.lineTo(-10, 20); ctx.closePath();
    ctx.fillStyle = '#c88a4e'; ctx.fill(); outline(ctx, '#89562d', 2.2); ctx.stroke();
    A.line(ctx, -11, 6, 11, 6, '#8b5a36', 2); A.line(ctx, -10, 14, 10, 14, '#8b5a36', 2);
    ctx.beginPath(); ctx.arc(0, 0, 12, Math.PI, 0); ctx.strokeStyle = '#89562d'; ctx.lineWidth = 2.2; ctx.stroke();
    A.fillEll(ctx, 0, 0.5, 10, 3, '#8edcf2');
    ctx.restore();
    // stone cylinder
    const wg = ctx.createLinearGradient(0, -8, 0, 34); wg.addColorStop(0, '#d5cdbf'); wg.addColorStop(1, '#9f9688');
    A.rr(ctx, -43, -8, 86, 40, 10); ctx.fillStyle = wg; ctx.fill(); outline(ctx, '#7d7466', 2.6); ctx.stroke();
    // stone blocks
    ctx.strokeStyle = 'rgba(100,92,80,.45)'; ctx.lineWidth = 2;
    [[-42, 7, -10, 7, 2], [-10, 7, -10, 21, 4], [4, 7, 4, 21, 3], [22, 7, 22, 21, 4], [-30, 27, 14, 27, 0], [22, 27, 42, 27, 0]].forEach((l) => { ctx.beginPath(); ctx.moveTo(l[0], l[1]); ctx.lineTo(l[2], l[3]); ctx.stroke(); });
    // rim
    A.fillEll(ctx, 0, -8, 44, 17, '#e3dbcd'); outline(ctx, '#8d8474', 2.6); ctx.stroke();
    A.fillEll(ctx, 0, -8, 33, 12, '#6d5a4a');
    const water = ctx.createRadialGradient(-8, -11, 2, 0, -8, 34);
    water.addColorStop(0, '#c8f3ff'); water.addColorStop(0.5, '#78d0ea'); water.addColorStop(1, '#3c9dca');
    A.fillEll(ctx, 0, -7, 29, 9.5, water);
    ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2;
    const rip = (time * 0.6) % 1;
    ctx.globalAlpha = 1 - rip;
    ctx.beginPath(); ctx.ellipse(-5, -8, 6 + rip * 16, 2 + rip * 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /* ───────────────────────── CAGE PEN ───────────────────────── */
  function drawCagePen(ctx, state, time) {
    const x = Ly.CAGE.x, y = Ly.CAGE.y, w = Ly.CAGE.w, h = Ly.CAGE.h;
    const capacity = C.cageCapacity(state.farm.upgrades.cages);
    const bears = state.farm.cageBears || [];
    ctx.save();
    A.fillRR(ctx, x + 3, y + 6, w, h, 14, 'rgba(55,35,20,.22)');
    // straw floor
    A.fillRR(ctx, x, y + 14, w, h - 14, 13, '#d39c56');
    A.fillRR(ctx, x + 5, y + 19, w - 10, h - 24, 10, '#f0cf84');
    ctx.strokeStyle = 'rgba(190,140,60,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 18; i++) {
      const sx = x + 14 + U.hash(i * 3.1) * (w - 28), sy = y + 32 + U.hash(i * 5.3) * (h - 46);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 9, sy - 4); ctx.stroke();
    }
    // back wooden wall
    A.fillRR(ctx, x, y + 6, w, 22, 8, '#b77d45');
    A.fillRR(ctx, x + 4, y + 8, w - 8, 8, 5, '#dfa868');
    // captured bears behind the bars
    const n = Math.min(bears.length, 6);
    if (n > 0) {
      const slot = Math.min(56, (w - 34) / Math.max(1, n));
      const sc = Math.min(0.58, slot / 76);
      for (let i = 0; i < n; i++) {
        const bx = x + w / 2 + (i - (n - 1) / 2) * slot;
        A.drawBear(ctx, { x: bx, y: y + h - 2, dir: i % 2 ? -1 : 1, variant: bears[i].variant || 0, phase: time * 0.7 + i * 1.3 }, time, { scale: sc, moving: false });
      }
    } else {
      // empty cage hint: hay bed and a little sign
      A.fillEll(ctx, x + w / 2, y + h - 26, 34, 11, '#e7bd68');
      A.fillEll(ctx, x + w / 2 - 8, y + h - 30, 22, 8, '#f6d88f');
      A.emoji(ctx, '🐻', x + w / 2 + 40, y + h - 42, 24);
    }
    // roof beam
    A.fillRR(ctx, x - 4, y + 2, w + 8, 15, 7, '#9a663c');
    A.fillRR(ctx, x - 2, y + 2, w + 4, 7, 4, '#cf9558');
    // front bars
    ctx.lineCap = 'round';
    const barTop = y + 24, barBot = y + h - 8;
    for (let i = 1; i <= 8; i++) {
      const bx = x + (w / 9) * i;
      A.line(ctx, bx + 2, barTop, bx + 2, barBot, 'rgba(90,55,25,.25)', 7);
      A.line(ctx, bx, barTop, bx, barBot, '#c58c50', 6.5);
      A.line(ctx, bx - 1.5, barTop + 2, bx - 1.5, barBot - 2, '#e5b273', 2);
    }
    A.fillRR(ctx, x + 2, barTop - 3, w - 4, 10, 5, '#b77d45');
    A.fillRR(ctx, x + 2, barTop - 3, w - 4, 4, 2, '#e2aa6b');
    A.fillRR(ctx, x + 2, barBot - 4, w - 4, 9, 4, '#a56c3c');
    // capacity plate
    A.fillRR(ctx, x + w / 2 - 45, y - 6, 90, 27, 11, '#fff7e2');
    A.strokeRR(ctx, x + w / 2 - 45, y - 6, 90, 27, 11, '#79502d', 2.5);
    A.emoji(ctx, '🐻', x + w / 2 - 26, y + 8, 19);
    A.text(ctx, `${bears.length}/${capacity}`, x + w / 2 + 14, y + 9, { size: 16, color: '#5a3a20' });
    ctx.restore();
  }

  /* ───────────────────────── FACTORY BUILDINGS ───────────────────────── */
  function stoneBase(ctx, w, color1, color2) {
    A.fillRR(ctx, -w / 2 - 6, -12, w + 12, 16, 6, color2 || '#b8ab97');
    for (let i = 0; i < 5; i++) A.fillRR(ctx, -w / 2 + i * (w / 5) + 2, -9, w / 5 - 6, 8, 3, i % 2 ? color1 || '#d8ccb8' : '#c6b9a4');
  }
  function windowPane(ctx, x, y, w, h, glow, frame) {
    A.fillRR(ctx, x - 4, y - 4, w + 8, h + 8, 5, frame || '#fff4dc');
    A.fillRR(ctx, x, y, w, h, 3, glow ? '#ffe58a' : '#9bd8ee');
    A.fillRR(ctx, x, y, w, h * 0.45, 3, glow ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.4)');
    ctx.strokeStyle = frame || '#fff4dc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  }
  function smoke(ctx, x, y, time, on) {
    if (!on) return;
    for (let i = 0; i < 3; i++) {
      const p = ((time * 0.55 + i / 3) % 1);
      ctx.globalAlpha = (1 - p) * 0.8;
      A.fillCirc(ctx, x + Math.sin(p * 5 + i) * 7 + p * 6, y - p * 34, 5 + p * 9, '#f8f4ec');
    }
    ctx.globalAlpha = 1;
  }
  function badge(ctx, icon, x, y, r) {
    A.fillCirc(ctx, x, y + 2, r, 'rgba(60,35,20,.25)');
    A.fillCirc(ctx, x, y, r, '#fff7e2'); outline(ctx, '#8b5a34', 2.6);
    A.circ(ctx, x, y, r); ctx.stroke();
    A.emoji(ctx, icon, x, y + 1, r * 1.25);
  }
  function door(ctx, x, y, w, h, color, frame) {
    A.fillRR(ctx, x - 4, y - 4, w + 8, h + 4, 6, frame || '#fff4dc');
    ctx.beginPath();
    ctx.moveTo(x, y + h); ctx.lineTo(x, y + 10); ctx.quadraticCurveTo(x + w / 2, y - 8, x + w, y + 10); ctx.lineTo(x + w, y + h); ctx.closePath();
    ctx.fillStyle = color; ctx.fill(); outline(ctx, 'rgba(80,45,25,.4)', 2); ctx.stroke();
    A.fillCirc(ctx, x + w - 6, y + h * 0.6, 2.2, '#ffe08a');
  }
  function levelPlate(ctx, level) {
    A.fillRR(ctx, -23, -19, 46, 17, 8.5, 'rgba(58,40,24,.86)');
    A.text(ctx, `Lv ${level}`, 0, -10, { size: 11.5, color: '#ffe9b0' });
  }
  function flowerPot(ctx, x, y, c) {
    A.fillRR(ctx, x - 7, y, 14, 10, 3, '#c7784a');
    A.fillCirc(ctx, x - 4, y - 3, 4, '#62b65d'); A.fillCirc(ctx, x + 4, y - 4, 4, '#75c66a');
    A.fillCirc(ctx, x, y - 8, 4, c || '#ffd95e'); A.fillCirc(ctx, x, y - 8, 1.6, '#f08c3a');
  }

  function drawMill(ctx, b, working, time) {
    // tower
    const wg = ctx.createLinearGradient(0, -118, 0, 0); wg.addColorStop(0, '#fff6e4'); wg.addColorStop(1, '#e5d2b1');
    ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(-42, -112); ctx.lineTo(42, -112); ctx.lineTo(50, 0); ctx.closePath();
    ctx.fillStyle = wg; ctx.fill(); outline(ctx, '#b89c76', 2.6); ctx.stroke();
    // timber beams
    ctx.strokeStyle = '#b1855a'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-44, -82); ctx.lineTo(44, -82); ctx.moveTo(-47, -42); ctx.lineTo(47, -42); ctx.moveTo(-30, -110); ctx.lineTo(-34, -2); ctx.moveTo(28, -110); ctx.lineTo(32, -2); ctx.stroke();
    // stone texture
    ctx.fillStyle = 'rgba(180,155,120,.35)';
    [[-24, -64, 10, 6], [16, -100, 9, 5], [20, -22, 12, 6], [-28, -26, 8, 5]].forEach((p) => A.fillRR(ctx, p[0], p[1], p[2], p[3], 2, 'rgba(170,145,110,.35)'));
    stoneBase(ctx, 100);
    // door
    door(ctx, -22, -46, 44, 46, '#8f5a36');
    ctx.strokeStyle = '#734628'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -14); ctx.lineTo(-12, -38); ctx.moveTo(12, -14); ctx.lineTo(12, -38); ctx.stroke();
    A.fillRR(ctx, -22, -28, 44, 4, 2, '#6d4329');
    // window
    windowPane(ctx, 20, -104, 14, 14, working, '#fff4dc');
    // cap
    ctx.beginPath(); ctx.moveTo(-52, -110); ctx.quadraticCurveTo(-40, -142, 0, -148); ctx.quadraticCurveTo(40, -142, 52, -110); ctx.closePath();
    const rg = ctx.createLinearGradient(0, -148, 0, -110); rg.addColorStop(0, '#a8653e'); rg.addColorStop(1, '#7e472a');
    ctx.fillStyle = rg; ctx.fill(); outline(ctx, '#5e3420', 2.6); ctx.stroke();
    // sacks
    [[-64, -6, 0], [-76, -16, 1]].forEach((s) => {
      A.fillEll(ctx, s[0], s[1] - 10, 13, 15, '#f4e7cb'); outline(ctx, '#c7b089', 2); A.ell(ctx, s[0], s[1] - 10, 13, 15); ctx.stroke();
      A.fillEll(ctx, s[0], s[1] - 24, 6, 4, '#d9c39b');
      A.emoji(ctx, '🌾', s[0], s[1] - 9, 14);
    });
    // blades
    ctx.save();
    ctx.translate(0, -130);
    ctx.rotate(working ? time * 2.3 : time * 0.2 + Math.sin(time * 0.8) * 0.1);
    for (let i = 0; i < 4; i++) {
      ctx.save(); ctx.rotate(i * Math.PI / 2);
      A.fillRR(ctx, 8, -7, 68, 14, 6, '#f7e5c2'); outline(ctx, '#8a5a35', 2.4); A.rr(ctx, 8, -7, 68, 14, 6); ctx.stroke();
      ctx.strokeStyle = '#b88d5b'; ctx.lineWidth = 2;
      for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(18 + k * 13, -6); ctx.lineTo(18 + k * 13, 6); ctx.stroke(); }
      A.line(ctx, 12, 0, 72, 0, '#c49c6e', 1.5);
      ctx.restore();
    }
    A.fillCirc(ctx, 0, 0, 10, '#8b5a34'); A.fillCirc(ctx, 0, 0, 5, '#ffd15c');
    ctx.restore();
    levelPlate(ctx, b.level);
  }

  function drawBakery(ctx, b, working, time) {
    stoneBase(ctx, 138);
    // chimney
    A.fillRR(ctx, 34, -148, 18, 44, 4, '#b75a45'); A.fillRR(ctx, 30, -152, 26, 9, 3, '#8e3f31');
    smoke(ctx, 43, -152, time, working);
    // walls
    const wg = ctx.createLinearGradient(0, -108, 0, 0); wg.addColorStop(0, '#ffe2d3'); wg.addColorStop(1, '#f7c5b3');
    A.fillRR(ctx, -68, -108, 136, 108, 5, wg); outline(ctx, '#d69b85', 2.6); A.rr(ctx, -68, -108, 136, 108, 5); ctx.stroke();
    // roof
    ctx.beginPath(); ctx.moveTo(-82, -102); ctx.lineTo(0, -152); ctx.lineTo(82, -102); ctx.lineTo(76, -92); ctx.lineTo(0, -134); ctx.lineTo(-76, -92); ctx.closePath();
    const rg = ctx.createLinearGradient(0, -152, 0, -92); rg.addColorStop(0, '#e86a56'); rg.addColorStop(1, '#c2483d');
    ctx.fillStyle = rg; ctx.fill(); outline(ctx, '#92362f', 2.6); ctx.stroke();
    // roof tiles
    ctx.strokeStyle = 'rgba(120,35,30,.3)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-58 + i * 10, -108 - i * 10); ctx.lineTo(58 - i * 10, -108 - i * 10); ctx.stroke(); }
    // awning
    for (let i = 0; i < 8; i++) {
      A.fillRR(ctx, -60 + i * 15, -82, 15, 15, i === 0 || i === 7 ? 5 : 0, i % 2 ? '#fff4e2' : '#e9564a');
    }
    A.fillRR(ctx, -62, -84, 124, 5, 2, '#fff4e2');
    // door
    door(ctx, -52, -58, 38, 58, '#b7624e');
    // display window
    A.fillRR(ctx, 0, -74, 58, 42, 7, '#fff4dc'); outline(ctx, '#b77a5e', 3); A.rr(ctx, 0, -74, 58, 42, 7); ctx.stroke();
    const wgl = ctx.createLinearGradient(0, -70, 0, -36); wgl.addColorStop(0, working ? '#ffe88a' : '#c7ecf7'); wgl.addColorStop(1, working ? '#ffd15e' : '#9fd8ea');
    A.fillRR(ctx, 4, -70, 50, 34, 4, wgl);
    A.emoji(ctx, '🥖', 18, -52, 24); A.emoji(ctx, '🥐', 38, -53, 21);
    A.fillRR(ctx, 0, -30, 58, 9, 4, '#b7624e');
    [[8, '#ff8fa3'], [20, '#ffd95e'], [32, '#c7a6ff'], [44, '#ff9c5a']].forEach((f) => A.fillCirc(ctx, f[0], -27, 5, f[1]));
    // badge
    badge(ctx, '🥐', 0, -112, 16);
    flowerPot(ctx, 58, -4, '#ffd95e');
    levelPlate(ctx, b.level);
  }

  function drawCheese(ctx, b, working, time) {
    stoneBase(ctx, 136);
    // walls
    const wg = ctx.createLinearGradient(0, -104, 0, 0); wg.addColorStop(0, '#fff1ae'); wg.addColorStop(1, '#f5d46f');
    A.fillRR(ctx, -66, -104, 132, 104, 6, wg); outline(ctx, '#c9a043', 2.6); A.rr(ctx, -66, -104, 132, 104, 6); ctx.stroke();
    // roof
    ctx.beginPath(); ctx.moveTo(-80, -98); ctx.lineTo(-42, -138); ctx.lineTo(42, -138); ctx.lineTo(80, -98); ctx.closePath();
    const rg = ctx.createLinearGradient(0, -138, 0, -98); rg.addColorStop(0, '#f2924b'); rg.addColorStop(1, '#d76a2e');
    ctx.fillStyle = rg; ctx.fill(); outline(ctx, '#9c471f', 2.6); ctx.stroke();
    A.fillRR(ctx, -82, -102, 164, 9, 4, '#b85c28');
    // cheese-hole decoration on roof
    [[-18, -120, 5], [8, -110, 4], [24, -122, 3.5]].forEach((h) => A.fillCirc(ctx, h[0], h[1], h[2], 'rgba(150,70,25,.35)'));
    // chimney
    A.fillRR(ctx, -46, -150, 18, 34, 4, '#c3813d'); A.fillRR(ctx, -50, -154, 26, 8, 3, '#9a612b');
    smoke(ctx, -37, -154, time, working);
    // big round cheese window
    A.fillCirc(ctx, -8, -60, 25, '#fff4dc'); outline(ctx, '#b77a37', 4); A.circ(ctx, -8, -60, 25); ctx.stroke();
    A.fillCirc(ctx, -8, -60, 19, working ? '#ffe27a' : '#bfe6f2');
    A.emoji(ctx, '🧀', -8, -60, 28);
    // door
    door(ctx, 28, -52, 34, 52, '#b76f36');
    // milk vat at right
    ctx.save(); ctx.translate(72, -4);
    const vg = ctx.createLinearGradient(-18, 0, 18, 0); vg.addColorStop(0, '#b7b1a8'); vg.addColorStop(0.5, '#ece6dc'); vg.addColorStop(1, '#9a9389');
    A.fillRR(ctx, -18, -34, 36, 34, 6, vg); outline(ctx, '#746d63', 2.4); A.rr(ctx, -18, -34, 36, 34, 6); ctx.stroke();
    A.fillEll(ctx, 0, -34, 18, 6, '#f5f2ec'); A.fillEll(ctx, 0, -34, 13, 4, '#fffdf8');
    A.line(ctx, -12, -22, 12, -22, '#80786d', 2.4); A.line(ctx, -13, -10, 13, -10, '#80786d', 2.4);
    if (working) {
      for (let i = 0; i < 2; i++) { const p = (time * 0.8 + i * 0.5) % 1; ctx.globalAlpha = 1 - p; A.fillCirc(ctx, -4 + i * 8, -40 - p * 22, 4 + p * 4, '#ffffff'); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    badge(ctx, '🧀', 0, -110, 15);
    flowerPot(ctx, 54, -4, '#ff8fa3');
    levelPlate(ctx, b.level);
  }

  function drawTextile(ctx, b, working, time) {
    stoneBase(ctx, 138);
    // walls
    const wg = ctx.createLinearGradient(0, -104, 0, 0); wg.addColorStop(0, '#e5d7fa'); wg.addColorStop(1, '#cbb4ee');
    A.fillRR(ctx, -68, -104, 136, 104, 6, wg); outline(ctx, '#9a83c4', 2.6); A.rr(ctx, -68, -104, 136, 104, 6); ctx.stroke();
    // roof
    ctx.beginPath(); ctx.moveTo(-80, -100); ctx.lineTo(-56, -138); ctx.lineTo(56, -138); ctx.lineTo(80, -100); ctx.closePath();
    const rg = ctx.createLinearGradient(0, -138, 0, -100); rg.addColorStop(0, '#4bb7ad'); rg.addColorStop(1, '#2f8e8b');
    ctx.fillStyle = rg; ctx.fill(); outline(ctx, '#1f6664', 2.6); ctx.stroke();
    ctx.strokeStyle = 'rgba(20,80,80,.25)'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-52 + i * 9, -136 + i * 7); ctx.lineTo(52 - i * 9, -136 + i * 7); ctx.stroke(); }
    // chimney
    A.fillRR(ctx, 38, -150, 16, 34, 4, '#8f7bb5'); A.fillRR(ctx, 34, -154, 24, 8, 3, '#6f5b93');
    smoke(ctx, 46, -154, time, working);
    // bunting
    const bcols = ['#ff8fa3', '#ffd45e', '#7fd0c4', '#b59cf0', '#ffa25c'];
    for (let i = 0; i < 9; i++) {
      const bx = -60 + i * 15, by = -82 + Math.sin((i / 8) * Math.PI) * 9;
      ctx.beginPath(); ctx.moveTo(bx - 6, by); ctx.lineTo(bx + 6, by); ctx.lineTo(bx, by + 12); ctx.closePath(); ctx.fillStyle = bcols[i % 5]; ctx.fill();
    }
    // door
    door(ctx, -50, -56, 36, 56, '#7561a1');
    // big loom window
    A.fillRR(ctx, 0, -78, 58, 46, 7, '#fff4dc'); outline(ctx, '#7a659e', 3); A.rr(ctx, 0, -78, 58, 46, 7); ctx.stroke();
    A.fillRR(ctx, 4, -74, 50, 38, 4, working ? '#ffe9ac' : '#c8e9f25e');
    A.fillRR(ctx, 4, -74, 50, 38, 4, working ? '#ffe9ac' : '#c8e9f2');
    // spinning wheel
    ctx.save(); ctx.translate(29, -55); ctx.rotate(working ? time * 2.6 : time * 0.2);
    ctx.strokeStyle = '#8b5a34'; ctx.lineWidth = 3.5; A.circ(ctx, 0, 0, 14); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4; A.line(ctx, -Math.cos(a) * 13, -Math.sin(a) * 13, Math.cos(a) * 13, Math.sin(a) * 13, '#a8703f', 2.4); }
    A.fillCirc(ctx, 0, 0, 4, '#e0564d');
    ctx.restore();
    A.fillRR(ctx, 0, -32, 58, 8, 4, '#7561a1');
    // badge
    badge(ctx, '🧵', 0, -108, 15);
    // fabric rolls by door
    [[62, -18, '#ff9fb2'], [62, -32, '#7fd0c4']].forEach((r) => {
      A.fillRR(ctx, r[0] - 8, r[1] - 7, 26, 14, 7, r[2]); outline(ctx, 'rgba(80,50,80,.35)', 2); A.rr(ctx, r[0] - 8, r[1] - 7, 26, 14, 7); ctx.stroke();
      A.fillCirc(ctx, r[0] - 7, r[1], 5.5, '#fff4dc'); A.fillCirc(ctx, r[0] - 7, r[1], 2.4, r[2]);
    });
    levelPlate(ctx, b.level);
  }

  function drawPackaging(ctx, b, working, time) {
    stoneBase(ctx, 140);
    // saw-tooth factory roof
    ctx.beginPath(); ctx.moveTo(-74, -100); ctx.lineTo(-74, -134); ctx.lineTo(-42, -108); ctx.lineTo(-42, -134); ctx.lineTo(-10, -108); ctx.lineTo(-10, -134); ctx.lineTo(22, -108); ctx.lineTo(22, -134); ctx.lineTo(54, -108); ctx.lineTo(54, -134); ctx.lineTo(76, -104); ctx.lineTo(76, -94); ctx.lineTo(-74, -94); ctx.closePath();
    const rg = ctx.createLinearGradient(0, -134, 0, -94); rg.addColorStop(0, '#f07f66'); rg.addColorStop(1, '#cc5a49');
    ctx.fillStyle = rg; ctx.fill(); outline(ctx, '#963c30', 2.6); ctx.stroke();
    // walls
    const wg = ctx.createLinearGradient(0, -98, 0, 0); wg.addColorStop(0, '#c6e3ff'); wg.addColorStop(1, '#9cc6f0');
    A.fillRR(ctx, -70, -98, 140, 98, 5, wg); outline(ctx, '#6b98c4', 2.6); A.rr(ctx, -70, -98, 140, 98, 5); ctx.stroke();
    // chimney
    A.fillRR(ctx, 40, -176, 20, 58, 4, '#8792a0'); A.fillRR(ctx, 36, -182, 28, 9, 3, '#65707e'); A.fillRR(ctx, 39, -138, 22, 6, 2, '#e67861');
    smoke(ctx, 50, -182, time, working);
    // windows row
    windowPane(ctx, -52, -84, 22, 20, working, '#fff4dc');
    windowPane(ctx, -20, -84, 22, 20, working, '#fff4dc');
    // door
    door(ctx, -62, -46, 34, 46, '#4d79a8');
    // conveyor + boxes
    A.fillRR(ctx, -18, -38, 88, 10, 5, '#5f6b7a'); A.fillRR(ctx, -10, -30, 8, 30, 3, '#4a5563'); A.fillRR(ctx, 56, -30, 8, 30, 3, '#4a5563');
    A.fillCirc(ctx, -6, -28, 6, '#3d4652'); A.fillCirc(ctx, 60, -28, 6, '#3d4652'); A.fillCirc(ctx, -6, -28, 2.5, '#b9c3cf'); A.fillCirc(ctx, 60, -28, 2.5, '#b9c3cf');
    for (let i = 0; i < 3; i++) {
      const off = working ? ((time * 22 + i * 29) % 80) : i * 29;
      const bx = -16 + off, by = -54 - 3;
      A.fillRR(ctx, bx, by, 20, 18, 4, i % 2 ? '#ffd45e' : '#ff9fb2'); outline(ctx, 'rgba(70,40,25,.4)', 1.8); A.rr(ctx, bx, by, 20, 18, 4); ctx.stroke();
      A.line(ctx, bx + 10, by + 1, bx + 10, by + 17, '#fff4dc', 2.6); A.line(ctx, bx + 1, by + 8, bx + 19, by + 8, '#fff4dc', 2.6);
    }
    // sign badge
    badge(ctx, '🎁', 16, -108, 16);
    flowerPot(ctx, 64, -2, '#ff9fb2');
    levelPlate(ctx, b.level);
  }

  const FACTORY_DRAW = { mill: drawMill, bakery: drawBakery, cheese: drawCheese, textile: drawTextile, packaging: drawPackaging };

  /** Draws either the built factory or the "for sale / locked" construction board. */
  function drawFactorySlot(ctx, slot, building, time, state) {
    const def = C.BUILDINGS[slot.key];
    if (!building) {
      const unlocked = state.currentLevel >= def.unlockLevel;
      // dashed construction outline
      ctx.save();
      ctx.setLineDash([9, 8]);
      ctx.strokeStyle = unlocked ? 'rgba(255,250,225,.8)' : 'rgba(255,250,225,.42)';
      ctx.lineWidth = 3;
      A.rr(ctx, slot.cx - 78, slot.baseY - 102, 156, 92, 16); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      // sign board
      const bx = slot.cx - 56, by = slot.baseY - 108, bw = 112, bh = 76;
      A.fillRR(ctx, bx + 3, by + 5, bw, bh, 12, 'rgba(50,35,20,.22)');
      A.fillRR(ctx, bx, by, bw, bh, 12, unlocked ? '#fff6df' : '#e7decb');
      outline(ctx, unlocked ? '#a97443' : '#8f8474', 3); A.rr(ctx, bx, by, bw, bh, 12); ctx.stroke();
      // posts
      A.fillRR(ctx, slot.cx - 38, by + bh - 4, 8, 24, 3, '#9c6b3f'); A.fillRR(ctx, slot.cx + 30, by + bh - 4, 8, 24, 3, '#9c6b3f');
      if (unlocked) {
        A.emoji(ctx, def.icon === '🌬️' ? '🏭' : def.icon, slot.cx, by + 26, 30);
        A.fillRR(ctx, bx + 12, by + 46, 62, 21, 10, '#ffe08a');
        A.emoji(ctx, '🪙', bx + 25, by + 57, 14);
        A.text(ctx, U.fmt(def.price), bx + 53, by + 58, { size: 13, color: '#6a441f', align: 'center' });
        A.fillRR(ctx, bx + 79, by + 46, 22, 22, 11, '#6cc35f');
        A.text(ctx, '+', slot.cx + 34, by + 57, { size: 20, color: '#fff', weight: 700 });
      } else {
        A.emoji(ctx, '🔒', slot.cx, by + 27, 26);
        A.text(ctx, t('Unlocks at Level {n}', { n: def.unlockLevel }), slot.cx, by + 58, { size: 12.5, color: '#6c6257' });
      }
      A.text(ctx, HF.Catalog.loc(def, 'name'), slot.cx, slot.baseY - 14, { size: 12.5, color: 'rgba(255,252,235,.92)', stroke: 'rgba(70,50,25,.75)', strokeWidth: 4 });
      return;
    }
    const working = building.jobs && building.jobs.length > 0;
    ctx.save();
    ctx.translate(slot.cx, slot.baseY);
    A.shadow(ctx, 2, 4, 80, 19, 0.22);
    const fn = FACTORY_DRAW[slot.key];
    if (fn) fn(ctx, building, working, time + (building.anim || 0));
    ctx.restore();
  }

  /** Floating progress / collect bubble for factories. */
  function drawFactoryBubble(ctx, slot, building, time) {
    if (!building) return;
    const x = slot.cx + 60, y = slot.baseY - 122;
    if (building.output && building.output.length > 0) {
      const p = building.output[0];
      const pulse = 1 + Math.sin(time * 5 + slot.cx) * 0.06;
      ctx.save(); ctx.translate(x, y); ctx.scale(pulse, pulse);
      ctx.shadowColor = 'rgba(40,60,20,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
      A.fillRR(ctx, -32, -30, 64, 40, 13, '#fffbe8');
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#48a84f'; ctx.lineWidth = 3.5; A.rr(ctx, -32, -30, 64, 40, 13); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 8); ctx.lineTo(0, 17); ctx.lineTo(7, 8); ctx.closePath(); ctx.fillStyle = '#fffbe8'; ctx.fill();
      ctx.strokeStyle = '#48a84f'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-7, 10); ctx.lineTo(0, 17); ctx.lineTo(7, 10); ctx.stroke();
      A.productOrb(ctx, p, -12, -10, 14, { noShadow: true });
      A.text(ctx, `×${building.output.length}`, 14, -10, { size: 15, color: '#337a3a' });
      ctx.restore();
    } else if (building.jobs && building.jobs.length > 0) {
      const job = building.jobs[0];
      const prog = job.total > 0 ? 1 - job.remaining / job.total : 0;
      ctx.save();
      A.bubble(ctx, x, y, 62, 40, { radius: 12, border: '#8b6a45' });
      A.productOrb(ctx, job.output, -15, y - 20, 12.5, { noShadow: true });
      A.fillRR(ctx, 3, y - 27, 24, 7, 3.5, 'rgba(110,80,45,.3)');
      A.fillRR(ctx, 3, y - 27, Math.max(3, 24 * prog), 7, 3.5, '#f0a73a');
      A.text(ctx, `${Math.ceil(job.remaining)}s`, 15, y - 10, { size: 11.5, color: '#6b4b2d' });
      ctx.restore();
    }
  }

  /* ───────────────────────── TRUCK ───────────────────────── */
  function drawTruck(ctx, x, y, time, truck, opts) {
    opts = opts || {};
    const moving = !!opts.moving;
    const bob = moving ? Math.abs(Math.sin(time * 9)) * 1.8 : Math.sin(time * 3) * 0.6;
    const cargo = truck && truck.cargo ? truck.cargo : [];
    const capacity = opts.capacity || 6;
    ctx.save();
    ctx.translate(x, y - bob);
    if (opts.dir === -1) ctx.scale(-1, 1);
    A.shadow(ctx, 0, 3 + (moving ? 0 : 0), 102, 22, 0.25);
    // exhaust puffs while moving / idle
    if (opts.puff !== false) {
      for (let i = 0; i < 2; i++) {
        const p = ((time * (moving ? 1.5 : 0.45) + i * 0.5) % 1);
        ctx.globalAlpha = (1 - p) * 0.55;
        A.fillCirc(ctx, -104 - p * 18, -16 - p * 16, 4 + p * 7, '#f6f2e8');
      }
      ctx.globalAlpha = 1;
    }
    // cargo box
    A.fillRR(ctx, -102, -86, 124, 64, 11, '#f2c665'); outline(ctx, '#a66c2c', 3); A.rr(ctx, -102, -86, 124, 64, 11); ctx.stroke();
    A.fillRR(ctx, -98, -83, 116, 25, 8, '#ffdc82');
    // teal panel
    A.fillRR(ctx, -82, -63, 60, 33, 8, '#62c2b4'); outline(ctx, '#3d958a', 2.4); A.rr(ctx, -82, -63, 60, 33, 8); ctx.stroke();
    A.emoji(ctx, '🌻', -62, -46, 20); A.text(ctx, 'FARM', -33, -53, { size: 12, color: '#fff9e8' }); A.text(ctx, 'FRESH', -33, -40, { size: 11, color: '#fff1c2' });
    // cargo sticker
    A.fillRR(ctx, -16, -64, 29, 36, 7, '#fff8e6'); outline(ctx, '#b88a4b', 2); A.rr(ctx, -16, -64, 29, 36, 7); ctx.stroke();
    if (cargo.length > 0) {
      const p = C.PRODUCTS[cargo[0]];
      A.emoji(ctx, p ? p.icon : '📦', -1.5, -52, 20);
      A.text(ctx, `×${cargo.length}`, -1.5, -36, { size: 11.5, color: '#7c5226' });
    } else {
      A.emoji(ctx, '📦', -1.5, -48, 20);
      A.text(ctx, `0/${capacity}`, -1.5, -34, { size: 10.5, color: '#8b6a45' });
    }
    // chassis bar
    A.fillRR(ctx, -106, -24, 184, 12, 5, '#5e5145');
    // cab
    const cg = ctx.createLinearGradient(0, -70, 0, -14); cg.addColorStop(0, '#f26b5c'); cg.addColorStop(1, '#d8463e');
    ctx.beginPath();
    ctx.moveTo(22, -20); ctx.lineTo(22, -70); ctx.quadraticCurveTo(24, -80, 36, -80); ctx.lineTo(54, -80); ctx.quadraticCurveTo(66, -79, 72, -64); ctx.lineTo(82, -44); ctx.lineTo(84, -20); ctx.closePath();
    ctx.fillStyle = cg; ctx.fill(); outline(ctx, '#96302a', 3); ctx.stroke();
    // windows
    A.fillRR(ctx, 32, -72, 21, 22, 5, '#b8e8f5'); outline(ctx, '#99332c', 2.4); A.rr(ctx, 32, -72, 21, 22, 5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(35, -68); ctx.lineTo(43, -68); ctx.lineTo(37, -56); ctx.lineTo(35, -56); ctx.closePath(); ctx.fill();
    A.fillRR(ctx, 58, -72, 13, 22, 4, '#b8e8f5'); outline(ctx, '#99332c', 2.4); A.rr(ctx, 58, -72, 13, 22, 4); ctx.stroke();
    // door line & handle
    A.line(ctx, 55, -46, 55, -24, '#a6322c', 2.2); A.fillRR(ctx, 46, -42, 8, 3.5, 1.5, '#ffe1a8');
    // headlight & grille & bumper
    A.fillCirc(ctx, 79, -32, 5.5, '#fff2a8'); outline(ctx, '#b34c2e', 2); A.circ(ctx, 79, -32, 5.5); ctx.stroke();
    A.fillRR(ctx, 70, -28, 16, 3, 1.5, '#b34c2e'); A.fillRR(ctx, 72, -23, 16, 3, 1.5, '#b34c2e');
    A.fillRR(ctx, 56, -22, 32, 9, 4, '#d6d2cb'); outline(ctx, '#7f7a72', 2); A.rr(ctx, 56, -22, 32, 9, 4); ctx.stroke();
    // wheels
    [[-56, -7, 19], [52, -7, 19]].forEach((w) => {
      A.fillCirc(ctx, w[0], w[1], w[2] + 4, '#3e3732');
      A.fillCirc(ctx, w[0], w[1], w[2] - 2, '#2c2724');
      A.fillCirc(ctx, w[0], w[1], w[2] - 9, '#b9b4aa');
      A.fillCirc(ctx, w[0], w[1], 4, '#6a6259');
      if (moving) {
        ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(time * 8);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; A.line(ctx, 0, 0, Math.cos(a) * 9, Math.sin(a) * 9, '#7f786e', 2.4); }
        ctx.restore();
      }
    });
    // little flag
    A.line(ctx, 78, -80, 78, -100, '#6b5f54', 2.4);
    ctx.beginPath(); ctx.moveTo(78, -100); ctx.lineTo(98, -95); ctx.lineTo(78, -88); ctx.closePath(); ctx.fillStyle = '#ffd45e'; ctx.fill(); outline(ctx, '#b7862a', 1.6); ctx.stroke();
    ctx.restore();
  }

  /** Status bubble above the truck pad. */
  function drawTruckBubble(ctx, x, y, textStr, icon, tone) {
    const w = Math.max(74, 26 + textStr.length * 7.6 + (icon ? 20 : 0));
    ctx.save();
    ctx.shadowColor = 'rgba(40,55,20,.22)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    A.fillRR(ctx, x - w / 2, y - 17, w, 34, 15, tone === 'warn' ? '#fff1d6' : '#fffbea');
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = tone === 'warn' ? '#e09a36' : '#7a9a4e'; ctx.lineWidth = 3; A.rr(ctx, x - w / 2, y - 17, w, 34, 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 7, y + 16); ctx.lineTo(x, y + 26); ctx.lineTo(x + 7, y + 16); ctx.closePath(); ctx.fillStyle = tone === 'warn' ? '#fff1d6' : '#fffbea'; ctx.fill();
    ctx.strokeStyle = tone === 'warn' ? '#e09a36' : '#7a9a4e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 7, y + 17); ctx.lineTo(x, y + 26); ctx.lineTo(x + 7, y + 17); ctx.stroke();
    let tx = x;
    if (icon) { A.emoji(ctx, icon, x - w / 2 + 20, y + 1, 19); tx = x + 10; }
    A.text(ctx, textStr, tx, y + 1, { size: 14.5, color: '#5a3e22' });
    ctx.restore();
  }

  A.drawWell = drawWell;
  A.drawCagePen = drawCagePen;
  A.drawFactorySlot = drawFactorySlot;
  A.drawFactoryBubble = drawFactoryBubble;
  A.drawTruck = drawTruck;
  A.drawTruckBubble = drawTruckBubble;
})();
