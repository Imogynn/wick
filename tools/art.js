// Generates all pixel-art PNGs into /assets. Zero dependencies: `node tools/art.js`
// Art is drawn procedurally so it's easy to tweak colors/poses here, or replace the PNGs with hand-made art later.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'assets');
fs.mkdirSync(OUT, { recursive: true });

// ---------- tiny PNG encoder ----------
const CRC = new Uint32Array(256);
for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
function crc32(b) { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function encodePNG(img) {
  const { w, h, d } = img;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; d.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

// ---------- drawing helpers ----------
function hex(c) { if (c.length === 7) c += 'ff'; return [1, 3, 5, 7].map(i => parseInt(c.slice(i, i + 2), 16)); }
class Img {
  constructor(w, h) { this.w = w; this.h = h; this.d = Buffer.alloc(w * h * 4); }
  px(x, y, c) {
    if (!c) return; x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b, a] = hex(c); const i = (y * this.w + x) * 4;
    this.d[i] = r; this.d[i + 1] = g; this.d[i + 2] = b; this.d[i + 3] = a;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  line(x0, y0, x1, y1, c) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) this.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); }
  circle(cx, cy, r, c) { for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) for (let x = -Math.ceil(r); x <= Math.ceil(r); x++) if (x * x + y * y <= r * r) this.px(cx + x, cy + y, c); }
  alpha(x, y) { return this.d[(y * this.w + x) * 4 + 3]; }
  blit(src, dx, dy) {
    for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) {
      const si = (y * src.w + x) * 4; if (src.d[si + 3] === 0) continue;
      const tx = dx + x, ty = dy + y; if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
      src.d.copy(this.d, (ty * this.w + tx) * 4, si, si + 4);
    }
  }
}
function strip(frames) { const w = frames[0].w, h = frames[0].h; const s = new Img(w * frames.length, h); frames.forEach((f, i) => s.blit(f, i * w, 0)); return s; }
function save(name, img) { fs.writeFileSync(path.join(OUT, name), encodePNG(img)); console.log('wrote', name, img.w + 'x' + img.h); }
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- palette ----------
const P = {
  abyss0: '#05070d', abyss1: '#0a0f1c', abyss2: '#111a2e',
  blue0: '#1e2f55', blue1: '#2f4a80', blue2: '#4a6fb0',
  gold0: '#8a6a1c', gold1: '#c9a227', gold2: '#ffd86b', flameHot: '#fff3c0', flameOut: '#e07a20',
  bone: '#e8e0c8', boneS: '#a8a090', blood: '#9e2b2b', bloodD: '#6e1f22', teal: '#3fb8a6', tealL: '#a8fff0',
  pine: '#1f3a2a', pineL: '#2a5236', pineD: '#16281e', red: '#c23434',
};

// ---------- flame ----------
function flame(f, cx, base, h, lean, phase) {
  // teardrop flame with hot core; base = bottom y, h = height
  for (let j = 0; j < h; j++) {
    const t = j / (h - 1);                     // 0 bottom .. 1 top
    const hw = Math.max(0, Math.round((1 - t) * (h * 0.32) + (t < 0.25 ? 0.5 : 0)));
    const x = cx + Math.round(lean * t * 2 + Math.sin(phase + t * 3) * 0.6 * t);
    const y = base - j;
    for (let i = -hw; i <= hw; i++) {
      const edge = Math.abs(i) === hw && hw > 0;
      f.px(x + i, y, edge ? P.flameOut : (t > 0.7 ? P.gold2 : P.gold2));
    }
    if (hw >= 1 && t < 0.6) f.px(x, y, P.flameHot);
    if (t > 0.85) f.px(x, y, P.flameOut);
  }
}

// =============================================================
// TILESET (16x16, 8 columns x 4 rows)
// =============================================================
const T = 16;
const tiles = new Img(T * 8, T * 4);
const R = rng(7);
function tileAt(i) { return { ox: (i % 8) * T, oy: Math.floor(i / 8) * T }; }

