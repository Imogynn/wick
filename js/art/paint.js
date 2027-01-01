// Canvas painting toolkit. All art is vector-drawn at boot, at HD texels per world unit, so the
// physics, maps and tuning stay in the original 16px-tile units while the picture is full resolution.
const HD = 4;

const Paint = {
  canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; },

  // stable 0..1 hash, so neighbouring terrain chunks agree about what is at their shared edge
  hash(a, b = 0, c = 0) {
    let n = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 58);
    n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16;
    return (n >>> 0) / 4294967296;
  },
  noise(x, seed = 0) {
    const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
    return Paint.hash(i, seed) * (1 - u) + Paint.hash(i + 1, seed) * u;
  },

  rgb(c) { return typeof c === 'number' ? [c >> 16 & 255, c >> 8 & 255, c & 255] : [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); },
  css(c, a = 1) { const [r, g, b] = Paint.rgb(c); return `rgba(${r | 0},${g | 0},${b | 0},${a})`; },
  mix(a, b, t) { a = Paint.rgb(a); b = Paint.rgb(b); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join(''); },
  lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)); return g; },
  rad(c, x, y, r, stops) { const g = c.createRadialGradient(x, y, 0, x, y, r); stops.forEach(([o, s]) => g.addColorStop(o, s)); return g; },

  // ---- shapes ----
  blob(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, 7); c.fillStyle = fill; c.fill(); },
  rr(c, x, y, w, h, r, fill) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } },
  poly(c, pts, fill) { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill(); },
  // smooth closed shape through points
  soft(c, pts, fill) {
    c.beginPath(); const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    c.moveTo(...m(pts[n - 1], pts[0]));
    for (let i = 0; i < n; i++) c.quadraticCurveTo(...pts[i], ...m(pts[i], pts[(i + 1) % n]));
    c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
  },
  line(c, pts, w, col) {
    c.beginPath(); c.moveTo(...pts[0]);
    if (pts.length === 3) c.quadraticCurveTo(pts[1][0] * 2 - (pts[0][0] + pts[2][0]) / 2, pts[1][1] * 2 - (pts[0][1] + pts[2][1]) / 2, ...pts[2]);
    else pts.slice(1).forEach(p => c.lineTo(...p));
    c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
  },
  // two-bone limb: returns the joint position between a and b
  joint(a, b, l1, l2, bend) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01) || 0.01;
    const base = Math.atan2(dy, dx), k = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    return [a[0] + Math.cos(base + k * bend) * l1, a[1] + Math.sin(base + k * bend) * l1];
  },
  limb(c, a, b, l1, l2, bend, w, col) { Paint.line(c, [a, Paint.joint(a, b, l1, l2, bend), b], w, col); },

  // teardrop flame rooted at (x, y), h tall; t is 0..1 through a seamless loop
  flame(c, x, y, h, t, hue = 'fire') {
    const cols = hue === 'fire' ? ['#ff5a14', '#ff9a26', '#ffd65a', '#fffbe0'] : ['#1f9f92', '#3fd6c0', '#a8fff0', '#ffffff'];
    const a = t * Math.PI * 2;
    [[1, 0.36, 0.75], [0.78, 0.28, 0.9], [0.56, 0.19, 1], [0.32, 0.11, 1]].forEach(([k, wd, al], i) => {
      const hh = h * k * (1 + 0.08 * Math.sin(a * 2 + i)), w = h * wd;
      const tip = Math.sin(a + i * 0.5) * h * 0.13 * k, mid = Math.sin(a + 1.4 + i * 0.5) * h * 0.06;
      c.globalAlpha = al; c.beginPath(); c.moveTo(x + tip, y - hh);
      c.bezierCurveTo(x + tip * 0.4 + w * 0.35 + mid, y - hh * 0.62, x + w * 1.05 + mid, y - hh * 0.36, x + w * 0.62, y - h * 0.06);
      c.quadraticCurveTo(x, y + h * 0.09, x - w * 0.62, y - h * 0.06);
      c.bezierCurveTo(x - w * 1.05 + mid, y - hh * 0.36, x + tip * 0.4 - w * 0.35 + mid, y - hh * 0.62, x + tip, y - hh);
      c.fillStyle = cols[i]; c.fill();
    });
    c.globalAlpha = 1;
  },

  // ---- textures ----
  // A frame that covers w*hd real pixels but measures w units, so sprites & bodies keep their old sizes.
  shrink(f, w, h) {
    f.width = f.cutWidth = w; f.height = f.cutHeight = h;
    f.halfWidth = w / 2; f.halfHeight = h / 2; f.centerX = w / 2; f.centerY = h / 2;
    Object.assign(f.data.sourceSize, { w, h }); Object.assign(f.data.spriteSourceSize, { w, h }); Object.assign(f.data.cut, { w, h, r: w, b: h });
  },

  // draw(ctx, frameIndex) works in units. opt: {hd, ox, oy (origin), rim, outline, shade}
  sheet(scene, key, w, h, n, draw, opt = {}) {
    if (scene.textures.exists(key)) return;
    const hd = opt.hd || HD, W = Math.round(w * hd), H = Math.round(h * hd), pad = 2;
    const cols = Math.max(1, Math.min(n, Math.floor(4096 / (W + pad))));
    const tex = scene.textures.createCanvas(key, cols * (W + pad), Math.ceil(n / cols) * (H + pad)), out = tex.getContext();
    const cell = Paint.canvas(W, H), cc = cell.getContext('2d'), tmp = Paint.canvas(W, H), tc = tmp.getContext('2d');
    const reset = c => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); };
    for (let i = 0; i < n; i++) {
      const dx = (i % cols) * (W + pad), dy = Math.floor(i / cols) * (H + pad);
      reset(cc); cc.setTransform(hd, 0, 0, hd, (opt.ox || 0) * hd, (opt.oy || 0) * hd);
      draw(cc, i);
      if (opt.outline) {                                    // soft dark contour keeps characters readable on any backdrop
        reset(tc); tc.drawImage(cell, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = opt.outlineColor || '#0a0d1c'; tc.fillRect(0, 0, W, H);
        const r = opt.outline * hd; for (let k = 0; k < 12; k++) out.drawImage(tmp, dx + Math.cos(k * Math.PI / 6) * r, dy + Math.sin(k * Math.PI / 6) * r);
      }
      if (opt.shade) {                                      // ground-up ambient shadow
        cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'source-atop';
        cc.fillStyle = Paint.lin(cc, 0, H * 0.35, 0, H, ['rgba(10,10,40,0)', `rgba(10,10,40,${opt.shade})`]); cc.fillRect(0, 0, W, H);
      }
      out.drawImage(cell, dx, dy);
      if (opt.rim) {                                        // cool moonlight along the upper back edge
        reset(tc); tc.drawImage(cell, 0, 0); tc.globalCompositeOperation = 'source-in'; tc.fillStyle = opt.rimColor || '#bcd4ff'; tc.fillRect(0, 0, W, H);
        tc.globalCompositeOperation = 'destination-out'; tc.drawImage(cell, opt.rim * hd * 0.8, opt.rim * hd);
        out.globalAlpha = opt.rimAlpha || 0.55; out.drawImage(tmp, dx, dy); out.globalAlpha = 1;
      }
      Paint.shrink(tex.add(i, 0, dx, dy, W, H), w, h);
    }
    tex.refresh();
    return tex;
  },
  image(scene, key, w, h, draw, opt) { return Paint.sheet(scene, key, w, h, 1, draw, opt); },

  // big one-off painting: whole canvas is one frame, optional normal map derived from its brightness
  bake(scene, key, canvas, w, h, normals) {
    const tex = scene.textures.addCanvas(key, canvas);
    if (normals) tex.setDataSource(Paint.normals(canvas, normals));
    Paint.shrink(tex.get(), w, h);
    return tex;
  },

  // brightness -> height -> normal map, at reduced resolution
  normals(src, { scale = 0.5, strength = 2 } = {}) {
    const w = Math.round(src.width * scale), h = Math.round(src.height * scale), c = Paint.canvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(src, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), d = im.data, L = new Float32Array(w * h);
    for (let i = 0; i < L.length; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.5 + d[i * 4 + 2] * 0.2) / 255 * (d[i * 4 + 3] / 255);
    const k = strength * 4;
    for (let y = 0; y < h; y++) {
      const up = (y ? y - 1 : 0) * w, dn = (y < h - 1 ? y + 1 : y) * w, r = y * w;
      for (let q = 0; q < w; q++) {
        const l = q ? q - 1 : 0, rt = q < w - 1 ? q + 1 : q;
        const nx = (L[r + l] - L[r + rt]) * k, ny = (L[dn + q] - L[up + q]) * k, inv = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (r + q) * 4;
        d[i] = (nx * inv * 0.5 + 0.5) * 255; d[i + 1] = (ny * inv * 0.5 + 0.5) * 255; d[i + 2] = (inv * 0.5 + 0.5) * 255; d[i + 3] = 255;
      }
    }
    x.putImageData(im, 0, 0);
    return c;
  },
};
