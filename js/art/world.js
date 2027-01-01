// Turns a Tiled map into a painted world. Collision still comes from the tile layers (hidden);
// this only reads them: organic terrain, a lit back wall with tall windows, parallax vistas, atmosphere.
const THEMES = [
  { sky: ['#0b1233', '#24407c', '#6f8fc4'], far: '#41609c', mid: '#223765', near: '#121d3e', wall: ['#4a5680', '#2c3558'], stone: ['#8493bd', '#4c5b88'], cap: 'snow', vista: 'peaks', ambient: 0x8088ac, ray: 0xa9c8ff, mist: 0x8fb0f0, mote: 0xffe0a0 },
  { sky: ['#190f33', '#5b2f66', '#d07a6a'], far: '#7c4870', mid: '#43264f', near: '#20132e', wall: ['#665072', '#3c2c4a'], stone: ['#9a88ae', '#5b4a72'], cap: 'snow', vista: 'castle', ambient: 0x8a80a4, ray: 0xffb98a, mist: 0xc79ae0, mote: 0xffc080 },
  { sky: ['#04181f', '#0d4a4e', '#3fae98'], far: '#1d6a66', mid: '#0f3d42', near: '#082126', wall: ['#3c6468', '#1f3a42'], stone: ['#6f9c9a', '#38605f'], cap: 'moss', vista: 'pipes', ambient: 0x74949a, ray: 0x8affdc, mist: 0x5fe0c0, mote: 0x8affdc },
  { sky: ['#081c48', '#1f6aa8', '#a8ecff'], far: '#4f9cd0', mid: '#25598f', near: '#12305c', wall: ['#4f7cae', '#2a4a7c'], stone: ['#8fc0e8', '#4777ae'], cap: 'ice', vista: 'crystals', aurora: true, ambient: 0x7f9ac4, ray: 0xc4f4ff, mist: 0xa8e4ff, mote: 0xd8f6ff },
  { sky: ['#0d1130', '#2b3a78', '#8a7cc0'], far: '#43508c', mid: '#232c5a', near: '#111735', wall: null, stone: ['#7d7a94', '#474560'], cap: 'grass', vista: 'forest', ambient: 0x8488b0, ray: 0xb8c0ff, mist: 0x9aa4f0, mote: 0xb8ff9a },
  { sky: ['#0a0f34', '#33357e', '#c08ab4'], far: '#575aa4', mid: '#2f3270', near: '#161a42', wall: ['#5a5890', '#343460'], stone: ['#9a9ac8', '#55568c'], cap: 'snow', vista: 'castle', aurora: true, ambient: 0x8a8cb8, ray: 0xffdca8, mist: 0xb8b0ff, mote: 0xffe0a0 },
];

// everything is soot-stained and drained of colour
THEMES.forEach(T => { const g = (c, t) => Paint.mix(c, '#0b0d14', t); T.sky = T.sky.map((c, i) => g(c, [0.6, 0.55, 0.5][i])); ['far', 'mid', 'near'].forEach(k => { T[k] = g(T[k], 0.45); }); if (T.wall) T.wall = T.wall.map(c => Paint.mix(c, '#3a3a40', 0.45)); T.stone = T.stone.map(c => Paint.mix(c, '#45454c', 0.45)); });

// Easter is painted in daylight: no soot, earth instead of masonry, and the dark only down the rabbit holes
const spring = (sky, far, mid, near, o = {}) => THEMES.push({ day: true, sky, far, mid, near, wall: null, stone: ['#b98656', '#7a5234'], cap: 'lawn', vista: 'meadow', ray: 0xfff2c0, mist: 0xfff4e0, mote: 0xfffbe0, petal: 0xffc4dc, ...o });
spring(['#4fa8e8', '#9ad6f6', '#fdf3d8'], '#9cc8b4', '#7cba74', '#4f9a52'); spring(['#58a4e4', '#aedcf4', '#ffe9e0'], '#a8c4c8', '#8cbc78', '#5a9a4c', { petal: 0xffffff });
spring(['#5f9be0', '#bcd8f4', '#ffe4c4'], '#b4c0c0', '#98b868', '#6a9644', { petal: 0xffe08a }); spring(['#5a5aa8', '#e08a90', '#ffd08a'], '#a87c98', '#86688a', '#4c5a5c', { ray: 0xffc890, mist: 0xffc8a8, petal: 0xffa8c0 });

