// The gnome wizard's half of the player. His legs are Wick's (a touch slower); everything that comes out of the staff is his own, more or less.
// Left click: wild magic. Right click: teleport, mostly. Both together: a whirlwind full of fairground. Tune him here.
const WIZARD = {
  run: 0.94, speed: 275, life: 1050, rest: 640, light: 150,          // bolts go half as far again as Wick's, but he takes his time
  // how often each thing happens (out of 100), what it does, what it looks like
  magic: [['white', 36, 2, 0xe4d8ff], ['fire', 9, 2, 0xff9a40], ['ice', 9, 1, 0x8adcff], ['pie', 12, 2, 0xfff0d0], ['spritz', 9, 0, 0x5ab8f4], ['cloud', 7, 0, 0], ['butterfly', 7, 0, 0], ['duck', 11, 1, 0xffe04a]],
  curl: 0.35,          // odds that a white bolt forgets where it was going and corkscrews,
  freeze: 2000, blink: { range: 200, rest: 2600, slow: 0.35, stuck: 0.13, stuckInWall: 0.8, wiggle: [900, 1900] },          // odds of a slow start; of getting stuck beside a wall, or when aimed right into one
  whirl: { r: 52, pull: 190, ms: 4800, refill: 25, tick: 420, damage: 1, things: 20 },
};
class Wizard {
  constructor(p) {
    this.p = p; this.s = p.scene; this.blinkAt = 0; this.whirlAt = 0; this.wait = this.stuck = this.whirl = null; this.iced = []; this.flies = [];
    this.em = this.s.add.particles(0, 0, 'px', { emitting: false, speed: { min: 4, max: 26 }, lifespan: { min: 200, max: 460 }, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, blendMode: 'ADD' }).setDepth(34);
  }
  glitter(x, y, tint, n = 2) { this.em.setParticleTint(tint); this.em.emitParticleAt(x, y, n); }