function stone(i, top, cracked) {
  const { ox, oy } = tileAt(i);
  const base = '#18223c', mortar = '#0c1222', hi = '#22305a';
  tiles.rect(ox, oy, T, T, base);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const row = Math.floor(y / 4), off = row % 2 ? 4 : 0;
    if (y % 4 === 3 || (x + off) % 8 === 0) tiles.px(ox + x, oy + y, mortar);
    else if (y % 4 === 0 && R() < 0.7) tiles.px(ox + x, oy + y, hi);
    else if (R() < 0.05) tiles.px(ox + x, oy + y, '#141c32');
  }
  if (cracked) { tiles.line(ox + 3, oy + 5, ox + 7, oy + 10, mortar); tiles.line(ox + 7, oy + 10, ox + 6, oy + 14, mortar); tiles.px(ox + 11, oy + 6, P.blue0); }
  if (top) {
    for (let x = 0; x < T; x++) {
      tiles.px(ox + x, oy, R() < 0.75 ? '#c8d4ec' : '#9fb4dc');      // frost/snow cap
      tiles.px(ox + x, oy + 1, R() < 0.3 ? '#9fb4dc' : P.blue2);
      tiles.px(ox + x, oy + 2, P.blue1);
      if (R() < 0.12) tiles.px(ox + x, oy + 3, '#c8d4ec');           // tiny icicle
    }
  }
}
function plank(i, kind) {
  const { ox, oy } = tileAt(i);
  tiles.rect(ox, oy, T, 5, '#6a4424');
  for (let x = 0; x < T; x++) { tiles.px(ox + x, oy, '#a0703a'); tiles.px(ox + x, oy + 4, '#3a2414'); if (R() < 0.15) tiles.px(ox + x, oy + 2, '#5a381c'); }
  // plank seams
  tiles.px(ox + 7, oy + 1, '#3a2414'); tiles.px(ox + 7, oy + 2, '#3a2414'); tiles.px(ox + 7, oy + 3, '#3a2414');
  const bracket = (x) => { tiles.rect(ox + x, oy + 5, 2, 1, '#2a3550'); tiles.line(ox + x, oy + 6, ox + x + (x < 8 ? 4 : -4), oy + 10, '#2a3550'); tiles.px(ox + x, oy + 5, '#4a5a80'); };
  if (kind === 'L' || kind === 'S') { bracket(2); tiles.px(ox, oy + 1, '#3a2414'); tiles.px(ox, oy + 2, '#3a2414'); tiles.px(ox, oy + 3, '#3a2414'); }
  if (kind === 'R' || kind === 'S') { bracket(13); tiles.px(ox + 15, oy + 1, '#3a2414'); tiles.px(ox + 15, oy + 2, '#3a2414'); tiles.px(ox + 15, oy + 3, '#3a2414'); }
  // nail heads in gold (the tiny 5% warmth)
  tiles.px(ox + 3, oy + 2, P.gold0); tiles.px(ox + 12, oy + 2, P.gold0);
}
function brick(i, variant) {
  const { ox, oy } = tileAt(i);
  const base = '#0d1322', mortar = '#070a12', hi = variant === 2 ? P.blue0 : '#151e34';
  tiles.rect(ox, oy, T, T, base);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const row = Math.floor(y / 8), off = row % 2 ? 8 : 0;
    if (y % 8 === 7 || (x + off) % 16 === 0) tiles.px(ox + x, oy + y, mortar);
    else if (y % 8 === 0 && R() < (variant === 2 ? 0.55 : 0.4)) tiles.px(ox + x, oy + y, hi);
    else if (R() < 0.04) tiles.px(ox + x, oy + y, '#111a2e');
  }
  if (variant === 1) { tiles.line(ox + 4, oy + 2, ox + 8, oy + 6, mortar); tiles.line(ox + 8, oy + 6, ox + 7, oy + 11, mortar); tiles.line(ox + 7, oy + 11, ox + 10, oy + 14, mortar); }
  if (variant === 3) for (let k = 0; k < 14; k++) tiles.px(ox + Math.floor(R() * 16), oy + 8 + Math.floor(R() * 8), R() < 0.5 ? '#0f2424' : '#123030');
}
function pillar(i) {
  brick(i, 0);
  const { ox, oy } = tileAt(i);
  tiles.rect(ox + 3, oy, 10, T, '#121a2e');
  for (let y = 0; y < T; y++) { tiles.px(ox + 3, oy + y, P.blue0); tiles.px(ox + 4, oy + y, '#18223c'); tiles.px(ox + 12, oy + y, '#070a12'); }
  tiles.rect(ox + 3, oy + 7, 10, 1, '#0a0f1c');
}
function windowTile(i) {
  brick(i, 0);
  const { ox, oy } = tileAt(i);
  for (let y = 2; y < 14; y++) for (let x = 4; x < 12; x++) {
    const dx = x - 7.5, dy = y - 5;
    if (y < 5 && dx * dx + dy * dy > 13) continue;
    tiles.px(ox + x, oy + y, y > 9 ? '#141f3a' : '#0e1528');
  }
  for (let y = 3; y < 14; y++) { tiles.px(ox + 6, oy + y, '#26365c'); tiles.px(ox + 9, oy + y, '#26365c'); }
  tiles.rect(ox + 4, oy + 8, 8, 1, '#26365c');
  tiles.rect(ox + 3, oy + 14, 10, 1, P.blue0);
  [[5, 4], [8, 6], [10, 3], [5, 11], [10, 10]].forEach(([x, y]) => tiles.px(ox + x, oy + y, P.blue2));
}
function chain(i) {
  const { ox, oy } = tileAt(i);
  for (let y = 0; y < T; y += 4) {
    tiles.px(ox + 7, oy + y, '#3a4a70'); tiles.px(ox + 8, oy + y, '#2a3550');
    tiles.px(ox + 6, oy + y + 1, '#2a3550'); tiles.px(ox + 9, oy + y + 1, '#2a3550');
    tiles.px(ox + 6, oy + y + 2, '#2a3550'); tiles.px(ox + 9, oy + y + 2, '#1e2840');
    tiles.px(ox + 7, oy + y + 3, '#2a3550');
  }
}
function banner(i, part) {
  const { ox, oy } = tileAt(i);
  const cloth = '#4e1518', shade = '#3a0f12';
  if (part === 'top') {
    tiles.rect(ox + 1, oy + 1, 14, 1, P.gold0); tiles.px(ox + 1, oy + 1, P.gold1); tiles.px(ox + 14, oy + 1, P.gold1);
    tiles.rect(ox + 3, oy + 2, 10, 14, cloth);
    for (let y = 2; y < 16; y++) { tiles.px(ox + 3, oy + y, P.gold0); tiles.px(ox + 12, oy + y, P.gold0); tiles.px(ox + 4, oy + y, shade); }
    // candle emblem
    tiles.rect(ox + 7, oy + 10, 2, 5, P.bone); tiles.px(ox + 8, oy + 9, '#1a0f0f');
    tiles.px(ox + 7, oy + 7, P.gold2); tiles.px(ox + 8, oy + 7, P.gold2); tiles.px(ox + 8, oy + 6, P.gold1); tiles.px(ox + 7, oy + 8, P.flameOut); tiles.px(ox + 8, oy + 8, P.gold2);
  } else {
    for (let y = 0; y < 13; y++) {
      for (let x = 3; x < 13; x++) {
        const cut = y > 8 && Math.abs(x - 7.5) < (y - 8) * 1.2;
        if (!cut) tiles.px(ox + x, oy + y, x === 3 || x === 12 ? P.gold0 : x === 4 ? shade : cloth);
      }
    }
    tiles.rect(ox + 5, oy + 2, 6, 1, P.gold0);
  }
}
function garland(i) {
  const { ox, oy } = tileAt(i);
  for (let x = 0; x < T; x++) {
    const y = Math.round(3 + 4 * Math.sin(Math.PI * x / 16));
    tiles.px(ox + x, oy + y - 1, P.pineL); tiles.px(ox + x, oy + y, P.pine); tiles.px(ox + x, oy + y + 1, x % 2 ? P.pineD : P.pineL);
  }
  [[3, P.red], [8, P.gold2], [13, P.teal]].forEach(([x, c]) => { const y = Math.round(3 + 4 * Math.sin(Math.PI * x / 16)) + 2; tiles.px(ox + x, oy + y, c); tiles.px(ox + x, oy + y + 1, c); });
}
function stocking(i) {
  const { ox, oy } = tileAt(i);
  tiles.px(ox + 7, oy + 0, '#3a4256'); tiles.px(ox + 7, oy + 1, '#5a6a8a'); tiles.px(ox + 7, oy + 2, P.boneS);
  tiles.rect(ox + 5, oy + 3, 6, 2, P.bone); tiles.rect(ox + 5, oy + 5, 6, 1, P.boneS);
  tiles.rect(ox + 6, oy + 6, 5, 6, P.blood); tiles.rect(ox + 6, oy + 6, 1, 6, P.bloodD);
  tiles.rect(ox + 6, oy + 11, 7, 3, P.blood); tiles.rect(ox + 6, oy + 13, 7, 1, P.bloodD); tiles.px(ox + 12, oy + 11, P.bloodD);
  tiles.px(ox + 9, oy + 8, P.bone); tiles.px(ox + 8, oy + 9, P.bone);
}
function holly(i) {
  const { ox, oy } = tileAt(i);
  tiles.line(ox + 3, oy + 9, ox + 7, oy + 7, P.pineL); tiles.line(ox + 3, oy + 10, ox + 7, oy + 8, P.pine); tiles.px(ox + 2, oy + 8, P.pineL); tiles.px(ox + 5, oy + 10, P.pineL);
  tiles.line(ox + 13, oy + 9, ox + 9, oy + 7, P.pineL); tiles.line(ox + 13, oy + 10, ox + 9, oy + 8, P.pine); tiles.px(ox + 14, oy + 8, P.pineL); tiles.px(ox + 11, oy + 10, P.pineL);
  tiles.px(ox + 7, oy + 6, P.red); tiles.px(ox + 8, oy + 6, P.red); tiles.px(ox + 8, oy + 7, P.red); tiles.px(ox + 9, oy + 6, '#e05a5a');
}
function bones(i) {
  const { ox, oy } = tileAt(i);
  tiles.rect(ox + 2, oy + 14, 8, 1, P.boneS); tiles.px(ox + 1, oy + 13, P.boneS); tiles.px(ox + 1, oy + 15, P.boneS); tiles.px(ox + 10, oy + 13, P.boneS); tiles.px(ox + 10, oy + 15, P.boneS);
  tiles.rect(ox + 9, oy + 10, 5, 4, P.boneS); tiles.rect(ox + 10, oy + 9, 3, 1, P.boneS); tiles.px(ox + 10, oy + 11, P.abyss0); tiles.px(ox + 12, oy + 11, P.abyss0); tiles.px(ox + 10, oy + 14, P.boneS); tiles.px(ox + 12, oy + 14, P.boneS);
}
function web(i, flip) {
  const { ox, oy } = tileAt(i); const c = '#1e2a44';
  const X = x => flip ? ox + 15 - x : ox + x;
  for (let k = 0; k < 12; k++) { tiles.px(X(k), oy + k, c); }
  for (let k = 0; k < 13; k++) { tiles.px(X(k), oy, c); tiles.px(X(0), oy + k, c); }
  [[6, 0, 0, 6], [10, 0, 0, 10], [4, 1, 1, 4], [8, 1, 1, 8]].forEach(([a, b, c2, d]) => tiles.line(X(a), oy + b, X(c2), oy + d, c));
}
function floorCandle(i) {
  const { ox, oy } = tileAt(i);
  tiles.rect(ox + 6, oy + 10, 4, 5, P.bone); tiles.rect(ox + 9, oy + 10, 1, 5, P.boneS); tiles.rect(ox + 4, oy + 15, 8, 1, P.gold0);
  tiles.px(ox + 6, oy + 11, P.boneS); tiles.px(ox + 7, oy + 9, '#1a0f0f');
  flame(tiles, ox + 7, oy + 8, 5, 0, 1);
}