const WorldArt = {
  // how much sky reaches each tile. It spills a few tiles into an opening and hardly at all through earth
  skylight(info) {
    const { W, H, solid } = info, L = new Float32Array(W * H), q = [];
    for (let x = 0; x < W; x++) for (let y = 0; y < H && !solid(x, y); y++) { L[y * W + x] = 1; q.push(y * W + x); }
    while (q.length) { const i = q.shift(), x = i % W, y = (i - x) / W, here = solid(x, y); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= W || b >= H) continue; const there = solid(a, b), v = L[i] - (here ? there ? 0.19 : 0.72 : there ? 0.02 : 0.17); if (v > L[b * W + a] + 0.001) { L[b * W + a] = v; q.push(b * W + a); } } }
    for (let i = 0; i < L.length; i++) if (solid(i % W, Math.floor(i / W))) L[i] = Math.max(L[i], 0.1); return L;
  },
  daySky(w, h, T) {
    const { lin, rad, blob, hash } = Paint, cv = Paint.canvas(w, h), c = cv.getContext('2d'), sx = w * 0.68, sy = h * 0.22; c.fillStyle = lin(c, 0, 0, 0, h, T.sky); c.fillRect(0, 0, w, h);
    blob(c, sx, sy, 260, 260, rad(c, sx, sy, 260, [[0, 'rgba(255,250,220,.85)'], [0.14, 'rgba(255,246,205,.45)'], [1, 'rgba(255,240,200,0)']])); blob(c, sx, sy, 30, 30, '#fffdf0');
    for (let k = 0; k < 9; k++) { const x = hash(k, 21) * w, y = h * (0.08 + hash(k, 22) * 0.42), s = 0.6 + hash(k, 23) * 0.9; for (const [dy, col] of [[5, 'rgba(190,212,236,.5)'], [0, 'rgba(255,255,255,.78)']]) for (let j = 0; j < 6; j++) blob(c, x + (j - 2.5) * 24 * s, y + dy * s - Math.sin(j / 5 * Math.PI) * 11 * s, (17 + hash(k, j, 24) * 11) * s, (11 + hash(k, j, 25) * 7) * s, col); }
    return cv;
  },
  // rolling hills with round trees; cottages in the middle distance; a hedge with painted eggs in it up close
  meadow(w, h, T, layer) {
    const { hash, noise, lin, blob, mix, poly } = Paint, hd = 2, cv = Paint.canvas(w * hd, h * hd), c = cv.getContext('2d'); c.scale(hd, hd); const col = [T.far, T.mid, T.near][layer], base = h * [0.6, 0.74, 0.9][layer], s = layer * 40 + 3, amp = [46, 30, 14][layer], top = x => base - noise(x / [130, 90, 60][layer], s) * amp - noise(x / 31, s + 1) * amp * 0.16;
    const egg = (x, y, r, hue) => { c.beginPath(); c.moveTo(x, y - r * 1.35); c.bezierCurveTo(x + r * 0.9, y - r * 1.2, x + r * 1.25, y + r, x, y + r); c.bezierCurveTo(x - r * 1.25, y + r, x - r * 0.9, y - r * 1.2, x, y - r * 1.35); c.fillStyle = hue; c.fill(); };
    const tree = (x, r) => { const y = top(x), g = mix(col, '#2c6a3a', [0.1, 0.3, 0.35][layer]), pink = hash(x | 0, s) > 0.6; c.fillStyle = mix(col, '#5a3a2a', 0.6); c.fillRect(x - r * 0.12, y - r * 1.2, r * 0.24, r * 1.4); const a = pink ? mix(col, '#ffb4d0', 0.6) : g; blob(c, x, y - r * 1.9, r, r * 0.95, a); blob(c, x - r * 0.6, y - r * 1.4, r * 0.7, r * 0.6, a); blob(c, x + r * 0.6, y - r * 1.45, r * 0.72, r * 0.6, a); blob(c, x - r * 0.25, y - r * 2.15, r * 0.55, r * 0.45, mix(a, '#ffffff', 0.22)); };
    for (let k = 0, x = 10; x < w; k++) { tree(x, [7, 14, 22][layer] * (0.7 + hash(k, s) * 0.6)); x += [34, 70, 150][layer] * (0.5 + hash(k, s, 1)); }
    if (layer === 1) for (let k = 0, x = 60; x < w; k++) { const y = top(x) + 3; c.fillStyle = mix(col, '#fff2d8', 0.7); c.fillRect(x - 11, y - 15, 22, 17); poly(c, [[x - 15, y - 14], [x, y - 28], [x + 15, y - 14]], mix(col, '#c86a5a', 0.65)); c.fillStyle = mix(col, '#6a4a3a', 0.6); c.beginPath(); c.roundRect(x - 3, y - 9, 6, 11, [3, 3, 0, 0]); c.fill(); x += 170 + hash(k, s, 4) * 160; }
    c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 2) c.lineTo(x, top(x)); c.lineTo(w, h); c.fillStyle = lin(c, 0, base - amp, 0, h, [mix(col, '#ffffff', 0.25), col, mix(col, '#1c3a2a', 0.25)]); c.fill();
    if (layer === 2) for (let k = 0, x = 4; x < w; k++) { const r = 9 + hash(k, s, 7) * 8; blob(c, x, top(x) + 1, r, r * 0.8, mix(col, k % 2 ? '#2c6a3a' : '#8ac86a', 0.3)); if (hash(k, s, 8) > 0.72) egg(x + 4, top(x) - 1, 5, ['#f6a8c0', '#a8d8f6', '#ffe08a', '#c8a8f0'][k % 4]); x += r * 1.1; }
    return cv;
  },
  // standing just behind the path: blossom trees, a fence, flowers. And the earth at the back of every burrow
  meadowChunk(x0, w, info, T) {
    const hd = 2, { lin, hash, line, blob, mix } = Paint, { W, H, solid, sun } = info, h = H * 16, cv = Paint.canvas(w * hd, h * hd), c = cv.getContext('2d'); c.setTransform(hd, 0, 0, hd, -x0 * hd, 0);
    const shaft = (x, y) => solid(x, H - 1) && [-1, 1].every(d => { for (let i = 1; i < 4; i++) { if (solid(x + d * i, y)) return true; if (sun[y * W + x + d * i] < 0.999) return true; } return false; });
    const cave = (x, y) => x >= 0 && x < W && y >= 0 && y < H && !solid(x, y) && (sun[y * W + x] < 0.999 || shaft(x, y)), surf = x => { for (let y = 0; y < H; y++) if (solid(x, y)) return y * 16; return null; }, a = Math.max(0, Math.floor(x0 / 16) - 8), b = Math.min(W, Math.ceil((x0 + w) / 16) + 8);
    for (let x = a; x < b; x++) { const y = surf(x), q = hash(x, 401), px = x * 16 + 8; if (y == null || y > h - 40) continue; const flat = surf(x - 1) === y && surf(x + 1) === y;
      if (flat && q < 0.1) { const r = 24 + hash(x, 402) * 16, k = hash(x, 403), A = k > 0.45 ? ['#ffd8e8', '#f6a4c4', '#d878a0'] : ['#c4e88a', '#84c05a', '#4e8a44']; c.globalAlpha = 0.96; line(c, [[px, y + 2], [px + 3, y - r * 0.9], [px + (k - 0.5) * 16, y - r * 2]], 6, '#7a5138'); line(c, [[px + 1, y - r], [px + r * 0.5, y - r * 1.7]], 3, '#7a5138'); line(c, [[px, y - r * 0.8], [px - r * 0.5, y - r * 1.5]], 3, '#7a5138');
        for (let j = 0; j < 26; j++) { const an = hash(x, j, 404) * 6.28, d = Math.sqrt(hash(x, j, 405)) * r; blob(c, px + Math.cos(an) * d * 1.25, y - r * 2.1 + Math.sin(an) * d * 0.75, 7 + hash(x, j, 406) * 6, 6 + hash(x, j, 407) * 4, A[j < 9 ? 2 : j < 18 ? 1 : 0]); } c.globalAlpha = 1; }
      else if (flat && hash(Math.floor(x / 7), 408) < 0.45) { [3, 11].forEach(o => { c.beginPath(); c.roundRect(x * 16 + o, y - 17, 3.4, 19, [2, 2, 0, 0]); c.fillStyle = lin(c, 0, y - 17, 0, y, ['#fffaf0', '#d8cdbc']); c.fill(); }); c.fillStyle = '#efe6d6'; c.fillRect(x * 16 - 0.5, y - 13, 17, 2.4); c.fillRect(x * 16 - 0.5, y - 6.5, 17, 2.4); }
      if (flat && hash(x, 409) < 0.6) for (let j = 0; j < 4; j++) { const fx = x * 16 + hash(x, j, 410) * 16, fh = 5 + hash(x, j, 411) * 8, col = ['#ff8fb0', '#ffe066', '#ffffff', '#b89cf6', '#ff9a5a'][Math.floor(hash(x, j, 412) * 5)]; line(c, [[fx, y + 1], [fx + 0.6, y - fh]], 0.8, '#4e8a44'); for (let p = 0; p < 5; p++) blob(c, fx + 0.6 + Math.cos(p * 1.257) * 1.5, y - fh + Math.sin(p * 1.257) * 1.5, 1.15, 1.15, col); blob(c, fx + 0.6, y - fh, 0.9, 0.9, '#f6b02a'); } }
    // burrows: packed earth, roots, the odd pebble
    c.beginPath(); for (let x = a; x < b; x++) for (let y = 0; y < H; y++) if (cave(x, y)) { const l = cave(x - 1, y) || solid(x - 1, y), r = cave(x + 1, y) || solid(x + 1, y); c.roundRect(x * 16 - (l ? 2 : -3 + hash(y, x) * 5), y * 16 - 2, 16 + (l ? 2 : -3) + (r ? 2 : -2 - hash(y, x, 2) * 3), 20, 2); }
    c.fillStyle = '#6b4a34'; c.fill(); c.save(); c.clip(); for (let k = Math.floor(x0 / 9) - 2; k < (x0 + w) / 9 + 2; k++) for (let j = 0; j < h / 9; j++) { const q = hash(k, j, 420), x = k * 9 + q * 8, y = j * 9 + hash(k, j, 421) * 8; if (q > 0.35) blob(c, x, y, 3 + q * 5, 2 + q * 3, q > 0.7 ? 'rgba(150,108,74,.4)' : 'rgba(58,36,26,.4)'); if (q > 0.94) blob(c, x, y, 2.6, 2, '#a08c7a'); }
    for (let k = Math.floor(x0 / 37) - 1; k < (x0 + w) / 37 + 1; k++) { const x = k * 37 + hash(k, 430) * 20; for (let y = 0; y < H; y++) if (solid(Math.floor(x / 16), y) && cave(Math.floor(x / 16), y + 1)) { const L = 14 + hash(k, y, 431) * 34, Y = (y + 1) * 16 - 2; line(c, [[x, Y], [x + 5, Y + L * 0.5], [x - 2 + hash(k, 432) * 8, Y + L]], 1.7, '#4a3022'); line(c, [[x + 3, Y + L * 0.4], [x + 11, Y + L * 0.75]], 0.9, '#4a3022'); } } c.restore();
    return cv;
  },
  soil(c, x0, x1, h, cols, keep) {
    const { hash, mix, blob } = Paint; c.fillStyle = cols[1]; c.fillRect(x0 - 20, 0, x1 - x0 + 40, h);
    for (let k = Math.floor(x0 / 7) - 2; k * 7 < x1 + 14; k++) for (let j = 0; j * 7 < h; j++) { const q = hash(k, j, 501), x = k * 7 + q * 7, y = j * 7 + hash(k, j, 502) * 7; if (!keep(x - 6, y - 6, 12, 12)) continue; blob(c, x, y, 3 + q * 5, 2.4 + q * 3, mix(cols[1], q > 0.5 ? cols[0] : '#3c2418', 0.2 + hash(j, k, 503) * 0.45)); if (q > 0.9) { blob(c, x, y, 2.4, 1.9, '#8f7a68'); blob(c, x - 0.6, y - 0.6, 1.3, 0.9, '#c8b6a0'); } else if (q < 0.04) { blob(c, x, y, 1.6, 1.3, '#f2e8d4'); } }
  },
  // ---------- parallax ----------
  sky(w, h, T) {
    if (T.day) return this.daySky(w, h, T);
    const { rad, lin, blob, hash } = Paint, cv = Paint.canvas(w, h), c = cv.getContext('2d');
    c.fillStyle = lin(c, 0, 0, 0, h, T.sky); c.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) { const a = 0.25 + hash(i, 3) * 0.75; blob(c, hash(i, 1) * w, hash(i, 2) * h * 0.65, 0.4 + hash(i, 4) * 0.9, 0.4 + hash(i, 4) * 0.9, `rgba(255,255,255,${a})`); }
    if (T.aurora) { c.globalCompositeOperation = 'lighter'; for (let b = 0; b < 3; b++) for (let x = 0; x < w; x += 2) { const n = Paint.noise(x / 60, b + 40), y = h * (0.12 + b * 0.09) + Math.sin(x / 70 + b * 2) * 22 + n * 26, l = 60 + Paint.noise(x / 18, b + 50) * 90; c.fillStyle = lin(c, 0, y, 0, y + l, [`rgba(${[90, 120, 200][b]},${[255, 220, 130][b]},${[200, 255, 255][b]},${0.05 + n * 0.1})`, 'rgba(80,200,255,0)']); c.fillRect(x, y, 2, l); } c.globalCompositeOperation = 'source-over'; }
    const mx = w * 0.62, my = h * 0.24; blob(c, mx, my, 150, 150, rad(c, mx, my, 150, [[0, 'rgba(230,240,255,.55)'], [0.25, 'rgba(200,220,255,.2)'], [1, 'rgba(180,205,255,0)']]));
    blob(c, mx, my, 27, 27, rad(c, mx - 7, my - 8, 42, [[0, '#ffffff'], [0.6, '#eef2ff'], [1, '#b7c6ec']])); [[-9, 4, 6], [8, -7, 4], [6, 10, 5], [-4, -12, 3]].forEach(([x, y, r]) => blob(c, mx + x, my + y, r, r, 'rgba(150,170,215,.28)'));
    return cv;
  },
  // one silhouette strip; units, hd 2. layer 0 far .. 2 near
  strip(w, h, T, layer) {
    if (T.day) return this.meadow(w, h, T, layer);
    const { hash, noise, poly, lin, line, blob } = Paint, hd = 2, cv = Paint.canvas(w * hd, h * hd), c = cv.getContext('2d'); c.scale(hd, hd);
    const col = [T.far, T.mid, T.near][layer], hi = Paint.mix(col, T.sky[2], [0.45, 0.28, 0.14][layer]), base = h * [0.62, 0.74, 0.88][layer], s = layer * 100 + 7;
    c.fillStyle = lin(c, 0, base - 90, 0, h, [hi, col, Paint.mix(col, '#04060f', 0.35)]);
    const hills = (amp, freq) => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 2) c.lineTo(x, base - (noise(x / freq, s) * amp + noise(x / (freq * 0.35), s + 1) * amp * 0.3)); c.lineTo(w, h); c.fill(); };
    const pine = (x, y, H) => { for (let k = 0; k < 6; k++) { const t = y - H + k * H * 0.15, ww = H * (0.07 + k * 0.04); poly(c, [[x, t - H * 0.05], [x + ww, t + H * 0.2], [x, t + H * 0.15], [x - ww, t + H * 0.2]], c.fillStyle); } c.fillRect(x - H * 0.02, y - H * 0.2, H * 0.04, H * 0.25); };
    const tower = (x, W, H, roof) => { const g = c.fillStyle; c.fillRect(x - W / 2, base - H, W, h); if (roof) poly(c, [[x - W * 0.66, base - H], [x, base - H - W * 1.7], [x + W * 0.66, base - H]], g); else for (let q = -W / 2 - 1; q < W / 2; q += W / 4) c.fillRect(x + q, base - H - 5, W / 7, 6);
      if (layer < 2) for (let k = 0; k < H / 20; k++) if (hash(x, k, s) > 0.45) { const wy = base - H + 10 + k * 18, wx = x + (hash(k, x) - 0.5) * W * 0.5; blob(c, wx, wy, 6, 6, Paint.rad(c, wx, wy, 6, [[0, 'rgba(255,200,110,.5)'], [1, 'rgba(255,180,90,0)']])); c.beginPath(); c.roundRect(wx - 1.2, wy - 2.4, 2.4, 5, [1.2, 1.2, 0, 0]); c.fillStyle = '#ffd890'; c.fill(); } c.fillStyle = g; };
    const v = T.vista;
    if (v === 'peaks' || v === 'castle' || v === 'crystals') {
      if (layer === 0) { const g = c.fillStyle; for (let x = -40, k = 0; x < w + 60; k++) { const W = 70 + hash(k, s) * 80, H = 70 + hash(k, s, 1) * 80; const top = base - H, side = d => { const p = []; for (let q = 0; q <= 1.001; q += 0.05) p.push([x + d * (Math.pow(q, 1.15) * W * 1.25 + (q ? (noise(q * 14 + k * 9, s + d) - 0.5) * 9 : 0)), top + q * (H + 70)]); return p; }, Lf = side(-1), Rt = side(1), spine = []; for (let q = 0; q <= 1.001; q += 0.06) spine.push([x + (noise(q * 9, k + s) - 0.4) * W * 0.5 * q, top + q * (H + 70)]);
        poly(c, [...Lf, ...Rt.slice().reverse()], g); poly(c, [...spine, ...Rt.slice().reverse()], 'rgba(8,12,44,.26)');
        const cap = (edge, a) => { const n = 5, p = []; for (let i = 0; i <= n; i++) p.push(edge[i]); for (let i = n; i >= 0; i--) { const sp = spine[Math.min(i, spine.length - 1)]; p.push([sp[0] + (edge[i][0] - sp[0]) * (i % 2 ? 0.55 : 0.05), sp[1] + (i % 2 ? 7 : -3)]); } poly(c, p, Paint.css('#f2f6ff', a)); }; cap(Lf, 0.36); cap(Rt, 0.14);
        c.fillStyle = g; x += W * 0.75; } }
      else hills(28, 90);
    }
    if (v === 'peaks' && layer) for (let x = 4, k = 0; x < w; k++) { const q = c.fillStyle; pine(x, base - 8 + hash(k, s) * 14, (layer === 1 ? 34 : 62) * (0.7 + hash(k, s, 2) * 0.7)); c.fillStyle = q; x += (layer === 1 ? 9 : 19) * (0.6 + hash(k, s, 3) * 1.5); }
    if (v === 'castle' && layer) { for (let x = 20, k = 0; x < w; k++) { const W = (layer === 1 ? 16 : 26) * (0.8 + hash(k, s) * 0.8), H = (layer === 1 ? 40 : 30) + hash(k, s, 1) * (layer === 1 ? 90 : 70); tower(x, W, H, hash(k, s, 2) > 0.35); if (hash(k, s, 4) > 0.4) c.fillRect(x, base - H * 0.45, 52, h); x += 34 + hash(k, s, 3) * 50; } }
    if (v === 'crystals' && layer) for (let x = 0, k = 0; x < w; k++) { const H = (layer === 1 ? 50 : 80) * (0.5 + hash(k, s) * 1.2), r = (hash(k, s, 1) - 0.5) * 0.9, W = H * 0.14, g = c.fillStyle; [1, -1].forEach(up => { if (up < 0 && hash(k, s, 6) < 0.5) return; c.save(); c.translate(x, up > 0 ? base : -8); c.scale(1, up); c.rotate(r * up * 0.6); poly(c, [[-W, 20], [-W * 0.9, -H * 0.8], [0, -H], [W, -H * 0.7], [W, 20]], g); poly(c, [[-W * 0.9, -H * 0.8], [0, -H], [-W * 0.1, 10], [-W, 10]], Paint.css(hi, 0.65)); c.restore(); }); c.fillStyle = g; x += 14 + hash(k, s, 3) * 34; }
    if (v === 'forest') { if (layer === 0) hills(50, 120); for (let x = 0, k = 0; x < w; k++) { const q = c.fillStyle, W = [5, 9, 16][layer] * (0.7 + hash(k, s) * 0.8), sway = (hash(k, s, 1) - 0.5) * 30; c.beginPath(); c.moveTo(x - W, h); c.quadraticCurveTo(x - W * 0.4, h * 0.6, x - W * 0.35 + sway, -4); c.lineTo(x + W * 0.35 + sway, -4); c.quadraticCurveTo(x + W * 0.4, h * 0.6, x + W * 1.1, h); c.fill();
        for (let b = 0; b < 4; b++) { const y = h * (0.12 + hash(k, b, s) * 0.45), d = hash(b, k, s) > 0.5 ? 1 : -1, L = (18 + hash(k, b, s + 1) * 34) * (1 + layer * 0.4), bx = x + sway * (1 - y / h); line(c, [[bx, y], [bx + d * L * 0.55, y - L * 0.12], [bx + d * L, y - L * 0.45]], W * 0.22, col); line(c, [[bx + d * L * 0.55, y - L * 0.12], [bx + d * L * 0.75, y - L * 0.6]], W * 0.12, col); }
        c.fillStyle = q; x += [16, 34, 74][layer] * (0.7 + hash(k, s, 3) * 0.9); } }
    if (v === 'pipes') { hills(16, 60); for (let x = 10, k = 0; x < w; k++) { const q = c.fillStyle, W = [8, 15, 24][layer] * (0.8 + hash(k, s) * 0.6); c.fillRect(x - W / 2, -2, W, h); for (let y = 20; y < h; y += 46) c.fillRect(x - W * 0.72, y + hash(k, y) * 20, W * 1.44, W * 0.3); c.beginPath(); c.arc(x + 34, base * 0.55, 34, Math.PI, 0); c.lineWidth = W * 0.45; c.strokeStyle = col; c.stroke(); c.fillStyle = q; x += [44, 68, 110][layer] * (0.8 + hash(k, s, 3) * 0.6); } }
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, h * 0.4, 0, h, [Paint.css(T.sky[2], 0), Paint.css(T.sky[2], [0.42, 0.2, 0.05][layer])]); c.fillRect(0, 0, w, h);
    return cv;
  },

  // ---------- where the windows go: clear stretches between pillars and torches ----------
  windows(info) {
    const { W, H, solid, pillars, torches } = info, out = [];
    let run = 0;
    for (let x = 1; x <= W; x++) {
      const busy = x === W || pillars.has(x) || torches.some(t => Math.abs(t.x / 16 - 0.5 - x) < 1.4) || solid(x, 2);
      if (!busy) { run++; continue; }
      if (run >= 5) { const n = run >= 13 ? 2 : 1, w = Math.min(run / n - 1, 7); for (let k = 0; k < n; k++) { const cx = x - run + run / n * (k + 0.5); let b = H; for (let q = Math.floor(cx - w / 2); q <= cx + w / 2; q++) for (let y = 3; y < H; y++) if (solid(q, y)) { b = Math.min(b, y); break; } const top = 2.8, bot = Math.min(b - 2.6, top + 9.5 + (H > 20 ? 4 : 0)); if (bot - top > 4) out.push({ x: (cx - w / 2) * 16, w: w * 16, y: top * 16, h: (bot - top) * 16 }); } }
      run = 0;
    }
    return out;
  },
  arch(c, w, g = 0) { const x = w.x - g, W = w.w + g * 2, sp = w.y + Math.min(w.w * 0.62, w.h * 0.6), t = w.y - g * 1.2; c.beginPath(); c.moveTo(x, w.y + w.h + g); c.lineTo(x, sp); c.quadraticCurveTo(x + W * 0.04, t + (sp - t) * 0.32, x + W / 2, t); c.quadraticCurveTo(x + W * 0.96, t + (sp - t) * 0.32, x + W, sp); c.lineTo(x + W, w.y + w.h + g); c.closePath(); },

  // fit masonry of staggered blocks into a rectangle, identical wherever chunks overlap
  masonry(c, x0, x1, y0, y1, row, cols, seed, keep, dark) {
    const { hash, mix } = Paint;
    for (let r = Math.floor(y0 / row); r * row < y1; r++) {
      const W = row * 2.3, off = (r & 1) * W * 0.5 + hash(r, seed) * 6;
      for (let k = Math.floor((x0 - off) / W) - 1; k * W + off < x1; k++) {
        const j = q => (hash(r, q, seed) - 0.5) * W * 0.42, x = k * W + off + j(k), w = W + j(k + 1) - j(k), y = r * row, q = hash(k, r, seed + 5);
        if (keep && !keep(x, y, w, row)) continue;
        const col = mix(cols[1], cols[0], 0.15 + q * 0.7);
        c.beginPath(); c.roundRect(x + 0.45, y + 0.45, w - 0.9, row - 0.9, 1.4 + q); const g = c.createLinearGradient(0, y, 0, y + row); g.addColorStop(0, mix(col, '#ffffff', 0.2)); g.addColorStop(0.22, col); g.addColorStop(1, mix(col, '#080a1c', dark)); c.fillStyle = g; c.fill();
        c.fillStyle = 'rgba(8,10,28,.3)'; for (let d = 0; d < 4; d++) c.fillRect(x + 1 + hash(k, r, d) * (w - 3), y + 1 + hash(r, k, d) * (row - 3), 0.6 + hash(d, k) * 1.4, 0.6);
        if (q > 0.84) { c.beginPath(); c.moveTo(x + w * 0.3, y + 1); c.lineTo(x + w * 0.45, y + row * 0.4); c.lineTo(x + w * 0.38, y + row * 0.65); c.lineTo(x + w * 0.55, y + row - 1); c.lineWidth = 0.4; c.strokeStyle = 'rgba(6,8,24,.75)'; c.stroke(); }
      }
    }
  },

  wallChunk(x0, w, info, T, wins) {
    const hd = 2, { lin, hash, line } = Paint, h = info.H * 16, cv = Paint.canvas(w * hd, h * hd), c = cv.getContext('2d'); c.setTransform(hd, 0, 0, hd, -x0 * hd, 0);
    c.fillStyle = Paint.mix(T.wall[1], '#05060f', 0.6); c.fillRect(x0, 0, w, h);
    this.masonry(c, x0, x0 + w, 0, h, 13, T.wall, 31, null, 0.45);
    for (const p of info.pillars) { const x = p * 16 + 8; if (x < x0 - 20 || x > x0 + w + 20) continue;
      c.fillStyle = 'rgba(5,6,18,.4)'; c.fillRect(x - 13, 0, 30, h); c.fillStyle = lin(c, x - 9, 0, x + 9, 0, [Paint.mix(T.wall[1], '#05060f', 0.3), Paint.mix(T.wall[0], '#ffffff', 0.25), T.wall[0], Paint.mix(T.wall[1], '#05060f', 0.5)]); c.fillRect(x - 9, 0, 18, h);
      [-4, 0, 4].forEach(q => line(c, [[x + q, 0], [x + q, h]], 0.9, 'rgba(8,10,28,.35)')); for (let y = 30; y < h; y += 76) { c.fillStyle = lin(c, 0, y, 0, y + 9, [Paint.mix(T.wall[0], '#ffffff', 0.35), T.wall[1]]); c.beginPath(); c.roundRect(x - 12, y, 24, 9, 2.5); c.fill(); } }
    for (const q of wins) { if (q.x > x0 + w + 20 || q.x + q.w < x0 - 20) continue;
      this.arch(c, q, 9); c.fillStyle = lin(c, 0, q.y, 0, q.y + q.h, [Paint.mix(T.wall[0], '#ffffff', 0.32), T.wall[0], T.wall[1]]); c.fill(); this.arch(c, q, 9); c.lineWidth = 1; c.strokeStyle = 'rgba(6,8,24,.7)'; c.stroke(); this.arch(c, q, 4.5); c.lineWidth = 0.8; c.stroke();
      for (let k = 0; k < 9; k++) line(c, [[q.x - 9, q.y + q.h - k * 15], [q.x, q.y + q.h - k * 15]], 0.7, 'rgba(6,8,24,.55)'), line(c, [[q.x + q.w, q.y + q.h - k * 15 - 5], [q.x + q.w + 9, q.y + q.h - k * 15 - 5]], 0.7, 'rgba(6,8,24,.55)');
      c.globalCompositeOperation = 'destination-out'; this.arch(c, q); c.fill(); c.globalCompositeOperation = 'source-over';
      c.save(); this.arch(c, q); c.clip(); const f = Paint.mix(T.wall[1], '#05060f', 0.35), n = Math.max(2, Math.round(q.w / 34)); c.strokeStyle = f; c.lineCap = 'butt';
      for (let k = 1; k < n; k++) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(q.x + q.w * k / n, q.y + q.h); c.lineTo(q.x + q.w * k / n, q.y + q.w * 0.5); c.stroke(); }
      for (let k = 0; k < n; k++) { const W = q.w / n; c.lineWidth = 2.2; c.beginPath(); c.moveTo(q.x + W * k, q.y + q.w * 0.62); c.quadraticCurveTo(q.x + W * (k + 0.1), q.y + q.w * 0.4, q.x + W * (k + 0.5), q.y + q.w * 0.34); c.quadraticCurveTo(q.x + W * (k + 0.9), q.y + q.w * 0.4, q.x + W * (k + 1), q.y + q.w * 0.62); c.stroke(); }
      c.beginPath(); c.arc(q.x + q.w / 2, q.y + q.w * 0.2, q.w * 0.1, 0, 7); c.lineWidth = 2; c.stroke(); for (let y = q.y + q.w * 0.95; y < q.y + q.h; y += 30) { c.lineWidth = 1.3; c.beginPath(); c.moveTo(q.x, y); c.lineTo(q.x + q.w, y); c.stroke(); } c.restore();
      c.fillStyle = lin(c, 0, q.y + q.h, 0, q.y + q.h + 9, [Paint.mix(T.wall[0], '#ffffff', 0.4), T.wall[1]]); c.beginPath(); c.roundRect(q.x - 13, q.y + q.h, q.w + 26, 9, 2); c.fill();
      if (T.cap !== 'moss') { c.beginPath(); c.moveTo(q.x - 12, q.y + q.h + 1.5); for (let x = q.x - 12; x <= q.x + q.w + 12; x += 3) c.lineTo(x, q.y + q.h - 1 - Paint.noise(x / 9, 3) * 4); c.lineTo(q.x + q.w + 12, q.y + q.h + 1.5); c.fillStyle = '#dfe9ff'; c.fill(); } }
    if (T.cap === 'moss') for (let k = 0; k < w / 4; k++) { const x = x0 + k * 4, l = Math.pow(hash(x, 8), 3) * 70; if (l > 6) line(c, [[x, 30], [x + 1, 30 + l]], 1.6, 'rgba(70,200,150,.35)'); }
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, 0, h, [[0, 'rgba(4,5,18,.72)'], [0.3, 'rgba(4,5,18,.12)'], [0.75, 'rgba(4,5,18,.05)'], [1, 'rgba(4,5,18,.6)']]); c.fillRect(x0, 0, w, h);
    return cv;
  },

  // forest levels have standing trees instead of a wall
  trunkChunk(x0, w, info, T) {
    const hd = 2, { lin, hash, line, blob } = Paint, h = info.H * 16, cv = Paint.canvas(w * hd, h * hd), c = cv.getContext('2d'); c.setTransform(hd, 0, 0, hd, -x0 * hd, 0);
    for (let k = Math.floor(x0 / 118) - 2; k * 118 < x0 + w + 160; k++) {
      const x = k * 118 + hash(k, 61) * 50, W = 13 + hash(k, 62) * 10, s = (hash(k, 63) - 0.5) * 36, body = () => { c.beginPath(); c.moveTo(x - W * 1.9, h); c.bezierCurveTo(x - W * 0.8, h - 40, x - W * 0.8, h * 0.5, x - W * 0.7 + s, 0); c.lineTo(x + W * 0.7 + s, 0); c.bezierCurveTo(x + W * 0.8, h * 0.5, x + W * 0.9, h - 40, x + W * 2, h); c.closePath(); };
      for (let b = 0; b < 3; b++) { const y = 60 + hash(k, b, 64) * 90, d = b % 2 ? 1 : -1, L = 34 + hash(k, b, 65) * 40, bx = x + s * (1 - y / h); line(c, [[bx, y], [bx + d * L * 0.5, y - 6], [bx + d * L, y - L * 0.5]], 4.4, '#34304e'); line(c, [[bx + d * L * 0.5, y - 5], [bx + d * L * 0.8, y + 8]], 2, '#34304e'); line(c, [[bx + d * 4, y - 3.4], [bx + d * L * 0.5, y - 8.4], [bx + d * L * 0.95, y - L * 0.5 - 1]], 1.5, '#dfe9ff'); }
      body(); c.fillStyle = lin(c, x - W, 0, x + W, 0, ['#262440', '#6d6684', '#4b4664', '#211f38']); c.fill(); c.save(); c.clip();
      for (let q = 0; q < 46; q++) { const px = x - W * 1.5 + hash(k, q, 66) * W * 3, y = hash(k, q, 67) * h; line(c, [[px + s * (1 - y / h), y], [px + s * (1 - y / h) + 1.4, y + 9], [px + s * (1 - y / h), y + 20]], 0.9, q % 3 ? 'rgba(14,12,32,.55)' : 'rgba(170,160,205,.3)'); } c.restore();
      if (hash(k, 68) > 0.4) { const y = 110 + hash(k, 69) * 50, kx = x + s * (1 - y / h); blob(c, kx, y, 4.4, 6.4, '#14122a'); }
    }
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = lin(c, 0, 0, 0, h, ['rgba(6,8,26,.75)', 'rgba(6,8,26,.1)', 'rgba(6,8,26,.45)']); c.fillRect(x0, 0, w, h);
    return cv;
  },

  // terrain + planks for a slice of the map
  groundChunk(cx0, cols, info, T) {
    const hd = HD, { H, W, solid, plank } = info, { hash, noise, lin, line, blob, mix } = Paint, x0 = cx0 * 16, w = cols * 16, h = H * 16;
    const cv = Paint.canvas(w * hd, h * hd), c = cv.getContext('2d'); c.setTransform(hd, 0, 0, hd, -x0 * hd, 0);
    const S = (x, y) => x < 0 || x >= W || y < 0 || y >= H || solid(x, y), a = cx0 - 1, b = cx0 + cols + 1;
    // silhouette: rounded where it meets air, knobbly on sides and undersides
    c.beginPath();
    for (let y = 0; y < H; y++) for (let x = a; x < b; x++) if (x >= 0 && x < W && solid(x, y)) {
      const u = S(x, y - 1), d = S(x, y + 1), l = S(x - 1, y), r = S(x + 1, y), px = x * 16, py = y * 16, e = 0.3;
      c.roundRect(px - (l ? e : 0), py - (u ? e : 0), 16 + (l ? e : 0) + (r ? e : 0), 16 + (u ? e : 0) + (d ? e : 0), [!u && !l ? 3.5 : 0, !u && !r ? 3.5 : 0, !d && !r ? 5 : 0, !d && !l ? 5 : 0]);
      for (let k = 0; k < 3; k++) { const q = hash(x * 3 + k, y, 71), rr = 1.4 + q * 1.6; if (!d) { c.moveTo(px + k * 5.3 + 5, py + 15.4); c.arc(px + k * 5.3 + 2.6, py + 15, rr, 0, 7); } if (!l && y > 0 && (u || k)) { c.moveTo(px + 1, py + k * 5.3 + 2.6); c.arc(px + 0.9, py + k * 5.3 + 2.6, rr * 0.7, 0, 7); } if (!r && (u || k)) { c.moveTo(px + 15, py + k * 5.3 + 2.6); c.arc(px + 15.1, py + k * 5.3 + 2.6, rr * 0.7, 0, 7); } }
    }
    c.fillStyle = mix(T.stone[1], '#070918', 0.72); c.fill();
    c.globalCompositeOperation = 'source-atop';
    const near = (x, y, ww, rh) => { for (let i = Math.floor(x / 16); i <= (x + ww) / 16; i++) for (let j = Math.floor(y / 16); j <= (y + rh) / 16; j++) if (i >= 0 && i < W && j >= 0 && j < H && solid(i, j)) return true; return false; };
    if (T.day) this.soil(c, x0, x0 + w, h, T.stone, near); else this.masonry(c, x0, x0 + w, 0, h, 8, T.stone, 91, near, 0.5);
    // the rock falls away into darkness the deeper it goes
    const D = Paint.canvas(cols + 4, H + 4), dc = D.getContext('2d');
    for (let y = -2; y < H + 2; y++) for (let x = cx0 - 2; x < cx0 + cols + 2; x++) { let d = 9; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (!S(x + i, y + j)) d = Math.min(d, Math.max(Math.abs(i), Math.abs(j))); dc.fillStyle = T.day ? `rgba(40,22,16,${d <= 1 ? 0 : d === 2 ? 0.28 : d === 3 ? 0.5 : 0.66})` : `rgba(5,6,18,${d <= 1 ? 0.04 : d === 2 ? 0.62 : d === 3 ? 0.88 : 0.97})`; dc.fillRect(x - cx0 + 2, y + 2, 1, 1); }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(D, x0 - 32, -32, (cols + 4) * 16, (H + 4) * 16);
    for (let y = 0; y < H; y++) for (let x = a; x < b; x++) if (x >= 0 && x < W && solid(x, y)) { const px = x * 16, py = y * 16;      // light catches the edges
      if (!S(x - 1, y)) { c.fillStyle = lin(c, px, 0, px + 5, 0, [Paint.css(mix(T.stone[0], '#ffffff', 0.4), 0.55), Paint.css(T.stone[0], 0)]); c.fillRect(px - 3, py, 8, 16.2); }
      if (!S(x + 1, y)) { c.fillStyle = lin(c, px + 16, 0, px + 11, 0, ['rgba(5,6,18,.6)', 'rgba(5,6,18,0)']); c.fillRect(px + 11, py, 8, 16.2); }
      if (!S(x, y + 1)) { c.fillStyle = lin(c, 0, py + 18, 0, py + 9, ['rgba(5,6,18,.85)', 'rgba(5,6,18,0)']); c.fillRect(px, py + 9, 16.2, 9); } }
    c.globalCompositeOperation = 'source-over';

    // icicles / roots under overhangs
    for (let y = 0; y < H - 1; y++) for (let x = a; x < b; x++) if (x > 0 && x < W - 1 && solid(x, y) && !S(x, y + 1)) for (let k = 0; k < 3; k++) { const q = hash(x * 7 + k, y, 81); if (q < 0.35) continue; const px = x * 16 + k * 5.3 + 2, py = y * 16 + 15.5, l = 3 + q * q * (T.cap === 'ice' ? 22 : 13), ww = 1 + q * 1.4;
      if (T.cap === 'moss' || T.cap === 'grass' || T.day) { line(c, [[px, py], [px + 1.6, py + l * 0.6], [px - 0.6, py + l * 1.4]], 0.9, T.cap === 'moss' ? '#2f8a6c' : '#3a3150'); if (T.cap === 'moss') blob(c, px - 0.6, py + l * 1.4, 1.1, 1.4, '#7dffd0'); }
      else Paint.poly(c, [[px - ww, py], [px + ww, py], [px + 0.1, py + l]], lin(c, px - ww, 0, px + ww, 0, ['#ffffff', '#a8d4ff', '#5e94d8'])); }

    // wooden walkways
    for (let y = 0; y < H; y++) for (let x = a; x < b; x++) if (plank(x, y)) { const px = x * 16, py = y * 16, L = !plank(x - 1, y), R = !plank(x + 1, y);
      [[L && !S(x - 1, y), px + 3, 1], [R && !S(x + 1, y), px + 13, -1]].forEach(([on, bx, d]) => { if (!on) return; line(c, [[bx, py + 5], [bx, py + 12]], 1.7, '#3b4569'); line(c, [[bx, py + 11.4], [bx + d * 3, py + 9.6], [bx + d * 7, py + 5]], 1.3, '#5a678f'); });
      c.beginPath(); c.roundRect(px - (L ? 1 : 0.2), py, 16.2 + (L ? 1 : 0) + (R ? 1 : 0), 5.6, [L ? 2 : 0, R ? 2 : 0, R ? 2 : 0, L ? 2 : 0]); c.fillStyle = lin(c, 0, py, 0, py + 5.6, ['#c98f55', '#94602f', '#4a2a16']); c.fill();
      for (let k = 0; k < 4; k++) line(c, [[px + hash(x, k) * 9, py + 1.7 + k * 0.95], [px + 5 + hash(x, k, 2) * 10, py + 1.6 + k * 0.95]], 0.3, 'rgba(50,24,10,.55)'); line(c, [[px + 15.8, py + 0.6], [px + 15.8, py + 5]], 0.55, 'rgba(38,18,8,.7)'); [2.6, 13].forEach(q => blob(c, px + q, py + 2.8, 0.6, 0.6, '#2c1a10')); }

    // what has settled on top: snow, ice, moss or frosty grass
    const top = (x, y) => (x >= 0 && x < W && y > 0 && solid(x, y) && !solid(x, y - 1)) ? 1 : plank(x, y) ? 2 : 0;
    const P = { snow: ['#c6ccd8', '#9aa3b6', '#4b5368'], ice: ['#cfe2ec', '#86a9bd', '#34536c'], moss: ['#7f9c78', '#3f6650', '#16302a'], grass: ['#8a9280', '#46564a', '#1a2622'], lawn: ['#b4e46a', '#62b548', '#2f7a38'] }[T.cap];
    for (let y = 1; y < H; y++) for (let x = a; x < b; x++) { const k = top(x, y); if (!k || top(x - 1, y) === k && x > a) continue; let e = x; while (e < b + 1 && top(e, y) === k) e++;
      const L = x * 16 - (x === a && top(x - 1, y) === k ? 8 : k === 1 && S(x - 1, y) ? 0 : 1.4), R = e * 16 + (k === 1 && S(e, y) ? 0 : 1.4), Y = y * 16, thin = k === 2, up = q => { const edge = Math.min(1, Math.max(0, Math.min(q - L, R - q) / 4)); return Y - Math.sqrt(edge) * ((thin ? 0.7 : 1.1) + noise(q / 11, y) * (thin ? 0.7 : 1.5)); }, dn = q => { const edge = Math.min(1, Math.max(0, Math.min(q - L, R - q) / 3)); return Y + (thin ? 0.3 + noise(q / 5, y + 9) * 1.4 : 1.6 + Math.pow(noise(q / 4.2, y + 9), 2) * 6.5 * (0.4 + edge * 0.6)); };
      const sh = o => { c.beginPath(); c.moveTo(L, Y + 1); for (let q = L; q <= R; q += 0.8) c.lineTo(q, up(q) + o); c.lineTo(R, Y + 1 + o); for (let q = R; q >= L; q -= 0.8) c.lineTo(q, dn(q) + o); c.closePath(); };
      if (!thin) { sh(1.7); c.fillStyle = 'rgba(6,8,30,.45)'; c.fill(); } sh(0); c.fillStyle = lin(c, 0, Y - 2.4, 0, Y + 7, P); c.fill();
      c.beginPath(); for (let q = L + 1; q <= R - 1; q += 0.8) c.lineTo(q, up(q) + 0.35); c.lineWidth = 0.55; c.lineJoin = 'round'; c.strokeStyle = 'rgba(226,232,246,.55)'; c.stroke();
      if (T.cap === 'grass' || T.cap === 'moss' || T.day) for (let q = Math.ceil(L); q < R; q += 1.3) { const z = hash(Math.round(q * 10), y, 5); if (z > 0.3 && !thin) line(c, [[q, Y], [q + (z - 0.5) * 2, Y - 2 - z * 2], [q + (z - 0.4) * 4, Y - 2.6 - z * 4]], 0.5, T.day ? ['#4c9c3e', '#8ed256', '#c8f08a'][Math.floor(z * 30) % 3] : T.cap === 'moss' ? ['#2c9a78', '#7dffc4', '#4fd0a0'][Math.floor(z * 30) % 3] : ['#3d7c5a', '#a9dcb4', '#e8f4ff'][Math.floor(z * 30) % 3]); }
      else for (let q = L; q < R; q += 7) { const z = hash(Math.round(q), y, 6); if (z > 0.55) blob(c, q + z * 5, Y + z * 1.6, 0.35, 0.35, '#ffffff'); } }
    // pits sink into black
    for (let x = cx0; x < cx0 + cols; x++) if (x < W && !solid(x, H - 1)) { c.globalCompositeOperation = 'destination-over'; c.fillStyle = lin(c, 0, (H - 2.1) * 16, 0, H * 16, T.day ? ['rgba(120,200,240,0)', 'rgba(90,176,226,.9)', 'rgba(38,104,170,1)'] : ['rgba(3,4,14,0)', 'rgba(3,4,14,.9)', 'rgba(2,3,10,1)']); c.fillRect(x * 16 - 0.2, (H - 2.1) * 16, 16.4, 2.1 * 16); c.globalCompositeOperation = 'source-over'; }
    return cv;
  },

  // ---------- build a level ----------
  // focusX: paint around there first; everything off screen streams in nearest-first, one piece per frame
  build(scene, map, key, index, focusX = 0) {
    const T = THEMES[index % THEMES.length], W = map.width, H = map.height, gl = scene.groundLayer, pl = scene.platLayer, bg = scene.bgLayer;
    const at = (l, x, y) => { const t = l.getTileAt(x, y); return t && t.index > 0 ? t.index : 0; };
    // snapshot: the ooze removes tiles later, but the picture is painted from the intact map
    const g = new Uint8Array(W * H), p = new Uint8Array(W * H), pillars = new Set();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { g[y * W + x] = at(gl, x, y) ? 1 : 0; p[y * W + x] = at(pl, x, y) ? 1 : 0; if (at(bg, x, y) === 13) pillars.add(x); }
    const info = { W, H, pillars, torches: scene.torches, solid: (x, y) => g[y * W + x] === 1, plank: (x, y) => x >= 0 && x < W && p[y * W + x] === 1 };
    if (T.day) { info.sun = this.skylight(info); scene.dark.daylight(info.sun, W, H); }
    const wins = T.wall ? this.windows(info) : [], mw = W * 16, mh = H * 16, tex = scene.textures, pre = 'w:' + key + ':';
    // paintings are kept while you retry a level, and dropped when you move on
    tex.getTextureKeys().filter(k => k.startsWith('w:') && !k.startsWith(pre)).forEach(k => tex.remove(k));
    const put = (name, x, y, w, h, make, normals, depth) => { const k = pre + name; if (!tex.exists(k)) Paint.bake(scene, k, make(), w, h, normals); return scene.add.image(x, y, k).setOrigin(0).setDepth(depth); };

    const jobs = [], tile = (name, x, w, make, normals, depth) => {
      const go = () => put(name, x, 0, w, mh, make, normals, depth).setPipeline('LitHD'), far = Math.max(x - focusX, focusX - x - w, 0);
      if (tex.exists(pre + name) || far < 300) go(); else jobs.push({ far, go });
    };

    const vw = 480, vh = 270, par = (f) => [vw + (mw - vw) * f, vh + (mh - vh) * f];
    put('sky', SCROLL_OX, SCROLL_OY, vw, vh, () => this.sky(vw * 2, vh * 2, T), null, -50).setScrollFactor(0);
    [0.12, 0.28, 0.5].forEach((f, i) => { const [w, h] = par(f); put('par' + i, SCROLL_OX * (1 - f), SCROLL_OY * (1 - f), w, h, () => this.strip(w, h, T, i), null, -40 + i * 4).setScrollFactor(f).setTint(T.day ? 0xffffff : 0xc4cbe4); });

    for (let x = 0, i = 0; x < mw; x += 512, i++) { const w = Math.min(512, mw - x); tile('wall' + i, x, w, () => T.wall ? this.wallChunk(x, w, info, T, wins) : T.day ? this.meadowChunk(x, w, info, T) : this.trunkChunk(x, w, info, T), { scale: 0.75, strength: T.cap === 'ice' ? 2.6 : 1.9 }, 0); }
    for (let x = 0, i = 0; x < W; x += 16, i++) { const n = Math.min(16, W - x); tile('gnd' + i, x * 16, n * 16, () => this.groundChunk(x, n, info, T), { scale: 0.375, strength: T.cap === 'ice' ? 2.2 : 1.5 }, 4); }
    jobs.sort((a, b) => a.far - b.far);
    const next = () => { const j = jobs.shift(); if (j) j.go(); else scene.events.off('postupdate', next); };
    scene.events.on('postupdate', next); scene.events.once('shutdown', () => scene.events.off('postupdate', next));

    this.dress(scene, map, T, wins); this.edges(scene, info, T);
    return T;
  },

  // a whisper of light along every footing, drawn above the darkness, and a real glow in the rock beside any drop
  edges(scene, info, T) {
    const { W, H, solid, plank } = info, put = (key, x, y, w, h, a, tint = T.ray, flip = false) => scene.add.image(x, y, key).setOrigin(0).setDisplaySize(w, h).setFlipX(flip).setAlpha(T.day ? a * 0.55 : a).setTint(tint).setBlendMode('ADD').setDepth(33.5);
    const top = (x, y) => x >= 0 && x < W && solid(x, y) && !solid(x, y - 1);
    for (let y = 1; y < H; y++) for (let x = 0; x < W; x++) for (const [is, a, deep] of [[top, 0.1, 9], [plank, 0.16, 5]]) {
      if (!is(x, y) || is(x - 1, y)) continue; let e = x; while (is(e, y)) e++; const X = x * 16, E = e * 16, Y = y * 16 - 0.9, pl = is === plank;
      put('e-top', X, Y, E - X, deep, a); if (pl || !solid(x - 1, y)) put('e-lip', X, Y, 28, pl ? 6 : 17, 0.3); if (pl || !solid(e, y)) put('e-lip', E - 28, Y, 28, pl ? 6 : 17, 0.3, T.ray, true);
    }
    for (let x = 1; x < W - 1; x++) { if (solid(x, H - 1)) continue; let e = x; while (e < W && !solid(e, H - 1)) e++; const X = x * 16, E = e * 16, B = H * 16;
      const face = c => { let y = H - 1; while (y > 0 && solid(c, y - 1)) y--; return y * 16; }, L = face(x - 1), R = face(e);
      put('e-side', X - 32, L, 32, B - L, 0.26, T.ray, true); put('e-side', E, R, 32, B - R, 0.26); put('e-rise', X, B - 30, E - X, 30, 0.16, T.mist); x = e; }
  },

  dress(scene, map, T, wins) {
    const mw = scene.mapW, mh = scene.mapH, add = scene.add, ADD = 'ADD'; scene.stockings = [];
    // from the dark you can just make out where the windows are
    wins.forEach(q => scene.dark.hint(q.x + q.w / 2, q.y + q.h * 0.45, q.w * 0.85, 0.2, 0x9fb4dc));
    if (!T.wall && !T.day) for (let x = 120; x < mw; x += 260) scene.dark.hint(x, 90, 130, 0.13, 0x9fb0e0);
    // moonlight pouring through the windows
    wins.forEach((q, i) => { const r = add.image(q.x + q.w * 0.5, q.y + q.h * 0.25, 'ray').setOrigin(0.5, 0).setScale(q.w / 64 * 1.15, 3.2).setAngle(-24).setTint(T.ray).setAlpha(0.06).setBlendMode(ADD).setDepth(2.5); scene.tweens.add({ targets: r, alpha: 0.12, duration: 3000 + i * 370, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); });
    if (!T.wall) for (let x = 60; x < mw; x += 190) { const r = add.image(x, 10, 'ray').setOrigin(0.5, 0).setScale(1.5, 3.8).setAngle(-20).setTint(T.ray).setAlpha(0.07).setBlendMode(ADD).setDepth(2.5); scene.tweens.add({ targets: r, alpha: 0.17, duration: 3600 + x, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }
    // decor tiles become real hanging things that sway
    const lit = o => o.setPipeline('LitHD').setDepth(1), sway = (o, a, d) => scene.tweens.add({ targets: o, angle: { from: -a, to: a }, duration: d, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const L = scene.decorLayer, at = (x, y) => { const t = L.getTileAt(x, y); return t ? t.index : 0; }, web = f => lit(f).setAlpha(0.8);
    for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) { const px = x * 16, py = y * 16, r = Paint.hash(x, y, 77);
      switch (at(x, y)) {
        case 15: { if (at(x, y - 1) === 15) break; let n = 1; while (at(x, y + n) === 15) n++; const box = add.container(px + 8, py).setDepth(1); for (let k = 0; k < n; k++) box.add(add.image(0, k * 16, 'd-chain').setOrigin(0.5, 0)); sway(box, 1.4, 2600 + r * 1200); break; }
        case 16: sway(lit(add.image(px + 8, py, 'd-banner').setOrigin(0.5, 0)), 0.9, 2800 + r * 1400); break;
        case 18: lit(add.image(px - 2, py - 2, 'd-garland').setOrigin(0));
          PropArt.bulbs.forEach(([bx, col], k) => { const c = Phaser.Display.Color.HexStringToColor(col).color, by = PropArt.garY(bx) + 1.6; add.image(px + bx, py + by, 'px').setScale(0.55).setTint(c).setDepth(1.2); const g = add.image(px + bx, py + by, 'glow').setScale(0.16).setTint(c).setAlpha(Paint.hash(x, k, 3) > 0.6 ? 0.5 : 0).setBlendMode(ADD).setDepth(1.2); scene.tweens.add({ targets: g, alpha: 0, duration: 700 + Paint.hash(x, k) * 900, delay: k * 210, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); }); break;
        case 19: { const o = lit(add.image(px + 7, py, 'd-stocking').setOrigin(0.43, 0)); sway(o, 3, 1700 + r * 800); scene.stockings.push(o); } break;
        case 20: lit(add.image(px + 8, py + 8, 'd-holly')); break;
        case 21: lit(add.image(px + 8, py + 16, 'd-bones').setOrigin(0.5, 0.95)); break;
        case 22: web(add.image(px, py, 'd-web').setOrigin(0)); break;
        case 23: web(add.image(px + 16, py, 'd-web').setOrigin(1, 0).setFlipX(true)); break;
        case 24: add.sprite(px + 8, py + 16, 'd-stubs').setOrigin(0.5, 1).setDepth(1).play({ key: 'stubs', startFrame: Math.floor(r * 8) }); add.image(px + 8, py + 9, 'glow').setScale(0.7).setTint(0xffb050).setAlpha(0.35).setBlendMode(ADD).setDepth(1.1); break;
      } }
    // drifting ground mist, two depths
    scene.mists = [[3, 0.2, 9], [27, 0.13, -15]].map(([d, a, v]) => { const m = add.tileSprite(mw / 2, mh - 50, mw, 116, 'mist').setTint(T.mist).setAlpha(a).setBlendMode('SCREEN').setDepth(d); m.v = v; return m; });
    // motes hanging in the light, snow where there is sky
    add.particles(SCROLL_OX, SCROLL_OY, 'px', { emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(-20, 0, 520, 270) }, lifespan: 6000, speedX: { min: -7, max: 7 }, speedY: { min: -7, max: 3 }, scale: { min: 0.12, max: 0.34 }, alpha: { onEmit: () => 0, onUpdate: (p, k, t) => Math.sin(t * Math.PI) * 0.65 }, tint: T.mote, frequency: 150, blendMode: ADD, advance: 5000 }).setScrollFactor(0).setDepth(28);
    if (T.day) add.particles(SCROLL_OX, SCROLL_OY, 'px', { x: { min: -40, max: 620 }, y: -6, lifespan: 12000, speedY: { min: 12, max: 26 }, speedX: { min: -30, max: -8 }, scale: { min: 0.4, max: 0.9 }, alpha: { start: 0.9, end: 0.2 }, tint: T.petal, frequency: 420, advance: 9000 }).setScrollFactor(0).setDepth(28);
    else if (T.cap !== 'moss') add.particles(SCROLL_OX, SCROLL_OY, 'px', { x: { min: -40, max: 560 }, y: -6, lifespan: 9000, speedY: { min: 20, max: 44 }, speedX: { min: -22, max: -6 }, scale: { min: 0.2, max: 0.55 }, alpha: { start: 0.75, end: 0.1 }, frequency: 90, advance: 8000 }).setScrollFactor(0).setDepth(T.wall ? -30 : 28);
    // out-of-focus foreground, below the walking line
    if (!T.day) for (let x = -40, k = 0; x < mw * 1.3; k++) { add.image(x - SCROLL_OX * 0.3, mh + 5, 'fgmound').setOrigin(0.5, 1).setScale(1 + Paint.hash(k, 91) * 0.8, 0.6 + Paint.hash(k, 92) * 0.35).setScrollFactor(1.3, 1).setTint(Phaser.Display.Color.HexStringToColor(T.day ? Paint.mix(T.near, '#1c4a2c', 0.3) : Paint.mix(T.near, '#02030a', 0.45)).color).setDepth(60).setAlpha(0.95); x += 90 + Paint.hash(k, 93) * 130; }
  },

  buildShared(scene) {
    const { blob, rad, hash } = Paint;
    // ledge light, painted once: along a surface, at its lip, down the side of a drop, and up out of it
    const fade = (key, w, h, a) => { const cv = Paint.canvas(w, h), c = cv.getContext('2d'), d = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = 255; d.data[o + 3] = 255 * a(x / (w - 1), y / (h - 1)); } c.putImageData(d, 0, 0); scene.textures.addCanvas(key, cv); };
    fade('e-top', 5, 31, (x, y) => (1 - y) ** 2); fade('e-lip', 63, 31, (x, y) => (1 - x) ** 2 * Math.max(0, 1 - y / (0.25 + 0.75 * (1 - x) ** 2)));
    fade('e-side', 63, 61, (x, y) => (1 - x) ** 2 * (1 - y * 0.35)); fade('e-rise', 5, 31, (x, y) => y * y);
    const cv = Paint.canvas(512, 128), c = cv.getContext('2d');
    for (let k = 0; k < 70; k++) { const x = hash(k, 1) * 512, y = 44 + hash(k, 2) * 50, r = 18 + hash(k, 3) * 28; [-512, 0, 512].forEach(o => { c.save(); c.translate(x + o, y); c.scale(1.9, 0.8); blob(c, 0, 0, r, r, rad(c, 0, 0, r, [[0, 'rgba(255,255,255,.2)'], [1, 'rgba(255,255,255,0)']])); c.restore(); }); }
    scene.textures.addCanvas('mist', cv);
    Paint.image(scene, 'fgmound', 170, 50, c => { c.shadowColor = '#fff'; c.shadowBlur = 26; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(14, 70); c.bezierCurveTo(34, 24, 60, 30, 84, 20); c.bezierCurveTo(112, 12, 134, 36, 156, 70); c.fill(); }, { hd: 2 });
    Paint.image(scene, 'shadow', 32, 8, c => { c.scale(1, 0.25); blob(c, 16, 16, 16, 16, rad(c, 16, 16, 16, [[0, 'rgba(0,0,10,.75)'], [0.5, 'rgba(0,0,10,.4)'], [1, 'rgba(0,0,10,0)']])); }, {});
  },
};
