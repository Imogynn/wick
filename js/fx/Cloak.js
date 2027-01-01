// Wick's cloak: a verlet strip hung from his shoulders, widening to a torn hem.
class Cloak {
  constructor(scene, { scale = 1, depth = 19.5 } = {}) { this.k = scale; this.n = 9; this.len = 1.45 * scale; this.g = scene.add.graphics().setDepth(depth); this.t = Math.random() * 9; }
  update(x, y, dir, dt, alpha = 1, floor = 1e9) {
    dt = Math.min(dt, 0.033); this.t += dt; const k = this.k, n = this.n, f = dt * 60;
    if (!this.p || Math.hypot(this.p[0].x - x, this.p[0].y - y) > 60 * k) this.p = Array.from({ length: n }, (_, i) => ({ x: x - dir * i * 0.35 * k, y: y + i * this.len, px: x - dir * i * 0.35 * k, py: y + i * this.len }));
    const p = this.p;
    for (let i = 1; i < n; i++) { const q = p[i], vx = (q.x - q.px) * 0.88, vy = (q.y - q.py) * 0.88; q.px = q.x; q.py = q.y; q.x += vx + (-dir * 0.035 + Math.sin(this.t * 1.7 + i * 0.5) * 0.018) * f * k; q.y += vy + 0.11 * f * k; }
    p[0].x = p[0].px = x; p[0].y = p[0].py = y;
    for (let it = 0; it < 6; it++) for (let i = 1; i < n; i++) { const a = p[i - 1], b = p[i], dx = b.x - a.x, dy = b.y - a.y, e = 1 - this.len / (Math.hypot(dx, dy) || 0.01), w = i === 1 ? 1 : 0.5; if (i > 1) { a.x += dx * e * 0.5; a.y += dy * e * 0.5; } b.x -= dx * e * w; b.y -= dy * e * w; if (b.y > floor - 0.5 * k) b.y = floor - 0.5 * k; }
    const side = (s, grow) => p.map((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, w = (1.5 + 2.1 * Math.sqrt(i / (n - 1)) + grow) * k * s; return { x: q.x - dy / d * w, y: q.y + dx / d * w }; });
    const shape = grow => { const L = side(1, grow), R = side(-1, grow), a = L[n - 1], b = R[n - 1], e = p[n - 1], o = p[n - 2], vx = e.x - o.x, vy = e.y - o.y, hem = []; for (let i = 0; i <= 6; i++) { const t = i / 6, d = [0, 1.1, -0.5, 0.9, -0.2, 1.3, 0.1][i] + grow * 0.5; hem.push({ x: a.x + (b.x - a.x) * t + vx * d, y: Math.min(floor, a.y + (b.y - a.y) * t + vy * d) }); } return [...L, ...hem, ...R.reverse()]; };
    const g = this.g.clear().setAlpha(alpha), back = side(dir, 0), inner = side(dir, -1);
    g.fillStyle(0x05060a, 1).fillPoints(shape(0.35), true, true); g.fillStyle(0x1b1e2b, 1).fillPoints(shape(0), true, true);
    g.fillStyle(0x343b52, 1).fillPoints([...back, ...inner.reverse()], true, true);
    this.thread(x + dir * 0.6 * k, y - 0.6 * k, dir, f, k, floor);
  }
  // one frayed thread of the red scarf he used to wear
  thread(x, y, dir, f, k, floor) {
    const n = 11, L = 1.3 * k; if (!this.q || Math.hypot(this.q[0].x - x, this.q[0].y - y) > 60 * k) this.q = Array.from({ length: n }, (_, i) => ({ x: x - dir * i * L * 0.8, y: y + i * L * 0.5, px: x - dir * i * L * 0.8, py: y + i * L * 0.5 }));
    const q = this.q;
    for (let i = 1; i < n; i++) { const a = q[i], vx = (a.x - a.px) * 0.93, vy = (a.y - a.py) * 0.93; a.px = a.x; a.py = a.y; a.x += vx + (-dir * 0.05 + Math.sin(this.t * 2.3 + i * 0.7) * 0.03) * f * k; a.y += vy + (0.035 + Math.sin(this.t * 3.1 + i * 0.9) * 0.035) * f * k; }
    q[0].x = q[0].px = x; q[0].y = q[0].py = y;
    for (let it = 0; it < 5; it++) for (let i = 1; i < n; i++) { const a = q[i - 1], b = q[i], dx = b.x - a.x, dy = b.y - a.y, e = 1 - L / (Math.hypot(dx, dy) || 0.01), w = i === 1 ? 1 : 0.5; if (i > 1) { a.x += dx * e * 0.5; a.y += dy * e * 0.5; } b.x -= dx * e * w; b.y -= dy * e * w; if (b.y > floor - 0.4 * k) b.y = floor - 0.4 * k; }
    for (let i = 1; i < n; i++) this.g.lineStyle((1.25 - i * 0.07) * k, i < 4 ? 0xb01e2c : 0xe03440, 1).lineBetween(q[i - 1].x, q[i - 1].y, q[i].x, q[i].y);
  }
}