stone(0, false, false); stone(1, true, false); stone(2, false, true); stone(3, true, true);
plank(4, 'L'); plank(5, 'M'); plank(6, 'R'); plank(7, 'S');
brick(8, 0); brick(9, 1); brick(10, 2); brick(11, 3);
pillar(12); windowTile(13); chain(14); banner(15, 'top');
banner(16, 'bot'); garland(17); stocking(18); holly(19);
bones(20); web(21, false); web(22, true); floorCandle(23);
save('tiles.png', tiles);

// =============================================================
// WICK — halfling monk (20x20 frames, faces right, feet on row 19)
// =============================================================
// young Wick: navy robe, gold sash, red scarf, little boots, curly hair
const WK = { s: '#eab386', S: '#c08458', o: '#2c3f7a', O: '#1c2850', L: '#151d3a', b: P.gold1, r: P.red, R: '#7e1f24', e: '#1a0f0f', h: '#6a3f22', H: '#8a5630', w: P.bone, W: P.boneS, k: '#e88a78', B: '#5a2c18', Bh: '#8a4a26' };
const LEGS = {
  stand: { b: [[8, 16], [8, 17], [8, 18]], bf: [8, 19, 2], f: [[10, 16], [10, 17], [10, 18]], ff: [10, 19, 3] },
  run1: { b: [[7, 16], [6, 17], [5, 18]], bf: [4, 19, 2], f: [[11, 16], [12, 17], [12, 18]], ff: [12, 19, 3] },
  run2: { b: [[8, 16], [8, 17]], bf: [7, 18, 2], f: [[10, 16], [10, 17], [10, 18]], ff: [10, 19, 3] },
  run3: { b: [[10, 16], [11, 17], [12, 18]], bf: [12, 19, 3], f: [[8, 16], [7, 17], [6, 18]], ff: [5, 19, 2] },
  run4: { b: [[10, 16], [10, 17], [10, 18]], bf: [10, 19, 3], f: [[8, 16], [8, 17]], ff: [7, 18, 2] },
  jump: { b: [[8, 15], [7, 16]], bf: [6, 17, 2], f: [[10, 15], [11, 16]], ff: [11, 17, 3] },
  fall: { b: [[8, 16], [8, 17], [7, 18]], bf: [6, 19, 2], f: [[10, 16], [11, 17], [11, 18]], ff: [11, 19, 2] },
  tuck: { b: [[8, 13], [9, 14]], bf: [10, 15, 1], f: [[10, 13], [11, 14]], ff: [12, 14, 2] },
  duck: { b: [[7, 18]], bf: [5, 19, 3], f: [[11, 18]], ff: [12, 19, 3] },
};
function wick(p) {
  const f = new Img(20, 20); const c = WK;
  const o = Object.assign({ dy: 0, dx: 0, legs: 'stand', arm: 'idle', back: 'none', crouch: false, scarf: 'hang', eyes: 'open' }, p);
  const X = x => x + o.dx, Y = y => y + o.dy;
  // scarf tail (behind everything)
  const sy = Y(10);
  if (o.scarf === 'hang') { f.px(X(6), sy + 1, c.r); f.px(X(6), sy + 2, c.R); f.px(X(5), sy + 3, c.R); }
  if (o.scarf === 'fly') { f.rect(X(4), sy, 3, 1, c.r); f.rect(X(2), sy + 1, 3, 1, c.R); f.px(X(1), sy + 2, c.R); }
  if (o.scarf === 'up') { f.px(X(6), sy - 1, c.r); f.px(X(5), sy - 2, c.R); f.px(X(4), sy - 2, c.R); f.px(X(3), sy - 3, c.R); }
  // back arm
  if (o.back === 'punch') { f.rect(X(12), Y(12), 4, 1, c.O); f.rect(X(16), Y(11), 2, 2, c.W); }
  if (o.back === 'up') { f.rect(X(7), Y(7), 1, 4, c.O); f.px(X(7), Y(6), c.W); }
  // legs (anchored to the ground, not shifted by dy)
  // legs + little boots (boot = foot row plus the leg pixel just above it)
  const boot = (x, y, len, back) => { f.rect(X(x), y, len, 1, back ? c.B : c.B); f.px(X(x + len - 1), y, back ? c.B : c.Bh); };
  if (o.legs === 'kick') {
    const g = LEGS.stand; g.b.forEach(([x, y]) => f.rect(X(x), y, 2, 1, c.L)); boot(g.bf[0], g.bf[1], g.bf[2], true); f.rect(X(g.bf[0]), g.bf[1] - 1, 2, 1, c.B);
    f.rect(X(11), 15, 4, 2, c.O); f.rect(X(15), 14, 3, 3, c.B); f.px(X(17), 14, c.Bh); f.px(X(17), 16, c.Bh);
  } else {
    const g = LEGS[o.legs];
    g.b.forEach(([x, y]) => f.rect(X(x), y, 2, 1, c.L)); boot(g.bf[0], g.bf[1], g.bf[2], true);
    g.f.forEach(([x, y]) => f.rect(X(x), y, 2, 1, c.O)); boot(g.ff[0], g.ff[1], g.ff[2], false);
    const lb = g.b[g.b.length - 1], lf = g.f[g.f.length - 1];
    if (o.legs !== 'duck') { f.rect(X(lb[0]), lb[1], 2, 1, c.B); f.rect(X(lf[0]), lf[1], 2, 1, c.B); }   // boot cuffs
  }
  // robe
  const rows = o.crouch ? 2 : 5;
  for (let j = 0; j < rows; j++) {
    const wide = j === rows - 1; const x0 = wide ? 6 : 7, w = wide ? 8 : 6;
    f.rect(X(x0), Y(11) + j, w, 1, c.o); f.px(X(x0), Y(11) + j, c.O);
  }
  if (!o.crouch) { f.rect(X(7), Y(13), 6, 1, c.b); f.px(X(12), Y(13), c.o); }
  // scarf at neck
  f.rect(X(7), Y(10), 6, 1, c.r); f.px(X(7), Y(10), c.R);
  // head: a big round kid head with curly hair, big eyes and rosy cheeks
  const hx = X(6), hy = Y(3);
  f.rect(hx + 1, hy, 6, 1, c.s); f.rect(hx, hy + 1, 8, 5, c.s); f.rect(hx + 1, hy + 6, 6, 1, c.s);
  for (let k = 1; k <= 5; k++) f.px(hx, hy + k, c.S);
  f.px(hx + 1, hy + 6, c.S);
  f.px(hx + 1, hy + 3, c.S); f.px(hx + 1, hy + 4, c.S); f.px(hx - 1, hy + 2, c.S); f.px(hx - 1, hy + 3, c.S);   // pointy halfling ear
  f.px(hx + 8, hy + 4, c.s);                                                                                  // button nose
  // curls
  f.rect(hx, hy - 1, 6, 2, c.h); f.rect(hx - 1, hy, 2, 3, c.h); f.px(hx + 6, hy, c.h); f.px(hx + 2, hy + 1, c.h);
  [[hx + 1, hy - 1], [hx + 4, hy - 1], [hx, hy + 1], [hx + 3, hy]].forEach(([x, y]) => f.px(x, y, c.H));
  f.px(hx + 2, hy - 2, c.h); f.px(hx + 4, hy - 2, c.h);
  if (o.eyes === 'open') { f.rect(hx + 5, hy + 2, 1, 2, c.e); f.px(hx + 5, hy + 2, '#ffffff'); f.px(hx + 4, hy + 5, c.k); }
  if (o.eyes === 'x') { f.px(hx + 5, hy + 3, c.e); f.px(hx + 4, hy + 2, c.e); f.px(hx + 6, hy + 4, c.e); f.px(hx + 6, hy + 2, c.e); f.px(hx + 4, hy + 4, c.e); }
  if (o.eyes === 'fierce') { f.rect(hx + 5, hy + 2, 1, 2, c.e); f.px(hx + 4, hy + 1, c.e); f.px(hx + 5, hy + 1, c.e); f.px(hx + 4, hy + 5, c.k); }
  f.px(hx + 6, hy + 5, c.S);
  // front arm
  switch (o.arm) {
    case 'idle': f.rect(X(11), Y(11), 2, 3, c.o); f.px(X(11), Y(11), c.O); f.rect(X(11), Y(14), 2, 1, c.w); break;
    case 'run': f.rect(X(12), Y(11), 2, 2, c.o); f.rect(X(13), Y(13), 2, 1, c.w); break;
    case 'run2': f.rect(X(9), Y(11), 2, 3, c.O); f.rect(X(8), Y(14), 2, 1, c.W); break;
    case 'punch': f.rect(X(12), Y(11), 4, 2, c.o); f.rect(X(16), Y(11), 2, 2, c.w); f.px(X(18), Y(11), c.W); break;
    case 'guard': f.rect(X(12), Y(11), 2, 2, c.o); f.rect(X(13), Y(9), 2, 2, c.w); break;
    case 'up': f.rect(X(12), Y(5), 2, 6, c.o); f.rect(X(12), Y(3), 2, 2, c.w); break;
    case 'cast': f.rect(X(12), Y(10), 2, 2, c.o); f.rect(X(14), Y(9), 2, 1, c.o); f.rect(X(16), Y(8), 2, 2, c.w); break;
    case 'out': f.rect(X(12), Y(10), 2, 1, c.o); f.rect(X(14), Y(9), 2, 1, c.w); break;
    case 'crouch': f.rect(X(12), Y(12), 2, 1, c.o); f.rect(X(14), Y(11), 2, 2, c.w); break;
  }
  return f;
}
const wickFrames = [
  wick({}),                                                               // 0 idle1
  wick({ dy: 1 }),                                                        // 1 idle2
  wick({ legs: 'run1', arm: 'run', scarf: 'fly' }),                       // 2 run
  wick({ legs: 'run2', arm: 'run2', scarf: 'fly', dy: -1 }),              // 3
  wick({ legs: 'run3', arm: 'run2', scarf: 'fly' }),                      // 4
  wick({ legs: 'run4', arm: 'run', scarf: 'fly', dy: -1 }),               // 5
  wick({ legs: 'jump', arm: 'guard', back: 'up', dy: -1 }),               // 6 jump
  wick({ legs: 'fall', arm: 'up', scarf: 'up' }),                         // 7 fall
  wick({ legs: 'duck', crouch: true, dy: 7, arm: 'crouch', eyes: 'fierce' }), // 8 duck
  wick({ arm: 'punch', dx: 1, scarf: 'fly', eyes: 'fierce' }),            // 9 punch
  wick({ legs: 'run1', back: 'punch', arm: 'guard', scarf: 'fly', eyes: 'fierce' }), // 10 punch 2
  wick({ legs: 'kick', arm: 'guard', dx: -1, scarf: 'fly', eyes: 'fierce' }), // 11 kick
  wick({ arm: 'cast', scarf: 'fly', eyes: 'fierce' }),                    // 12 cast
  wick({ legs: 'fall', arm: 'out', dx: -1, scarf: 'up', eyes: 'x' }),     // 13 hurt
  wick({ legs: 'tuck', arm: 'guard', dy: -3, scarf: 'up', eyes: 'fierce' }), // 14 double-jump tuck
  wick({ arm: 'up' }),                                                    // 15 reach
];
save('wick.png', strip(wickFrames));

