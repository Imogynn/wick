// The gnome's spare hand. It floats about near his hat, lights every torch and picks up every sweet within a third of a screen (its patch is the middle third, with him in the middle), and now and then gets terribly
// interested in something off in one direction (a music box, a hidden ledge, a bunny) without ever letting on how far. Christmas lights it won't touch. It has opinions.
// Small hand, big gestures: all of the acting is in how it moves; the drawing only changes pose.
const HAND = { reach: 80, high: 78, speed: 125, breath: 420, sense: 200, point: 2400, hush: [6000, 10000], idle: [1500, 3200] };
const POSE = { open: 0, wiggle: 1, fist: 2, point: 3, snap: 4, thumb: 5, claw: 6, twiddle: 7 };          // twiddle runs 7..12

class MageHand {
  constructor(wiz) {
    const s = this.s = wiz.s; this.p = wiz.p; this.im = s.add.image(this.p.x, this.p.y - 20, 'hand', 0).setDepth(34.7).setVisible(false); this.glow = s.add.image(0, 0, 'glow').setTint(0xb89cff).setBlendMode('ADD').setScale(0.42).setAlpha(0.35).setDepth(34.6).setVisible(false);
    this.x = this.p.x; this.y = this.p.y - 20; this.vx = this.vy = 0; this.rot = 0; this.out = false; this.to('float', 800); this.nextPoint = 2500; this.seen = new Map();
  }
  to(act, ms = 0, goal = null) { this.act = act; this.from = this.s.time.now; this.until = this.from + ms; this.goal = goal; }
  // can he see it from here? Nothing gets fetched through a wall
  clear(x, y) { const g = this.s.groundLayer, p = this.p, x0 = p.x, y0 = p.y - 6, n = Math.ceil(Math.hypot(x - x0, y - y0) / 7); for (let i = 1; i < n; i++) if (g.getTileAtWorldXY(x0 + (x - x0) * i / n, y0 + (y - y0) * i / n)?.collides) return false; return true; }
  near(q) { const p = this.p; return Math.abs(q.x - p.x) < HAND.reach && Math.abs(q.y - p.y) < HAND.high && this.clear(q.x, q.y); }