  // ------------------------------------------------------------------ bolts
  cast(ptr) {
    const s = this.s, p = this.p, now = s.time.now, w = s.cameras.main.getWorldPoint(ptr.x, ptr.y), ox = p.x + (w.x >= p.x ? 9 : -9), oy = p.body.center.y - 3, a = Math.atan2(w.y - oy, w.x - ox);
    s.fireCd = now + WIZARD.rest; if (!p.ducking) p.action(12, 170, w.x); else p.facing = w.x >= p.x ? 1 : -1;
    let r = Math.random() * WIZARD.magic.reduce((n, m) => n + m[1], 0), i = 0; while ((r -= WIZARD.magic[i][1]) > 0 && i < WIZARD.magic.length - 1) i++; if (this.force != null) i = this.force;
    const [kind, , , tint] = WIZARD.magic[i], pan = s.panOf(p.x); Sound.sfx.wild(kind, pan);
    if (kind === 'cloud') { for (let k = 0; k < 4; k++) { const c = s.add.image(ox, oy, 'puff').setScale(0.15).setAlpha(0.75).setTint(0xc8c0dc).setDepth(36); s.tweens.add({ targets: c, x: ox + Math.cos(a) * (10 + k * 6), y: oy - 6 - k * 4, scale: 0.5 + k * 0.12, alpha: 0, duration: 900 + k * 120, ease: 'Quad.out', onComplete: () => c.destroy() }); } return; }
    if (kind === 'butterfly') { const b = s.add.image(ox, oy, 'wild', 5).setDepth(36); b.born = now; b.vx = Math.cos(a) * 34; b.light = s.lights.addLight(ox, oy, 70, 0xffb0dc, 1); this.flies.push(b); return; }
    const f = s.fireballs.create(ox, oy, 'wild', kind === 'duck' ? 7 : i).setDepth(26); f.wild = kind; f.hue = tint; f.born = now; f.life = kind === 'spritz' ? 520 : WIZARD.life; f.rotation = kind === 'pie' || kind === 'duck' ? 0 : a; if (kind === 'pie' || kind === 'duck') f.setFlipX(w.x < p.x); if (kind === 'duck') { f.life = 2600; f.hops = 0; } if (kind === 'white' && Math.random() < WIZARD.curl) { f.curl = Math.random() < 0.5 ? 1 : -1; f.dir = a; }
    f.body.setSize(7, 7); f.body.setVelocity(Math.cos(a) * WIZARD.speed, Math.sin(a) * WIZARD.speed); if (kind === 'pie' || kind === 'spritz') f.body.setAllowGravity(true).setGravityY(kind === 'pie' ? -680 : -400);
    if (kind === 'duck') f.body.setAllowGravity(true).setGravityY(-420).setVelocity(Math.cos(a) * 190, Math.sin(a) * 190 - 40);
    f.light = s.lights.addLight(ox, oy, WIZARD.light, tint, 1.6); f.glow = s.add.image(ox, oy, 'glow').setScale(1.05).setTint(tint).setAlpha(0.5).setBlendMode('ADD').setDepth(25);
  }
  // a duck doesn't burst on the floor. It squeaks, and carries on
  hop(f) {
    const b = f.body, side = b.blocked.left || b.blocked.right; if (f.wild !== 'duck' || ++f.hops > 6) return false;
    if (side) { b.setVelocityX(b.blocked.left ? 150 : -150); f.setFlipX(!b.blocked.left); } else b.setVelocityY(b.blocked.up ? 40 : -165); Sound.sfx.squeak(this.s.panOf(f.x), 1.3); this.s.dust(f.x, f.y + 4, 2); return true;
  }
  trail(f) {
    if (f.curl) { const t = (this.s.time.now - f.born) / 1000, q = f.dir + Math.sin(t * 13) * 1.25 * f.curl; f.body.setVelocity(Math.cos(q) * WIZARD.speed, Math.sin(q) * WIZARD.speed); }
    if (f.wild === 'duck') f.rotation = Math.sin(this.s.time.now / 90) * 0.25; if (f.wild === 'white') f.rotation += 0.22; this.glitter(f.x, f.y, f.hue); }
  hit(f, e) {
    const s = this.s, now = s.time.now, kind = f.wild, pan = s.panOf(e.x), got = e.damage(WIZARD.magic.find(m => m[0] === kind)[2], f.x, kind === 'white' || kind === 'fire' ? 'fire' : 'magic');          // shields stop bolts; not pies
    if (got === 'blocked') Sound.sfx.clank(pan); else if (kind !== 'spritz') Sound.sfx.enemyHit(pan);
    if (e.alive && got !== 'blocked' && (kind === 'ice' || kind === 'pie')) {
      const ms = kind === 'ice' ? WIZARD.freeze : 900, top = kind === 'ice'; e.stunUntil = now + ms; e.nextAttack = Math.max(e.nextAttack || 0, now + ms + 400);
      const im = s.add.image(e.x, e.y, top ? 'iceblock' : 'splat').setDepth(e.depth + 0.3); if (top) im.setOrigin(0.5, 25 / 26).setDisplaySize(e.body.width + 11, e.body.height + 8); this.iced = this.iced.filter(q => q.e !== e || (q.im.destroy(), false)); this.iced.push({ e, im, top, until: now + ms });
    }
    if (kind === 'ice') Sound.sfx.frost(pan); if (kind === 'pie') Sound.sfx.splat(pan); if (kind === 'duck') Sound.sfx.squeak(pan, 1.6); if (kind === 'spritz') e.body.setVelocityX(Math.sign(f.body.velocity.x || 1) * 90);
    s.flare(f.x, f.y, f.hue, 1.1); this.glitter(f.x, f.y, f.hue, 12); s.killFire(f);
  }