// =============================================================
// ENEMIES (24x24 frames, face right, feet on row 23)
// =============================================================
function goblin(p) {
  const f = new Img(24, 24);
  const o = Object.assign({ dy: 0, arm: 'hold', eyes: 'open', step: 0 }, p);
  const g = '#7a8a4a', G = '#4f5f30', t = '#5a3a22', TT = '#3a2414', sh = '#8a6a3a', st = '#c0c8d8';
  const Y = y => y + o.dy;
  const lx = o.step ? [9, 13] : [10, 12];
  f.rect(lx[0], 21, 2, 2, '#3f4f28'); f.rect(lx[1], 21, 2, 2, G); f.rect(lx[0], 23, 3, 1, TT); f.rect(lx[1], 23, 3, 1, TT);
  if (o.arm === 'windup') { f.line(3, Y(12), 17, Y(12), sh); f.rect(18, Y(11), 1, 3, st); f.px(19, Y(12), st); f.px(20, Y(12), st); }
  f.rect(9, Y(16), 6, 5, t); f.rect(9, Y(16), 1, 5, TT); f.rect(9, Y(19), 6, 1, TT); f.px(12, Y(19), P.gold1);
  f.rect(9, Y(11), 6, 5, g); f.rect(9, Y(11), 1, 5, G); f.rect(10, Y(15), 4, 1, G);
  f.px(8, Y(12), g); f.px(7, Y(12), g); f.px(6, Y(11), G); f.px(8, Y(13), G);           // ear
  f.px(15, Y(13), g);                                                                   // nose
  if (o.eyes === 'x') { f.px(13, Y(12), '#1a0f0f'); f.px(12, Y(11), '#1a0f0f'); f.px(14, Y(13), '#1a0f0f'); }
  else { f.px(13, Y(12), P.gold2); f.px(14, Y(12), '#1a0f0f'); }
  f.px(13, Y(14), '#1a0f0f'); f.px(14, Y(14), P.bone);
  // Santa hat
  f.rect(9, Y(10), 7, 1, P.bone); f.rect(10, Y(9), 5, 1, P.blood); f.rect(10, Y(8), 4, 1, P.blood); f.rect(9, Y(7), 3, 1, P.bloodD); f.px(8, Y(6), P.bloodD); f.px(7, Y(6), P.bone); f.px(7, Y(5), P.bone);
  if (o.arm === 'hold') { f.rect(14, Y(17), 2, 2, g); f.line(16, Y(7), 16, 22, sh); f.rect(16, Y(4), 1, 3, st); f.px(15, Y(6), st); f.px(17, Y(6), st); f.px(16, Y(18), G); }
  if (o.arm === 'windup') { f.rect(13, Y(13), 2, 3, g); }
  if (o.arm === 'throw') { f.rect(14, Y(16), 4, 1, g); f.px(18, Y(16), G); }
  if (o.arm === 'hurt') { f.rect(14, Y(17), 2, 2, g); f.line(16, Y(9), 19, 21, sh); }
  return f;
}
save('goblin.png', strip([goblin({}), goblin({ dy: 1, step: 1 }), goblin({ arm: 'windup' }), goblin({ arm: 'throw' }), goblin({ arm: 'hurt', eyes: 'x' })]));

