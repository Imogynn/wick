// Items, projectiles, props, particles and decorations.
const PropArt = (() => {
  const { blob, rr, poly, soft, line, lin, rad, flame, hash } = Paint;
  const TAU = Math.PI * 2;

  function torch(c, i) {                                     // 0-2 burning, 3 unlit, 4-11 smooth flame loop. origin = old 8x16 frame's centre
    const lit = i !== 3;
    rr(c, -2.6, 4.4, 5.2, 1.3, 0.6, lin(c, -2, 0, 2, 0, ['#46527a', '#a9b9e0', '#39446a']));
    c.beginPath(); c.moveTo(-1, 8); c.lineTo(1, 8); c.lineTo(2, 0.6); c.lineTo(-2, 0.6); c.closePath(); c.fillStyle = lin(c, -2, 0, 2, 0, ['#3a2417', '#8a5a34', '#4a2e1c']); c.fill();
    rr(c, -2.9, -0.4, 5.8, 2, 0.8, lin(c, -3, 0, 3, 0, ['#4d5b86', '#c2d0f0', '#414d76']));
    if (lit) flame(c, 0, 0.3, 9.5, i >= 4 ? (i - 4) / 8 : i / 3); else { soft(c, [[-1.8, -0.2], [-1.2, -2], [0.2, -2.6], [1.5, -1.8], [1.8, -0.2]], '#1d1512'); blob(c, 0.4, -1.4, 0.4, 0.3, '#7a3418'); }
  }
  function candle(c, i) {                                    // 0 unlit, 1.. lit loop. origin = bottom centre
    const g = lin(c, -5, 0, 5, 0, ['#7c5510', '#ffe08a', '#a8761a', '#6a4708']);
    rr(c, -5.4, -1.6, 10.8, 1.6, 0.8, g); rr(c, -1.6, -3.4, 3.2, 2.2, 0.6, g); rr(c, -3.6, -4.4, 7.2, 1.5, 0.75, g);
    rr(c, -2.4, -15.2, 4.8, 11.4, 1, lin(c, -2.4, 0, 2.4, 0, ['#d8c9a4', '#fffaf0', '#f3e7c8', '#b9a67c']));
    if (i) rr(c, -2.4, -15.2, 4.8, 5, 1, lin(c, 0, -15.2, 0, -10, ['rgba(255,190,80,.75)', 'rgba(255,190,80,0)']));
    [[-1.9, 4.4], [0.7, 2.6], [1.9, 5.6]].forEach(([x, l]) => line(c, [[x, -14.8], [x, -14.8 + l]], 1.1, '#fffaf0')); blob(c, 0, -15.1, 2.4, 0.7, '#fff6dc');
    line(c, [[0, -15.2], [0.2, -16.8]], 0.45, '#2a1a14'); if (i) flame(c, 0.1, -16, 8.4, (i - 1) / 8);
  }
  function cane(c, stripe = '#e8323c') {
    const path = () => { c.beginPath(); c.moveTo(2, 5.4); c.lineTo(2, -2.4); c.arc(-0.4, -2.4, 2.4, 0, Math.PI, true); c.lineTo(-2.8, -1.4); };
    c.lineCap = 'round'; path(); c.lineWidth = 2.3; c.strokeStyle = '#fff8f0'; c.stroke();
    c.save(); path(); c.setLineDash([1.5, 1.7]); c.lineCap = 'butt'; c.lineWidth = 2.3; c.strokeStyle = stripe; c.stroke(); c.restore();
    c.beginPath(); c.moveTo(1.4, 5); c.lineTo(1.4, -2.2); c.arc(-0.4, -2.4, 1.9, 0, Math.PI * 1.15, true); c.lineWidth = 0.45; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
    soft(c, [[2, 0.6], [4.4, -1], [4.2, 1.6]], '#3f9457'); soft(c, [[2, 0.6], [-0.4, -0.8], [-0.2, 1.8]], '#2f7a47'); blob(c, 2, 0.6, 0.8, 0.8, '#ffd75a');
  }
  function cookie(c, [hi, mid, lo] = ['#e8a35c', '#b5702f', '#7c4517']) {
    const g = rad(c, -1, -2, 9, [[0, hi], [0.7, mid], [1, lo]]);
    line(c, [[-3.6, 0], [3.6, 0]], 2.5, g); line(c, [[-0.6, 1.4], [-2, 4.4]], 2.6, g); line(c, [[0.6, 1.4], [2, 4.4]], 2.6, g); blob(c, 0, 1, 2.3, 2.6, g); blob(c, 0, -3.1, 2.9, 2.7, g);
    const ic = '#fff8ea'; line(c, [[-4, -0.9], [-3.5, 0], [-4, 0.9]], 0.45, ic); line(c, [[4, -0.9], [3.5, 0], [4, 0.9]], 0.45, ic); line(c, [[-3, 4], [-2, 4.3], [-1.3, 4.9]], 0.45, ic); line(c, [[3, 4], [2, 4.3], [1.3, 4.9]], 0.45, ic);
    blob(c, -1, -3.5, 0.42, 0.5, '#2a1208'); blob(c, 1, -3.5, 0.42, 0.5, '#2a1208'); c.beginPath(); c.arc(0, -2.7, 1.2, 0.3, Math.PI - 0.3); c.lineWidth = 0.42; c.lineCap = 'round'; c.strokeStyle = ic; c.stroke();
    blob(c, 0, 0.2, 0.55, 0.55, '#e8323c'); blob(c, 0, 1.8, 0.55, 0.55, '#3fb86a');
  }
  function heart(c, i) {                                     // 0 full, 1 empty, 2 half
    const path = () => { c.beginPath(); c.moveTo(0, 3); c.bezierCurveTo(-5.4, -0.6, -3.7, -4.1, -1.7, -3.2); c.quadraticCurveTo(-0.4, -2.8, 0, -1.6); c.quadraticCurveTo(0.4, -2.8, 1.7, -3.2); c.bezierCurveTo(3.7, -4.1, 5.4, -0.6, 0, 3); c.closePath(); };
    path(); c.fillStyle = 'rgba(12,14,34,.78)'; c.fill(); c.lineWidth = 0.55; c.strokeStyle = i === 1 ? '#59628c' : '#ffd6c0'; c.stroke();
    if (i !== 1) { c.save(); path(); c.clip(); if (i === 2) { c.beginPath(); c.rect(-5, -5, 5, 10); c.clip(); } c.fillStyle = rad(c, -1.3, -1.8, 6, [[0, '#ff9a8a'], [0.35, '#f5404a'], [1, '#8e1030']]); c.fillRect(-5, -5, 10, 10); blob(c, -1.6, -1.8, 0.9, 0.5, 'rgba(255,255,255,.8)', -0.5); c.restore(); }
  }
  function star(c) {
    const p = (r1, r2) => Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? r2 : r1; return [Math.cos(a) * r, Math.sin(a) * r]; });
    poly(c, p(7.8, 3.5), '#c9821a'); poly(c, p(7.1, 3.1), rad(c, -1, -1.5, 8, [[0, '#fffbe0'], [0.4, '#ffdf70'], [1, '#f0a020']]));
    p(7.1, 3.1).forEach(([x, y], k) => { if (k % 2 === 0) line(c, [[0, 0], [x * 0.9, y * 0.9]], 0.3, 'rgba(255,255,240,.8)'); });
  }
  function sign(c, bare) {                                         // bottom centre
    line(c, [[0.2, 0], [0, -9]], 1.9, '#4a2c18'); line(c, [[-0.2, 0], [-0.4, -9]], 0.6, '#8a5a34');
    soft(c, [[-7.6, -14.2], [0, -14.8], [7.4, -14.4], [7.8, -10.6], [7.2, -6.8], [0, -6.4], [-7.4, -6.9], [-7.8, -10.4]], lin(c, 0, -15, 0, -6, ['#b87a42', '#8a5229', '#58311a']));
    [[-12, 0.3], [-9.2, 0.25]].forEach(([y, w]) => line(c, [[-6.6, y], [0, y + 0.3], [6.6, y]], w, 'rgba(40,20,8,.55)')); [-5.8, 5.8].forEach(x => blob(c, x, -10.6, 0.5, 0.5, '#2f1a0d'));
    if (!bare) soft(c, [[-7.8, -13.6], [-4, -15.8], [1, -15.2], [5, -16], [7.8, -13.8], [3, -13.6], [-2, -13.9]], '#f4f8ff');
    c.font = '900 7px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffe08a'; c.fillText('!', 0, -8);
  }
  function orb(c, i) {
    const a = i / 8 * TAU; blob(c, 0, 0, 7.6, 7.6, rad(c, 0, 0, 7.6, [[0, 'rgba(120,255,235,.85)'], [0.4, 'rgba(70,170,220,.45)'], [1, 'rgba(110,60,230,0)']]));
    blob(c, 0, 0, 3.7, 3.7, rad(c, -0.8, -0.8, 4.4, [[0, '#ffffff'], [0.35, '#8ffff0'], [0.75, '#27a99c'], [1, '#5a35c0']]));
    [0, 1, 2].forEach(k => { const q = a + k * TAU / 3; c.beginPath(); c.arc(0, 0, 4.7, q, q + 1.2); c.lineWidth = 0.6; c.lineCap = 'round'; c.strokeStyle = '#d8b8ff'; c.stroke(); });
  }
  function fire(c, i) {                                      // flies right; ball sits a little ahead of centre
    const t = i / 6 * TAU; for (let k = 0; k < 3; k++) { const l = 13 - k * 3.4, w = 3.7 - k * 0.95, s = Math.sin(t + k) * 1.2;
      c.beginPath(); c.moveTo(2 - l, s); c.bezierCurveTo(-3, -w * 0.5 + s * 0.4, -1, -w, 2.4, -w); c.arc(2.4, 0, w, -Math.PI / 2, Math.PI / 2); c.bezierCurveTo(-1, w, -3, w * 0.5 + s * 0.4, 2 - l, s); c.fillStyle = ['rgba(255,88,20,.8)', '#ffae34', '#fff0a8'][k]; c.fill(); }
    blob(c, 3, 0, 1.6, 1.5, '#ffffff');
  }
  function tree(c, lit) {                                    // 48x72, top-left origin
    const X = 24; rr(c, 21, 56, 6, 9, 1, lin(c, 21, 0, 27, 0, ['#3a2114', '#8a5a34', '#4a2c18']));
    rr(c, 14, 62, 20, 10, 2, lin(c, 14, 0, 34, 0, ['#6e1420', '#e0444a', '#8e1c28'])); rr(c, 13, 61, 22, 2.6, 1.2, lin(c, 13, 0, 35, 0, ['#a8761a', '#ffe08a', '#a8761a'])); rr(c, 22.6, 62, 2.8, 10, 0, '#ffd75a');
    for (let k = 7; k >= 0; k--) {
      const top = 3 + k * 6, hh = 13, w = 5 + k * 2.55, n = 5 + k * 2, pts = [[X, top - 1]];
      for (let j = 0; j <= n; j++) { const q = 1 - j / n * 2, y = top + hh - Math.pow(Math.abs(q), 2) * 2.6; pts.push([X + q * w, y + 1.4]); if (j < n) pts.push([X + (1 - (j + 0.5) / n * 2) * w * 0.98, y - 1.6]); }
      poly(c, pts, lin(c, X - w, 0, X + w, 0, lit ? ['#15492a', '#2f8a4c', '#4fb264', '#1f6337'] : ['#0d2c1c', '#1d5233', '#2c6d42', '#133b25']));
      for (let j = 0; j < n * 3; j++) { const q = (hash(k, j, 3) * 2 - 1) * 0.85, y = top + 3 + hash(k, j, 4) * (hh - 5), x = X + q * w * (y - top) / hh; line(c, [[x, y], [x + q * 2, y + 2.2]], 0.45, lit ? 'rgba(150,230,140,.5)' : 'rgba(110,180,130,.28)'); }
      for (let j = 0; j <= n; j += 2) { const q = 1 - j / n * 2, y = top + hh - q * q * 2.6; blob(c, X + q * w * 0.93, y, 1.7, 0.8, 'rgba(240,247,255,.92)', q * 0.4); }
    }
    for (let k = 1; k < 7; k++) { const y = 9 + k * 7, w = 3 + k * 2.4; c.beginPath(); c.moveTo(X - w, y); c.quadraticCurveTo(X + 1, y + 7, X + w, y + 2); c.lineWidth = 0.7; c.strokeStyle = lit ? '#ffd75a' : '#7c6330'; c.stroke(); }
    const col = ['#ff5b55', '#ffd75a', '#4be0c8', '#ffffff', '#ff9f3a', '#c58bff'];
    for (let k = 0; k < 40; k++) { const y = 12 + hash(k, 7) * 44, x = X + (hash(k, 8) * 2 - 1) * (1.5 + (y - 6) * 0.34), q = col[k % 6]; if (lit) blob(c, x, y, 3, 3, rad(c, x, y, 3, [[0, Paint.css(q, 0.8)], [1, Paint.css(q, 0)]])); blob(c, x, y, 1, 1, lit ? q : Paint.mix(q, '#1a2030', 0.62)); blob(c, x - 0.3, y - 0.3, 0.3, 0.3, 'rgba(255,255,255,.7)'); }
  }

  // ---- wall dressing (lit by the world lights) ----
  function banner(c) {                                       // top centre
    line(c, [[-7.6, 1.4], [7.6, 1.4]], 1.1, '#d9a838'); [-7.8, 7.8].forEach(x => blob(c, x, 1.4, 1, 1, '#ffe08a'));
    const sh = [[-5.8, 1.8], [5.8, 1.8], [5.8, 28], [0, 23.4], [-5.8, 28]]; poly(c, sh, lin(c, -6, 0, 6, 0, ['#5c101c', '#c23440', '#8e1e2c', '#b52c3a', '#4e0e18'])); c.save(); c.clip(); line(c, [[-5.2, 0], [-5.2, 27.4], [0, 22.6], [5.2, 27.4], [5.2, 0]], 0.7, '#e2b04a'); c.restore();
    rr(c, -1.3, 11, 2.6, 7, 0.5, '#ffedbe'); soft(c, [[0, 4.6], [2, 8.4], [0, 10.6], [-2, 8.4]], '#ffb93a'); rr(c, -3, 18.2, 6, 0.9, 0.4, '#e2b04a');
  }
  function chain(c) { for (let y = 0; y < 16; y += 4) { c.beginPath(); c.ellipse(0, y + 1.8, y % 8 ? 0.55 : 1.4, 2.4, 0, 0, TAU); c.lineWidth = 0.8; c.strokeStyle = lin(c, -1.5, 0, 1.5, 0, ['#4a5680', '#a9b8dc']); c.stroke(); } }
  const garY = x => 3 + 5 * Math.sin(Math.PI * x / 16);
  function garland(c) {                                      // one 16-wide swag, top-left origin
    for (let k = 0; k < 90; k++) { const x = hash(k, 21) * 16, y = garY(x) + (hash(k, 22) - 0.5) * 2, a = hash(k, 23) * TAU; line(c, [[x, y], [x + Math.cos(a) * 2, y + Math.sin(a) * 2]], 0.55, ['#1e5a34', '#317a48', '#56a565'][k % 3]); }
    const red = '#d8343c'; soft(c, [[0, 3], [2.8, 1], [3, 5]], red); line(c, [[0.4, 3.4], [1.4, 6.6]], 0.9, '#a81f2c'); soft(c, [[16, 3], [13.2, 1], [13, 5]], red); line(c, [[15.6, 3.4], [14.6, 6.6]], 0.9, '#a81f2c');
  }
  const bulbs = [[3.4, '#ff6a55'], [6.4, '#ffd75a'], [9.6, '#5be8d0'], [12.6, '#ff9f3a']];
  function stocking(c) { line(c, [[0, 0], [0, 3]], 0.6, '#a9b8dc'); soft(c, [[-2.4, 4], [2.6, 4], [2.6, 9.6], [6, 11.8], [5.2, 14.6], [0, 14.6], [-2.4, 12]], lin(c, -2, 4, 5, 14, ['#ef4a4a', '#8e1826'])); rr(c, -3.2, 2.6, 6.4, 3, 1.4, '#f4f8ff'); soft(c, [[3.4, 11], [6.2, 11.6], [5.4, 14.7], [3.2, 14.6]], '#f4f8ff'); }
  function holly(c) { [[-1, -0.35], [1, 0.35]].forEach(([s, r]) => { c.save(); c.translate(0, 0); c.rotate(r); poly(c, [[0, 0], [s * 1.6, -1.8], [s * 2.6, -0.9], [s * 4, -2], [s * 4.8, -0.7], [s * 6.6, 0], [s * 4.8, 0.7], [s * 4, 2], [s * 2.6, 0.9], [s * 1.6, 1.8]], lin(c, 0, -2, 0, 2, ['#4da55f', '#1e5a34'])); line(c, [[0, 0], [s * 6, 0]], 0.25, '#a9dc9c'); c.restore(); }); [[-0.9, 0.2], [0.9, 0.1], [0, -1.2]].forEach(([x, y]) => { blob(c, x, y, 1, 1, '#e8323c'); blob(c, x - 0.3, y - 0.3, 0.3, 0.3, '#ffd0c8'); }); }
  function bones(c) { CharArt.boneDraw(c, -2.4, -1.2, 0.08, 7); CharArt.boneDraw(c, -0.6, -2, -0.45, 6); blob(c, 4, -3, 2.8, 2.6, rad(c, 3.4, -4, 4, [[0, '#fffbe8'], [1, '#a29474']])); blob(c, 3.4, -3, 0.75, 0.85, '#1a1420'); blob(c, 5.4, -3, 0.65, 0.8, '#1a1420'); rr(c, 2.8, -1.2, 2.8, 1.2, 0.4, '#d8cba8'); }
  function web(c) { const n = 5; for (let k = 0; k < n; k++) { const a = k / (n - 1) * Math.PI / 2; line(c, [[0, 0], [Math.cos(a) * 15, Math.sin(a) * 15]], 0.25, 'rgba(210,225,255,.55)'); } for (let r = 4; r < 15; r += 3) { c.beginPath(); for (let k = 0; k < n - 1; k++) { const a = k / (n - 1) * Math.PI / 2, b = (k + 1) / (n - 1) * Math.PI / 2, m = (a + b) / 2; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.quadraticCurveTo(Math.cos(m) * r * 0.82, Math.sin(m) * r * 0.82, Math.cos(b) * r, Math.sin(b) * r); } c.lineWidth = 0.22; c.strokeStyle = 'rgba(210,225,255,.5)'; c.stroke(); } }
  function stubs(c, i) { [[-3, 4.4, 1.3], [0.4, 7, 1.6], [3.6, 3, 1.2]].forEach(([x, h, w], k) => { rr(c, x - w, -h, w * 2, h, 0.6, lin(c, x - w, 0, x + w, 0, ['#cdbd96', '#fff8e4', '#a8966c'])); flame(c, x, -h - 0.3, 3.4 + (k % 2) * 0.6, ((i + k * 3) % 8) / 8); }); }

  // ---- traps, lights and prizes ----
  function plankRaft(c, w, cracked) {                        // centred
    rr(c, -w / 2, -3, w, 6, 1.4, lin(c, 0, -3, 0, 3, cracked ? ['#8a6a4a', '#5c4028', '#2c1a10'] : ['#8b93a8', '#565e74', '#252a3a']));
    for (let x = -w / 2 + 8; x < w / 2 - 2; x += 8) line(c, [[x, -2.6], [x + (cracked ? hash(x, 2) * 2 - 1 : 0), 2.8]], 0.6, 'rgba(8,8,16,.75)');
    if (cracked) for (let k = 0; k < 5; k++) { const x = -w / 2 + 3 + hash(k, 4) * (w - 8); line(c, [[x, -3], [x + 1.6, -1], [x + 0.6, 0.6], [x + 2.4, 2.6]], 0.55, '#120a08'); }
    else [-w / 2 + 3, w / 2 - 3].forEach(x => blob(c, x, 0, 1.1, 1.1, '#c2cbe0'));
  }
  function blade(c) {
    rr(c, -1.2, -14, 2.4, 10, 0.8, lin(c, -1, 0, 1, 0, ['#4a5068', '#a8b2cc', '#3c4258']));
    c.beginPath(); c.moveTo(-12, -6); c.quadraticCurveTo(-5, -2.5, 0, -6); c.quadraticCurveTo(5, -2.5, 12, -6); c.quadraticCurveTo(13, 9, 0, 11); c.quadraticCurveTo(-13, 9, -12, -6); c.closePath(); c.fillStyle = lin(c, 0, -6, 0, 11, ['#3a4056', '#76809c', '#e4ecff']); c.fill();
    c.beginPath(); c.moveTo(-8, 6.4); c.quadraticCurveTo(0, 10.6, 8, 6.4); c.lineWidth = 0.7; c.strokeStyle = '#ffffff'; c.stroke(); soft(c, [[3, 7], [6, 5], [7.4, 7], [5, 8.6]], '#6e1420'); blob(c, 0, -4, 1.8, 1.8, '#8a7444');
  }
  function thorns(c) {                                       // the bed the plant grows from: fat vines, hooked thorns, leaves. bottom centre, 16 wide
    for (let k = 0; k < 4; k++) { const x = -8 + k * 4.6 + hash(k, 31) * 2, h = 5 + hash(k, 32) * 6, b = (hash(k, 33) - 0.5) * 9, p = [[x, 1], [x + b * 0.6, -h * 0.6], [x + b, -h]]; line(c, p, 2.6, '#0e2018'); line(c, p, 1.6, '#2f7a4a'); line(c, p, 0.5, '#7fd08a');
      for (let j = 0; j < 3; j++) { const q = 0.25 + j * 0.28, tx = x + b * q, ty = -h * q, d = j % 2 ? 1 : -1; poly(c, [[tx, ty - 1], [tx + d * 3.2, ty - 1.8], [tx, ty + 0.9]], '#ff8fb4'); } }
    [[-5, -1, -0.5], [3, -1, 0.5]].forEach(([x, y, r]) => { c.save(); c.translate(x, y); c.rotate(r); soft(c, [[0, 1], [-2.6, -3], [0, -8], [2.6, -3]], lin(c, -2, 0, 2, 0, ['#1c5a38', '#4fae62'])); line(c, [[0, 0], [0, -7]], 0.4, '#a6e69a'); c.restore(); });
  }
  // The pod. Faces right, hinged at (0,0); a = how far the mouth is open, 0-1
  function podHead(c, a) {
    const up = -a * 0.72 - 0.05, dn = a * 0.52 + 0.05;
    const jaw = (r, k) => { c.save(); c.rotate(r); c.scale(1, k); // upper jaw drawn upwards, lower is the same thing mirrored and slimmer
      soft(c, [[-5, 2.5], [-7, -5], [-1, -12], [10, -13], [20, -8.5], [24.5, -2], [22, 0.6], [9, 0.2]], lin(c, 0, -13, 0, 2, ['#9be07a', '#3f9a52', '#1a5238']));
      [[1, -8, 1.7], [7, -10, 1.3], [12, -7, 1.9], [17, -7.6, 1.1], [4, -4.4, 1.2], [18, -4, 1]].forEach(([x, y, q]) => blob(c, x, y, q * 1.25, q, '#7a2f78'));
      line(c, [[-3, -7], [4, -11.3], [12, -11.6]], 0.7, 'rgba(230,255,190,.6)');
      for (let q = 0; q < 7; q++) { const x = 5 + q * 2.75, l = q === 5 || q === 1 ? 5.6 : 4; poly(c, [[x - 1.3, 0.4], [x + 1.3, 0.4], [x + 0.2, l]], '#fff6dc'); }
      line(c, [[1, 0.3], [9, 0.4], [18, 0.3], [23.6, -1.4]], 2.5, '#b02a62'); line(c, [[2, -0.3], [9, -0.3], [18, -0.5], [23, -1.9]], 0.9, '#ff86ae'); c.restore(); };
    if (a > 0.04) { const R = 20, q = r => [Math.cos(r) * R, Math.sin(r) * R]; poly(c, [[-2, 0], q(up), [R * 1.02, 0], q(dn)], rad(c, 2, 0, 21, [[0, '#12020a'], [0.55, '#5c0f2c'], [1, '#a32648']]));
      c.save(); c.rotate(dn * 0.55); soft(c, [[2, -0.6], [10, -2.2], [17 + a * 3, -1 - a * 2], [17, 1.4], [9, 1.8], [2, 1.4]], lin(c, 0, -2, 0, 2, ['#ff8aa6', '#c23a62'])); c.restore(); }
    jaw(dn, -0.8); jaw(up, 1);
    [[-5, -5, -2.5], [-7, 0, 3.1], [-5, 5, 2.4]].forEach(([x, y, r]) => { c.save(); c.translate(x, y); c.rotate(r); soft(c, [[-1, 0], [3, -2.4], [8.5, 0], [3, 2.4]], lin(c, 0, -2, 0, 2, ['#5cbf66', '#1f6840'])); c.restore(); });
  }
  // a slab of old masonry nobody else notices, standing surface at y = -3
  function secret(c) {
    soft(c, [[-16, -3], [16, -3], [15.4, 0.6], [11, 2.4], [7, 4.8], [2, 3], [-4, 5.6], [-9, 2.8], [-15, 1.4]], lin(c, 0, -3, 0, 5, ['#8b97b4', '#4c5670', '#262c3e']));
    [[-8, -3, -7, 2.6], [1, -3, 0.4, 2.8], [9, -3, 9.6, 2.2]].forEach(([a, b, d, e]) => line(c, [[a, b], [d, e]], 0.5, '#20263a')); line(c, [[-15.6, -2.7], [15.6, -2.7]], 0.9, '#dfe8fa');
    [[-12, 3], [-3, 6], [5, 4.4], [12, 2.8]].forEach(([x, l]) => line(c, [[x, 1], [x + 0.5, 1 + l]], 0.5, '#3f6b4c'));
  }
  // 0 shut, 1 open and playing
  function musicbox(c, i) {
    rr(c, -5.5, -7, 11, 7, 1, lin(c, 0, -7, 0, 0, ['#b8433f', '#6e1c26'])); line(c, [[-5.4, -4.6], [5.4, -4.6]], 0.6, '#e6c266'); blob(c, 0, -3, 1, 1, '#e6c266'); line(c, [[5.5, -3.4], [7.3, -3.4], [7.3, -5.2]], 0.7, '#e6c266'); blob(c, 7.3, -5.4, 0.8, 0.8, '#fff2c0');
    if (!i) { rr(c, -6, -8.8, 12, 2.4, 1, '#d2605a'); return; }
    c.save(); c.translate(-5.4, -7.4); c.rotate(-1.15); rr(c, 0, -1.6, 11.4, 2.2, 1, '#d2605a'); c.restore(); line(c, [[0.6, -7], [0.6, -9]], 0.6, '#e6c266'); poly(c, [[-2, -8.6], [3.2, -8.6], [0.6, -11.4]], '#3f9457'); blob(c, 0.6, -11.6, 0.7, 0.7, '#ffe48a');
  }
  function note(c) { blob(c, -1, 2, 1.5, 1.1, '#ffffff', -0.35); line(c, [[0.3, 1.8], [0.3, -3.4], [2.6, -2]], 0.7, '#ffffff'); }

  // a ball of fir twigs wound with tinsel; the little lights sit in it at SPRIG
  const SPRIG = [[-4.2, -2], [3.6, -3.6], [1, 4.2]];
  function sprig(c) {
    const h = Paint.hash; line(c, [[0, -12], [0, -7]], 0.6, '#35503f'); blob(c, 0, 0, 7.4, 7.2, '#0f2a1c');
    for (let k = 0; k < 150; k++) { const a = h(k, 1) * TAU, r = Math.sqrt(h(k, 2)) * 8.2, d = a + (h(k, 3) - 0.5) * 1.5, l = 2.8, x = Math.cos(a) * r, y = Math.sin(a) * r; line(c, [[x, y], [x + Math.cos(d) * l, y + Math.sin(d) * l]], 0.6, ['#1e5232', '#2f7a45', '#4a9a5a', '#16402a'][k % 4]); }
    [[-1, '#e9eefc', -3.2], [1, '#d8b45a', 1.2], [-1, '#e9eefc', 5]].forEach(([dir, col, y0], q) => { const p = []; for (let t = -1; t <= 1.01; t += 0.125) p.push([t * Math.sqrt(Math.max(4, 72 - y0 * y0)), y0 + dir * t * 2.4 + (1 - t * t) * 1.8]); line(c, p, 0.45, col); p.forEach(([x, y], k) => { const a = h(k, q, 7) * TAU; line(c, [[x - Math.cos(a) * 1.1, y - Math.sin(a) * 1.1], [x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1]], 0.3, col); }); });
  }
  function fairy(c) { blob(c, 0, 0, 1.5, 1.5, rad(c, -0.4, -0.4, 2, [[0, '#ffffff'], [0.6, '#e2e2e2'], [1, '#9a9a9a']])); blob(c, -0.5, -0.5, 0.45, 0.45, '#ffffff'); }

  // the one who sleeps in a stocking: 0-3 scampering, 4 falling, 5 caught
  function elf(c, i) {
    const w = i < 4 ? Math.sin(i * Math.PI / 2 + 0.6) : 0, up = i < 4 ? -Math.abs(w) * 0.8 : 0, skin = '#f0bb90';
    const leg = (x, f) => { line(c, [[x, -3.4 + up], f], 1.3, '#d8434a'); line(c, [[f[0] - 0.5, f[1]], [f[0] + 1.6, f[1] - 0.1], [f[0] + 2, f[1] - 1]], 0.9, '#3a2a1c'); };
    if (i === 4) { leg(-0.9, [-2.6, -1.6]); leg(0.9, [2.6, -2]); } else if (i === 5) { leg(-0.9, [-1.2, -0.4]); leg(0.9, [1, -0.4]); } else { leg(-0.9, [-0.8 - w * 2.6, -0.4 - Math.max(0, w) * 1.4]); leg(0.9, [0.8 + w * 2.6, -0.4 - Math.max(0, -w) * 1.4]); }
    const hands = i === 4 ? [[-4, -9], [4, -9.4]] : i === 5 ? [[-1, -6.6], [2.2, -7]] : [[-2.6 * w - 0.4, -4.6], [2.6 * w + 0.6, -4.6]]; hands.forEach(h => { line(c, [[0, -6.2 + up], h], 1.1, '#2c7a42'); blob(c, h[0], h[1], 0.7, 0.7, skin); });
    soft(c, [[-1.5, -7 + up], [-2.3, -2.9 + up], [0, -2.3 + up], [2.3, -2.9 + up], [1.5, -7 + up]], lin(c, -2, 0, 2, 0, ['#1f6636', '#49a860', '#2c7a42'])); line(c, [[-1.9, -4 + up], [1.9, -4 + up]], 0.6, '#d8b45a');
    c.save(); c.translate(0.2, -8.6 + up); [[-1, -2.2], [1, 2.2]].forEach(([d, x]) => poly(c, [[x * 0.8, -0.6], [d * 4.6, -1.6], [x * 0.8, 0.9]], skin)); blob(c, 0, 0, 2.5, 2.2, rad(c, 0.4, -0.6, 3.4, [[0, '#ffdcb8'], [1, '#d99a6c']])); [0.1, 1.5].forEach(x => blob(c, x, -0.1, i === 5 ? 0.55 : 0.36, i === 5 ? 0.65 : 0.45, '#1a1210')); blob(c, 0.9, 1, i >= 4 ? 0.6 : 0.5, i >= 4 ? 0.6 : 0.25, '#8a2a2a');
    soft(c, [[-2.7, -0.9], [-1.8, -2.8], [-3.2 - w * 0.6, -5.2], [1, -3.6], [2.7, -1]], lin(c, -2, -5, 2, -1, ['#ff6a5c', '#a81c2c'])); line(c, [[-2.7, -1], [2.7, -1]], 0.9, '#fff8ee'); blob(c, -3.2 - w * 0.6, -5.2, 0.75, 0.75, '#ffd75a'); c.restore();
  }
  // Stuffed animals, sitting, 20 wide, feet at y = 9. Button eyes, stitches, a ribbon
  function stuffy(c, kind, [hi, mid, lo], ribbon) {
    const fur = (x, y, rx, ry) => blob(c, x, y, rx, ry, rad(c, x - rx * 0.35, y - ry * 0.45, Math.max(rx, ry) * 1.5, [[0, hi], [0.55, mid], [1, lo]]));
    const eye = x => { blob(c, x, -4.2, 0.95, 1, '#15121a'); blob(c, x - 0.3, -4.6, 0.3, 0.3, '#ffffff'); };
    if (kind === 'duck') {
      soft(c, [[-5, 2], [-9.6, -1.4], [-8, 4], [-5, 6]], mid); fur(0, 4, 6.6, 5); fur(1.2, -4, 4.7, 4.5); soft(c, [[-4.6, 2.4], [0.6, 1.8], [0.4, 5], [-3, 6.4]], lo); line(c, [[-3.8, 3.4], [-1, 3.3]], 0.4, hi);
      soft(c, [[4.6, -4.4], [8.8, -3.6], [9, -2.5], [4.8, -1.8]], '#f08a24'); line(c, [[5, -3], [8.6, -3]], 0.4, '#8a4410'); eye(2.9); [-2.6, 2.6].forEach(x => soft(c, [[x - 2.4, 9], [x, 7.2], [x + 2.6, 9], [x, 9.6]], '#f08a24')); line(c, [[0.4, -8.2], [-0.6, -10]], 0.8, mid);
    } else {
      if (kind === 'bunny') [[-2.3, -0.16], [2.5, 0.3]].forEach(([x, r]) => { c.save(); c.translate(x, -7); c.rotate(r); fur(0, -3, 1.75, 4.6); blob(c, 0, -2.8, 0.85, 3.3, '#f2a3b4'); c.restore(); });
      else [-4, 4].forEach(x => { fur(x, -7.6, 2.2, 2.2); blob(c, x, -7.4, 1.1, 1.1, lo); });
      [-5.4, 5.4].forEach(x => fur(x, 3.2, 1.9, 3)); fur(0, 4, 5.4, 5); blob(c, 0, 4.6, 3.3, 3.5, hi); fur(0, -4, 5.2, 4.5);
      [-3.9, 3.9].forEach(x => { fur(x, 7.8, 2.5, 2.1); blob(c, x, 8, 1.2, 1.1, kind === 'bunny' ? '#f2a3b4' : lo); }); blob(c, 0, -2.5, 2.3, 1.7, hi); blob(c, 0, -3.3, 0.95, 0.65, kind === 'bunny' ? '#e07a92' : '#2a1a18'); line(c, [[0, -2.8], [0, -1.9]], 0.35, '#3a2420'); line(c, [[-1.1, -1.9], [0, -1.4], [1.1, -1.9]], 0.35, '#3a2420'); [-2.3, 2.3].forEach(eye);
      for (let y = 2.2; y < 7; y += 1.5) line(c, [[-0.5, y], [0.5, y + 0.3]], 0.3, lo);
    }
    poly(c, [[0, 0.4], [-3.4, -1], [-3.2, 2]], ribbon); poly(c, [[0, 0.4], [3.4, -1], [3.2, 2]], ribbon); blob(c, 0, 0.45, 0.95, 0.9, ribbon); blob(c, -0.2, 0.2, 0.35, 0.3, 'rgba(255,255,255,.6)');
  }
  const STUFFED = [['bunny', ['#fff6ea', '#ecd9c4', '#b89a84'], '#d23a4a'], ['bear', ['#c98a56', '#96592f', '#5c321a'], '#3aa860'], ['duck', ['#fff0a0', '#ffd23a', '#d0901c'], '#3a7ad2'], ['bunny', ['#cfd6e6', '#8f9ab4', '#59627c'], '#f2c83c'], ['bear', ['#ffe0a0', '#e0a84a', '#9a6a22'], '#a03ac0'], ['bear', ['#ffffff', '#dce6f4', '#9aaac6'], '#d23a4a']];

  return { garY, bulbs, SPRIG,
    build(s) {
      const item = { outline: 0.4, hd: 8 }, S = Paint.sheet, I = Paint.image;
      S(s, 'torch', 16, 28, 12, torch, { ox: 8, oy: 14 }); S(s, 'candle', 16, 30, 9, candle, { ox: 8, oy: 30 }); S(s, 'heart', 10, 9, 3, heart, { ox: 5, oy: 5, hd: 8 });
      I(s, 'cane', 12, 14, c => cane(c), { ox: 6, oy: 7, ...item }); I(s, 'cookie', 12, 14, c => cookie(c), { ox: 6, oy: 7, ...item }); I(s, 'sign', 20, 20, c => sign(c), { ox: 10, oy: 20, outline: 0.4 }); I(s, 'signBare', 20, 20, c => sign(c, true), { ox: 10, oy: 20, outline: 0.4 });
      S(s, 'orb', 16, 16, 8, orb, { ox: 8, oy: 8 }); S(s, 'fire', 26, 14, 6, fire, { ox: 13, oy: 7 }); S(s, 'tree', 48, 72, 2, (c, i) => tree(c, !!i), {});
      I(s, 'spear', 20, 6, c => CharArt.spearDraw(c, 9, 3, 0, 15), { outline: 0.3 }); I(s, 'bone', 12, 8, c => CharArt.boneDraw(c, 6, 4, 0, 6), { outline: 0.3 });
      I(s, 'shard', 14, 8, c => { blob(c, 7, 4, 7, 4, rad(c, 7, 4, 7, [[0, 'rgba(130,220,255,.6)'], [1, 'rgba(100,190,255,0)']])); poly(c, [[1.5, 4], [5, 1.9], [13, 4], [5, 6.1]], lin(c, 0, 2, 0, 6, ['#ffffff', '#8bd8ff', '#3b8fe0'])); line(c, [[4, 3.6], [11, 3.9]], 0.4, '#ffffff'); }, {});
      I(s, 'shadowhand', 30, 18, c => { c.shadowColor = '#000'; c.shadowBlur = 5; c.translate(0, 9); [[-3.6, -7, -4.4], [-1.4, -3.4, -1.2], [1, 0.6, 2.2], [2.6, 4.2, 6.2]].forEach(([a, b, d]) => line(c, [[11, a * 0.6], [19, b], [26, d]], 1.5, '#04040c')); soft(c, [[0, -1.6], [8, -2.4], [14, -3.6], [15, 3.4], [8, 2.4], [0, 1.4]], '#04040c'); }, {});
      I(s, 'eyes', 12, 6, c => [2.6, 9.4].forEach(x => { blob(c, x, 3, 2.6, 2.6, rad(c, x, 3, 2.6, [[0, 'rgba(190,210,255,.7)'], [1, 'rgba(150,180,255,0)']])); blob(c, x, 3, 1.3, 0.8, '#eef4ff'); blob(c, x, 3, 0.35, 0.75, '#1a2040'); }), {});
      I(s, 'crumble', 36, 10, c => plankRaft(c, 32, true), { ox: 18, oy: 5, outline: 0.3 }); I(s, 'mover', 52, 10, c => plankRaft(c, 48, false), { ox: 26, oy: 5, outline: 0.3 }); I(s, 'blade', 30, 30, blade, { ox: 15, oy: 15, outline: 0.35 });
      I(s, 'icicle', 12, 20, c => { poly(c, [[2, 0], [10, 0], [7.6, 8], [6, 18], [4.2, 8]], lin(c, 2, 0, 10, 0, ['#5e86b4', '#e8f8ff', '#4a6e9c'])); line(c, [[5, 1], [5.6, 12]], 0.6, '#ffffff'); }, {}); I(s, 'thorns', 22, 18, thorns, { ox: 11, oy: 16 });
      STUFFED.forEach(([k, fur, rib], i) => I(s, 'stuffy' + i, 24, 36, c => stuffy(c, k, fur, rib), { ox: 12, oy: 18, outline: 0.4, hd: 8 })); S(s, 'pod', 56, 56, 7, (c, i) => podHead(c, i / 6), { ox: 18, oy: 28, rim: 0.4, outline: 0.45, hd: 6 }); I(s, 'secret', 36, 16, secret, { ox: 18, oy: 8, outline: 0.35, hd: 8 }); S(s, 'musicbox', 20, 16, 2, musicbox, { ox: 10, oy: 14, outline: 0.35, rim: 0.3, hd: 8 }); I(s, 'note', 8, 9, note, { ox: 4, oy: 5, hd: 8 }); I(s, 'sprig', 26, 26, sprig, { ox: 13, oy: 13, outline: 0.3, rim: 0.3, hd: 8 }); I(s, 'fairy', 5, 5, fairy, { ox: 2.5, oy: 2.5, hd: 12 }); S(s, 'elf', 14, 16, 6, elf, { ox: 7, oy: 14, outline: 0.35, rim: 0.3, hd: 8 });
      I(s, 'caneMint', 12, 14, c => cane(c, '#1f9a5a'), { ox: 6, oy: 7, ...item }); I(s, 'cookiePink', 12, 14, c => cookie(c, ['#ffc0d0', '#e0708e', '#9a3a58']), { ox: 6, oy: 7, ...item });
      I(s, 'd-banner', 18, 30, banner, { ox: 9 }); I(s, 'd-chain', 6, 16.5, chain, { ox: 3 }); I(s, 'd-garland', 20, 14, garland, { ox: 2, oy: 2 }); I(s, 'd-stocking', 14, 16, stocking, { ox: 6 }); I(s, 'd-holly', 16, 10, holly, { ox: 8, oy: 5 }); I(s, 'd-bones', 16, 8, bones, { ox: 8, oy: 7.6 }); I(s, 'd-web', 16, 16, web, {}); S(s, 'd-stubs', 14, 14, 8, stubs, { ox: 7, oy: 14 });
      // light & particles
      const glow = (k, sz, stops) => I(s, k, sz, sz, c => blob(c, sz / 2, sz / 2, sz / 2, sz / 2, rad(c, sz / 2, sz / 2, sz / 2, stops)), { hd: 4 });
      glow('glow', 64, [[0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,.62)'], [0.35, 'rgba(255,255,255,.24)'], [0.65, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']]);
      glow('lmask', 64, [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,.8)'], [0.55, 'rgba(255,255,255,.38)'], [0.78, 'rgba(255,255,255,.1)'], [1, 'rgba(255,255,255,0)']]);
      glow('eye', 6, [[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,255,255,.95)'], [0.32, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]);
      I(s, 'slash', 40, 40, c => { c.beginPath(); c.arc(16, 20, 17, -1.15, 1.05); c.arc(9, 19, 20, 0.85, -0.95, true); c.closePath(); c.fillStyle = lin(c, 0, 3, 0, 37, ['rgba(220,232,255,0)', '#ffffff', 'rgba(190,205,240,.1)']); c.fill(); }, {});
      glow('px', 3, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]);
      I(s, 'puff', 48, 48, c => { for (let k = 0; k < 16; k++) { const a = hash(k, 51) * TAU, d = hash(k, 52) * 13, r = 7 + hash(k, 53) * 6, x = 24 + Math.cos(a) * d, y = 24 + Math.sin(a) * d; blob(c, x, y, r, r, rad(c, x - 1, y - 2, r, [[0, 'rgba(255,255,255,.34)'], [0.6, 'rgba(230,236,255,.16)'], [1, 'rgba(220,228,255,0)']])); } }, {});
      I(s, 'ray', 64, 64, c => { c.fillStyle = lin(c, 0, 0, 64, 0, ['rgba(255,255,255,0)', 'rgba(255,255,255,.7)', 'rgba(255,255,255,.35)', 'rgba(255,255,255,.8)', 'rgba(255,255,255,0)']); c.fillRect(0, 0, 64, 64); c.globalCompositeOperation = 'destination-in'; c.fillStyle = lin(c, 0, 0, 0, 64, [[0, 'rgba(0,0,0,0)'], [0.22, 'rgba(0,0,0,.9)'], [0.55, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 64, 64); }, { hd: 2 });
      I(s, 'ringfx', 64, 64, c => { c.beginPath(); c.arc(32, 32, 27, 0, TAU); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)'; c.shadowColor = '#fff'; c.shadowBlur = 14; c.stroke(); }, {});
      I(s, 'burst', 48, 48, c => { const st = (n, a, b) => Array.from({ length: n * 2 }, (_, k) => { const q = k * Math.PI / n, r = (k % 2 ? b : a) * (0.86 + hash(k, n) * 0.18); return [24 + Math.cos(q) * r, 24 + Math.sin(q) * r]; }); poly(c, st(12, 24, 14), '#1c0a18'); poly(c, st(12, 22, 13), lin(c, 0, 0, 0, 48, ['#ff8a3a', '#e0243c'])); poly(c, st(12, 18, 11), lin(c, 0, 8, 0, 40, ['#fff6b0', '#ffc23c'])); blob(c, 24, 24, 9, 9, 'rgba(255,255,255,.65)'); }, {});
      I(s, 'crosshair', 24, 24, c => { c.shadowColor = 'rgba(255,190,80,.9)'; c.shadowBlur = 8; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(12, 12, 7, k * Math.PI / 2 + 0.3, k * Math.PI / 2 + 1.27); c.lineWidth = 1.4; c.lineCap = 'round'; c.strokeStyle = '#ffe08a'; c.stroke(); } blob(c, 12, 12, 1.2, 1.2, '#ffffff'); }, { hd: 6 });
    },
    buildBig(s) { const B = { hd: 11 }; Paint.sheet(s, 'candleBig', 16, 30, 9, candle, { ox: 8, oy: 30, ...B }); Paint.sheet(s, 'treeBig', 48, 72, 2, (c, i) => tree(c, !!i), { hd: 9 }); Paint.image(s, 'starBig', 18, 18, star, { ox: 9, oy: 9.4, hd: 10 }); },
    buildStar(s) { Paint.image(s, 'star', 18, 18, star, { ox: 9, oy: 9.4 }); },
  };
})();