  // ------------------------------------------------------------------ teleport
  solid(x, y) { const s = this.s, b = s.physics.world.bounds; return x < b.x + 6 || x > b.right - 6 || y < 18 || y > s.mapH - 2 || !!s.groundLayer.getTileAtWorldXY(x, y)?.collides || s.traps.solids.some(q => q.body.enable && x > q.body.left && x < q.body.right && y > q.body.top && y < q.body.bottom); }
  room(x, y) { for (const dx of [-5, 0, 5]) for (const dy of [-4, 3, 9.5]) if (this.solid(x + dx, y + dy)) return false; return true; }
  blink(ptr) {
    const s = this.s, p = this.p, now = s.time.now; if (p.dead || p.frozen) return;
    if (this.stuck) { this.stuck.until -= 160; Sound.sfx.squeak(s.panOf(p.x)); return; }          // wriggle harder
    if (this.wait || now < this.blinkAt) { Sound.sfx.tick(); return; }
    const w = s.cameras.main.getWorldPoint(ptr.x, ptr.y), d = Math.hypot(w.x - p.x, w.y - p.y), k = Math.min(1, WIZARD.blink.range / (d || 1)), slow = Math.random() < WIZARD.blink.slow;
    this.wait = { at: now + (slow ? Phaser.Math.Between(320, 750) : 70), x: p.x + (w.x - p.x) * k, y: p.y + (w.y - p.y) * k, slow }; if (slow) Sound.sfx.fizz(s.panOf(p.x));
  }
  land() {
    const s = this.s, p = this.p, B = WIZARD.blink, w = this.wait, now = s.time.now; this.wait = null; let spot = null;
    for (let r = 0; r <= 78 && !spot; r += 6) for (let i = 0; i < (r ? 14 : 1); i++) { const x = w.x + Math.cos(i * 0.449) * r, y = w.y + Math.sin(i * 0.449) * r; if (this.room(x, y)) { spot = { x, y }; break; } }
    if (!spot) { this.blinkAt = now + 500; Sound.sfx.wild('cloud', s.panOf(p.x)); s.poofEm.explode(5, p.x, p.y); return; }
    this.blinkAt = now + B.rest; const from = { x: p.x, y: p.y }, inWall = this.solid(w.x, w.y);
    const sides = [[0, 1], [1, 0], [-1, 0]].filter(([x, y]) => this.solid(spot.x + x * 15, spot.y + y * 17) && this.solid(spot.x + x * 15, spot.y + 2 + y * 15)).sort((a, b) => (b[0] * (w.x - spot.x) + b[1] * (w.y - spot.y)) - (a[0] * (w.x - spot.x) + a[1] * (w.y - spot.y)));
    s.poofEm.explode(8, from.x, from.y); this.glitter(from.x, from.y, 0xc8b0ff, 14); s.shockring(from.x, from.y, 0xc8b0ff, 0.7);
    for (let i = 1; i < 9; i++) this.glitter(Phaser.Math.Linear(from.x, spot.x, i / 9), Phaser.Math.Linear(from.y, spot.y, i / 9), 0xe4d8ff, 1);
    p.body.reset(spot.x, spot.y); p.jumps = Math.min(p.jumps, 1); p.prevVy = 0; if (spot.x !== from.x) p.facing = Math.sign(spot.x - from.x); s.poofEm.explode(6, spot.x, spot.y); s.shockring(spot.x, spot.y, 0xffffff, 0.8); Sound.sfx.blink(s.panOf(spot.x));
    if (sides.length && Math.random() < (this.jam ?? (inWall ? B.stuckInWall : B.stuck))) {          // not quite all of him made it
      const [x, y] = sides[0]; this.stuck = { spot, x: spot.x + x * 8, y: spot.y + y * 9, dx: x, until: now + Phaser.Math.Between(...B.wiggle) }; p.body.setAllowGravity(false); p.body.checkCollision.none = true; p.setDuck(false); p.setDepth(3.9); Sound.sfx.squeak(s.panOf(spot.x)); s.floatText(p.x, p.y - 22, Phaser.Utils.Array.GetRandom(['Oh, bother.', 'Not again.', 'Nobody look.', 'Nearly!', 'Ah. Wall.']), '#d8c0ff', 8, 1300);
    }
  }
  wiggle(time) {
    const s = this.s, p = this.p, q = this.stuck; p.body.reset(q.x + Math.sin(time / 37) * 0.9, q.y + Math.sin(time / 53) * 0.5); p.setRotation(Math.sin(time / 62) * 0.17 - q.dx * 0.25); if (q.dx) p.facing = -q.dx;
    if (time > (q.next || 0)) { q.next = time + 260; s.dust(p.x + q.dx * 2, p.y + (q.dx ? 2 : 1), 2); Sound.sfx.squeak(s.panOf(p.x), 0.6); }
    if (time > q.until) { this.settle(); p.body.setVelocity(-q.dx * 90, -150); s.dust(p.x, p.y + 6, 7); s.poofEm.explode(4, p.x, p.y); Sound.sfx.cork(s.panOf(p.x)); }
  }
  settle() {
    this.wait = null; const q = this.stuck; if (!q) return; const p = this.p; this.stuck = null; p.body.reset(q.spot.x, q.spot.y); p.body.setAllowGravity(true); p.body.checkCollision.none = false; p.setRotation(0).setDepth(20);
  }
  leave() { this.settle(); }
  ow() { const s = this.s, p = this.p; s.floatText(p.x, p.y - 20, Phaser.Utils.Array.GetRandom(['Ow!', 'Ow!', 'Ow. Ow.', 'My beard!', 'OW!']), '#d8c0ff', 8, 800); Sound.sfx.yelp(s.panOf(p.x)); }

