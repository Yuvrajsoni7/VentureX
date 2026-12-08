/* Six unique ending animations. Each draws on a 960x540 logical canvas. */
const Endings = (function () {
  const W = 960, H = 540;
  let cv = null, ctx = null, pixelCanvas = null, pixelCtx = null, raf = 0, t0 = 0, key = null, st = {}, ro = null;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const TAU = Math.PI * 2;
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function grad(stops, y0, y1) { const g = ctx.createLinearGradient(0, y0 == null ? 0 : y0, 0, y1 == null ? H : y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
  function txt(s, x, y, size, color, align, stroke) { ctx.font = '700 ' + size + 'px "Silkscreen",monospace'; ctx.textAlign = align || 'center'; if (stroke) { ctx.lineWidth = size / 6; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y); } ctx.fillStyle = color; ctx.fillText(s, x, y); }
  function star(x, y, r, col, a) { ctx.save(); ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i < 8; i++) { const rad = i % 2 ? r * 0.28 : r; const ang = i * Math.PI / 4; ctx.lineTo(x + Math.cos(ang) * rad, y + Math.sin(ang) * rad); } ctx.closePath(); ctx.fill(); ctx.restore(); }
  function coin(x, y, r, t) { const w = Math.max(0.15, Math.abs(Math.cos(t))) * r; ctx.fillStyle = '#ffc233'; ctx.beginPath(); ctx.ellipse(x, y, w, r, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d98f10'; ctx.lineWidth = 2; ctx.stroke(); if (w > r * 0.5) { ctx.fillStyle = '#d98f10'; ctx.font = 'bold ' + r * 1.1 + 'px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('₹', x, y + r * 0.4); } }
  function vignette(col, a) { const g = ctx.createRadialGradient(W / 2, H / 2, 180, W / 2, H / 2, 640); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col.replace('A', a)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }

  // 1. BANKRUPT: rainy night, lights go out one by one
  function bankrupt(t) {
    ctx.fillStyle = grad(['#12142e', '#2a2f56']); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { const h = 90 + hash(i) * 150; ctx.fillStyle = '#1b1e3d'; ctx.fillRect(i * 64 - 10, 440 - h, 56, h); ctx.fillStyle = '#272b50'; for (let q = 0; q < 6; q++) if (hash(i * 9 + q) > 0.6) ctx.fillRect(i * 64 + 4 + (q % 2) * 24, 440 - h + 12 + Math.floor(q / 2) * 26, 12, 10); }
    ctx.fillStyle = '#171a34'; ctx.fillRect(0, 440, W, 100);
    ctx.fillStyle = 'rgba(120,140,220,.14)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(120 + i * 190, 475 + (i % 2) * 22, 70, 7, 0, 0, TAU); ctx.fill(); }
    const bx = 330, by = 130, bw = 300, bh = 320;
    ctx.fillStyle = '#363b66'; rr(bx, by, bw, bh, 8); ctx.fill(); ctx.fillStyle = '#4a5083'; ctx.fillRect(bx - 10, by - 12, bw + 20, 16);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const idx = r * 4 + c, off = 0.7 + idx * 0.38, lit = t < off || (t < off + 0.7 && Math.sin(t * 38) > 0);
      ctx.fillStyle = lit ? '#ffd86b' : '#1f2342'; ctx.fillRect(bx + 28 + c * 66, by + 34 + r * 56, 44, 34);
      if (lit) { ctx.fillStyle = 'rgba(255,216,107,.18)'; ctx.fillRect(bx + 22 + c * 66, by + 28 + r * 56, 56, 46); }
    }
    ctx.fillStyle = '#1b1e3c'; ctx.fillRect(bx + 120, by + bh - 86, 60, 86);
    // swinging sign
    const px = bx + 205, py = by + bh - 112, ang = Math.sin(t * 1.7) * 0.2;
    ctx.fillStyle = '#9aa0d8'; ctx.fillRect(bx + 120, py - 4, 130, 5);
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
    ctx.strokeStyle = '#9aa0d8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-34, 20); ctx.moveTo(34, 0); ctx.lineTo(34, 20); ctx.stroke();
    ctx.fillStyle = '#ff4f8b'; rr(-48, 20, 96, 40, 6); ctx.fill(); txt('FOR LEASE', 0, 47, 21, '#fff'); ctx.restore();
    // caution tape
    ctx.save(); ctx.translate(480, 280); ctx.rotate(-0.2); ctx.fillStyle = '#ffc233'; ctx.fillRect(-380, -18, 760, 36);
    ctx.fillStyle = '#15123b'; for (let i = -12; i < 12; i++) { ctx.save(); ctx.beginPath(); ctx.rect(-380, -18, 760, 36); ctx.clip(); ctx.beginPath(); ctx.moveTo(i * 36, -18); ctx.lineTo(i * 36 + 18, -18); ctx.lineTo(i * 36 + 2, 18); ctx.lineTo(i * 36 - 16, 18); ctx.fill(); ctx.restore(); }
    ctx.restore();
    // paper bills drifting down
    for (let i = 0; i < 9; i++) { const sp = 28 + hash(i) * 22, x = (hash(i + 4) * W + Math.sin(t + i) * 30), y = ((t * sp + hash(i + 9) * 600) % 640) - 60; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.9 + i); ctx.fillStyle = '#c9506a'; rr(-16, -9, 32, 18, 3); ctx.fill(); ctx.fillStyle = '#ffd0da'; ctx.font = 'bold 12px Nunito,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('₹', 0, 4); ctx.restore(); }
    // figure with umbrella walking away
    const fx = 700 + ((t * 18) % 300), fy = 470;
    ctx.fillStyle = '#0d0f22'; ctx.beginPath(); ctx.arc(fx, fy - 70, 8, 0, TAU); ctx.fill(); rr(fx - 9, fy - 62, 18, 40, 6); ctx.fill();
    ctx.fillRect(fx - 7, fy - 24, 5, 24 + Math.sin(t * 6) * 3); ctx.fillRect(fx + 2, fy - 24, 5, 24 - Math.sin(t * 6) * 3);
    ctx.fillStyle = '#ff4f8b'; ctx.beginPath(); ctx.arc(fx, fy - 92, 30, Math.PI, 0); ctx.fill(); ctx.strokeStyle = '#0d0f22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(fx, fy - 92); ctx.lineTo(fx, fy - 66); ctx.stroke();
    // rain
    ctx.strokeStyle = 'rgba(190,205,255,.42)'; ctx.lineWidth = 1.4; ctx.beginPath();
    for (let i = 0; i < 170; i++) { const sp = 520 + hash(i) * 260, x = (hash(i + 1) * (W + 200) - 100 - t * 60) % (W + 200), y = (t * sp + hash(i + 2) * 700) % 600 - 40; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); }
    ctx.stroke(); vignette('rgba(5,6,20,A)', 0.7);
  }

  // 2. BOOTSTRAPPED HERO: golden sunrise, coin rain, trophy
  function hero(t) {
    ctx.fillStyle = grad(['#4b2fa6', '#c2457b', '#ff9a5a', '#ffd777'], 0, 420); ctx.fillRect(0, 0, W, H);
    const sx = 480, sy = 330;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.12);
    for (let i = 0; i < 28; i++) { ctx.rotate(TAU / 28); ctx.fillStyle = 'rgba(255,240,170,' + (i % 2 ? 0.2 : 0.11) + ')'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-22, -(i % 2 ? 600 : 460)); ctx.lineTo(22, -(i % 2 ? 600 : 460)); ctx.fill(); }
    ctx.restore();
    const sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 100); sg.addColorStop(0, '#fffbd0'); sg.addColorStop(1, '#ffd23f'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 92 + Math.sin(t * 2) * 3, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a2b94'; ctx.beginPath(); ctx.moveTo(0, 470); ctx.bezierCurveTo(200, 380, 330, 400, 480, 440); ctx.bezierCurveTo(640, 400, 780, 370, 960, 450); ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.fill();
    ctx.fillStyle = '#3a1d70'; ctx.beginPath(); ctx.moveTo(0, 500); ctx.bezierCurveTo(260, 450, 500, 480, 960, 480); ctx.lineTo(960, 540); ctx.lineTo(0, 540); ctx.fill();
    // little company building with flag
    ctx.fillStyle = '#ff6b35'; rr(130, 360, 230, 130, 8); ctx.fill(); ctx.fillStyle = '#ffd1bd'; ctx.fillRect(120, 350, 250, 14);
    for (let c = 0; c < 4; c++) { ctx.fillStyle = '#ffe58a'; ctx.fillRect(150 + c * 52, 385, 34, 34); }
    ctx.fillStyle = '#7a2a0b'; ctx.fillRect(235, 440, 40, 50);
    ctx.fillStyle = '#35e0a1'; rr(210, 330, 90, 24, 6); ctx.fill(); txt('OPEN', 255, 349, 18, '#0b3d2c');
    ctx.fillStyle = '#fff'; ctx.fillRect(320, 250, 4, 105);
    const fy = 255 + Math.max(0, 40 - t * 30);
    ctx.fillStyle = '#ff4f8b'; ctx.beginPath(); ctx.moveTo(324, fy); for (let i = 0; i <= 10; i++) ctx.lineTo(324 + i * 5, fy + Math.sin(t * 6 + i * 0.7) * 4); for (let i = 10; i >= 0; i--) ctx.lineTo(324 + i * 5, fy + 26 + Math.sin(t * 6 + i * 0.7) * 4); ctx.fill();
    // trophy
    const tx = 720, ty = 470, shine = 0.5 + 0.5 * Math.sin(t * 2.4);
    ctx.fillStyle = '#c9790f'; rr(tx - 46, ty - 14, 92, 18, 4); ctx.fill(); ctx.fillStyle = '#e8a017'; ctx.fillRect(tx - 12, ty - 52, 24, 40);
    ctx.fillStyle = '#ffc233'; ctx.beginPath(); ctx.moveTo(tx - 52, ty - 150); ctx.lineTo(tx + 52, ty - 150); ctx.bezierCurveTo(tx + 52, ty - 70, tx + 24, ty - 52, tx, ty - 52); ctx.bezierCurveTo(tx - 24, ty - 52, tx - 52, ty - 70, tx - 52, ty - 150); ctx.fill();
    ctx.strokeStyle = '#ffc233'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(tx - 58, ty - 120, 20, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(tx + 58, ty - 120, 20, Math.PI * 1.5, Math.PI * 0.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + shine * 0.4) + ')'; ctx.beginPath(); ctx.ellipse(tx - 22, ty - 112, 8, 30, 0.1, 0, TAU); ctx.fill();
    txt('₹', tx, ty - 90, 44, '#a85a05');
    for (let i = 0; i < 6; i++) star(tx + Math.cos(i * 1.7 + t) * 80, ty - 100 + Math.sin(i * 2.3 + t * 1.3) * 70, 6 + 4 * Math.sin(t * 4 + i), '#fff6b8', 0.6 + 0.4 * Math.sin(t * 3 + i));
    // coin rain with bounce
    for (let i = 0; i < 34; i++) {
      const x = 40 + hash(i) * 880, per = 2.6 + hash(i + 3) * 1.4, p = ((t + hash(i + 7) * per) % per) / per; let y;
      if (p < 0.72) y = -20 + (p / 0.72) * (p / 0.72) * 490; else { const q = (p - 0.72) / 0.28; y = 470 - Math.abs(Math.sin(q * Math.PI * 2)) * 46 * (1 - q); }
      coin(x, y, 11, t * 5 + i);
    }
    for (let i = 0; i < 40; i++) { const x = (hash(i + 20) * W + Math.sin(t * 1.4 + i) * 40), y = ((t * (40 + hash(i) * 40) + hash(i + 50) * 600) % 620) - 40; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i); ctx.fillStyle = ['#ff4f8b', '#4cc9ff', '#35e0a1', '#fff'][i % 4]; ctx.fillRect(-4, -2, 8, 4); ctx.restore(); }
  }

  // 3. FUNDED: night launch
  function funded(t) {
    ctx.fillStyle = grad(['#070520', '#1d1160', '#5a2aa8', '#b8479a'], 0, 480); ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 120; i++) star(hash(i) * W, hash(i + 1) * 380, 1.2 + hash(i + 2) * 2, '#fff', 0.25 + 0.75 * Math.abs(Math.sin(t * (0.8 + hash(i + 3)) + i)));
    ctx.fillStyle = '#fdf6c8'; ctx.beginPath(); ctx.arc(150, 110, 34, 0, TAU); ctx.fill(); ctx.fillStyle = '#1d1160'; ctx.beginPath(); ctx.arc(162, 102, 30, 0, TAU); ctx.fill();
    for (let i = 0; i < 20; i++) { const h = 70 + hash(i + 40) * 170, x = i * 50 - 10; ctx.fillStyle = '#100a3c'; ctx.fillRect(x, 470 - h, 44, h + 70); for (let q = 0; q < 12; q++) if (hash(i * 13 + q) > 0.45) { ctx.fillStyle = hash(q + i) > 0.7 ? '#ffd86b' : '#8f7bff'; ctx.fillRect(x + 6 + (q % 3) * 12, 470 - h + 8 + Math.floor(q / 3) * 18, 7, 9); } }
    ctx.fillStyle = '#0a0630'; ctx.fillRect(0, 470, W, 70); ctx.fillStyle = '#2d2478'; ctx.fillRect(400, 462, 160, 14);
    const L = 9, tt = t % L, go = 1.8;
    const y = tt < go ? 360 : 360 - Math.pow(tt - go, 2) * 62, sx = tt < go ? Math.sin(tt * 60) * (tt / go) * 1.6 : 0, x = 480 + sx;
    if (tt < go + 3.2) for (let i = 0; i < 26; i++) { const age = i / 26, px = 480 + Math.sin(i * 1.9 + t * 7) * (6 + age * 36), py = (tt < go ? 462 : y + 70) + i * (tt < go ? 3 : 15); ctx.globalAlpha = (1 - age) * (tt < go ? 0.35 : 0.9); ctx.fillStyle = age < 0.3 ? '#fff3a8' : age < 0.6 ? '#ff9a3c' : '#ff4f5e'; ctx.beginPath(); ctx.arc(px, Math.min(py, 480), (tt < go ? 8 : 18) * (1 - age * 0.55), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (tt < 5.2) for (let i = 0; i < 9; i++) { const age = clamp((tt - go) / 3, 0, 1) + (i / 9); ctx.globalAlpha = Math.max(0, 0.5 - i * 0.05); ctx.fillStyle = '#cfc9ff'; ctx.beginPath(); ctx.arc(420 + hash(i) * 120 + Math.sin(t + i) * 8, 462 - (i % 3) * 6, 26 + i * 6 * Math.min(1, tt / 3), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (y > -140) {
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#ff4f8b'; ctx.beginPath(); ctx.moveTo(-26, 30); ctx.lineTo(-52, 78); ctx.lineTo(-22, 66); ctx.fill(); ctx.beginPath(); ctx.moveTo(26, 30); ctx.lineTo(52, 78); ctx.lineTo(22, 66); ctx.fill();
      ctx.fillStyle = '#f5f2ff'; ctx.beginPath(); ctx.moveTo(0, -78); ctx.bezierCurveTo(40, -40, 30, 40, 22, 74); ctx.lineTo(-22, 74); ctx.bezierCurveTo(-30, 40, -40, -40, 0, -78); ctx.fill();
      ctx.fillStyle = '#ff6b35'; ctx.beginPath(); ctx.moveTo(0, -78); ctx.bezierCurveTo(18, -62, 26, -48, 28, -40); ctx.lineTo(-28, -40); ctx.bezierCurveTo(-26, -48, -18, -62, 0, -78); ctx.fill();
      ctx.fillStyle = '#4cc9ff'; ctx.beginPath(); ctx.arc(0, -8, 14, 0, TAU); ctx.fill(); ctx.strokeStyle = '#2d2a55'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#c9c3f0'; ctx.fillRect(-22, 40, 44, 8); ctx.restore();
    }
    if (tt < go) { const n = Math.ceil(go - tt); ctx.globalAlpha = 0.5 + 0.5 * (tt % 1); txt(String(n), 480, 230, 120, '#fff', 'center', '#15123b'); ctx.globalAlpha = 1; }
    else if (tt < go + 1.2) { ctx.globalAlpha = 1 - (tt - go) / 1.2; txt('LIFT OFF', 480, 230, 76, '#ffc233', 'center', '#15123b'); ctx.globalAlpha = 1; }
    if (tt > go + 1) for (let i = 0; i < 10; i++) star(100 + hash(i + 70) * 760, 60 + ((t * 40 + hash(i + 71) * 300) % 340), 8, '#ffc233', 0.8);
  }

  // 4. ZOMBIE: murky office, flatline monitor
  function zombie(t) {
    ctx.fillStyle = grad(['#0f2219', '#1f3d2c', '#284a35']); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#17301f'; ctx.fillRect(0, 380, W, 160);
    const fl = 0.5 + 0.5 * (Math.sin(t * 17) * Math.sin(t * 5.3) > 0.2 ? 1 : 0.15) * (Math.sin(t * 2.1) > -0.7 ? 1 : 0.3);
    ctx.fillStyle = '#cfe8c6'; rr(300, 40, 360, 18, 9); ctx.fill();
    const lg = ctx.createLinearGradient(0, 58, 0, 330); lg.addColorStop(0, 'rgba(200,255,190,' + 0.32 * fl + ')'); lg.addColorStop(1, 'rgba(200,255,190,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(300, 58); ctx.lineTo(660, 58); ctx.lineTo(820, 400); ctx.lineTo(140, 400); ctx.fill();
    // wall clock running backwards
    ctx.fillStyle = '#e6f0dd'; ctx.beginPath(); ctx.arc(130, 130, 48, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1f3d2c'; ctx.lineWidth = 5; ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(130, 130); ctx.lineTo(130 + Math.cos(-t * 0.5) * 34, 130 + Math.sin(-t * 0.5) * 34); ctx.moveTo(130, 130); ctx.lineTo(130 + Math.cos(-t * 0.04) * 22, 130 + Math.sin(-t * 0.04) * 22); ctx.stroke();
    // cobwebs
    ctx.strokeStyle = 'rgba(230,240,225,.35)'; ctx.lineWidth = 1.2; for (let r = 30; r <= 110; r += 26) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI / 2); ctx.stroke(); ctx.beginPath(); ctx.arc(W, 0, r, Math.PI / 2, Math.PI); ctx.stroke(); } for (let a = 0; a <= 1.57; a += 0.4) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 110, Math.sin(a) * 110); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W - Math.cos(a) * 110, Math.sin(a) * 110); ctx.stroke(); }
    // desks with zombies
    for (let i = 0; i < 4; i++) {
      const x = 150 + i * 200, y = 390, sway = Math.sin(t * 1.1 + i * 1.7);
      ctx.save(); ctx.translate(x, y);
      ctx.fillStyle = '#2d2c4a'; rr(-26, -34, 52, 40, 8); ctx.fill();
      ctx.save(); ctx.translate(0, -34); ctx.rotate(sway * 0.12); ctx.fillStyle = '#7fbf6a'; ctx.beginPath(); ctx.arc(0, -16, 17, 0, TAU); ctx.fill(); ctx.fillStyle = '#4a2b44'; ctx.beginPath(); ctx.arc(0, -20, 17.5, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
      ctx.fillStyle = Math.sin(t * 3 + i) > 0.9 ? '#2a1d3a' : '#f3ffdc'; ctx.beginPath(); ctx.arc(-6, -16, 4, 0, TAU); ctx.arc(7, -15, 3.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1d3a'; ctx.fillRect(-6, -7, 12, 3); ctx.restore();
      ctx.strokeStyle = '#7fbf6a'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-18, -22); ctx.lineTo(-34 + sway * 5, 4 + Math.sin(t * 2 + i) * 3); ctx.moveTo(18, -22); ctx.lineTo(34 - sway * 5, 4 - Math.sin(t * 2 + i) * 3); ctx.stroke();
      ctx.fillStyle = '#3d3a68'; ctx.fillRect(-64, 4, 128, 12); ctx.fillStyle = '#2b2850'; ctx.fillRect(-58, 16, 8, 60); ctx.fillRect(50, 16, 8, 60);
      // monitor
      ctx.fillStyle = '#16152e'; rr(-30, -92 + 56, 60, 40, 4); ctx.fill();
      ctx.restore();
    }
    // big flatline monitor
    ctx.fillStyle = '#0d1a14'; rr(670, 120, 220, 140, 10); ctx.fill(); ctx.strokeStyle = '#3c5a47'; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = '#46ff9a'; ctx.lineWidth = 2.5; ctx.beginPath(); const off = (t * 70) % 200;
    for (let x = 0; x <= 200; x += 4) { const px = 680 + x, v = (Math.abs(x - off) < 6) ? -14 : 0; if (x) ctx.lineTo(px, 190 + v + Math.sin(x * 0.2) * 0.6); else ctx.moveTo(px, 190); } ctx.stroke();
    ctx.fillStyle = '#46ff9a'; ctx.beginPath(); ctx.arc(680 + off, 190, 4, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(70,255,154,.25)'; for (let g = 140; g < 250; g += 22) ctx.fillRect(680, g, 200, 1);
    // fog
    for (let i = 0; i < 6; i++) { const x = ((t * (8 + i * 3) + i * 220) % (W + 500)) - 250, y = 330 + (i % 3) * 50; const fg = ctx.createRadialGradient(x, y, 10, x, y, 220); fg.addColorStop(0, 'rgba(190,230,190,.16)'); fg.addColorStop(1, 'rgba(190,230,190,0)'); ctx.fillStyle = fg; ctx.fillRect(x - 220, y - 220, 440, 440); }
    for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(220,255,210,.5)'; ctx.fillRect((hash(i) * W + t * 6 * (1 + hash(i + 1))) % W, (hash(i + 2) * 480 + Math.sin(t + i) * 12), 2, 2); }
    vignette('rgba(2,12,6,A)', 0.75);
  }

  // 5. ACQUI-HIRE: contract signed, stamp slams
  function acqui(t) {
    ctx.fillStyle = grad(['#0a2552', '#1668b0', '#4fb5ea']); ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 1; for (let i = 0; i < 20; i++) { const x = ((i * 60 + t * 10) % 1000) - 20; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(0, i * 56); ctx.lineTo(W, i * 56); ctx.stroke(); }
    const slam = clamp((t - 2.8) / 0.25, 0, 1), shake = t > 2.8 && t < 3.3 ? (3.3 - t) * 14 : 0;
    ctx.save(); ctx.translate(Math.sin(t * 90) * shake, Math.cos(t * 80) * shake);
    // tower
    const tx = 640, tw = 190; ctx.fillStyle = '#dff1ff'; ctx.fillRect(tx, 70, tw, 400);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 5; c++) { const sh = 0.5 + 0.5 * Math.sin(t * 1.2 + r * 0.6 + c); ctx.fillStyle = 'rgba(' + (80 + sh * 100 | 0) + ',' + (160 + sh * 60 | 0) + ',235,1)'; ctx.fillRect(tx + 8 + c * 36, 80 + r * 28, 30, 22); }
    ctx.fillStyle = '#9fb8d6'; ctx.fillRect(tx - 6, 62, tw + 12, 12); ctx.fillRect(tx + 90, 20, 8, 46);
    ctx.fillStyle = '#ffc233'; ctx.beginPath(); ctx.arc(tx + 94, 18, 7 + Math.sin(t * 5) * 1.5, 0, TAU); ctx.fill();
    ctx.fillStyle = '#0a2552'; ctx.beginPath(); ctx.arc(tx + 94, 46, 14, 0, TAU); ctx.fill(); txt('B', tx + 94, 52, 17, '#fff');
    // small startup building
    ctx.fillStyle = '#ff6b35'; rr(120, 350, 190, 120, 8); ctx.fill(); ctx.fillStyle = '#ffd1bd'; ctx.fillRect(110, 340, 210, 12);
    for (let c = 0; c < 3; c++) { ctx.fillStyle = '#ffe58a'; ctx.fillRect(140 + c * 52, 372, 34, 32); }
    ctx.fillStyle = '#7a2a0b'; ctx.fillRect(200, 424, 30, 46);
    ctx.fillStyle = '#ffffff'; ctx.globalAlpha = slam > 0 ? 0.9 : 1; rr(150, 318, 130, 22, 6); ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = '#0a2552'; ctx.font = '15px "Lilita One",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(slam > 0 ? 'BIGCO' : 'STARTUP', 215, 335);
    ctx.fillStyle = '#0a1d40'; ctx.fillRect(0, 470, W, 70);
    // coins flowing from tower to founder
    if (t > 2.9) for (let i = 0; i < 9; i++) { const p = ((t * 0.35 + i / 9) % 1), x = 640 - p * 360, y = 300 - Math.sin(p * Math.PI) * 120 + p * 140; coin(x, y, 11, t * 6 + i); }
    // contract
    ctx.save(); ctx.translate(480, 285); ctx.rotate(Math.sin(t * 0.8) * 0.02);
    ctx.fillStyle = 'rgba(0,0,0,.3)'; rr(-118, -134, 250, 310, 10); ctx.fill();
    ctx.fillStyle = '#fffdf5'; rr(-125, -140, 250, 310, 10); ctx.fill();
    ctx.fillStyle = '#c8c3de'; for (let i = 0; i < 9; i++) ctx.fillRect(-98, -108 + i * 18, i % 3 === 2 ? 120 : 196, 6);
    ctx.fillStyle = '#7a73b8'; ctx.fillRect(-98, -128, 80, 8);
    ctx.strokeStyle = '#2d2a55'; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const sig = [[-90, 120], [-76, 90], [-66, 125], [-54, 92], [-40, 120], [-26, 98], [-12, 124], [8, 94], [22, 118], [40, 104], [58, 114], [80, 100]];
    const prog = clamp((t - 0.9) / 1.7, 0, 1), cnt = prog * (sig.length - 1);
    ctx.beginPath(); ctx.moveTo(sig[0][0], sig[0][1]); for (let i = 1; i <= Math.floor(cnt); i++) ctx.lineTo(sig[i][0], sig[i][1]);
    let penX = sig[Math.floor(cnt)][0], penY = sig[Math.floor(cnt)][1];
    if (Math.floor(cnt) < sig.length - 1) { const f = cnt - Math.floor(cnt), a = sig[Math.floor(cnt)], b = sig[Math.floor(cnt) + 1]; penX = a[0] + (b[0] - a[0]) * f; penY = a[1] + (b[1] - a[1]) * f; ctx.lineTo(penX, penY); } ctx.stroke();
    ctx.strokeStyle = '#2d2a55'; ctx.beginPath(); ctx.moveTo(-98, 134); ctx.lineTo(98, 134); ctx.stroke();
    if (prog < 1) { ctx.save(); ctx.translate(penX, penY); ctx.rotate(0.9); ctx.fillStyle = '#ffc233'; ctx.fillRect(-3, -50, 6, 46); ctx.fillStyle = '#2d2a55'; ctx.beginPath(); ctx.moveTo(-3, -4); ctx.lineTo(3, -4); ctx.lineTo(0, 4); ctx.fill(); ctx.restore(); }
    ctx.restore();
    if (t > 2.8) { const sc = 2.4 - 1.4 * slam; ctx.save(); ctx.translate(480, 255); ctx.rotate(-0.22); ctx.scale(sc, sc); ctx.globalAlpha = slam; ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 8; rr(-150, -42, 300, 84, 10); ctx.stroke(); txt('ACQUIRED', 0, 18, 56, '#ff3b5c'); ctx.restore(); ctx.globalAlpha = 1;
      if (t < 3.7) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - (t - 2.8) / 0.9) + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(480, 255, (t - 2.8) * 520, 0, TAU); ctx.stroke(); } }
    ctx.restore();
    if (t > 3) for (let i = 0; i < 50; i++) { const age = t - 3, x = 480 + (hash(i) - 0.5) * 900 * Math.min(1, age * 0.8), y = 200 + age * (60 + hash(i + 3) * 80) - Math.sin(Math.min(age, 1.2) * 2.6) * 170 * hash(i + 5); ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 + i); ctx.fillStyle = ['#ffc233', '#fff', '#ff4f8b', '#35e0a1'][i % 4]; ctx.fillRect(-5, -3, 10, 6); ctx.restore(); }
  }

  // 6. BURNOUT: red room, racing clock, coffee tower
  function burnout(t) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.fillStyle = grad(['#2a0a14', '#6e1b1d', '#8a2a1c']); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#3a0f14'; ctx.fillRect(0, 400, W, 140);
    // racing clock
    const cx = 190, cy = 160; ctx.fillStyle = '#ffe8d0'; ctx.beginPath(); ctx.arc(cx, cy, 96, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a0f14'; ctx.lineWidth = 8; ctx.stroke();
    ctx.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); ctx.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); ctx.stroke(); }
    ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t * 0.9) * 50, cy + Math.sin(t * 0.9) * 50); ctx.stroke();
    ctx.strokeStyle = '#ff3b5c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(t * 9) * 80, cy + Math.sin(t * 9) * 80); ctx.stroke();
    // battery
    const bw = 130 * Math.max(0.04, 1 - t / 7); ctx.strokeStyle = '#ffe8d0'; ctx.lineWidth = 5; rr(700, 60, 150, 56, 10); ctx.stroke(); ctx.fillStyle = '#ffe8d0'; ctx.fillRect(850, 76, 10, 24);
    ctx.fillStyle = bw < 40 ? '#ff3b5c' : '#ffc233'; rr(710, 70, Math.max(6, bw), 36, 6); ctx.fill();
    // desk and slumped person
    ctx.fillStyle = '#5a2020'; ctx.fillRect(250, 380, 560, 22); ctx.fillStyle = '#3d1414'; ctx.fillRect(280, 402, 16, 100); ctx.fillRect(764, 402, 16, 100);
    ctx.fillStyle = '#15123b'; rr(560, 270, 150, 110, 8); ctx.fill(); ctx.fillStyle = 'rgba(255,59,92,' + (0.35 + 0.25 * pulse) + ')'; rr(570, 280, 130, 90, 4); ctx.fill();
    ctx.fillStyle = '#ff9a9a'; for (let i = 0; i < 5; i++) ctx.fillRect(582, 292 + i * 15, 60 + hash(i) * 50, 5);
    ctx.fillStyle = '#ff4f8b'; rr(380, 300, 120, 86, 30); ctx.fill();
    const hb = Math.sin(t * 1.4) * 2; ctx.fillStyle = '#f1c9a5'; ctx.beginPath(); ctx.arc(455, 346 + hb, 30, 0, TAU); ctx.fill(); ctx.fillStyle = '#2b1d17'; ctx.beginPath(); ctx.arc(455, 340 + hb, 31, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.strokeStyle = '#2a1d3a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(440, 348 + hb); ctx.lineTo(452, 350 + hb); ctx.moveTo(462, 349 + hb); ctx.lineTo(474, 347 + hb); ctx.stroke();
    ctx.fillStyle = '#f1c9a5'; rr(400, 372, 110, 16, 8); ctx.fill();
    for (let i = 0; i < 5; i++) { const ph = (t * 0.8 + i * 0.2) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#ffd0b0'; ctx.beginPath(); ctx.arc(430 + i * 14, 300 - ph * 70, 8 + ph * 10, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    txt('zzZ', 520 + Math.sin(t) * 6, 290 - ((t * 20) % 40), 30, 'rgba(255,232,208,.8)');
    // coffee cups tower
    const cups = Math.min(18, Math.floor(t * 2.4));
    for (let i = 0; i < cups; i++) { const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2), col = i - row * (row + 1) / 2, x = 840 - row * 14 + col * 28, y = 380 - row * 30; ctx.fillStyle = i % 3 === 0 ? '#ff6b35' : '#ffe8d0'; ctx.beginPath(); ctx.moveTo(x - 11, y - 26); ctx.lineTo(x + 11, y - 26); ctx.lineTo(x + 8, y); ctx.lineTo(x - 8, y); ctx.fill(); ctx.fillStyle = '#4a2b1c'; ctx.fillRect(x - 10, y - 26, 20, 5); }
    // flames
    for (let i = 0; i < 26; i++) { const x = i * 38 - 10, h = 40 + 36 * Math.abs(Math.sin(t * 5 + i * 1.3)) + hash(i) * 30; ctx.fillStyle = i % 2 ? '#ff6b35' : '#ff3b5c'; ctx.beginPath(); ctx.moveTo(x, 540); ctx.quadraticCurveTo(x + 10, 540 - h * 0.6, x + 19 + Math.sin(t * 6 + i) * 6, 540 - h); ctx.quadraticCurveTo(x + 28, 540 - h * 0.5, x + 38, 540); ctx.fill(); ctx.fillStyle = '#ffd86b'; ctx.beginPath(); ctx.moveTo(x + 8, 540); ctx.quadraticCurveTo(x + 14, 540 - h * 0.35, x + 19, 540 - h * 0.55); ctx.quadraticCurveTo(x + 26, 540 - h * 0.3, x + 30, 540); ctx.fill(); }
    for (let i = 0; i < 60; i++) { const x = (hash(i) * W + Math.sin(t + i) * 24), y = 540 - ((t * (30 + hash(i + 3) * 60) + hash(i + 5) * 560) % 560); ctx.globalAlpha = 0.8; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(x, y, 1.5 + hash(i + 8) * 2, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
    for (let i = 0; i < 7; i++) { const x = hash(i + 30) * W, y = ((t * 40 + hash(i) * 600) % 640) - 60; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t + i) * 0.6); ctx.fillStyle = 'rgba(255,240,220,.9)'; ctx.fillRect(-14, -18, 28, 36); ctx.fillStyle = '#c8a98c'; for (let q = 0; q < 4; q++) ctx.fillRect(-9, -12 + q * 8, 18, 3); ctx.restore(); }
    vignette('rgba(30,0,0,A)', 0.55 + 0.25 * pulse);
  }

  // A shared cinematic pass gives each ending a clear entrance and keeps
  // the six distinct illustrations feeling like scenes from one game.
  const mood = {
    bankrupt: ['#ff5875', '#8799ff'], bootstrapped: ['#ffd66f', '#ff8b4c'],
    funded: ['#bd8cff', '#53d8ff'], zombie: ['#a8e7a4', '#eddf83'],
    acquihire: ['#7be0ff', '#ffc86b'], burnout: ['#ff674f', '#ffd06b']
  };
  function cinematic(t) {
    const colors = mood[key] || ['#ffc233', '#ff4f8b'];
    const glow = ctx.createRadialGradient(W / 2, H * .52, 100, W / 2, H * .52, 620);
    glow.addColorStop(0, 'rgba(0,0,0,0)'); glow.addColorStop(1, key === 'burnout' ? 'rgba(10,0,0,.34)' : 'rgba(8,5,24,.32)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    const bar = 42 * (1 - clamp(t / 1.1, 0, 1));
    ctx.fillStyle = 'rgba(5,5,14,.94)'; ctx.fillRect(0, 0, W, bar + 8); ctx.fillRect(0, H - bar - 8, W, bar + 8);
    // Small colored motes drift in the foreground; their palette follows the ending.
    for (let i = 0; i < 30; i++) {
      const phase = (t * (12 + hash(i + 91) * 22) + hash(i + 121) * 620) % 620;
      const x = hash(i + 33) * W + Math.sin(t * 1.1 + i) * 16;
      const y = H - phase;
      ctx.globalAlpha = (0.18 + 0.32 * Math.abs(Math.sin(t * 2 + i))) * clamp(phase / 70, 0, 1);
      ctx.fillStyle = colors[i % 2];
      const size = i % 5 === 0 ? 4 : 2;
      ctx.fillRect(x, y, size, size);
    }
    ctx.globalAlpha = 1;
    if (t < .42) { ctx.globalAlpha = (1 - t / .42) * .28; ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
    // Restrained pixel frame to finish the scene without covering its action.
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    for (let x = 12; x < W; x += 32) { ctx.fillRect(x, 8, 12, 3); ctx.fillRect(x, H - 11, 12, 3); }
    // A short checkerboard reveal makes every ending arrive like a new game area loading in.
    if (t < .82) {
      for (let gy = 0; gy < 15; gy++) for (let gx = 0; gx < 24; gx++) {
        const delay = hash(gx * 37 + gy * 71 + (key || '').length * 13) * .42;
        const alpha = 1 - clamp((t - delay) / .38, 0, 1);
        if (alpha <= 0) continue;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = (gx + gy) % 3 === 0 ? colors[0] : '#110d1e';
        ctx.fillRect(gx * 40, gy * 36, 40, 36);
      }
      ctx.globalAlpha = 1;
    }
  }

  const DRAW = { bankrupt, bootstrapped: hero, funded, zombie, acquihire: acqui, burnout };
  function fit() { if (!cv) return; const w = cv.clientWidth || 640, dpr = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(w * dpr); if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(pw * 9 / 16); } }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    if (!cv || !cv.isConnected || cv.offsetParent === null || document.hidden) return;
    const t = (ts - t0) / 1000, output = ctx;
    pixelCtx.setTransform(pixelCanvas.width / W, 0, 0, pixelCanvas.height / H, 0, 0);
    pixelCtx.clearRect(0, 0, W, H); pixelCtx.imageSmoothingEnabled = false; ctx = pixelCtx;
    const pulse = key === 'burnout' ? Math.sin(t * 3) * .004 : Math.sin(t * 1.1) * .002;
    const hit = key === 'acquihire' && t > 2.8 && t < 3.3 ? (3.3 - t) * 7 : 0;
    ctx.save();
    ctx.translate(W / 2 + Math.sin(t * 70) * hit, H / 2 + Math.cos(t * 62) * hit);
    ctx.scale(1 + pulse, 1 + pulse); ctx.translate(-W / 2, -H / 2);
    try { DRAW[key](t); cinematic(t); } catch (e) { /* keep animating */ }
    ctx.restore();
    ctx = output; output.setTransform(1, 0, 0, 1, 0, 0); output.imageSmoothingEnabled = false;
    output.clearRect(0, 0, cv.width, cv.height); output.drawImage(pixelCanvas, 0, 0, cv.width, cv.height);
  }
  function start(canvas, k) {
    stop(); cv = canvas; ctx = cv.getContext('2d');
    if (!pixelCanvas) { pixelCanvas = document.createElement('canvas'); pixelCanvas.width = 480; pixelCanvas.height = 270; pixelCtx = pixelCanvas.getContext('2d', { alpha: false }); }
    key = k; t0 = performance.now(); fit();
    if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(cv); }
    raf = requestAnimationFrame(frame);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; if (ro) { ro.disconnect(); ro = null; } }
  return { start, stop, DRAW };
})();