function hobgoblin(p) {
  const f = new Img(24, 24);
  const o = Object.assign({ step: 0, arm: 'hold', eyes: 'open' }, p);
  const s = '#b8542a', S = '#7e3418', ar = '#2a3248', arH = P.blue2, helm = '#3a4256', sh = '#8a6a3a', st = '#c0c8d8';
  // spear (behind)
  if (o.arm === 'hold') { f.line(10, 2, 10, 20, sh); f.rect(10, 0, 1, 2, st); f.px(9, 1, st); f.px(11, 1, st); }
  if (o.arm === 'windup') { f.line(1, 7, 15, 7, sh); f.rect(16, 6, 1, 3, st); f.px(17, 7, st); f.px(18, 7, st); }
  if (o.arm === 'hurt') { f.line(6, 4, 11, 20, sh); }
  // legs
  const lx = o.step ? [8, 13] : [9, 12];
  f.rect(lx[0], 20, 2, 3, ar); f.rect(lx[1], 20, 2, 3, '#1e2436'); f.rect(lx[0], 23, 3, 1, '#151a28'); f.rect(lx[1], 23, 3, 1, '#151a28');
  // body armor
  f.rect(8, 13, 8, 7, ar); f.rect(8, 13, 8, 1, arH); f.rect(8, 13, 1, 7, '#1e2436'); f.rect(8, 18, 8, 1, P.gold0);
  for (let y = 15; y < 18; y += 2) f.rect(9, y, 6, 1, '#323c56');
  // head
  f.rect(9, 8, 6, 5, s); f.rect(9, 8, 1, 5, S); f.px(15, 10, s);
  if (o.eyes === 'x') { f.px(13, 9, '#1a0f0f'); f.px(12, 10, '#1a0f0f'); f.px(14, 10, '#1a0f0f'); } else { f.px(13, 9, P.gold2); f.px(14, 9, '#1a0f0f'); }
  f.px(14, 12, P.bone); f.px(13, 12, '#1a0f0f');
  // helmet + holly sprig
  f.rect(8, 5, 8, 3, helm); f.rect(9, 4, 6, 1, helm); f.rect(9, 4, 6, 1, arH); f.px(14, 8, helm); f.px(14, 9, helm);
  f.px(10, 3, P.pineL); f.px(11, 3, P.pine); f.px(11, 2, P.red); f.px(12, 3, P.pineL);
  // throw arm
  if (o.arm === 'throw') { f.rect(14, 12, 6, 1, s); f.px(20, 12, S); }
  if (o.arm === 'windup') { f.rect(12, 7, 2, 2, s); }
  // shield (front)
  const rim = '#5a6a8a', face = P.bloodD;
  for (let y = 11; y <= 20; y++) for (let x = 15; x <= 19; x++) {
    const edge = y === 11 || y === 20 || x === 15 || x === 19;
    const corner = (y === 11 || y === 20) && (x === 15 || x === 19);
    if (corner) continue;
    f.px(x, y, edge ? rim : face);
  }
  f.rect(17, 14, 1, 3, P.gold1); f.px(16, 15, P.gold1); f.px(18, 15, P.gold1); f.px(17, 15, P.gold2);
  f.px(16, 11, '#8a9aba'); f.px(15, 12, '#8a9aba');
  return f;
}
save('hobgoblin.png', strip([hobgoblin({}), hobgoblin({ step: 1 }), hobgoblin({ arm: 'windup' }), hobgoblin({ arm: 'throw' }), hobgoblin({ arm: 'hurt', eyes: 'x' })]));

function kobold(p) {
  const f = new Img(24, 24);
  const o = Object.assign({ sway: 0, arm: 'hold', eyes: 'open' }, p);
  const sc = '#a0522d', scS = '#6a3418', robe = P.blue0, robeS = P.abyss2, staff = '#5a3a22';
  // tail
  f.rect(5, 20, 3, 1, sc); f.px(4, 21, scS); f.px(3, 21, scS);
  // staff (behind arm)
  if (o.arm === 'hold') { f.line(17, 7, 17, 23, staff); f.rect(17, 5, 1, 2, P.teal); f.px(17, 4, P.tealL); }
  if (o.arm === 'cast1') { f.line(17, 3, 17, 19, staff); f.rect(17, 1, 1, 2, P.tealL); f.px(16, 1, P.teal); f.px(18, 1, P.teal); f.px(17, 0, P.teal); f.px(15, 2, P.teal); f.px(19, 2, P.teal); }
  if (o.arm === 'cast2') { f.line(14, 19, 20, 6, staff); f.rect(20, 4, 2, 2, P.tealL); f.px(22, 3, P.teal); f.px(21, 2, P.teal); }
  if (o.arm === 'hurt') { f.line(15, 8, 19, 23, staff); }
  // robe
  for (let y = 14; y <= 22; y++) {
    const wide = y >= 20 ? 1 : 0; const x0 = 8 - wide + (y > 17 ? o.sway : 0); const w = 8 + wide * 2;
    f.rect(x0, y, w, 1, robe); f.px(x0, y, robeS);
  }
  f.rect(7 + o.sway, 22, 10, 1, P.teal);
  f.rect(9, 23, 2, 1, sc); f.rect(13, 23, 2, 1, sc);
  // hood + snout
  f.rect(8, 9, 7, 6, robe); f.rect(8, 9, 1, 6, robeS); f.rect(9, 8, 5, 1, robe);
  f.rect(12, 10, 3, 4, '#0a0f1c');
  f.rect(13, 12, 4, 2, sc); f.px(16, 13, scS); f.px(13, 13, scS);
  if (o.eyes === 'x') { f.px(13, 11, P.tealL); f.px(12, 10, P.teal); } else { f.px(13, 11, P.teal); f.px(14, 11, P.tealL); }
  f.px(9, 8, P.pineL); f.px(10, 8, P.pine); f.px(10, 7, P.red);
  // hand
  if (o.arm === 'hold') f.px(16, 15, sc);
  if (o.arm === 'cast1') { f.px(16, 11, sc); f.px(15, 12, P.teal); }
  if (o.arm === 'cast2') { f.rect(15, 13, 2, 1, sc); }
  if (o.arm === 'hurt') f.px(15, 15, sc);
  return f;
}
save('kobold.png', strip([kobold({}), kobold({ sway: 1 }), kobold({ arm: 'cast1' }), kobold({ arm: 'cast2' }), kobold({ arm: 'hurt', eyes: 'x' })]));