  // ------------------------------------------------------------------ the fair comes to town
  carnival(ptr) {
    const s = this.s, p = this.p, now = s.time.now, K = WIZARD.whirl; if (p.dead || p.frozen || now < this.whirlAt) return false;
    const w = s.cameras.main.getWorldPoint(ptr.x, ptr.y), v = s.cameras.main.worldView; this.wait = null; this.whirlAt = now + K.refill * 1000; p.action(15, 420, w.x); Sound.sfx.carnival(s.panOf(w.x)); s.cameras.main.shake(260, 0.002);
    this.whirl = { x: w.x, y: w.y, x0: w.x, r: K.r, born: now, until: now + K.ms, next: 0, light: s.lights.addLight(w.x, w.y, 40, 0xff6ab0, 2), puffs: Array.from({ length: 9 }, () => s.add.image(w.x, w.y, 'puff').setAlpha(0).setBlendMode('ADD').setDepth(33.5)), bits: Array.from({ length: K.things }, (_, i) => s.add.image(w.x, w.y, 'carny', i % 7).setScale(0)) };
    s.torches.filter(t => !t.lit && v.contains(t.x, t.y)).forEach((t, i) => s.time.delayedCall(200 + i * 130, () => s.lightTorch(t))); return true;
  }
  spin(time) {
    const s = this.s, W = this.whirl, K = WIZARD.whirl, t = (time - W.born) / 1000, up = Math.min(1, t / 0.5); W.x = W.x0 + Math.sin(t * 1.7) * 9;
    const hue = [0xff5a7a, 0xffc83a, 0x5ae08a, 0x5ab8ff, 0xd07aff][Math.floor(time / 130) % 5]; W.light.setPosition(W.x, W.y).setColor(hue); W.light.radius = 190 * up; W.light.intensity = 1.9;
    W.bits.forEach((b, i) => { const h = ((i / W.bits.length + t * 0.16) % 1), a = t * (7.5 - h * 2.5) + i * 2.4, R = (9 + h * 40) * up; b.setPosition(W.x + Math.cos(a) * R, W.y + 46 - h * 94 + Math.sin(a) * 5).setScale((0.8 + Math.sin(a) * 0.2) * up * Math.min(1, h * 8, (1 - h) * 8)).setRotation(Math.sin(t * 4 + i) * 0.5).setDepth(Math.sin(a) > 0 ? 35 : 34); });
    W.puffs.forEach((b, i) => { const h = i / 9, a = -t * 5 + i * 1.3; b.setPosition(W.x + Math.cos(a) * (6 + h * 26), W.y + 44 - h * 88).setScale((0.45 + h * 1.15) * up).setTint([0xff5a7a, 0xffc83a, 0x5ae08a, 0x5ab8ff, 0xd07aff][(i + Math.floor(time / 160)) % 5]).setAlpha(0.26); });
    this.glitter(W.x + Phaser.Math.Between(-40, 40), W.y + Phaser.Math.Between(-45, 45), hue, 1); const bite = time > W.next; if (bite) W.next = time + K.tick;
    for (const e of s.enemyGroup.getChildren().slice()) {
      if (!e.alive) continue; const dx = W.x - e.x, dy = W.y - e.body.center.y, d = Math.hypot(dx, dy); if (d > K.pull) continue;
      if (!e.disguised) { e.stunUntil = Math.max(e.stunUntil, time + 90); e.body.setVelocityX(Math.abs(dx) < 5 ? 0 : Math.sign(dx) * (70 + 90 * (1 - d / K.pull))); if (e.def.fly) e.body.setVelocityY(dy * 2); }
      if (bite && d < W.r + 8) { e.damage(K.damage, W.x - Math.sign(dx || 1), 'whirl'); Sound.sfx.enemyHit(s.panOf(e.x)); }
    }
    for (const q of s.enemyShots.getChildren().slice()) if (Math.hypot(q.x - W.x, q.y - W.y) < W.r) s.killShot(q);
    if (time > W.until) this.pack();
  }
  pack() {
    const s = this.s, W = this.whirl; this.whirl = null; s.lights.removeLight(W.light); W.puffs.forEach(b => s.tweens.add({ targets: b, alpha: 0, scale: b.scale * 1.4, duration: 400, onComplete: () => b.destroy() }));
    W.bits.forEach(b => s.tweens.add({ targets: b, x: b.x + (b.x - W.x) * 1.8, y: { value: b.y + 70, ease: 'Back.in' }, angle: 360, alpha: 0, duration: 650 + Math.random() * 300, onComplete: () => b.destroy() }));
  }