  // the nearest job: loot first, then torches
  job(time) {
    const s = this.s, p = this.p, d = q => Math.hypot(q.x - this.x, q.y - this.y), pick = list => list.filter(q => this.near(q)).sort((a, b) => d(a) - d(b))[0];
    const loot = pick((s.items || []).filter(i => i.active && (!i.hidden || i.ghost > time) && (i.kind === 'egg' || i.kind === 'cane' || (i.kind === 'cookie' && p.hp < TUNE.maxHp * 2)))); if (loot) return ['grab', loot];
    const torch = pick((s.torches || []).filter(t => !t.lit)); return torch ? ['light', torch] : null;
  }
  // things nobody can see, or hasn't found yet
  hunch(time) {
    const s = this.s, p = this.p, S = s.secrets, list = []; if (S && S.box && !S.box.done) list.push(S.box); if (S) for (const l of S.ledges) if (!l.found) list.push(l); if (s.kit) for (const b of s.kit.bunnies) if (!b.safe) list.push(b);
    return list.filter(q => { const d = Math.hypot(q.x - p.x, q.y - p.y); return d < HAND.sense && d > 40 && (this.seen.get(q) || 0) < 4; }).sort((a, b) => (this.seen.get(a) || 0) - (this.seen.get(b) || 0) || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  }
  away() { if (!this.out) return; this.out = false; const s = this.s, im = this.im; this.glow.setVisible(false); this.p.wiz.glitter(this.x, this.y, 0xc8b0ff, 10); im.setVisible(false); }

  update(time, dt, on) {
    if (!on) return this.away(); const s = this.s, p = this.p, f = p.facing || 1, hx = p.x - f * 17, hy = p.y - 19;
    if (!this.out) { this.out = true; this.x = p.x; this.y = p.y - 8; this.vx = -f * 120; this.vy = -160; this.im.setVisible(true); this.glow.setVisible(true); p.wiz.glitter(this.x, this.y, 0xc8b0ff, 8); this.to('wave', 1100); }
    if (Math.hypot(this.x - p.x, this.y - p.y) > 420) { this.x = hx; this.y = hy; this.vx = this.vy = 0; p.wiz.glitter(hx, hy, 0xc8b0ff, 6); }
    const t = time - this.from, done = time >= this.until, T = Phaser.Math.Clamp(t / Math.max(1, this.until - this.from), 0, 1), idle = ['float', 'twiddle', 'drum', 'pat', 'fan', 'loop', 'wave', 'proud'].includes(this.act), busy = s.finishing || p.frozen; let gx = hx, gy = hy, k = 9, rot = 0, pose = POSE.open, sx = 1, sy = 1, flip = f;

    if (time < p.hurtUntil && this.act !== 'pat') this.to('pat', 1500);
    else if (idle && !busy && this.act !== 'pat' && time > (this.look || 0)) { this.look = time + 120; const j = this.job(time); if (j) this.to(j[0], 2600, j[1]); else if (time > this.nextPoint && ['float', 'twiddle', 'drum', 'fan'].includes(this.act)) { const h = this.hunch(time); this.nextPoint = time + (h ? Phaser.Math.Between(...HAND.hush) : 900); if (h) { this.seen.set(h, (this.seen.get(h) || 0) + 1); this.to('point', HAND.point, h); Sound.sfx.gasp(s.panOf(this.x)); } } }

    const q = this.goal; if ((this.act === 'grab' && !q.active) || (this.act === 'light' && q.lit) || ((this.act === 'grab' || this.act === 'light') && done)) this.to('float', 500);
    if (this.act === 'grab' || this.act === 'light') {          // swoop: wind up, streak across, pounce
      const g = this.act === 'grab', ty = q.y - (g ? 0 : 11), d = Math.hypot(q.x - this.x, ty - this.y); flip = q.x < this.x ? -1 : 1; pose = g ? POSE.claw : POSE.snap; gx = q.x; gy = ty; k = 0;
      if (t < 200) { this.vx *= 0.8; this.vy -= 190 * dt; sx = 0.7; sy = 1.35; } else { const v = Math.min(HAND.speed + t * 0.05, d * 9 + 30); this.vx = (q.x - this.x) / (d || 1) * v; this.vy = (ty - this.y) / (d || 1) * v - Math.min(40, d) * Math.cos(Math.min(1, t / 500) * Math.PI / 2); rot = Math.atan2(this.vy, Math.abs(this.vx)) * 0.7; sx = 1.3; sy = 0.78; if (Math.random() < 0.6) p.wiz.glitter(this.x, this.y, 0xb89cff, 1); }
      if (d < 9 && t > 200) { if (g) { q.grabbed = time + 120; this.haul = s.add.image(q.x, q.y, q.texture.key).setDepth(34.65); const h = this.haul; s.tweens.addCounter({ from: 0, to: 1, duration: 460, ease: 'Quad.in', onUpdate: w => { const v = w.getValue(); h.setPosition(Phaser.Math.Linear(q.x, p.x, v), Phaser.Math.Linear(q.y, p.y, v) - Math.sin(v * Math.PI) * 26).setScale(1 - v * 0.6).setAngle(v * 360); }, onComplete: () => h.destroy() }); this.to('got', HAND.breath); } else { Sound.sfx.snap(s.panOf(q.x)); s.lightTorch(q); s.sparkEm.explode(6, this.x, this.y + 4); this.to('flick', 480); } }
    }
    else if (this.act === 'got') { k = 0; this.vx *= 0.8; this.vy = -60; pose = POSE.fist; rot = -T * 1.4; sx = sy = 1.25 - T * 0.25; if (done) { const j = this.job(time); if (j) this.to(j[0], 2600, j[1]); else this.to('proud', 900); } }
    else if (this.act === 'flick') { k = 0; this.vx *= 0.85; this.vy = -90 * (1 - T); pose = T < 0.35 ? POSE.fist : POSE.open; rot = -T * Math.PI * 2; sx = sy = 1 + Math.sin(T * Math.PI) * 0.35; if (done) this.to('float', 500); }
    else if (this.act === 'point') {          // !! over there !! It stays by his side; all it gives away is the direction
      const a = Math.atan2(q.y - 6 - p.y, q.x - p.x); flip = Math.cos(a) < 0 ? -1 : 1; if (t < 380) { pose = POSE.open; gy = hy - 14; sx = sy = 1 + Math.sin(t / 380 * Math.PI) * 0.5; rot = Math.sin(t / 22) * 0.35; } else { const jab = Math.pow(Math.max(0, Math.sin((t - 380) / 95)), 2); pose = POSE.point; gx = p.x + Math.cos(a) * (19 + jab * 13); gy = p.y - 8 + Math.sin(a) * (19 + jab * 13); k = 22; rot = Math.atan2(Math.sin(a), Math.abs(Math.cos(a))); sx = 1 + jab * 0.3; sy = 1 - jab * 0.15; if (t > 1500 && t < 1950) { gx = p.x; gy = p.y - 26; rot = Math.sin(t / 30) * 0.5; } }
      if (this.act === 'point' && done) this.to('float', 900);
    }
    else if (this.act === 'twiddle') { pose = POSE.twiddle + Math.floor(t / 75) % 6; gy += Math.sin(t / 300) * 3; rot = Math.sin(t / 600) * 0.25; }
    else if (this.act === 'drum') { const b = Math.abs(Math.sin(t / 110)); gx = p.x + f * 2; gy = p.y - 21 - b * 6; pose = b < 0.35 ? POSE.fist : POSE.claw; rot = 0.5; sy = 0.8 + b * 0.35; sx = 1.15 - b * 0.15; }          // on his hat
    else if (this.act === 'pat') { const b = Math.abs(Math.sin(t / 150)); gx = p.x; gy = p.y - 19 - b * 9; k = 20; pose = POSE.open; rot = 0.25; sy = 0.85 + b * 0.2; }          // there, there
    else if (this.act === 'fan') { gx = p.x + f * 17; gy = p.y - 9; flip = -f; pose = POSE.open; rot = -0.9 + Math.sin(t / 65) * 0.75; sx = 1.15; }          // he's puffed; some air
    else if (this.act === 'loop') { const a = T * Math.PI * 4; gx = p.x + Math.cos(a) * 27; gy = p.y - 10 + Math.sin(a) * 19; k = 24; pose = POSE.point; rot = a * f + Math.PI / 2; flip = 1; }          // a lap or two, for the joy of it
    else if (this.act === 'wave') { gy -= 8; pose = POSE.open; rot = -0.9 + Math.sin(t / 75) * 0.65; sx = sy = 1.12; }
    else if (this.act === 'proud') { gx = p.x + f * 15; gy = p.y - 17 - Math.sin(Math.min(1, T * 2.5) * Math.PI) * 11; pose = POSE.thumb; rot = T < 0.4 ? -T / 0.4 * Math.PI * 2 : 0; sx = sy = 1.15; }
    else { gy += Math.sin(time / 420) * 4; gx += Math.sin(time / 690) * 5; pose = Math.sin(time / 330) > 0.2 ? POSE.wiggle : POSE.open; rot = Math.sin(time / 510) * 0.3 + this.vy * 0.002; }
    if (idle && done && !busy) { if (this.act !== 'float') this.to('float', 700 + Math.random() * 900); else if (p.bored && Math.random() < 0.55) this.to('fan', 2400); else { const still = Math.abs(p.body.velocity.x) < 20, n = Math.random(); this.to(...(still ? n < 0.5 ? ['twiddle', 3000] : n < 0.72 ? ['drum', 1500] : n < 0.88 ? ['loop', 1500] : ['wave', 1100] : n < 0.25 ? ['loop', 1300] : ['float', Phaser.Math.Between(...HAND.idle)])); } }

    if (k) { const e = 1 - Math.exp(-k * dt); this.vx += ((gx - this.x) * k * 1.05 - this.vx) * Math.min(1, e * 2.2); this.vy += ((gy - this.y) * k * 1.05 - this.vy) * Math.min(1, e * 2.2); } this.x += this.vx * dt; this.y += this.vy * dt;
    const ease = 1 - Math.exp(-22 * dt); this.sx = (this.sx ?? 1) + (sx - (this.sx ?? 1)) * ease; this.sy = (this.sy ?? 1) + (sy - (this.sy ?? 1)) * ease; this.rot = Math.abs(rot - this.rot) > 2.5 ? rot : this.rot + (rot - this.rot) * ease;
    this.im.setFrame(pose).setPosition(this.x, this.y).setRotation(this.rot * flip).setScale(this.sx * flip, this.sy); this.glow.setPosition(this.x, this.y);
  }
}