function skeleton(p) {
  const f = new Img(24, 24);
  const o = Object.assign({ jaw: 0, arm: 'hold', eyes: 'open' }, p);
  const b = P.bone, B = P.boneS, d = P.abyss0;
  // legs
  f.rect(10, 20, 1, 3, b); f.rect(13, 20, 1, 3, B); f.rect(9, 23, 3, 1, b); f.rect(13, 23, 3, 1, B);
  // pelvis + spine + ribs
  f.rect(9, 19, 6, 1, b); f.rect(10, 20, 4, 1, B);
  f.rect(11, 12, 1, 7, b);
  [13, 15, 17].forEach(y => { f.rect(9, y, 6, 1, b); f.px(9, y, B); });
  // back arm
  f.line(10, 13, 8, 17, B);
  // skull
  f.rect(9, 6, 6, 5, b); f.rect(9, 6, 1, 5, B); f.rect(10, 5, 4, 1, b);
  f.rect(12, 7, 2, 2, d); f.px(13, 8, o.eyes === 'x' ? B : P.red); f.px(14, 9, d);
  f.rect(10, 11 + o.jaw, 5, 1, b); f.px(11, 11 + o.jaw, d); f.px(13, 11 + o.jaw, d);
  // santa hat
  f.rect(9, 4, 6, 1, b); f.rect(10, 3, 4, 1, P.blood); f.rect(10, 2, 3, 1, P.blood); f.rect(8, 1, 3, 1, P.bloodD); f.px(7, 1, b); f.px(7, 2, b);
  // front arm + bone
  const boneH = (x, y) => { f.rect(x, y, 4, 1, b); f.px(x - 1, y - 1, b); f.px(x - 1, y + 1, b); f.px(x + 4, y - 1, b); f.px(x + 4, y + 1, b); };
  if (o.arm === 'hold') { f.line(12, 13, 14, 17, b); boneH(14, 18); }
  if (o.arm === 'windup') { f.line(12, 13, 8, 9, b); boneH(4, 8); }
  if (o.arm === 'throw') { f.line(12, 13, 18, 13, b); }
  if (o.arm === 'hurt') { f.line(12, 13, 15, 15, b); }
  return f;
}
save('skeleton.png', strip([skeleton({}), skeleton({ jaw: 1 }), skeleton({ arm: 'windup' }), skeleton({ arm: 'throw', jaw: 1 }), skeleton({ arm: 'hurt', eyes: 'x' })]));

function bat(phase) {
  const f = new Img(16, 12);
  const body = '#2a2a44', wing = '#3a3a5e', rim = '#6a6aa0';
  f.rect(7, 4, 2, 4, body); f.px(6, 3, body); f.px(9, 3, body); f.px(7, 8, body); f.px(8, 8, body);
  f.px(7, 5, '#ff4a4a'); f.px(8, 5, '#ff4a4a');
  const wingPts = phase === 0 ? [[6, 4], [5, 3], [4, 2], [3, 1], [2, 1], [1, 2]] : phase === 1 ? [[6, 5], [5, 5], [4, 5], [3, 5], [2, 5], [1, 6]] : [[6, 6], [5, 7], [4, 8], [3, 9], [2, 9], [1, 8]];
  wingPts.forEach(([x, y], k) => { f.px(x, y, rim); f.px(15 - x, y, rim); if (k > 0) { f.px(x, y + (phase === 2 ? -1 : 1), wing); f.px(15 - x, y + (phase === 2 ? -1 : 1), wing); } });
  return f;
}
save('bat.png', strip([bat(0), bat(1), bat(2)]));

// =============================================================
// PROJECTILES & FX
// =============================================================
const spear = new Img(14, 3);
spear.line(0, 1, 10, 1, '#8a6a3a'); spear.px(0, 0, P.blood); spear.px(0, 2, P.blood);
spear.px(11, 0, '#c0c8d8'); spear.px(11, 1, '#e8eef8'); spear.px(11, 2, '#c0c8d8'); spear.px(12, 1, '#e8eef8'); spear.px(13, 1, '#c0c8d8');
save('spear.png', spear);

const bone = new Img(8, 6);
bone.rect(2, 2, 4, 2, P.bone); bone.rect(0, 1, 2, 2, P.bone); bone.rect(0, 3, 2, 2, P.boneS); bone.rect(6, 1, 2, 2, P.bone); bone.rect(6, 3, 2, 2, P.boneS);
save('bone.png', bone);

function orb(k) {
  const f = new Img(10, 10);
  f.circle(4.5, 4.5, 4.4, k ? '#3a2a7a' : '#5a3a9e');
  f.circle(4.5, 4.5, 3.2, k ? P.teal : '#2a8a80');
  f.circle(4.5, 4.5, 1.6, P.tealL);
  f.px(k ? 2 : 7, k ? 2 : 7, '#ffffff');
  return f;
}
save('orb.png', strip([orb(0), orb(1)]));

function fireball(k) {
  const f = new Img(12, 8);
  const r = rng(30 + k);
  for (let x = 0; x < 6; x++) { const n = 1 + Math.floor(r() * 2); for (let j = -n; j <= n; j++) if (r() < 0.8 - x * 0.02) f.px(x + 1, 4 + j + (r() < 0.3 ? 1 : 0), x < 2 ? P.blood : P.flameOut); }
  f.circle(8, 4, 3.4, P.flameOut); f.circle(8, 4, 2.5, P.gold2); f.circle(8.5, 4, 1.3, P.flameHot);
  return f;
}
save('fire.png', strip([fireball(0), fireball(1), fireball(2)]));

// =============================================================
// ITEMS / PROPS
// =============================================================
// candy cane 8x12
const cane = new Img(8, 12);
const canePts = [[1, 4], [1, 3], [1, 2], [2, 1], [3, 0], [4, 0], [5, 1], [6, 2], [6, 3]];
for (let y = 4; y < 12; y++) canePts.push([6, y]);
canePts.forEach(([x, y], k) => { const c = (k % 3 === 0) ? P.bone : P.red; cane.px(x, y, c); cane.px(x - 1 < 0 ? 0 : x - (x === 6 ? 1 : 0), y, x === 6 ? ((k % 3 === 0) ? P.boneS : '#8e2424') : null); });
save('cane.png', cane);

// gingerbread cookie 10x12
const cookie = new Img(10, 12);
cookie.pat ? 0 : 0;
const ck = ['...bbbb...', '..bbbbbb..', '..bwbbwb..', '..bbbbbb..', '...bwwb...', 'bbbbbbbbbb', 'BbbbwbbbbB', '..bbbbbb..', '..bbwbbb..', '..bbbbbb..', '.bbb..bbb.', '.BBB..BBB.'];
const ckc = { b: '#a0602a', B: '#6e3e18', w: P.bone };
ck.forEach((row, y) => [...row].forEach((ch, x) => cookie.px(x, y, ckc[ch])));
cookie.px(4, 6, P.red); cookie.px(5, 8, P.red);
save('cookie.png', cookie);

// heart 8x7 (full / empty)
function heart(full) {
  const f = new Img(8, 7);
  const hp = ['.##.##..', '#######.', '#######.', '.#####..', '..###...', '...#....'];
  hp.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') f.px(x, y, full ? P.red : '#2a1a24'); }));
  if (full) { f.px(1, 1, '#ff8a8a'); f.px(2, 1, '#e05a5a'); f.px(5, 3, '#8e2424'); f.px(4, 4, '#8e2424'); }
  else { f.px(1, 1, '#3a2a34'); }
  return f;
}
const halfHeart = heart(false); const fullH = heart(true);
for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) { const i = (y * 8 + x) * 4; if (fullH.d[i + 3]) fullH.d.copy(halfHeart.d, i, i, i + 4); }
save('heart.png', strip([heart(true), heart(false), halfHeart]));   // full, empty, half

// wreath checkpoint 16x16 (unlit / lit)
function wreath(lit) {
  const f = new Img(16, 16);
  const r = rng(99);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d > 3.2 && d < 7) f.px(x, y, r() < 0.5 ? (lit ? '#3a6a46' : P.pine) : (lit ? P.pineL : P.pineD));
  }
  f.rect(6, 12, 4, 3, P.red); f.px(5, 14, P.red); f.px(10, 14, P.red); f.px(7, 13, '#e05a5a');
  const bulbs = [[7, 1], [12, 3], [14, 8], [2, 3], [1, 8], [3, 12], [12, 12]];
  bulbs.forEach(([x, y], k) => f.px(x, y, lit ? [P.gold2, P.teal, P.red, P.bone][k % 4] : '#3a3020'));
  return f;
}
save('wreath.png', strip([wreath(false), wreath(true)]));

