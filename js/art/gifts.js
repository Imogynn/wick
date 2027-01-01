// Wrapped presents for the mini game: six box shapes in whatever colours come up. A new mix every time the game loads.
const SIZES = [[10, 9], [13, 12], [17, 9], [11, 16], [18, 14], [14, 14]], SHADES = 20, PAPER = [], BIGPAPER = [];
const GiftArt = (() => {
  const { blob, rr, soft, line, lin } = Paint, pick = a => a[Math.floor(Math.random() * a.length)], hsl = (h, s, l) => '#' + Phaser.Display.Color.HSLToColor(((h % 360) + 360) % 360 / 360, s, l).color.toString(16).padStart(6, '0');
  const scheme = () => { const h = Math.random() * 360; return [hsl(h, 0.9, 0.55), Math.random() < 0.2 ? '#ffffff' : hsl(h + pick([60, 120, 150, 180, 210, 300]), 0.95, 0.66), hsl(h, 0.85, 0.36), pick(['plain', 'stripe', 'dot', 'check', 'zig', 'star'])]; };
  // bottom centre at (0, 0)
  function box(c, w, h, [paper, trim, dark, kind]) {
    c.save(); c.beginPath(); c.rect(-w / 2, -h, w, h); c.clip(); c.fillStyle = lin(c, -w / 2, -h, w / 2, 0, [paper, paper, dark]); c.fillRect(-w / 2, -h, w, h); c.globalAlpha = 0.55;
    if (kind === 'stripe') for (let x = -w - h; x < w; x += 4) line(c, [[x, 0], [x + h, -h]], 1.2, trim);
    if (kind === 'dot') for (let y = 2; y < h; y += 3.4) for (let x = -w / 2 + 1.5 + (y % 2); x < w / 2; x += 3.6) blob(c, x, -y, 0.75, 0.75, trim);
    if (kind === 'check') for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) if ((x + y) / 3 % 2 === 0) { c.fillStyle = trim; c.fillRect(-w / 2 + x, -y - 3, 3, 3); }
    if (kind === 'zig') for (let y = 2; y < h + 2; y += 4) { const p = []; for (let x = -w / 2, i = 0; x <= w / 2 + 2; x += 2, i++) p.push([x, -y + (i % 2 ? 1 : -1)]); line(c, p, 0.8, trim); }
    if (kind === 'star') for (let i = 0; i < w * h / 16; i++) { const x = (Math.random() - 0.5) * w, y = -Math.random() * h; line(c, [[x - 1, y], [x + 1, y]], 0.4, '#ffffff'); line(c, [[x, y - 1], [x, y + 1]], 0.4, '#ffffff'); }
    c.globalAlpha = 1; c.restore(); const r = Math.max(1.8, w * 0.15); c.fillStyle = trim; c.fillRect(-r / 2, -h, r, h); if (h > 11) c.fillRect(-w / 2, -h * 0.5 - r / 2, w, r);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-w / 2, -h, w, 1); const b = Math.min(4.6, w * 0.26); [-1, 1].forEach(d => { soft(c, [[0, -h], [d * b, -h - b * 0.95], [d * b * 1.35, -h - b * 0.2]], trim); }); blob(c, 0, -h, b * 0.3, b * 0.28, '#ffffff');
  }
  return { build(s) {
    for (let i = 0; i < SHADES; i++) PAPER.push(scheme()); for (let i = 0; i < 8; i++) BIGPAPER.push(scheme());
    Paint.sheet(s, 'gift', 24, 24, SIZES.length * SHADES, (c, i) => box(c, ...SIZES[i % SIZES.length], PAPER[Math.floor(i / SIZES.length)]), { ox: 12, oy: 24, outline: 0.35, hd: 5 });
    Paint.sheet(s, 'giftBig', 38, 40, 8, (c, i) => box(c, 34, 32, BIGPAPER[i]), { ox: 19, oy: 40, outline: 0.5, hd: 5 });
    Paint.image(s, 'shred', 5, 4, c => soft(c, [[-2.2, -0.9], [-0.4, -1.5], [2.1, -0.7], [1.3, 0.5], [2, 1.4], [-0.8, 1], [-1.9, 1.5]], '#ffffff'), { ox: 2.5, oy: 2, hd: 6 });
  } };
})();
