// The gnome wizard's half of the player. His legs are Wick's (a touch slower); everything that comes out of the staff is his own, more or less.
// Left click: wild magic. Right click: teleport, mostly. Both together: a whirlwind full of fairground. Tune him here.
const WIZARD = {
  run: 0.94, speed: 275, life: 1050, rest: 700, light: 150,          // bolts go half as far again as Wick's, but he takes his time
  // how often each thing happens (out of 100), what it does, what it looks like
  magic: [['white', 20, 1, 0xe4d8ff], ['fire', 5, 2, 0xff9a40], ['ice', 5, 1, 0x8adcff], ['pie', 7, 1, 0xfff0d0], ['spritz', 5, 0, 0x5ab8f4], ['cloud', 2, 0, 0], ['butterfly', 4, 0, 0], ['duck', 7, 1, 0xffe04a], ['confetti', 25, 0, 0], ['firework', 12, 0, 0], ['stuffy', 8, 0, 0]],
  curl: 0.35,          // odds that a white bolt forgets where it was going and corkscrews,
  rocket: { range: 105, ms: 420, light: 215, glow: 3200, reveal: 4500 },          // how far it goes, how long that takes, how wide and how long it lights the place, how long hidden things show, faintly
  freeze: 1500, dazzle: { r: 105, ms: 1500 }, blink: { range: 200, rest: 2600, slow: 0.35, stuck: 0.13, stuckInWall: 0.8, wiggle: [900, 1900] },          // odds of a slow start; of getting stuck beside a wall, or when aimed right into one
  flutter: { speed: 36, life: 11 },          // the butterfly: how slowly it wanders towards the furthest monster on the map, and for how many seconds
  whirl: { r: 52, pull: 190, ms: 4800, refill: 25, tick: 420, damage: 1, things: 9, oofs: 6 },
};
class Wizard {
  constructor(p) {
    this.p = p; this.s = p.scene; this.blinkAt = 0; this.whirlAt = 0; this.wait = this.stuck = this.whirl = null; this.iced = []; this.flies = []; this.hand = new MageHand(this);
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
    if (kind === 'confetti') return this.party(ox, oy, a);
    if (kind === 'firework') return this.rocket(ox, oy, a);
    if (kind === 'stuffy') return this.toss(ox, oy, a);
    if (kind === 'butterfly') { const b = s.add.image(ox, oy, 'wild', 5).setDepth(36); b.born = now; b.vx = Math.cos(a) * 34; b.light = s.lights.addLight(ox, oy, 70, 0xffb0dc, 1); this.flies.push(b); return; }
    const f = s.fireballs.create(ox, oy, 'wild', kind === 'duck' ? 7 : i).setDepth(26); f.wild = kind; f.hue = tint; f.born = now; f.life = kind === 'spritz' ? 520 : WIZARD.life; f.rotation = kind === 'pie' || kind === 'duck' ? 0 : a; if (kind === 'pie' || kind === 'duck') f.setFlipX(w.x < p.x); if (kind === 'duck') { f.life = 2600; f.hops = 0; } if (kind === 'white' && Math.random() < WIZARD.curl) { f.curl = Math.random() < 0.5 ? 1 : -1; f.dir = a; }
    f.body.setSize(7, 7); f.body.setVelocity(Math.cos(a) * WIZARD.speed, Math.sin(a) * WIZARD.speed); if (kind === 'pie' || kind === 'spritz') f.body.setAllowGravity(true).setGravityY(kind === 'pie' ? -680 : -400);
    if (kind === 'duck') f.body.setAllowGravity(true).setGravityY(-420).setVelocity(Math.cos(a) * 190, Math.sin(a) * 190 - 40);
    f.light = s.lights.addLight(ox, oy, WIZARD.light, tint, 1.6); f.glow = s.add.image(ox, oy, 'glow').setScale(1.05).setTint(tint).setAlpha(0.5).setBlendMode('ADD').setDepth(25);
  }
  // one time in four: streamers. No harm to anybody, but everyone nearby stops to look. ?
  party(x, y, a) {
    const s = this.s, D = WIZARD.dazzle, deg = Phaser.Math.RadToDeg(a), now = s.time.now, cx = x + Math.cos(a) * 55, cy = y + Math.sin(a) * 55;
    this.conf = this.conf || s.add.particles(0, 0, 'shred', { emitting: false, speed: { min: 90, max: 260 }, angle: { min: -24, max: 24 }, gravityY: 190, rotate: { start: 0, end: 720 }, lifespan: { min: 700, max: 1500 }, scale: { min: 0.5, max: 1.1 }, alpha: { start: 1, end: 0, ease: 'Quad.in' }, maxAliveParticles: 160 }).setDepth(36);
    this.conf.setRotation(a).setPosition(x, y); for (const c of [0xff4a6a, 0xffd23a, 0x4ae08a, 0x4ab8ff, 0xd06aff]) { this.conf.setParticleTint(c); this.conf.explode(8, 0, 0); }
    for (let i = 0; i < 6; i++) { const b = a + (i - 2.5) * 0.17, L = 60 + Math.random() * 45, r = s.add.image(x, y, 'streamer').setOrigin(0, 0.5).setRotation(b).setScale(0.1, 1).setTint([0xff4a6a, 0xffd23a, 0x4ae08a, 0x4ab8ff, 0xd06aff, 0xff9a40][i]).setDepth(35.8); s.tweens.add({ targets: r, scaleX: L / 60, duration: 130, ease: 'Back.out' }); const f = { t: 0 }, x1 = x + Math.cos(b) * L / 2, y1 = y + Math.sin(b) * L / 2, turn = Math.cos(a) < 0 ? -1 : 1, seed = i * 1.7;
      s.tweens.add({ targets: f, t: 1, delay: 560 + i * 35, duration: 2300 + i * 140, onStart: () => r.setOrigin(0.5, 0.5).setPosition(x1, y1), onUpdate: () => { const t = f.t, w = Math.sin(t * 15 + seed); r.setFrame(Math.floor(t * 30 + i) % 8).setPosition(x1 + w * 9 * Math.min(1, t * 4), y1 + t * t * 20 + t * 78 - Math.abs(w) * 4).setRotation(b * (1 - t) + Math.cos(t * 15 + seed) * 0.32 * Math.min(1, t * 5) * turn).setAlpha(Math.min(1, (1 - t) * 3.5)); r.scaleY = 0.55 + Math.abs(Math.cos(t * 11 + seed)) * 0.5; }, onComplete: () => r.destroy() }); }
    s.flare(x, y, 0xfff0c0, 1);
    for (const e of s.enemyGroup.getChildren()) if (e.alive && !e.disguised && Math.hypot(e.x - cx, e.body.center.y - cy) < D.r) { e.dazzled = now + D.ms; e.seeCheck = 0; if (e.state === 'windup') e.state = 'idle'; e.nextAttack = Math.max(e.nextAttack || 0, now + D.ms + 200); }
  }
  // a stuffed animal. It does nothing. It's very soft
  toss(x, y, a) {
    const s = this.s, t = s.physics.add.image(x, y, 'stuffy' + Phaser.Math.Between(0, 5)).setDepth(18); t.body.setSize(12, 14).setOffset((t.width - 12) / 2, 27 / 36 * t.height - 14); t.body.setBounce(0.45).setDragX(70).setVelocity(Math.cos(a) * 190, Math.sin(a) * 190 - 60).setGravityY(-380);
    t.setOrigin(0.5, 27 / 36).setAngularVelocity(Math.cos(a) * 260); const c = s.physics.add.collider(t, s.groundLayer, () => { if (Math.abs(t.body.velocity.y) > 25 && s.time.now > (t.squeak || 0)) { t.squeak = s.time.now + 120; Sound.sfx.squeak(s.panOf(t.x), 0.8); } if (t.body.blocked.down) t.setAngularVelocity(0).setRotation(0); });
    s.tweens.add({ targets: t, alpha: 0, delay: 3600, duration: 500, onComplete: () => { c.destroy(); t.destroy(); } });
  }
  // a firework: hurts nothing, lights no torch, but for a moment you can see everything, hidden things included
  rocket(x, y, a) {
    const s = this.s, R = WIZARD.rocket, r = s.add.image(x, y, 'glow').setScale(0.22).setTint(0xfff0c0).setBlendMode('ADD').setDepth(36), l = s.lights.addLight(x, y, 60, 0xffd890, 1.2), fly = { t: 0 }; let px = x, py = y;
    const pop = () => { if (!r.active) return; tw.remove(); r.destroy(); s.lights.removeLight(l); this.pop(px, py); };
    const tw = s.tweens.add({ targets: fly, t: 1, duration: R.ms, ease: 'Sine.out', onComplete: pop, onUpdate: () => {
      const d = fly.t * R.range, w = Math.sin(fly.t * 16) * 2.5, nx = x + Math.cos(a) * d - Math.sin(a) * w, ny = y + Math.sin(a) * d + Math.cos(a) * w; if (this.solid(nx, ny)) return pop();
      px = nx; py = ny; r.setPosition(px, py); l.setPosition(px, py); this.glitter(px, py, 0xffc060, 2); } });
  }
  pop(x, y) {
    const s = this.s, R = WIZARD.rocket, hues = Phaser.Utils.Array.Shuffle([0xff4a6a, 0xffd23a, 0x4ae08a, 0x4ab8ff, 0xd06aff]).slice(0, 2), l = s.lights.addLight(x, y, R.light * 0.5, 0xfff0d8, 2.2);
    this.stars = this.stars || s.add.particles(0, 0, 'px', { emitting: false, speed: { min: 70, max: 135 }, gravityY: 55, lifespan: { min: 800, max: 1500 }, scale: { start: 2, end: 0.3 }, alpha: { start: 1, end: 0, ease: 'Quad.in' }, blendMode: 'ADD', maxAliveParticles: 200 }).setDepth(36);
    hues.forEach(h => { this.stars.setParticleTint(h); this.stars.emitParticleAt(x, y, 34); }); s.flare(x, y, hues[0], 2.4); s.shockring(x, y, hues[1], 1.1); Sound.sfx.pop(s.panOf(x));
    s.tweens.add({ targets: l, radius: R.light, duration: 180, ease: 'Quad.out' }); s.tweens.add({ targets: l, intensity: 0, delay: R.glow * 0.45, duration: R.glow * 0.55, onComplete: () => s.lights.removeLight(l) });
    if (s.secrets) s.secrets.light(x, y, R.light, R.reveal);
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
    this.whirl = { x: w.x, y: w.y, x0: w.x, r: K.r, born: now, until: now + K.ms, next: 0, light: s.lights.addLight(w.x, w.y, 40, 0xff6ab0, 2), cloud: s.add.image(w.x, w.y, 'brawl', 0).setScale(0).setDepth(34.5), bits: Array.from({ length: K.things + K.oofs }, (_, i) => { const oof = i >= K.things, b = s.add.image(w.x, w.y, oof ? 'oof' : 'carny', 0).setScale(0).setDepth(oof || i % 2 ? 34.7 : 34.3); b.oof = oof; b.orbit = !oof && i % 2 === 1; b.a = i / K.things * Math.PI * 2; b.born = now + 150 + i * 90; b.ms = 0; return b; }) };
    s.torches.filter(t => !t.lit && v.contains(t.x, t.y)).forEach((t, i) => s.time.delayedCall(200 + i * 130, () => s.lightTorch(t))); return true;
  }
  spin(time) {
    const s = this.s, W = this.whirl, K = WIZARD.whirl, t = (time - W.born) / 1000, up = Math.min(1, t / 0.5); W.x = W.x0 + Math.sin(t * 1.7) * 9;
    const hue = [0xff5a7a, 0xffc83a, 0x5ae08a, 0x5ab8ff, 0xd07aff][Math.floor(time / 130) % 5]; W.light.setPosition(W.x, W.y).setColor(hue); W.light.radius = 190 * up; W.light.intensity = 1.9;
    // flat as a cartoon: the cloud flicks between four drawings and jitters; things shove out from behind its edge, hang there a moment, and get yanked back in
    const beat = Math.floor(time / 95); if (beat !== W.beat) { W.beat = beat; W.cloud.setFrame(beat % 4).setRotation((Math.random() - 0.5) * 0.14); W.jx = (Math.random() - 0.5) * 4; W.jy = (Math.random() - 0.5) * 4; W.puff = 1 + (Math.random() - 0.5) * 0.09; }
    // it stands in the same light as everybody else, a bit brighter for being magic
    const lit = Phaser.Display.Color.IntegerToColor(s.lightTint ? s.lightTint(W.x, W.y) : 0xffffff), soft = v => Math.round(v + (255 - v) * 0.12); W.cloud.setTint(Phaser.Display.Color.GetColor(soft(lit.red), soft(lit.green), soft(lit.blue)));
    W.cloud.setPosition(W.x + W.jx, W.y + W.jy).setScale(Phaser.Math.Easing.Back.Out(up) * W.puff);
    for (const b of W.bits) {
      if (b.orbit) { b.ms = 1; const a = b.a + t * 5.2, R = 30 + Math.sin(t * 2.3 + b.a * 3) * 9; if (!b.set) { b.set = true; b.setFrame(Math.round(b.a * 3) % 7); } b.setPosition(W.x + Math.cos(a) * R * 1.05 * up, W.y + Math.sin(a) * R * 0.72 * up).setScale(up * (1 + Math.sin(a) * 0.22)).setRotation(t * 4 + b.a); continue; }
      if (time > b.born + b.ms) { b.born = Math.max(time, b.born) + (b.ms ? Math.random() * 160 : 0); b.ms = b.oof ? 260 + Math.random() * 160 : 480 + Math.random() * 380; b.a = Math.random() * Math.PI * 2; b.tilt = (Math.random() - 0.5) * 0.9; b.far = b.oof ? 52 + Math.random() * 12 : 48 + Math.random() * 9; b.setFrame(Phaser.Math.Between(0, b.oof ? 3 : 6)); }
      const q = Phaser.Math.Clamp((time - b.born) / b.ms, 0, 1), out = q < 0.25 ? Phaser.Math.Easing.Back.Out(q / 0.25) : q > 0.8 ? (1 - q) / 0.2 : 1, R = (22 + (b.far - 22) * out) * up;
      b.setPosition(W.x + Math.cos(b.a) * R, W.y + Math.sin(b.a) * R * 0.93).setScale(Math.max(0, out) * up * (b.oof ? 0.9 : 1.15)).setRotation(b.tilt + (beat % 2 ? 0.1 : -0.1));
    }
    const bite = time > W.next; if (bite) W.next = time + K.tick;
    for (const e of s.enemyGroup.getChildren().slice()) {
      if (!e.alive) continue; const dx = W.x - e.x, dy = W.y - e.body.center.y, d = Math.hypot(dx, dy); if (d > K.pull) continue;
      if (!e.disguised) { e.stunUntil = Math.max(e.stunUntil, time + 90); e.body.setVelocityX(Math.abs(dx) < 5 ? 0 : Math.sign(dx) * (70 + 90 * (1 - d / K.pull))); if (e.def.fly) e.body.setVelocityY(dy * 2); }
      if (bite && d < W.r + 8) { e.damage(K.damage, W.x - Math.sign(dx || 1), 'whirl'); Sound.sfx.enemyHit(s.panOf(e.x)); }
    }
    for (const q of s.enemyShots.getChildren().slice()) if (Math.hypot(q.x - W.x, q.y - W.y) < W.r) s.killShot(q);
    if (time > W.until) this.pack();
  }
  pack() {
    const s = this.s, W = this.whirl; this.whirl = null; s.lights.removeLight(W.light); s.tweens.add({ targets: W.cloud, scale: { from: 1.15, to: 0 }, angle: 25, duration: 260, ease: 'Back.in', onComplete: () => W.cloud.destroy() });
    W.bits.forEach(b => s.tweens.add({ targets: b, x: b.x + (b.x - W.x) * 1.8, y: { value: b.y + 70, ease: 'Back.in' }, angle: 360, alpha: 0, duration: 650 + Math.random() * 300, onComplete: () => b.destroy() }));
  }