  // runs whoever is on the field: a fair doesn't pack up because he sat down
  update(time, dt) {
    if (this.wait) { this.glitter(this.wait.x + Phaser.Math.Between(-7, 7), this.wait.y + Phaser.Math.Between(-9, 9), 0xc8b0ff, 1); this.glitter(this.p.x + Phaser.Math.Between(-7, 7), this.p.y + Phaser.Math.Between(-8, 8), 0xc8b0ff, 1); if (time > this.wait.at) this.land(); }
    if (this.whirl) this.spin(time);
    this.iced = this.iced.filter(q => { if (!q.e.active || !q.e.alive || time > q.until) { if (q.top) { this.s.shockring(q.im.x, q.im.y - 8, 0xbfefff, 0.5); this.glitter(q.im.x, q.im.y - 8, 0xbfefff, 9); } q.im.destroy(); return false; } q.im.setPosition(q.e.x, q.top ? q.e.body.bottom + 1 : q.e.body.top + 4); return true; });
    this.flies = this.flies.filter(b => { const t = (time - b.born) / 1000; b.x += (b.vx + Math.sin(t * 3.1) * 22) * dt; b.y += (-15 + Math.sin(t * 5.3) * 30) * dt; b.setFrame(Math.floor(time / 90) % 2 ? 5 : 6).setRotation(Math.sin(t * 3) * 0.3).setAlpha(Math.min(1, (5 - t) * 1.5)); b.light.setPosition(b.x, b.y); b.light.intensity = Math.max(0, Math.min(1, 5 - t)); if (t < 5) return true; this.s.lights.removeLight(b.light); b.destroy(); return false; });
  }
}

const WIZARD_TIP = 'CLICK for wild magic. It usually works. RIGHT CLICK to teleport, mostly. BOTH BUTTONS at once brings the whole fair.';
const WIZARD_SIGNS = {
  'No need to m': 'Keep your distance! He has no knives and no bat, just bolts and a low pain threshold.',
  'LEFT CLICK h': 'LEFT CLICK for wild magic. Bolts, fire, ice, pie: even he never knows. It flies further than a firebolt, and it lights torches too.',
  'RIGHT CLICK ': 'RIGHT CLICK teleports to the cursor. If he gets stuck in a wall he can still cast; keep clicking to wriggle out. BOTH BUTTONS calls a whirlwind.',
  'Hobgoblins c': 'Hobgoblins carry big shields that stop most bolts. Ice and pie go right round them.',
};
