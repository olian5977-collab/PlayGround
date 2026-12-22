/* Happy Farm: Ultimate Farmer — original cartoon animals, bears and crops (pure canvas) */
(function () {
  'use strict';
  const HF = (window.HF = window.HF || {});
  const A = HF.Art;
  const U = HF.Utils;
  const C = HF.Catalog;
  const Ly = HF.Layout;
  const TAU = Math.PI * 2;

  function eye(ctx, x, y, r, lookX, lookY) {
    A.fillCirc(ctx, x, y, r, '#2e221a');
    A.fillCirc(ctx, x + (lookX === undefined ? r * 0.3 : lookX), y - r * 0.35, r * 0.34, '#ffffff');
  }

  /* ───────────────────────── CHICKEN ───────────────────────── */
  function drawChicken(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const bob = Math.abs(Math.sin(phase * 6)) * (moving ? 2.2 : 0.4) + Math.sin(phase * 2) * 0.6;
    const swing = moving ? Math.sin(phase * 7) * 4 : 0;
    const flap = moving ? Math.sin(phase * 7) * 0.25 : 0.05;
    const by = -27 - bob;
    // legs
    A.line(ctx, -5, -13 - bob, -5 + swing, -1, '#f0a02e', 3.2);
    A.line(ctx, 7, -13 - bob, 7 - swing, -1, '#f0a02e', 3.2);
    A.line(ctx, -5 + swing, -1, -1 + swing, -1, '#e08a1e', 2.6);
    A.line(ctx, -5 + swing, -1, -8 + swing, -1, '#e08a1e', 2.4);
    A.line(ctx, 7 - swing, -1, 11 - swing, -1, '#e08a1e', 2.6);
    // tail feathers
    A.fillEll(ctx, -21, by - 8, 12, 7, '#f7edd8', -0.65);
    A.fillEll(ctx, -24, by - 1, 11, 6, '#fff8e8', 0.2);
    A.fillEll(ctx, -20, by - 13, 9, 5.5, '#f2e3c6', -1.15);
    // body
    const bg = ctx.createLinearGradient(0, by - 18, 0, by + 18);
    bg.addColorStop(0, '#fffdf4'); bg.addColorStop(1, '#f1e2c4');
    A.ell(ctx, 0, by, 24, 19); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#d9c39c'; ctx.lineWidth = 2; ctx.stroke();
    // wing
    ctx.save(); ctx.translate(-4, by - 1); ctx.rotate(flap);
    A.fillEll(ctx, 0, 0, 13, 8.5, '#f4e8d0');
    ctx.strokeStyle = '#d1b98f'; ctx.lineWidth = 1.8; A.ell(ctx, 0, 0, 13, 8.5); ctx.stroke();
    A.line(ctx, 2, 4, 8, 6, '#d1b98f', 1.5);
    ctx.restore();
    // head group
    ctx.save();
    ctx.translate(15, by - 11);
    ctx.rotate(eating ? 0.72 + Math.sin(phase * 9) * 0.12 : Math.sin(phase * 2 + 1) * 0.045);
    // comb
    A.fillCirc(ctx, -4, -21, 5.5, '#f04b43'); A.fillCirc(ctx, 2, -24, 6, '#ff5a4f'); A.fillCirc(ctx, 8, -21, 5.2, '#f04b43');
    // wattle
    A.fillCirc(ctx, 4, 8, 4.2, '#ef4a40');
    // head
    A.fillCirc(ctx, 2, -10, 11.8, '#fffbf0');
    ctx.strokeStyle = '#d9c39c'; ctx.lineWidth = 2; A.circ(ctx, 2, -10, 11.8); ctx.stroke();
    // beak
    ctx.beginPath(); ctx.moveTo(11, -13); ctx.quadraticCurveTo(24, -12, 22, -8); ctx.quadraticCurveTo(17, -6, 10, -8); ctx.closePath();
    ctx.fillStyle = '#ffab2e'; ctx.fill(); ctx.strokeStyle = '#d98617'; ctx.lineWidth = 1.6; ctx.stroke();
    // eye & cheek
    eye(ctx, 7, -14, 2.6);
    A.fillCirc(ctx, 2, -6, 3.2, 'rgba(255,140,140,.35)');
    ctx.restore();
  }

  /* ───────────────────────── DUCK ───────────────────────── */
  function drawDuck(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const bob = Math.abs(Math.sin(phase * 6)) * (moving ? 2.6 : 0.4) + Math.sin(phase * 2) * 0.5;
    const swing = moving ? Math.sin(phase * 7) * 4 : 0;
    const by = -25 - bob;
    A.line(ctx, -4, -12 - bob, -4 + swing, -1, '#ef8a28', 3.4);
    A.line(ctx, 7, -12 - bob, 7 - swing, -1, '#ef8a28', 3.4);
    A.line(ctx, -4 + swing, -1, 2 + swing, -1, '#ef8a28', 3);
    A.line(ctx, 7 - swing, -1, 13 - swing, -1, '#ef8a28', 3);
    // tail
    ctx.beginPath(); ctx.moveTo(-18, by - 8); ctx.quadraticCurveTo(-36, by - 18, -31, by - 3); ctx.quadraticCurveTo(-24, by + 3, -16, by + 2); ctx.closePath();
    ctx.fillStyle = '#ffd95e'; ctx.fill();
    // body
    const bg = ctx.createLinearGradient(0, by - 18, 0, by + 18);
    bg.addColorStop(0, '#fff18a'); bg.addColorStop(1, '#f6cf4d');
    A.ell(ctx, 0, by, 25, 18); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#d9ad32'; ctx.lineWidth = 2; ctx.stroke();
    // belly
    A.fillEll(ctx, 3, by + 8, 18, 8, '#fff7bd');
    // wing with teal feathers
    const wf = moving ? Math.sin(phase * 7) * 0.3 : 0.05;
    ctx.save(); ctx.translate(-5, by - 2); ctx.rotate(wf);
    A.fillEll(ctx, 0, 0, 14, 9, '#ffd95e');
    A.fillEll(ctx, -3, 2, 11, 5.5, '#63c7b5');
    ctx.strokeStyle = '#d9ad32'; ctx.lineWidth = 1.8; A.ell(ctx, 0, 0, 14, 9); ctx.stroke();
    ctx.restore();
    // head
    ctx.save();
    ctx.translate(16, by - 12);
    ctx.rotate(eating ? 0.62 + Math.sin(phase * 8) * 0.1 : Math.sin(phase * 2) * 0.04);
    A.fillCirc(ctx, 1, -10, 12, '#ffe36b');
    ctx.strokeStyle = '#d9ad32'; ctx.lineWidth = 2; A.circ(ctx, 1, -10, 12); ctx.stroke();
    // little hair curl
    ctx.strokeStyle = '#ecc043'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-1, -22); ctx.quadraticCurveTo(-2, -30, 4, -27); ctx.stroke();
    // bill
    ctx.beginPath(); ctx.moveTo(9, -13); ctx.quadraticCurveTo(30, -15, 31, -8); ctx.quadraticCurveTo(24, -3, 9, -6); ctx.closePath();
    ctx.fillStyle = '#ff9a2b'; ctx.fill(); ctx.strokeStyle = '#d97a12'; ctx.lineWidth = 1.8; ctx.stroke();
    A.line(ctx, 12, -9, 26, -9, '#d97a12', 1.4);
    eye(ctx, 7, -15, 2.7);
    A.fillCirc(ctx, 2, -5, 3.2, 'rgba(255,140,120,.35)');
    ctx.restore();
  }

  /* ───────────────────────── RABBIT ───────────────────────── */
  function drawRabbit(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const hop = moving ? Math.abs(Math.sin(phase * 5.5)) * 5 : Math.sin(phase * 2) * 0.6;
    const by = -21 - hop;
    // hind leg
    A.fillEll(ctx, -4, by + 12, 17, 9, '#cbb7a4');
    // body
    const bg = ctx.createLinearGradient(0, by - 18, 0, by + 18);
    bg.addColorStop(0, '#e6d5c4'); bg.addColorStop(1, '#c9b29f');
    A.ell(ctx, -1, by, 21, 18); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#b29b86'; ctx.lineWidth = 2; ctx.stroke();
    A.fillEll(ctx, 2, by + 7, 13, 9, '#f3e9dd');
    // tail
    A.fillCirc(ctx, -22, by - 2, 7, '#fffaf2'); A.fillCirc(ctx, -24, by - 5, 3.5, '#ffffff');
    // front paw
    A.fillEll(ctx, 13, by + 12, 6.5, 8, '#d8c5b2');
    // head
    ctx.save();
    ctx.translate(13, by - 13);
    ctx.rotate(eating ? 0.5 + Math.sin(phase * 9) * 0.08 : Math.sin(phase * 2 + 1) * 0.035);
    // ears
    const earSway = moving ? Math.sin(phase * 5.5 - 0.6) * 0.08 : Math.sin(phase * 2) * 0.04;
    [[-6, -18, -0.22 + earSway], [3, -20, -0.02 + earSway]].forEach((e) => {
      ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(e[2]);
      A.fillEll(ctx, 0, -18, 7.5, 22, '#d8c5b2'); ctx.strokeStyle = '#b29b86'; ctx.lineWidth = 2; A.ell(ctx, 0, -18, 7.5, 22); ctx.stroke();
      A.fillEll(ctx, 0, -18, 3.6, 15, '#ffc2cc');
      ctx.restore();
    });
    // head
    A.fillCirc(ctx, 0, 0, 13.5, '#e2d0be'); ctx.strokeStyle = '#b29b86'; ctx.lineWidth = 2; A.circ(ctx, 0, 0, 13.5); ctx.stroke();
    // cheeks
    A.fillEll(ctx, 7, 5, 8, 6, '#f6ede2');
    // nose & mouth
    A.fillEll(ctx, 12, 2, 2.8, 2.2, '#ff8fa3');
    A.line(ctx, 11, 5, 11, 8, '#a78a76', 1.4); A.line(ctx, 8, 8, 11, 8, '#a78a76', 1.4);
    // whiskers
    A.line(ctx, 9, 6, 19, 4, 'rgba(120,95,80,.55)', 1.1); A.line(ctx, 9, 8, 18, 9, 'rgba(120,95,80,.55)', 1.1);
    eye(ctx, 4, -3, 2.8);
    A.fillCirc(ctx, -1, 2, 3.4, 'rgba(255,150,160,.4)');
    ctx.restore();
  }

  /* ───────────────────────── SHEEP ───────────────────────── */
  function drawSheep(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const bob = Math.abs(Math.sin(phase * 5)) * (moving ? 1.8 : 0.3) + Math.sin(phase * 2) * 0.5;
    const swing = moving ? Math.sin(phase * 6.5) * 3.5 : 0;
    const by = -31 - bob;
    // legs
    [[-13, 1], [-4, -1], [8, 1], [16, -1]].forEach((l, i) => {
      const sw = (i % 2 === 0 ? swing : -swing);
      A.fillRR(ctx, l[0] - 3, by + 16, 6.5, 22, 3, '#6b5a52');
      A.fillRR(ctx, l[0] - 4 + sw, -9, 9, 9, 3, '#4d403b');
    });
    // fluffy body
    const wool = '#faf6ea', woolShade = '#e7e0cf';
    const puffs = [[-22, by + 2, 15], [-12, by - 12, 18], [6, by - 17, 19], [21, by - 7, 17], [17, by + 8, 15], [0, by + 9, 18], [-11, by + 11, 15], [-1, by - 3, 22]];
    puffs.forEach((p, i) => {
      A.fillCirc(ctx, p[0], p[1], p[2], i % 3 === 0 ? woolShade : wool);
    });
    puffs.slice(0, 6).forEach((p, i) => A.fillCirc(ctx, p[0] - 2, p[1] - 3, p[2] * 0.72, i % 2 ? '#fffdf6' : wool));
    // curly wool marks
    ctx.strokeStyle = 'rgba(180,170,150,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    [[-8, by - 4, 5], [5, by - 11, 6], [12, by + 2, 5], [-12, by + 8, 4]].forEach((q) => {
      ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0.4, Math.PI * 1.4); ctx.stroke();
    });
    // tail
    A.fillCirc(ctx, -32, by - 2, 8, '#f7f3e7');
    // head
    ctx.save();
    ctx.translate(21, by - 8);
    ctx.rotate(eating ? 0.62 + Math.sin(phase * 8) * 0.1 : Math.sin(phase * 2) * 0.035);
    // ear
    A.fillEll(ctx, -9, -5, 8, 4.5, '#5e4e48', 0.45);
    // head base
    A.fillEll(ctx, 4, 0, 13, 15, '#6a5952');
    // wool cap
    A.fillCirc(ctx, -2, -11, 9, '#fbf8ef'); A.fillCirc(ctx, 7, -13, 8, '#f3eee0'); A.fillCirc(ctx, 0, -16, 6.5, '#fffdf7');
    // face
    A.fillEll(ctx, 9, 4, 8, 8.5, '#8b7970');
    // eyes
    A.fillCirc(ctx, 6, -1, 3.2, '#ffffff'); A.fillCirc(ctx, 7.2, -0.6, 1.8, '#2a211c');
    A.fillCirc(ctx, 15, -1, 3.2, '#ffffff'); A.fillCirc(ctx, 16.2, -0.6, 1.8, '#2a211c');
    // nose
    A.fillEll(ctx, 13, 5, 2.6, 1.9, '#3a2e2a');
    A.line(ctx, 13, 7, 13, 9.5, '#4a3a34', 1.4); A.line(ctx, 10, 9, 13, 9.5, '#4a3a34', 1.2);
    A.fillCirc(ctx, 4, 4, 2.8, 'rgba(255,160,160,.3)');
    ctx.restore();
  }

  /* ───────────────────────── COW ───────────────────────── */
  function drawCow(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const bob = Math.abs(Math.sin(phase * 5)) * (moving ? 1.6 : 0.3) + Math.sin(phase * 1.8) * 0.5;
    const swing = moving ? Math.sin(phase * 6) * 4 : 0;
    const by = -40 - bob;
    // tail
    ctx.save(); ctx.translate(-31, by - 8); ctx.rotate(Math.sin(phase * 2.5) * 0.18 + 0.25);
    A.line(ctx, 0, 0, -10, 24, '#f4efe4', 4);
    A.fillEll(ctx, -11, 29, 5, 7, '#3f3a3a');
    ctx.restore();
    // legs
    [[-20, 1], [-10, -1], [12, 1], [22, -1]].forEach((l, i) => {
      const sw = (i % 2 === 0 ? swing : -swing);
      A.fillRR(ctx, l[0] - 5, by + 18, 10, 23, 4, i < 2 ? '#e9e3d8' : '#f8f4ec');
      A.fillRR(ctx, l[0] - 6 + sw, -9, 12, 10, 4, '#47413f');
    });
    // udder
    A.fillEll(ctx, 2, by + 22, 11, 8, '#ffbccb');
    A.fillCircle && 0;
    // body with patches
    ctx.save();
    A.ell(ctx, -2, by, 34, 25);
    const bg = ctx.createLinearGradient(0, by - 25, 0, by + 25);
    bg.addColorStop(0, '#fffdf8'); bg.addColorStop(1, '#eae3d6');
    ctx.fillStyle = bg; ctx.fill();
    ctx.save(); A.ell(ctx, -2, by, 34, 25); ctx.clip();
    A.fillEll(ctx, -18, by - 11, 15, 12, '#45413f', -0.3);
    A.fillEll(ctx, 9, by - 15, 11, 8, '#45413f', 0.2);
    A.fillEll(ctx, -24, by + 8, 10, 9, '#45413f', 0.5);
    A.fillEll(ctx, 18, by + 12, 9, 6, '#55504d', -0.2);
    ctx.restore();
    ctx.strokeStyle = '#cfc6b6'; ctx.lineWidth = 2; A.ell(ctx, -2, by, 34, 25); ctx.stroke();
    ctx.restore();
    // spots on the outside of the body (above the clip is fine)
    // head
    ctx.save();
    ctx.translate(25, by - 12);
    ctx.rotate(eating ? 0.55 + Math.sin(phase * 8) * 0.09 : Math.sin(phase * 2 + 0.6) * 0.04);
    // horns
    ctx.strokeStyle = '#e8d3a4'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -16); ctx.quadraticCurveTo(-10, -28, -2, -31); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -18); ctx.quadraticCurveTo(10, -29, 18, -28); ctx.stroke();
    // ears
    A.fillEll(ctx, -14, -8, 9, 5.5, '#e9e3d8', -0.35);
    A.fillEll(ctx, 20, -10, 8, 5, '#3f3a3a', 0.25);
    // head
    const hg = ctx.createLinearGradient(0, -18, 0, 18);
    hg.addColorStop(0, '#fffefa'); hg.addColorStop(1, '#ebe4d8');
    A.fillEll(ctx, 2, 0, 17, 16); ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = '#cfc6b6'; ctx.lineWidth = 2; ctx.stroke();
    // black eye patch
    ctx.save(); A.ell(ctx, 2, 0, 17, 16); ctx.clip(); A.fillEll(ctx, 12, -8, 10, 9, '#45413f', 0.3); ctx.restore();
    // muzzle
    A.fillEll(ctx, 16, 7, 11.5, 8.5, '#ffc3cd');
    A.fillEll(ctx, 10, 9.5, 4.8, 3.4, '#f39aab'); A.fillEll(ctx, 21, 9.5, 4.8, 3.4, '#f39aab');
    A.fillCirc(ctx, 11, 9.5, 1.2, '#9c5a68'); A.fillCirc(ctx, 20, 9.5, 1.2, '#9c5a68');
    // eyes
    A.fillCirc(ctx, 0, -3, 3.4, '#ffffff'); A.fillCirc(ctx, 1.2, -2.6, 2, '#2a211c');
    A.fillCirc(ctx, 13, -3, 3.2, '#ffffff'); A.fillCirc(ctx, 14, -2.8, 1.9, '#2a211c');
    // collar + bell
    A.fillRR(ctx, -13, 13, 28, 6, 3, '#e24d45');
    A.fillCirc(ctx, 2, 24, 6, '#ffcf4a'); A.fillCirc(ctx, 2, 24, 1.8, '#a87a1e');
    ctx.restore();
  }

  /* ───────────────────────── PIG ───────────────────────── */
  function drawPig(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const bob = Math.abs(Math.sin(phase * 6)) * (moving ? 2 : 0.3) + Math.sin(phase * 2) * 0.5;
    const swing = moving ? Math.sin(phase * 7) * 3.5 : 0;
    const by = -25 - bob;
    // legs
    [[-14, 1], [10, -1], [-2, -1], [20, 1]].forEach((l, i) => {
      const sw = (i % 2 === 0 ? swing : -swing);
      A.fillRR(ctx, l[0] - 5, by + 12, 10, 15, 4, '#ef95ab');
      A.fillRR(ctx, l[0] - 5.5 + sw, -9, 11, 9, 3.5, '#d77a93');
    });
    // curly tail
    ctx.strokeStyle = '#f08ba4'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-25, by - 3); ctx.bezierCurveTo(-38, by - 10, -38, by + 2, -31, by + 1); ctx.bezierCurveTo(-27, by, -29, by - 7, -34, by - 4); ctx.stroke();
    // body
    const bg = ctx.createLinearGradient(0, by - 20, 0, by + 20);
    bg.addColorStop(0, '#ffd0dc'); bg.addColorStop(0.6, '#ffb3c6'); bg.addColorStop(1, '#f398b0');
    A.ell(ctx, 0, by, 27, 20); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#e488a0'; ctx.lineWidth = 2; ctx.stroke();
    // belly highlight
    A.fillEll(ctx, 2, by + 8, 17, 8, 'rgba(255,235,240,.55)');
    // back spot
    A.fillEll(ctx, -9, by - 12, 11, 6, 'rgba(232,120,148,.5)', -0.2);
    // head
    ctx.save();
    ctx.translate(20, by - 5);
    ctx.rotate(eating ? 0.42 + Math.sin(phase * 8) * 0.08 : Math.sin(phase * 2) * 0.04);
    // ears
    ctx.beginPath(); ctx.moveTo(-12, -12); ctx.quadraticCurveTo(-20, -26, -5, -18); ctx.closePath(); ctx.fillStyle = '#f08aa4'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(4, -16); ctx.quadraticCurveTo(8, -29, 14, -14); ctx.closePath(); ctx.fillStyle = '#f598ae'; ctx.fill();
    // head
    A.fillEll(ctx, 4, 0, 19, 17, '#ffbccd'); ctx.strokeStyle = '#e488a0'; ctx.lineWidth = 2; ctx.stroke();
    // snout
    A.fillEll(ctx, 21, 3, 9.5, 7.5, '#ff96ad'); ctx.strokeStyle = '#de7f97'; ctx.lineWidth = 1.8; A.ell(ctx, 21, 3, 9.5, 7.5); ctx.stroke();
    A.fillEll(ctx, 18, 3, 2, 2.8, '#b85b72'); A.fillEll(ctx, 24, 3, 2, 2.8, '#b85b72');
    // eyes
    A.fillCirc(ctx, 4, -3, 3, '#2e221a'); A.fillCirc(ctx, 5.1, -4, 1.1, '#ffffff');
    A.fillCirc(ctx, 14, -2, 3, '#2e221a'); A.fillCirc(ctx, 15.1, -3, 1.1, '#ffffff');
    // cheeks
    A.fillCirc(ctx, -2, 5, 4.5, 'rgba(255,120,145,.4)');
    // mouth
    A.line(ctx, 14, 11, 20, 12, '#b85b72', 1.7);
    ctx.restore();
  }

  /* ───────────────────────── GOAT ───────────────────────── */
  function drawGoat(ctx, o) {
    const phase = o.phase || 0, moving = o.moving, eating = o.state === 'eating';
    const bob = Math.abs(Math.sin(phase * 6)) * (moving ? 2 : 0.4) + Math.sin(phase * 2) * 0.5;
    const swing = moving ? Math.sin(phase * 6.5) * 4 : 0;
    const by = -33 - bob;
    // tail
    A.fillEll(ctx, -25, by - 8, 6, 9, '#efe0c0', -0.5);
    // legs
    [[-15, 1], [-6, -1], [10, 1], [18, -1]].forEach((l, i) => {
      const sw = (i % 2 === 0 ? swing : -swing);
      A.fillRR(ctx, l[0] - 4.5, by + 16, 9, 23, 3.5, i % 2 ? '#d9c6a2' : '#ecdcb9');
      A.fillRR(ctx, l[0] - 5.5 + sw, -9, 11, 9, 3, '#6d533b');
    });
    // body
    const bg = ctx.createLinearGradient(0, by - 18, 0, by + 20);
    bg.addColorStop(0, '#fbf1d9'); bg.addColorStop(1, '#e5d1aa');
    A.ell(ctx, 0, by, 27, 19); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#cbb38a'; ctx.lineWidth = 2; ctx.stroke();
    // patches
    ctx.save(); A.ell(ctx, 0, by, 27, 19); ctx.clip();
    A.fillEll(ctx, -15, by - 8, 12, 8, '#c38f5f', -0.25);
    A.fillEll(ctx, 7, by + 7, 10, 7, '#d6a777', 0.2);
    ctx.restore();
    // head
    ctx.save();
    ctx.translate(20, by - 12);
    ctx.rotate(eating ? 0.58 + Math.sin(phase * 8) * 0.1 : Math.sin(phase * 2 + 0.8) * 0.04);
    // horns
    ctx.strokeStyle = '#d8bd8d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-5, -14); ctx.quadraticCurveTo(-12, -28, -4, -34); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -16); ctx.quadraticCurveTo(10, -30, 20, -31); ctx.stroke();
    // floppy ear
    A.fillEll(ctx, -13, -3, 10, 5.5, '#e2cda6', 0.55);
    A.fillEll(ctx, 17, -8, 8, 4.8, '#e2cda6', 0.25);
    // head
    A.fillEll(ctx, 3, 0, 14, 15, '#f8ecd3'); ctx.strokeStyle = '#cbb38a'; ctx.lineWidth = 2; ctx.stroke();
    // forelock
    A.fillCirc(ctx, 0, -12, 5, '#f8ecd3'); A.fillCirc(ctx, 5, -13, 4, '#fff5e1');
    // patch around eye
    A.fillEll(ctx, 9, -4, 7, 7, '#cf9c6c');
    // beard
    ctx.beginPath(); ctx.moveTo(10, 11); ctx.quadraticCurveTo(8, 22, 13, 28); ctx.quadraticCurveTo(17, 19, 17, 11); ctx.closePath();
    ctx.fillStyle = '#e8d5b0'; ctx.fill(); ctx.strokeStyle = '#c7b08a'; ctx.lineWidth = 1.6; ctx.stroke();
    // nose/mouth
    A.fillEll(ctx, 15, 5, 3.2, 2.4, '#e59a9d');
    A.line(ctx, 13, 9, 18, 10, '#a3866a', 1.4);
    // eyes
    A.fillCirc(ctx, 1, -4, 3, '#fff'); A.fillCirc(ctx, 2, -4, 1.8, '#2e221a');
    A.fillCirc(ctx, 12, -5, 2.8, '#fff'); A.fillCirc(ctx, 13, -5, 1.7, '#2e221a');
    // collar & bell
    A.fillRR(ctx, -8, 11, 20, 5, 2.5, '#49b8a8');
    A.fillCirc(ctx, 2, 20, 4.8, '#ffcf4a'); A.fillCirc(ctx, 2, 20, 1.4, '#a87a1e');
    ctx.restore();
  }

  const ANIMAL_DRAW = { chicken: drawChicken, duck: drawDuck, rabbit: drawRabbit, sheep: drawSheep, cow: drawCow, pig: drawPig, goat: drawGoat };

  function drawAnimal(ctx, type, opts) {
    const o = opts || {};
    const fn = ANIMAL_DRAW[type];
    if (!fn) return;
    const s = o.scale || 1;
    const x = o.x, y = o.y;
    if (o.shadow !== false) A.shadow(ctx, x, y + 2, 27 * s, 8.5 * s, 0.2);
    ctx.save();
    ctx.translate(x, y);
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    if (o.tintAlpha) { /* reserved */ }
    ctx.scale((o.dir === -1 ? -1 : 1) * s, s);
    if (o.rot) ctx.rotate(o.rot);
    fn(ctx, o);
    ctx.restore();
  }

  /* ───────────────────────── BEAR ───────────────────────── */
  const BEAR_PALETTES = [
    { fur: '#a96c3d', dark: '#89522d', belly: '#d6a271', muzzle: '#ecd0a4', ear: '#d59a68' },
    { fur: '#8c5c3d', dark: '#6e452d', belly: '#bd8a61', muzzle: '#e3c198', ear: '#b27a55' },
    { fur: '#c38450', dark: '#9d6439', belly: '#ecc08f', muzzle: '#f7dfbd', ear: '#e0aa78' },
    { fur: '#775242', dark: '#5c3b2f', belly: '#a7856e', muzzle: '#d9bfa6', ear: '#98715d' },
  ];

  function drawBear(ctx, bear, time, opts) {
    opts = opts || {};
    const pal = BEAR_PALETTES[(bear.variant || 0) % BEAR_PALETTES.length];
    const s = opts.scale || 1;
    const moving = opts.moving !== undefined ? opts.moving : true;
    const phase = bear.phase !== undefined ? bear.phase : (time || 0);
    const bob = Math.abs(Math.sin(phase * 5.2)) * (moving ? 3.2 : 0.8) + Math.sin(phase * 2) * 0.6;
    const swing = moving ? Math.sin(phase * 5.2) * 6 : 0;
    const x = bear.x, y = bear.y;
    A.shadow(ctx, x, y + 4, 42 * s, 13 * s, 0.26);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((bear.dir === -1 ? -1 : 1) * s, s);
    const by = -43 - bob;
    // legs (back pair darker, front pair)
    A.fillRR(ctx, -27, by + 18, 17, 30 + (moving ? -Math.min(0, swing) : 0), 8, pal.dark);
    A.fillRR(ctx, 18, by + 18, 17, 30 + (moving ? Math.min(0, swing) : 0), 8, pal.dark);
    A.fillRR(ctx, -15 + swing, by + 20, 19, 29, 8, pal.fur);
    A.fillRR(ctx, 13 - swing, by + 20, 19, 29, 8, pal.fur);
    // claws
    [[-9 + swing, -2, 0], [20 - swing, -2, 0], [-21, -2, 0], [25, -2, 0]].forEach((c) => {
      A.fillEll(ctx, c[0] - 4, -2, 3, 4.5, '#fff2dd'); A.fillEll(ctx, c[0] + 1, -1.5, 3, 4.8, '#fff2dd'); A.fillEll(ctx, c[0] + 6, -2, 3, 4.5, '#fff2dd');
    });
    // body
    const bg = ctx.createLinearGradient(0, by - 34, 0, by + 34);
    bg.addColorStop(0, pal.fur); bg.addColorStop(1, pal.dark);
    A.ell(ctx, -3, by, 39, 34); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = 'rgba(70,40,20,.35)'; ctx.lineWidth = 2.5; ctx.stroke();
    // belly
    A.fillEll(ctx, -2, by + 8, 24, 22, pal.belly);
    // fur tufts on back
    ctx.strokeStyle = pal.dark; ctx.lineWidth = 3; ctx.lineCap = 'round';
    [[-30, by - 18], [-22, by - 26], [-12, by - 29]].forEach((p) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] - 5, p[1] - 7); ctx.stroke(); });
    // arm (front)
    ctx.save();
    ctx.translate(20, by - 4); ctx.rotate(moving ? Math.sin(phase * 5.2 + 1) * 0.2 : 0.1);
    A.fillEll(ctx, 4, 12, 11, 21, pal.fur);
    ctx.strokeStyle = 'rgba(70,40,20,.3)'; ctx.lineWidth = 2; A.ell(ctx, 4, 12, 11, 21); ctx.stroke();
    A.fillEll(ctx, 2, 30, 3, 5.5, '#fff2dd'); A.fillEll(ctx, 9, 31, 3, 5.5, '#fff2dd'); A.fillEll(ctx, 15, 28, 2.8, 5, '#fff2dd');
    ctx.restore();
    // head
    ctx.save();
    ctx.translate(25, by - 30);
    ctx.rotate(Math.sin(phase * 2.5) * 0.04 + (opts.grab ? 0.12 : 0));
    // ears
    A.fillCirc(ctx, -15, -19, 11, pal.fur); A.fillCirc(ctx, -15, -19, 6, pal.ear);
    A.fillCirc(ctx, 15, -20, 11, pal.fur); A.fillCirc(ctx, 15, -20, 6, pal.ear);
    // head shape
    const hg = ctx.createRadialGradient(-8, -14, 6, 0, 0, 34);
    hg.addColorStop(0, pal.fur); hg.addColorStop(1, pal.dark);
    A.ell(ctx, 2, -2, 28, 26); ctx.fillStyle = hg; ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,20,.35)'; ctx.lineWidth = 2.5; ctx.stroke();
    // cheeks tuft
    A.fillEll(ctx, -20, 7, 9, 8, pal.fur, -0.4);
    // muzzle
    A.fillEll(ctx, 17, 7, 18, 14, pal.muzzle);
    A.fillEll(ctx, 16, 15, 11, 6.5, '#f9e6c9');
    // nose
    A.fillEll(ctx, 25, 1, 7, 5.2, '#3a241c');
    A.fillEll(ctx, 23, -1, 2.2, 1.4, 'rgba(255,255,255,.45)');
    // mouth
    ctx.strokeStyle = '#5a3524'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(24, 6); ctx.lineTo(24, 11); ctx.moveTo(24, 11); ctx.quadraticCurveTo(16, 16, 10, 11); ctx.stroke();
    // teeth/fangs
    ctx.beginPath(); ctx.moveTo(17, 14); ctx.lineTo(20, 21); ctx.lineTo(23, 14); ctx.closePath(); ctx.fillStyle = '#fffaf0'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(11, 13); ctx.lineTo(13, 19); ctx.lineTo(15.5, 13.5); ctx.closePath(); ctx.fill();
    // eyes (angry, cute)
    [[0, -9], [17, -9]].forEach((e, i) => {
      A.fillCirc(ctx, e[0], e[1], 5.2, '#fffdf8');
      A.fillCirc(ctx, e[0] + 1.6, e[1] + 0.6, 2.8, '#2d1e18');
      A.fillCirc(ctx, e[0] + 2.4, e[1] - 0.4, 1, '#ffffff');
      // eyebrows slanted inward
      ctx.strokeStyle = '#4a2a1c'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      ctx.beginPath();
      if (i === 0) { ctx.moveTo(e[0] - 7, e[1] - 10); ctx.lineTo(e[0] + 6, e[1] - 6); }
      else { ctx.moveTo(e[0] + 7, e[1] - 10); ctx.lineTo(e[0] - 6, e[1] - 6); }
      ctx.stroke();
    });
    // scar/cheek
    A.fillCirc(ctx, -8, 5, 4.5, 'rgba(255,140,120,.25)');
    ctx.restore();
    ctx.restore();
  }

  /* ───────────────────────── CROPS ───────────────────────── */
  function drawCrop(ctx, plot, index, time) {
    const r = Ly.plotRect(index);
    const x = r.x, y = r.y, w = r.w, h = r.h;
    const kind = plot.kind || Ly.PLOTS.kinds[index];
    const isGrass = kind === 'grass';
    const wet = plot.state !== 'empty';
    // tile shadow + base
    A.fillRR(ctx, x + 2, y + 5, w, h, 14, 'rgba(60,35,20,.22)');
    A.fillRR(ctx, x, y, w, h, 14, wet ? '#7a5037' : '#a06c46');
    const tg = ctx.createLinearGradient(0, y, 0, y + h);
    if (wet) { tg.addColorStop(0, '#8c5c3d'); tg.addColorStop(1, '#6d462e'); }
    else { tg.addColorStop(0, '#b07b51'); tg.addColorStop(1, '#92603e'); }
    A.fillRR(ctx, x + 3, y + 3, w - 6, h - 6, 11, tg);
    ctx.strokeStyle = wet ? 'rgba(60,35,20,.45)' : 'rgba(235,190,140,.4)'; ctx.lineWidth = 2;
    A.rr(ctx, x + 3, y + 3, w - 6, h - 6, 11); ctx.stroke();
    // furrows
    ctx.strokeStyle = wet ? 'rgba(50,28,15,.28)' : 'rgba(90,55,30,.28)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const fy = y + 22 + i * 16;
      ctx.beginPath(); ctx.moveTo(x + 14, fy); ctx.quadraticCurveTo(x + w / 2, fy + 3, x + w - 14, fy); ctx.stroke();
    }
    if (plot.state === 'empty') {
      A.fillCirc(ctx, x + w / 2, y + h / 2 - 2, 15, 'rgba(255,240,200,.2)');
      ctx.strokeStyle = 'rgba(255,244,210,.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x + w / 2 - 7, y + h / 2 - 2); ctx.lineTo(x + w / 2 + 7, y + h / 2 - 2);
      ctx.moveTo(x + w / 2, y + h / 2 - 9); ctx.lineTo(x + w / 2, y + h / 2 + 5); ctx.stroke();
      // little seed dots
      [[-18, 14], [17, 12], [12, -12]].forEach((p) => A.fillEll(ctx, x + w / 2 + p[0], y + h / 2 + p[1], 2.5, 1.8, 'rgba(255,220,170,.45)'));
      return;
    }
    const p = plot.state === 'ready' ? 1 : Math.max(0, Math.min(1, plot.progress || 0));
    const baseY = y + h - 14;
    const cx = x + w / 2;
    const sway = Math.sin(time * 2.1 + index * 1.7) * 2.2 * (0.4 + p);
    ctx.save();
    // clip to tile interior so tall crops don't spill too far
    if (isGrass) {
      const n = 9;
      if (p < 0.25) {
        for (let i = 0; i < 6; i++) {
          const bx = cx + (i - 2.5) * 9, bh = 8 + p * 30 + (i % 2) * 3;
          A.line(ctx, bx, baseY, bx + (i - 2.5) * 1.3, baseY - bh, '#66c757', 3);
          A.fillEll(ctx, bx + (i - 2.5) * 1.3, baseY - bh, 3, 4.5, '#9be27c', (i - 2.5) * 0.2);
        }
        // little water drops
        A.fillEll(ctx, cx - 24, baseY - 4, 2.6, 4, '#9fe4ff'); A.fillEll(ctx, cx + 22, baseY - 10, 2.2, 3.5, '#9fe4ff');
      } else {
        const unit = 0.55 + p * 0.6;
        const colors = p >= 0.95 ? ['#3f9f47', '#54b653', '#73cf5d', '#8dde6c'] : ['#58b957', '#6ecb62', '#8add78', '#a2e88a'];
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2);
          const bx = cx + off * 9.2;
          const bh = (20 + (i % 3) * 5 + ((i * 7) % 4) * 3) * unit + (p >= 0.95 ? 8 : 0);
          const bend = off * 1.5 + sway * (0.5 + (i % 3) * 0.25);
          ctx.strokeStyle = colors[i % colors.length]; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(bx, baseY); ctx.quadraticCurveTo(bx + bend * 0.3, baseY - bh * 0.55, bx + bend, baseY - bh); ctx.stroke();
          // leaf blades
          A.fillEll(ctx, bx - 5, baseY - bh * 0.42, 6, 3, colors[(i + 1) % colors.length], -0.55);
          A.fillEll(ctx, bx + 5, baseY - bh * 0.62, 6, 3, colors[(i + 2) % colors.length], 0.55);
          // seed head / flower when lush
          if (p >= 0.55) {
            A.fillEll(ctx, bx + bend, baseY - bh - 2, 3.4, 6, p >= 0.95 ? '#b8ef8f' : '#a6e784', bend * 0.04);
          }
        }
        if (p >= 0.95) {
          // wildflowers + sparkle
          [[-22, baseY - 34, '#fff4b0'], [17, baseY - 42, '#ffffff'], [-4, baseY - 48, '#ffd3e0']].forEach((f, i) => {
            const fx = cx + f[0] + Math.sin(time * 2.4 + i * 2) * 1.5;
            A.fillCirc(ctx, fx, f[1], 4, f[2]); A.fillCirc(ctx, fx, f[1], 1.8, '#ffbd3e');
          });
          const tw = 0.5 + Math.sin(time * 4 + index) * 0.5;
          ctx.globalAlpha = 0.4 + tw * 0.6;
          A.fillCirc(ctx, cx + 28, y + 18, 2.8, '#fff8c8'); A.fillCirc(ctx, cx - 31, y + 28, 2, '#fff8c8');
          ctx.globalAlpha = 1;
        }
      }
    } else {
      // wheat
      const unit = 0.5 + p * 0.62;
      const n = 10;
      const cols = p >= 0.95 ? ['#d39a26', '#e8b63a', '#f4ce5e', '#c58c22'] : p >= 0.55 ? ['#7ebc4d', '#94c95a', '#d4c454'] : ['#69b755', '#83c964', '#a3d979'];
      for (let i = 0; i < n; i++) {
        const off = (i - (n - 1) / 2);
        const bx = cx + off * 7.2;
        const bh = (24 + (i % 3) * 6 + ((i * 5) % 4) * 3) * unit + (p >= 0.95 ? 6 : 0);
        const bend = off * 1.2 + sway * (0.45 + (i % 3) * 0.2);
        ctx.strokeStyle = cols[i % 2]; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx, baseY); ctx.quadraticCurveTo(bx + bend * 0.25, baseY - bh * 0.55, bx + bend, baseY - bh); ctx.stroke();
        // long leaves
        A.fillEll(ctx, bx - 5, baseY - bh * 0.38, 7, 2.6, cols[(i + 2) % cols.length], -0.5);
        A.fillEll(ctx, bx + 5, baseY - bh * 0.58, 7, 2.6, cols[(i + 2) % cols.length], 0.5);
        if (p >= 0.32) {
          // grain head
          const hx = bx + bend, hy = baseY - bh;
          const grains = p >= 0.95 ? 4 : 3;
          for (let g = 0; g < grains; g++) {
            A.fillEll(ctx, hx + (g % 2 ? 2.2 : -2.2), hy - g * 5.4, 3.8, 5.2, cols[(i + g) % cols.length], g % 2 ? 0.45 : -0.45);
          }
          if (p >= 0.95) {
            A.line(ctx, hx, hy - grains * 5, hx + 2, hy - grains * 5 - 8, '#e2b33c', 1.5);
          }
        }
      }
      if (p >= 0.95) {
        const tw = 0.5 + Math.sin(time * 4 + index * 2) * 0.5;
        ctx.globalAlpha = 0.4 + tw * 0.6;
        A.fillCirc(ctx, cx - 28, y + 20, 2.8, '#fff3b0'); A.fillCirc(ctx, cx + 30, y + 26, 2.2, '#fff3b0');
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    // progress bar while growing
    if (plot.state === 'growing') {
      const bw = w - 26, bx = x + 13, by = y + h - 10;
      A.fillRR(ctx, bx, by, bw, 6, 3, 'rgba(40,25,15,.55)');
      A.fillRR(ctx, bx + 1, by + 1, Math.max(3, (bw - 2) * p), 4, 2, isGrass ? '#8ce06e' : '#f4c84f');
    }
    // subtle ready highlight
    if (plot.state === 'ready') {
      ctx.save();
      ctx.globalAlpha = 0.35 + Math.sin(time * 3 + index) * 0.2;
      ctx.strokeStyle = '#ffe98a'; ctx.lineWidth = 3;
      A.rr(ctx, x + 1.5, y + 1.5, w - 3, h - 3, 12); ctx.stroke();
      ctx.restore();
    }
  }

  A.drawAnimal = drawAnimal;
  A.drawBear = drawBear;
  A.drawCrop = drawCrop;
  A.animalDrawers = ANIMAL_DRAW;
})();