  // runs whoever is on the field: a fair doesn't pack up because he sat down
  update(time, dt) {
    if (this.wait) { this.glitter(this.wait.x + Phaser.Math.Between(-7, 7), this.wait.y + Phaser.Math.Between(-9, 9), 0xc8b0ff, 1); this.glitter(this.p.x + Phaser.Math.Between(-7, 7), this.p.y + Phaser.Math.Between(-8, 8), 0xc8b0ff, 1); if (time > this.wait.at) this.land(); }
    if (this.whirl) this.spin(time); this.hand.update(time, dt, this.p.wizard && !this.p.dead);
    this.iced = this.iced.filter(q => { if (!q.e.active || !q.e.alive || time > q.until) { if (q.top) { this.s.shockring(q.im.x, q.im.y - 8, 0xbfefff, 0.5); this.glitter(q.im.x, q.im.y - 8, 0xbfefff, 9); } q.im.destroy(); return false; } q.im.setPosition(q.e.x, q.top ? q.e.body.bottom + 1 : q.e.body.top + 4); return true; });
    this.flies = this.flies.filter(b => { const t = (time - b.born) / 1000; const life = WIZARD.flutter.life; let e = b.foe; if (!e || !e.alive) { const d = q => Math.hypot(q.x - this.p.x, q.y - this.p.y); e = b.foe = this.s.enemyGroup.getChildren().filter(q => q.alive).sort((m, n) => d(n) - d(m))[0]; }
      // in no hurry at all, and by no means in a straight line, it makes for whoever is furthest away
      const a = e ? Math.atan2(e.y - 14 - b.y, e.x - b.x) : 0, k = Math.min(1, t / 1.2), v = WIZARD.flutter.speed, at = e && Math.hypot(e.x - b.x, e.y - 14 - b.y) < 20; b.x += ((e ? (at ? 0 : Math.cos(a) * v * k) : 0) + b.vx * (1 - k) + Math.sin(t * 3.1) * 22) * dt; b.y += ((e ? (at ? 0 : Math.sin(a) * v * k) : -8) - 15 * (1 - k) + Math.sin(t * 5.3) * 30) * dt; b.setFrame(Math.floor(time / 90) % 2 ? 5 : 6).setRotation(Math.sin(t * 3) * 0.3).setAlpha(Math.min(1, (life - t) * 1.5)); b.light.setPosition(b.x, b.y); b.light.intensity = Math.max(0, Math.min(1, life - t)); if (t < life) return true; this.s.lights.removeLight(b.light); b.destroy(); return false; });
  }
}

const WIZARD_TIP = 'CLICK for wild magic. It usually works. RIGHT CLICK to teleport, mostly. BOTH BUTTONS at once brings the whole fair.';
const WIZARD_SIGNS = {
  'No need to m': 'Keep your distance! No knives, no bat, just bolts and a low pain threshold. But his spare hand fetches things and lights torches. If it points, go and look.',
  'LEFT CLICK h': 'LEFT CLICK for wild magic. Bolts, fire, ice, pie: even he never knows. It flies further than a firebolt, and it lights torches too.',
  'RIGHT CLICK ': 'RIGHT CLICK teleports to the cursor. If he gets stuck in a wall he can still cast; keep clicking to wriggle out. BOTH BUTTONS calls a whirlwind.',
  'Hobgoblins c': 'Hobgoblins carry big shields that stop most bolts. Ice and pie go right round them.',
};