// candle 12x24 (unlit / lit a / lit b)
function candle(state) {
  const f = new Img(12, 24);
  f.rect(1, 22, 10, 2, P.gold0); f.rect(1, 22, 10, 1, P.gold1); f.rect(3, 20, 6, 2, P.gold0); f.px(3, 20, P.gold1);
  f.rect(4, 9, 4, 11, P.bone); f.rect(7, 9, 1, 11, P.boneS); f.rect(4, 9, 1, 11, '#f4eedc');
  f.px(4, 10, P.boneS); f.px(4, 11, P.boneS); f.px(5, 9, P.boneS);
  f.px(5, 8, '#1a0f0f'); f.px(5, 7, '#1a0f0f');
  if (state > 0) flame(f, 5 + (state === 2 ? 1 : 0), 7, state === 2 ? 8 : 7, state === 2 ? 0.5 : -0.3, state);
  return f;
}
save('candle.png', strip([candle(0), candle(1), candle(2)]));

// wall torch 8x16 (3 flicker frames)
function torch(k) {
  const f = new Img(8, 16);
  f.rect(2, 9, 4, 2, '#3a4256'); f.px(2, 9, '#5a6a8a'); f.rect(3, 11, 2, 5, '#2a3550'); f.rect(1, 13, 6, 1, '#2a3550');
  if (k < 3) flame(f, 3 + (k === 1 ? 1 : 0), 8, 7 + (k === 2 ? 1 : 0), k === 0 ? -0.4 : 0.4, k * 2);
  else { f.rect(3, 7, 2, 2, '#2a2018'); f.px(3, 6, '#3a2c20'); f.px(4, 7, '#1a120c'); }   // unlit: charred stub
  return f;
}
save('torch.png', strip([torch(0), torch(1), torch(2), torch(3)]));   // frames 0-2 burning, 3 unlit

// signpost 16x16
const sign = new Img(16, 16);
sign.rect(7, 8, 2, 8, '#4a2a18'); sign.rect(7, 8, 1, 8, '#3a2014');
sign.rect(2, 2, 12, 7, '#6a4424'); sign.rect(2, 2, 12, 1, '#9a6a3a'); sign.rect(2, 8, 12, 1, '#3a2414'); sign.px(2, 2, '#3a2414'); sign.px(13, 2, '#3a2414');
sign.rect(5, 4, 1, 3, P.gold1); sign.px(6, 4, P.gold1); sign.px(7, 4, P.gold1); sign.px(7, 5, P.gold1);   // a little "?"
sign.px(6, 6, P.gold1); sign.px(6, 7, null);
sign.rect(9, 4, 3, 1, '#3a2414'); sign.rect(9, 6, 3, 1, '#3a2414');
save('sign.png', sign);

// star 16x16
const star = new Img(16, 16);
const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5; const rr = k % 2 ? 3.2 : 7.6; pts.push([7.5 + Math.cos(a) * rr, 8 + Math.sin(a) * rr]); }
function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c; } return c; }
for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (inPoly(x + 0.5, y + 0.5, pts)) star.px(x, y, Math.hypot(x - 7.5, y - 8) < 2.5 ? P.flameHot : P.gold2);
for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (star.alpha(x, y) && (!star.alpha(x + 1 > 15 ? x : x + 1, y) || !star.alpha(x, y + 1 > 15 ? y : y + 1))) star.px(x, y, P.gold1);
save('star.png', star);

// christmas tree 48x72 (unlit / lit)
function tree(lit) {
  const f = new Img(48, 72);
  const r = rng(5);
  f.rect(21, 58, 6, 6, '#4a2a18'); f.rect(21, 58, 2, 6, '#3a2014');
  f.rect(15, 63, 18, 9, P.bloodD); f.rect(15, 63, 18, 2, P.gold0); f.rect(15, 63, 18, 1, P.gold1); f.rect(15, 63, 2, 9, '#4e1518');
  const tiers = [[6, 13, 2, 9], [15, 14, 6, 14], [25, 14, 9, 18], [35, 14, 12, 21], [45, 14, 14, 23]];
  tiers.forEach(([top, h, w0, w1]) => {
    for (let j = 0; j < h; j++) {
      const hw = Math.round(w0 + (w1 - w0) * j / (h - 1)); const y = top + j;
      for (let x = -hw; x <= hw; x++) {
        let c = x > hw * 0.35 ? P.pineL : P.pine; if (Math.abs(x) === hw) c = P.pineD; if (j === h - 1 && r() < 0.4) c = '#c8d4ec';
        f.px(24 + x, y, c);
      }
    }
  });
  const bulbCols = lit ? [P.red, P.gold2, P.teal, P.bone, '#ff9f3a'] : ['#3a1a1a', '#3a3018', '#173a36', '#3a3830'];
  for (let k = 0; k < 34; k++) {
    const y = 9 + Math.floor(r() * 48); const tierHW = 2 + (y - 6) * 0.4; const x = 24 + Math.round((r() * 2 - 1) * tierHW * 0.85);
    if (f.alpha(x, y)) f.px(x, y, bulbCols[k % bulbCols.length]);
  }
  if (lit) {
    for (let k = 0; k < 4; k++) { const y0 = 16 + k * 10; f.line(24 - 4 - k * 3, y0, 24 + 5 + k * 3, y0 + 5, P.gold1); }
  }
  return f;
}
save('tree.png', strip([tree(false), tree(true)]));

// =============================================================
// NEW MONSTERS
// =============================================================
// Wreath mimic (16x16): looks like a checkpoint wreath, but two of its "bulbs" are eyes.
// 0 idle, 1 blink (the tell), 2 mouth open, 3 lunge, 4 hurt
function wreathMimic(state) {
  const f = new Img(16, 16);
  const r = rng(99);
  const squash = state === 3 ? 1 : 0;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const d = Math.hypot(x - 7.5, (y - 7.5) * (1 + squash * 0.15));
    if (d > 3.2 && d < 7) f.px(x, y, r() < 0.5 ? P.pine : P.pineD);
  }
  f.rect(6, 12, 4, 3, P.red); f.px(5, 14, P.red); f.px(10, 14, P.red); f.px(7, 13, '#e05a5a');
  [[7, 1], [12, 3], [14, 8], [2, 3], [1, 8], [3, 12], [12, 12]].forEach(([x, y]) => f.px(x, y, '#3a3020'));
  // the eyes: small pale "bulbs" sitting where bulbs could plausibly be
  if (state === 1) { f.px(5, 4, P.pineD); f.px(10, 4, P.pineD); }
  else if (state === 4) { f.px(5, 4, '#1a0f0f'); f.px(10, 4, '#1a0f0f'); }
  else { f.px(5, 4, '#e8d890'); f.px(10, 4, '#e8d890'); if (state >= 2) { f.px(5, 5, '#ff5a3a'); f.px(10, 5, '#ff5a3a'); } }
  // the hole becomes a mouth full of teeth
  if (state >= 2 && state !== 4) {
    f.rect(5, 6, 6, 4, '#1a0608');
    for (let x = 5; x < 11; x += 2) { f.px(x, 6, P.bone); f.px(x + 1, 9, P.bone); }
    f.px(4, 7, P.bone); f.px(11, 8, P.bone);
  }
  return f;
}
save('mimic.png', strip([0, 1, 2, 3, 4].map(wreathMimic)));

// Ice mephit (16x16): 0 wings up, 1 wings down, 2 cast, 3 hurt
function mephit(state) {
  const f = new Img(16, 16);
  const ice = '#9fd4f0', iceS = '#4a7ab0', wing = '#c8e8ff', glow = '#ffffff';
  // wings
  if (state === 0 || state === 2) { f.line(6, 6, 2, 2, wing); f.line(6, 7, 1, 4, wing); f.line(9, 6, 13, 2, wing); f.line(9, 7, 14, 4, wing); }
  else { f.line(6, 7, 2, 10, wing); f.line(6, 8, 1, 8, wing); f.line(9, 7, 13, 10, wing); f.line(9, 8, 14, 8, wing); }
  // body + head
  f.rect(6, 7, 4, 5, ice); f.rect(6, 7, 1, 5, iceS); f.rect(7, 12, 1, 2, iceS); f.rect(9, 12, 1, 2, iceS);
  f.rect(6, 3, 4, 4, ice); f.px(6, 3, iceS); f.px(5, 2, iceS); f.px(10, 2, iceS);      // horns
  if (state === 3) { f.px(7, 4, '#1a2a44'); f.px(9, 5, '#1a2a44'); } else { f.px(7, 4, glow); f.px(9, 4, glow); f.px(8, 6, iceS); }
  if (state === 2) { f.rect(10, 8, 3, 1, ice); f.px(13, 8, glow); f.px(13, 7, wing); f.px(14, 8, wing); f.px(13, 9, wing); }
  else { f.px(10, 9, ice); f.px(5, 9, ice); }
  return f;
}
save('mephit.png', strip([mephit(0), mephit(1), mephit(2), mephit(3)]));

const shard = new Img(8, 4);
shard.rect(0, 1, 5, 2, '#9fd4f0'); shard.rect(5, 1, 2, 2, '#c8e8ff'); shard.px(7, 1, '#ffffff'); shard.px(7, 2, '#ffffff'); shard.px(1, 1, '#4a7ab0');
save('shard.png', shard);

// Twig blight (16x16): 0 walk1, 1 walk2, 2 lunge, 3 hurt — a tiny angry tree wearing an ornament
function blight(state) {
  const f = new Img(16, 16);
  const bark = '#5a3a22', barkD = '#3a2414', needle = P.pineL, needleD = P.pine;
  const lean = state === 2 ? 1 : 0;
  // legs
  const step = state === 1;
  f.line(6, 12, step ? 4 : 5, 15, barkD); f.line(9, 12, step ? 11 : 10, 15, bark);
  // trunk
  f.rect(6 + lean, 6, 4, 7, bark); f.rect(6 + lean, 6, 1, 7, barkD);
  // twiggy arms
  if (state === 2) { f.line(10, 8, 14, 7, bark); f.px(15, 6, bark); f.px(15, 8, bark); }
  else { f.line(9, 8, 12, 6, bark); f.line(6, 8, 3, 7, barkD); }
  // needle crown
  f.rect(4 + lean, 2, 8, 4, needleD); f.rect(5 + lean, 1, 6, 1, needle); f.rect(7 + lean, 0, 2, 1, needle);
  for (let x = 4; x < 12; x += 2) f.px(x + lean, 2, needle);
  // angry red eyes
  if (state === 3) { f.px(8 + lean, 8, '#1a0f0f'); f.px(9 + lean, 7, '#1a0f0f'); }
  else { f.px(8 + lean, 8, '#ff4a4a'); f.px(9 + lean, 8, '#ff4a4a'); f.px(8 + lean, 7, barkD); }
  // ornament bauble
  f.px(5 + lean, 6, P.gold1); f.rect(4 + lean, 7, 2, 2, P.red); f.px(4 + lean, 7, '#e05a5a');
  return f;
}
save('blight.png', strip([blight(0), blight(1), blight(2), blight(3)]));

// Highland coo (40x36): 0 eyes open, 1 blink — the cheerleader at the end of each level
function coo(blink) {
  const f = new Img(40, 36);
  const fur = '#c8743a', furD = '#9a4e22', furL = '#e8a060', horn = '#e8dcc0', hornD = '#a89a80', nose = '#e6a090', noseD = '#b06a5a';
  // horns
  f.line(6, 9, 1, 4, horn); f.line(6, 10, 1, 5, hornD); f.px(0, 3, horn);
  f.line(33, 9, 38, 4, horn); f.line(33, 10, 38, 5, hornD); f.px(39, 3, horn);
  // head (shaggy blob)
  for (let y = 6; y < 32; y++) for (let x = 6; x < 34; x++) {
    const dx = (x - 19.5) / 14, dy = (y - 18) / 13;
    if (dx * dx + dy * dy < 1) f.px(x, y, (x + y * 3) % 7 === 0 ? furD : ((x * 5 + y) % 9 === 0 ? furL : fur));
  }
  // ears
  f.rect(3, 13, 4, 3, fur); f.px(3, 14, furD); f.rect(33, 13, 4, 3, fur); f.px(36, 14, furD);
  // big shaggy fringe over the eyes
  for (let x = 8; x < 32; x++) { const h = 4 + ((x * 7) % 5); f.rect(x, 7, 1, h, (x % 3) ? furL : fur); }
  // eyes peeking through the fringe
  if (blink) { f.rect(13, 15, 3, 1, '#2a1408'); f.rect(24, 15, 3, 1, '#2a1408'); }
  else { f.rect(13, 14, 3, 2, '#2a1408'); f.px(13, 14, '#ffffff'); f.rect(24, 14, 3, 2, '#2a1408'); f.px(24, 14, '#ffffff'); }
  // blushy cheeks
  f.rect(10, 18, 3, 1, '#e88a78'); f.rect(27, 18, 3, 1, '#e88a78');
  // muzzle
  for (let y = 20; y < 30; y++) for (let x = 12; x < 28; x++) { const dx = (x - 19.5) / 8, dy = (y - 24.5) / 5.5; if (dx * dx + dy * dy < 1) f.px(x, y, nose); }
  f.rect(15, 23, 2, 2, noseD); f.rect(23, 23, 2, 2, noseD);
  f.line(17, 27, 19, 28, noseD); f.line(20, 28, 22, 27, noseD);    // smile
  // little Santa hat between the horns
  f.rect(13, 4, 14, 2, P.bone); f.rect(15, 1, 9, 3, P.blood); f.rect(22, 0, 4, 2, P.blood); f.rect(26, 0, 2, 2, P.bone);
  return f;
}
save('coo.png', strip([coo(false), coo(true)]));

// Shadow hand (24x14, reaching right): spooky silhouette that recoils from new torchlight
const hand = new Img(24, 14);
const sh = '#000000';
hand.rect(0, 6, 9, 3, sh); hand.rect(8, 5, 5, 5, sh);                    // wrist + palm
hand.line(12, 5, 17, 1, sh); hand.line(13, 5, 18, 2, sh); hand.px(19, 2, sh); hand.px(20, 3, sh);   // finger 1, crooked tip
hand.line(13, 6, 20, 4, sh); hand.line(13, 7, 21, 5, sh); hand.px(22, 6, sh);                       // finger 2
hand.line(13, 8, 20, 9, sh); hand.line(13, 9, 21, 10, sh); hand.px(22, 11, sh);                     // finger 3
hand.line(11, 9, 14, 13, sh); hand.px(15, 13, sh);                                                  // thumb
save('shadowhand.png', hand);

// a pair of eyes that blink once in the dark (7x2)
const eyes = new Img(7, 2);
eyes.rect(0, 0, 2, 2, '#b8c0d8'); eyes.rect(5, 0, 2, 2, '#b8c0d8'); eyes.px(1, 1, '#ffffff'); eyes.px(6, 1, '#ffffff');
save('eyes.png', eyes);

console.log('done');
