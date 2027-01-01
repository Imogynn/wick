// Sophie's half of the player: how she moves, her bat, and her ball. She shares one body (and one set of hearts) with Wick;
// Player.swap() decides who is on the field. Tune her here.
const SOPHIE = {
  run: 118, jump: 320, dash: 330, dashMs: 180, dashes: 2, dashRest: 260,
  wallRun: 235, step: 70,               // she runs straight up anything this tall: one platform step and a bit
  climb: 64, kickOff: [185, 275],       // climbing speed; push away from the wall
  grab: 36,                             // how far above her feet a plank can be and still be caught
  squash: 65,                            // how long the ball stays flattened at each bounce, in ms
  ball: 230, kicks: 6, hot: 9000, damage: 2,          // ball speed; clicks before it has to come home; how long it burns
  joy: { speed: 330, gain: 45, refill: 12, damage: 3, light: 130, sweets: 4, show: 60, pause: 2050, hop: 48, mope: 190, big: 1.75, back: 84 },          // right click: speed and what each bounce adds; hidden sweets it'll sniff out; how long it takes to remember itself; then how far it hops, how long it mopes between hops, how big its face gets, and how far off it stops
  hook: { up: 62, down: 26, side: 62, ms: 340, miss: 260 },          // S while falling: how far the bat can reach for a ledge, and the wait after a miss
  draw: 200, swing: 430, batDamage: 3, batReach: 27,
  sight: TUNE.fireSpeed * TUNE.fireLife / 1000,          // darkvision reaches as far as Wick's firebolt
};

class Sophie {
  constructor(p) {
    this.p = p; this.s = p.scene; this.mode = 'free'; this.dashes = SOPHIE.dashes; this.dashEnd = 0; this.ran = false; this.grabCd = 0; this.tap = { dir: 0, at: -1e9 };
    this.bat = false; this.batAt = 0; this.batUsed = 0; this.blocking = false; this.clangAt = 0;
    this.ball = this.s.add.image(p.x, p.y, 'ball', 0).setDepth(21).setVisible(false); this.state = 'held'; this.n = 0; this.queue = []; this.hotUntil = 0; this.joyAt = 0; this.hookCd = 0;
  }

  // ------------------------------------------------------------------ legs
  // back to ordinary physics, whatever she was doing
  settle() {
    if (this.mode !== 'free') { this.mode = 'free'; this.p.body.setAllowGravity(true); }
    this.p.setRotation(0); this.blocking = false;
  }
  hold(mode) { this.mode = mode; this.p.body.setAllowGravity(false); this.bat = false; }

  solid(x, y) { return !!this.s.groundLayer.getTileAtWorldXY(x, y)?.collides; }
  // is there a real wall against her on that side, at this height?
  wall(dir, y) { const b = this.p.body; return this.solid(dir > 0 ? b.right + 3 : b.left - 3, y); }

  update(time, dt) {
    const p = this.p, b = p.body, k = p.keys, s = this.s, J = Phaser.Input.Keyboard.JustDown;
    const left = k.A.isDown || k.LEFT.isDown, right = k.D.isDown || k.RIGHT.isDown, down = k.S.isDown || k.DOWN.isDown, dir = (right ? 1 : 0) - (left ? 1 : 0);
    const space = J(k.SPACE), up = J(k.W) | J(k.UP), climbUp = k.W.isDown || k.UP.isDown, held = k.SPACE.isDown || climbUp, shift = J(k.SHIFT);
    // double tap a direction to dash
    let tapped = 0; for (const [d, key] of [[1, k.D], [1, k.RIGHT], [-1, k.A], [-1, k.LEFT]]) if (J(key)) { if (this.tap.dir === d && time - this.tap.at < 230) tapped = d; this.tap = { dir: d, at: time }; }
    if (time < p.hurtUntil && this.mode !== 'free') this.settle();
    const ground = p.onGround && this.mode !== 'dash';
    if (ground) { p.coyote = TUNE.coyote; this.ran = false; if (time > this.dashEnd + SOPHIE.dashRest) this.dashes = SOPHIE.dashes; } else p.coyote -= dt;
    p.landing(ground);
    p.buffer = space || up ? TUNE.jumpBuffer : p.buffer - dt;

    if (this.mode === 'dash') {
      b.setVelocity(this.dir * SOPHIE.dash, 0);
      if (time > this.dashEnd || this.wall(this.dir, b.center.y)) { this.settle(); b.setVelocityX(this.dir * 170); }
      else if (p.buffer > 0 && p.coyote > 0) { this.settle(); this.jump(time); }          // a running leap
      return;
    }
    if (this.mode === 'grab') return this.flip(time);
    if (this.mode === 'swing') return this.swing(time);
    if (this.mode === 'run' || this.mode === 'leap' || this.mode === 'climb') return this.onWall(time, dt, { dir, space, climbUp, down });

    if ((J(k.S) | J(k.DOWN)) && !ground && b.velocity.y > 40 && time > this.hookCd) { if (this.hook(time)) return; }
    this.blocking = down && ground && time > p.dropUntil;
    if (this.blocking && !this.bat) { this.bat = true; Sound.sfx.batDraw(); } if (this.blocking) this.batUsed = time;
    if (this.bat && time - this.batUsed > 5000) this.bat = false;
    if (dir && time > p.actionUntil) p.facing = dir;
    const want = this.blocking ? 0 : dir * SOPHIE.run, acc = (ground ? (dir ? TUNE.accelGround : TUNE.decelGround) : TUNE.accelAir) * dt, vx = b.velocity.x;
    b.setVelocityX(vx < want ? Math.min(want, vx + acc) : Math.max(want, vx - acc));

    const ask = tapped || (shift ? dir || p.facing : 0);
    if (ask && this.dashes > 0) return this.dash(time, ask);
    if (p.buffer > 0) {
      if (down && ground && p.onPlatform()) { p.dropUntil = time + 260; this.grabCd = time + 700; p.buffer = 0; this.blocking = false; }
      else if (p.coyote > 0) this.jump(time);
      else if (this.dashes > 0 && (space || up)) return this.dash(time, dir || p.facing);          // in the air, the jump button is the dash
    }
    if (!held && b.velocity.y < -TUNE.jumpCutV) b.setVelocityY(-TUNE.jumpCutV);
    b.setGravityY(b.velocity.y > 0 ? TUNE.fallGravityExtra : 0);

    // a wall in the way is just more floor
    if (dir && b.velocity.y < 170 && !down && this.wall(dir, b.bottom - 3) && this.wall(dir, b.center.y)) {
      this.dir = dir; this.y0 = b.bottom; this.at = time; let h = 0; while (h < 400 && this.wall(dir, b.bottom - 3 - h)) h += 8; this.high = h > SOPHIE.step;
      this.hold(this.ran ? 'climb' : 'run'); if (!this.ran) { Sound.sfx.wallRun(); s.dust(p.x + dir * 5, b.bottom, 3); } this.ran = true; p.buffer = 0;
    } else if (!ground && !down && time > this.grabCd && b.velocity.y > -80) this.reach(time);
    p.footing(time, ground);
  }

  jump(time) { const p = this.p; p.body.setVelocityY(-SOPHIE.jump); p.coyote = 0; p.buffer = 0; Sound.sfx.jump(); this.s.dust(p.x, p.body.bottom, 3); }

  dash(time, dir) {
    const p = this.p; this.hold('dash'); this.dir = p.facing = dir; this.dashes--; this.dashEnd = time + SOPHIE.dashMs; p.buffer = 0; p.ghostUntil = this.dashEnd + 60; this.blocking = false;
    p.body.setVelocity(dir * SOPHIE.dash, 0); Sound.sfx.dash(); this.s.dust(p.x - dir * 6, p.body.bottom, 5);
  }

  // up the wall: a sprint for the first step, then shove off, catch hold again, and climb the rest
  onWall(time, dt, { dir, space, climbUp, down }) {
    const p = this.p, b = p.body, d = this.dir; p.facing = d; p.coyote = 0;
    if (this.mode === 'leap') {
      const t = time - this.at; b.setVelocity(t < 130 ? -d * 80 : d * 190, t < 130 ? -190 : -70);
      if (t > 130 && this.wall(d, b.center.y)) { this.mode = 'climb'; this.s.dust(p.x + d * 5, p.y, 2); } else if (t > 420) this.settle();
      return;
    }
    if (space && this.mode === 'climb') {                       // kick away from the wall
      this.settle(); p.facing = -d; b.setVelocity(-d * SOPHIE.kickOff[0], -SOPHIE.kickOff[1]); p.buffer = 0; this.dashes = Math.max(this.dashes, 1); this.ran = false; this.s.dust(p.x + d * 5, p.y, 4); Sound.sfx.jump(); return;
    }
    if (dir === -d || (!dir && !climbUp && !down && this.mode === 'run')) { this.settle(); return; }
    if (!this.wall(d, b.bottom - 2)) {                          // over the top
      this.settle(); b.setVelocity(d * 130, -120); this.grabCd = time + 250; this.s.dust(p.x + d * 6, b.bottom, 3); return;
    }
    if (this.mode === 'run') {
      b.setVelocity(d * 30, -SOPHIE.wallRun);
      if (b.blocked.up) this.mode = 'climb'; else if (this.high && this.y0 - b.bottom > SOPHIE.step * 0.8) { this.mode = 'leap'; this.at = time; Sound.sfx.jump(); this.s.dust(p.x + d * 5, b.bottom, 4); }
      return;
    }
    b.setVelocity(d * 30, down ? 80 : dir === d || climbUp ? -SOPHIE.climb : 0);
    if (down && p.onGround) this.settle();
  }

  // a plank just out of reach: catch its edge and swing over
  reach(time) {
    const p = this.p, b = p.body, s = this.s, feet = b.bottom;
    const found = (x, top, rider) => { if (top > feet - 5 || top < feet - SOPHIE.grab || this.solid(x, top - 10) || this.solid(x, top - 22)) return false; this.hold('grab'); this.at = time; this.from = { x: p.x, y: p.y }; this.to = { x, top, rider, dx: rider ? x - rider.x : 0 }; b.setVelocity(0, 0); Sound.sfx.grab(); return true; };
    for (const x of [p.x, p.x + p.facing * 9]) {
      for (let r = Math.floor((feet - SOPHIE.grab) / 16); r * 16 < feet - 5; r++) if (r >= 0 && s.platLayer.getTileAtWorldXY(x, r * 16 + 2) && found(x, r * 16)) return;
      for (const im of s.traps.solids) if (im.body.enable && x > im.body.left + 2 && x < im.body.right - 2 && found(x, im.body.top, im)) return;
    }
  }
  flip(time) {
    const p = this.p, t = time - this.at, o = this.to, x = o.rider ? o.rider.x + o.dx : o.x, top = o.rider ? o.rider.body.top : o.top;
    if (o.rider && !o.rider.body.enable) return this.settle();
    const u = Phaser.Math.Clamp((t - 110) / 270, 0, 1), e = u * u * (3 - 2 * u), hang = top + 18;
    const y = t < 110 ? Phaser.Math.Linear(this.from.y, Math.min(this.from.y, hang), t / 110) : Phaser.Math.Linear(Math.min(this.from.y, hang), top - 10.5, e) - Math.sin(u * Math.PI) * 9;
    p.body.reset(Phaser.Math.Linear(this.from.x, x, Math.min(1, t / 200)), y); p.setRotation(u * Math.PI * 2 * p.facing);
    if (u >= 1) { this.settle(); p.body.reset(x, top - 10.5); this.grabCd = time + 200; this.s.dust(x, top, 4); Sound.sfx.land(); }
  }

  // falling: throw the bat out for the nearest ledge. If the teeth bite she swings up onto it; if nothing's close enough, she's still falling
  hook(time) {
    const p = this.p, b = p.body, s = this.s, R = SOPHIE.hook, feet = b.bottom; let best = null;
    const clear = (x, top) => { const y1 = top - 10; if (this.solid(x, y1) || this.solid(x, top - 20)) return false; for (let i = 0; i <= 8; i++) if (this.solid(p.x, p.y + (y1 - p.y) * i / 8) || this.solid(p.x + (x - p.x) * i / 8, y1)) return false; return true; };
    const look = (x0, x1, top, rider) => { const near = Phaser.Math.Clamp(p.x, x0, x1), dx = Math.abs(near - p.x), d = Math.hypot(dx, top - p.y); if (dx > R.side || top < feet - R.up || top > feet + R.down || (best && d >= best.d)) return; const x = Phaser.Math.Clamp(p.x, x0 + 8, x1 - 8); if (clear(x, top)) best = { d, x, top, rider, dx: rider ? x - rider.x : 0 }; };
    for (let c = Math.floor((p.x - R.side) / 16); c <= Math.floor((p.x + R.side) / 16); c++) for (let r = Math.max(1, Math.floor((feet - R.up) / 16)); r * 16 <= feet + R.down; r++) { const X = c * 16 + 8; if ((this.solid(X, r * 16 + 8) && !this.solid(X, r * 16 - 8)) || s.platLayer.getTileAtWorldXY(X, r * 16 + 8)) look(c * 16, c * 16 + 16, r * 16); }
    for (const im of s.traps.solids) if (im.body.enable) look(im.body.left, im.body.right, im.body.top, im);
    Sound.sfx.batDraw(); this.batUsed = time;
    if (!best) { this.hookCd = time + R.miss; this.bat = true; this.batAt = time; p.action(10, 220); return false; }
    if (Math.abs(best.x - p.x) > 2) p.facing = best.x > p.x ? 1 : -1;
    this.hold('swing'); this.at = time; this.from = { x: p.x, y: p.y }; this.to = best; b.setVelocity(0, 0); Sound.sfx.batBlock(s.panOf(best.x)); s.sparkEm.explode(6, best.x, best.top); s.cameras.main.shake(70, 0.0015); return true;
  }
  swing(time) {
    const p = this.p, o = this.to, x = o.rider ? o.rider.x + o.dx : o.x, top = (o.rider ? o.rider.body.top : o.top) - 10.5, t = Phaser.Math.Clamp((time - this.at - 70) / SOPHIE.hook.ms, 0, 1), e = t * t * (3 - 2 * t);
    if (o.rider && !o.rider.body.enable) return this.settle();
    // down and under first, like a pendulum, then up past the edge and over
    p.body.reset(Phaser.Math.Linear(this.from.x, x, Math.max(0, e * 1.5 - 0.5)), Phaser.Math.Linear(this.from.y, top, e) + Math.sin(Math.min(1, t * 2) * Math.PI) * 6 - Math.sin(Math.max(0, t * 2 - 1) * Math.PI) * 7); p.setRotation(Math.sin(t * Math.PI * 2) * -0.45 * p.facing);
    if (t >= 1) { this.settle(); p.body.reset(x, top); this.bat = true; this.batUsed = this.batAt = this.grabCd = time; this.s.dust(x, top + 10, 5); Sound.sfx.land(); }
  }

  // ------------------------------------------------------------------ bat
  get idle() { return this.mode === 'free' && !this.blocking; }
  // true once the bat is out and ready to swing
  ready(time) {
    if (!this.idle) return false; this.batUsed = time;
    if (!this.bat) { this.bat = true; this.batAt = time + SOPHIE.draw; this.p.action(36, SOPHIE.draw); Sound.sfx.batDraw(); }
    return time >= this.batAt;
  }
  // does her guard cover a blow coming from srcX?
  blocks(srcX) {
    const p = this.p, s = this.s; if (!this.blocking || (srcX - p.x) * p.facing < 3) return false;
    if (s.time.now > this.clangAt) { this.clangAt = s.time.now + 160; Sound.sfx.batBlock(s.panOf(p.x)); s.sparkEm.explode(7, p.x + p.facing * 8, p.body.center.y - 3); p.body.setVelocityX(-p.facing * 70); s.cameras.main.shake(60, 0.001); }
    return true;
  }

  // ------------------------------------------------------------------ ball
  get left() { return SOPHIE.kicks - this.n; }
  kick(w) {
    const s = this.s, p = this.p, now = s.time.now, B = this.ball; if (this.mode === 'grab') return;
    if (this.n >= SOPHIE.kicks) { Sound.sfx.tick(); return; }
    this.n++;
    if (this.state === 'held') {
      this.settle(); this.bat = false; p.action(12, 170, w.x); this.state = 'fly'; this.hitNo = 0; this.bumped = false; this.out = null; B.setVisible(true).setPosition(p.x + p.facing * 7, p.body.center.y + 1).setDepth(36); this.aim(w); Sound.sfx.kick(); s.dust(B.x, B.y, 2);
    } else if (this.state === 'fly') this.queue.push(w);
    else if (this.state === 'joy') { this.n--; return; }          // no telling it anything right now
    else { this.state = 'fly'; this.bounce(); this.aim(w); }          // on its way home
    s.registry.set('kicks', this.left);
  }
  // right click: for a moment it forgets it's a ball. It visits every monster on the screen once, straight through walls, happier each time.
  // Then it stops, blinks, remembers physics, and comes home a bit embarrassed
  joy() {
    const s = this.s, p = this.p, now = s.time.now, B = this.ball, v = s.cameras.main.worldView, J = SOPHIE.joy;
    if (this.mode === 'grab' || this.mode === 'swing' || this.state !== 'held' || now < this.joyAt) { Sound.sfx.tick(); return; }
    const foes = s.enemyGroup.getChildren().filter(e => e.alive && v.contains(e.x, e.body.center.y)).map(e => ({ e })), near = q => Math.hypot(q.x - p.x, q.y - p.y);
    const sweets = s.items.filter(it => it.active && it.hidden && !it.visible && it.kind !== 'stuffy' && v.contains(it.x, it.y)).sort((a, b) => near(a) - near(b)).slice(0, J.sweets).map(it => ({ x: it.x, y: it.y - 6 }));
    this.stops = [...foes, ...sweets, ...(s.joyStops ? s.joyStops() : [])];
    while (this.stops.length < 4) this.stops.push({ x: Phaser.Math.Clamp(p.x + Phaser.Math.Between(-110, 110), v.x + 20, v.right - 20), y: p.y - Phaser.Math.Between(25, 95) });          // nobody about? It's just happy
    this.settle(); this.bat = false; p.action(12, 220, v.centerX); this.joyAt = now + J.refill * 1000; this.n = 1; s.registry.set('kicks', this.left); this.joys = 0; this.last = false;
    B.setVisible(true).setPosition(p.x + p.facing * 7, p.body.center.y).setDepth(36); this.state = 'joy'; Sound.sfx.kick(); Sound.sfx.whee(s.panOf(B.x)); s.dust(B.x, B.y, 4); this.leap();
  }
  spot(q) { return q.e ? { x: q.e.x, y: q.e.body.center.y } : q; }
  // on to whichever stop is nearest
  leap() {
    const B = this.ball; this.stops = this.stops.filter(q => !q.e || q.e.alive);
    if (!this.stops.length) { if (this.last) return this.remember(); this.last = true; const p = this.p, v = this.s.cameras.main.worldView; let d = SOPHIE.joy.back; const X = () => Phaser.Math.Clamp(p.x + p.facing * d, v.x + 24, v.right - 24); while (d > 24 && (this.solid(X(), p.y - 30) || this.solid(X(), p.y) || this.solid((X() + p.x) / 2, p.y))) d -= 12; this.stops.push({ x: X(), y: p.y - 34 }); }          // one last bound back to her, to tell her all about it
    const far = q => { const a = this.spot(q); return Math.hypot(a.x - B.x, a.y - B.y); }; this.stops.sort((a, b) => far(a) - far(b)); this.goal = this.stops.shift(); this.leg = Math.max(30, far(this.goal)); this.gone = 0; this.start = { x: B.x, y: B.y }; Sound.sfx.zoom(this.joys, this.s.panOf(B.x));
  }
  rejoice(time, dt) {
    const s = this.s, B = this.ball, J = SOPHIE.joy; if (this.goal.e && !this.goal.e.alive) return this.leap();
    const g = this.spot(this.goal); this.gone = Math.min(1, this.gone + (J.speed + this.joys * J.gain) * dt / this.leg); const t = this.gone;
    B.setPosition(Phaser.Math.Linear(this.start.x, g.x, t), Phaser.Math.Linear(this.start.y, g.y, t) - Math.sin(t * Math.PI) * Math.min(34, this.leg * 0.25)); this.fire(time);
    for (const it of s.items) if (it.active && it.hidden && !it.visible && it.kind !== 'stuffy' && Math.hypot(it.x - B.x, it.y - B.y) < J.show) s.revealItem(it);
    if (t < 1) return;
    const e = this.goal.e, tint = [0xff6a6a, 0xffd23a, 0x6ae08a, 0x6ac8ff, 0xd88aff][this.joys % 5]; Sound.sfx.joy(this.joys++, s.panOf(B.x)); s.shockring(B.x, B.y, tint, 0.8); s.sparkEm.explode(9, B.x, B.y); this.squash = time;
    if (e) { e.damage(J.damage, this.start.x, 'joy'); Sound.sfx.enemyHit(s.panOf(e.x)); } this.leap();
  }
  remember() { this.state = 'oh'; this.ohAt = this.s.time.now; this.hotUntil = 0; this.vy = 0; this.hops = 0; this.restTo = 0; this.thud = -1e9; Sound.sfx.oh(this.s.panOf(this.ball.x)); }
  // the walk of shame: a flat thud, then mopey little hops along the floor. Bounce. Bounce. Bounce. Every so often it checks whether she's cross
  slink(time, dt) {
    const s = this.s, p = this.p, B = this.ball, J = SOPHIE.joy, dx = p.x - B.x, dir = Math.sign(dx), far = Math.abs(dx);
    if (Math.hypot(dx, p.y - B.y) < 15 && !this.drop) { this.home(); Sound.sfx.catchBall(); return; }
    if (time < this.restTo) return;
    const fl = s.floorBelow(B.x, B.y - 6), wall = this.solid(B.x + dir * 8, B.y - 1); this.vy += 620 * dt; if (wall && this.vy > -40 && fl != null && B.y > fl - 8) this.vy = -290;          // up and over
    if (!this.drop && !wall && far > 4) B.x += dir * Math.min(far, (J.hop + Math.max(0, far - J.back) * 1.1) * dt); B.y += this.vy * dt;
    if (fl != null && this.vy > 0 && B.y > fl - 5 && !wall) {
      B.y = fl - 5; this.thud = time; this.vy = -100; Sound.sfx.mope(this.hops, s.panOf(B.x)); s.dust(B.x, fl, this.drop ? 6 : 2); this.restTo = time + (this.drop ? 420 : far > J.back * 2 ? 40 : J.mope); this.drop = false; this.hops++;
    }
    if (B.y > s.mapH || this.solid(B.x, B.y - 1) || time - this.ohAt > J.pause + 5200) { this.state = 'back'; this.ashamed = true; this.backAt = time; this.v = { x: dir * 30, y: -90 }; }          // a wall, a pit, or it's taking too long
  }
  aim(w) { if (this.bumped) this.smack(Math.atan2(w.y - this.ball.y, w.x - this.ball.x)); this.target = { x: w.x, y: w.y }; this.start = { x: this.ball.x, y: this.ball.y }; this.hits = new Set(); this.clear = false; }
  // it hits something that isn't there, flattens against it for a moment, and springs off towards the next click
  bounce() {
    const s = this.s, B = this.ball, v = this.start && this.state === 'fly' ? Math.atan2(B.y - this.start.y, B.x - this.start.x) : Math.PI / 2; this.hitNo = (this.hitNo || 0) + 1; Sound.sfx.bounce(s.panOf(B.x)); Sound.sfx.ow(this.hitNo, s.panOf(B.x)); s.dust(B.x, B.y, 2);
    this.into = v; this.out = null; this.bumped = true; this.bumpAt = s.time.now;
  }
  // which way it leaves decides which way the wall it imagined was facing
  smack(out) {
    const s = this.s, B = this.ball, a = this.into; this.bumped = false; this.out = out; let nx = Math.cos(out) - Math.cos(a), ny = Math.sin(out) - Math.sin(a); if (Math.hypot(nx, ny) < 0.3) { nx = -Math.cos(a); ny = -Math.sin(a); } const n = this.face = Math.atan2(ny, nx), tint = this.hot ? 0xffb060 : 0xffeccc;
    const pow = s.add.image(B.x - Math.cos(n) * 5, B.y - Math.sin(n) * 5, 'impact', 0).setRotation(n).setDepth(36.2).setTint(tint), flat = s.add.image(B.x - Math.cos(n) * 2, B.y - Math.sin(n) * 2, 'ball', B.frame.name).setRotation(n).setScale(0.5, 1.35).setDepth(35.5).setAlpha(0.55);
    s.time.delayedCall(75, () => pow.active && pow.setFrame(1)); s.tweens.add({ targets: pow, alpha: 0, delay: 110, duration: 130, onComplete: () => pow.destroy() }); s.tweens.add({ targets: flat, alpha: 0, delay: SOPHIE.squash, duration: 130, onComplete: () => flat.destroy() });
  }
  // end of a leg: on to the next click, or home
  arrive() {
    this.bounce(); const next = this.queue.shift(); if (next) return this.aim(next);
    const dx = this.p.x - this.ball.x; this.smack(Math.atan2(-120, Math.sign(dx) * 50)); this.state = 'back'; this.backAt = this.s.time.now; this.v = { x: Math.sign(dx) * 50, y: -120 };
  }
  get hot() { return this.s.time.now < this.hotUntil; }
  home() {
    this.state = 'held'; this.ashamed = false; this.n = 0; this.queue = []; this.hotUntil = 0; this.ball.setFrame(0); if (this.light) { this.s.lights.removeLight(this.light); this.light = null; }
    this.s.registry.set('kicks', this.left);
  }

  // she carries it tucked under the far arm
  updateBall(time, dt) {
    const s = this.s, p = this.p, B = this.ball;
    if (this.state === 'held') {
      const low = this.mode === 'free' && p.onGround && time - (p.stillAt ?? time) > 2200 && p.bored;          // on the floor beside her while she warms up
      B.setDepth(this.mode === 'free' ? 20.5 : 19.4).setVisible(!p.swallowed && !p.dead).setPosition(low ? p.x - p.facing * 13 : p.x - p.facing * (this.mode === 'free' ? 4.4 : 2), low ? p.body.bottom - 3 : p.y + 0.5 + (this.blocking ? 2.5 : 0)).setRotation(low ? 0.35 : p.facing * 0.9).setScale(0.82); return;
    }
    const st8 = this.state, face = st8 === 'joy' || st8 === 'oh' || st8 === 'guilt';
    B.setScale(1);
    if (!face) B.rotation += dt * (st8 === 'fly' ? 17 : 7) * (st8 === 'back' ? Math.sign(this.v.x || 1) : Math.sign(this.target.x - this.start.x || 1));
    else if (st8 === 'joy') { const k = Phaser.Math.Clamp((time - (this.squash || 0)) / 160, 0, 1); B.setScale(1.5 + 0.5 * (1 - k), 1.5 - 0.55 * (1 - k)).setRotation(Math.sin(time / 70) * 0.35); }
    else {
      // swells up to be seen, squints with each blink, sags when it sinks in; lands flat as a pudding
      const t = time - this.ohAt, big = s.ballBig ?? SOPHIE.joy.big, oh = st8 === 'oh', k = oh ? Phaser.Math.Easing.Back.Out(Math.min(1, t / 260)) * (t > 1740 ? 1 - Math.min(1, (t - 1740) / 300) * 0.22 : 1) : 0.78, z = (oh ? Phaser.Math.Linear(1, 1.45 * big, k) : 1.13 * big), shut = oh && OH.find(q => t < q[0])[1] === 4, f = Phaser.Math.Clamp(1 - (time - this.thud) / 230, 0, 1) * 0.34, sag = oh && t > 1740 ? 0.1 : 0;
      B.setScale(z * (1 + f + sag + (shut ? 0.07 : 0)), z * (1 - f - sag - (shut ? 0.12 : 0))).setRotation(oh ? (t < 520 ? Math.sin(time / 28) * 0.03 : 0) : Math.sin(this.hops * 2.1) * 0.13);
    }
    const since0 = time - (this.bumpAt ?? -1e9), sprung = this.out != null && since0 < SOPHIE.squash + 150 && (st8 === 'fly' || st8 === 'back'), held = sprung && since0 < SOPHIE.squash;
    if (held) B.setRotation(this.face).setScale(0.55, 1.3); else if (sprung) { const k = 1 - (since0 - SOPHIE.squash) / 150; B.setRotation(this.out).setScale(1 + 0.4 * k, 1 - 0.24 * k); }          // flat, then stretched, then round again
    if (held) {}
    else if (this.state === 'fly') {
      let go = SOPHIE.ball * dt;
      while (go > 0 && this.state === 'fly') {
        const dx = this.target.x - B.x, dy = this.target.y - B.y, d = Math.hypot(dx, dy), st = Math.min(5, go); go -= 5;
        if (d <= st) { B.setPosition(this.target.x, this.target.y); this.touch(time); if (this.state === 'fly' && B.x === this.target.x && B.y === this.target.y) this.arrive(); break; }
        const nx = B.x + dx / d * st, ny = B.y + dy / d * st;
        if (this.solid(nx, ny) || ny > s.mapH) { this.arrive(); break; }
        B.setPosition(nx, ny); if (this.touch(time)) break;
      }
    } else if (this.state === 'joy') this.rejoice(time, dt);
    else if (this.state === 'oh') {
      const t = time - this.ohAt; if (t > SOPHIE.joy.pause) { this.state = 'guilt'; this.vy = 0; this.drop = true; }
    } else if (this.state === 'guilt') this.slink(time, dt);
    else {                                                                                                     // droops, sags, and finds its way back
      const t = (time - this.backAt) / 1000, dx = p.x - B.x, dy = p.y - B.y, d = Math.hypot(dx, dy) || 1, sp = 150 + t * 130, k = 1 - Math.exp(-(2.2 + t * 2) * dt);
      this.v.x += (dx / d * sp - this.v.x) * k; this.v.y += (dy / d * sp - this.v.y) * k + Math.max(0, 1 - t) * 210 * dt; B.setPosition(B.x + this.v.x * dt, B.y + this.v.y * dt); this.fire(time);
      if (d < 13 && t > 0.12) { this.home(); Sound.sfx.catchBall(); } else if (d > 620 || t > 6) this.home();
    }
    const hot = this.hot, glad = this.state === 'joy', t = time - this.ohAt, lit = hot || face, sorry = this.state === 'guilt', oh = this.state === 'oh' && OH.find(q => t < q[0]), since = time - this.thud;
    B.setFlipX(oh ? !!oh[2] : sorry ? p.x < B.x : false);
    B.setFrame(glad ? 2 : oh ? oh[1] : sorry && this.hops % 3 === 0 && this.hops ? (since > 60 && since < 150 ? 4 : 7) : sorry || (this.ashamed && this.state === 'back') ? 5 : hot ? 1 : 0);
    if (lit && !this.light) this.light = s.lights.addLight(B.x, B.y, glad ? SOPHIE.joy.light : 110, 0xff9a40, 1.4); if (!lit && this.light) { s.lights.removeLight(this.light); this.light = null; }
    if (this.light && face && !glad) { this.light.radius += (62 - this.light.radius) * Math.min(1, dt * 4); this.light.intensity = 0.9; }          // the glow goes out of it
    if (glad) { s.trailEm.emitParticleAt(B.x, B.y, 2); s.glintEm.emitParticleAt(B.x, B.y, 2); }
    if (this.light) this.light.setPosition(B.x, B.y); if (hot) s.trailEm.emitParticleAt(B.x, B.y, 2); else if (this.state === 'fly') s.glintEm.emitParticleAt(B.x, B.y, 1);
  }
  // torches set it alight, and then it can light others
  fire(time) {
    const B = this.ball; this.s.socks.hit(B.x, B.y); for (const t of this.s.torches) if (Math.abs(B.x - t.x) < 11 && Math.abs(B.y - t.y + 2) < 13) { if (t.lit) { if (!this.hot) Sound.sfx.ignite(this.s.panOf(B.x)); this.hotUntil = time + SOPHIE.hot; } else if (this.hot) this.s.lightTorch(t); }
  }
  // flying from one light to another, she doesn't set off the one in between
  meant() { const z = this.s.simon; if (!z) return false; const near = q => z.bulbs.find(b => Math.abs(q.x - b.x) < 15 && Math.abs(q.y - b.y) < 15), to = near(this.target); return !to || to === near(this.ball); }
  // everything the ball can run into on its way; true if that ended the leg
  touch(time) {
    const s = this.s, B = this.ball; this.fire(time);
    for (const e of s.enemyGroup.getChildren().slice()) {
      if (!e.alive || this.hits.has(e) || B.x < e.body.left - 5 || B.x > e.body.right + 5 || B.y < e.body.top - 5 || B.y > e.body.bottom + 4) continue;
      this.hits.add(e); const r = e.damage(SOPHIE.damage + (this.hot ? 1 : 0), this.start.x, 'ball');
      if (r === 'blocked') { Sound.sfx.clank(s.panOf(e.x)); s.sparkEm.explode(6, B.x, B.y); this.arrive(); return true; }
      Sound.sfx.enemyHit(s.panOf(e.x)); s.sparkEm.explode(6, B.x, B.y);
    }
    for (const q of s.enemyShots.getChildren().slice()) if (!q.deflected && Math.hypot(q.x - B.x, q.y - B.y) < 10) { Sound.sfx.block(s.panOf(q.x)); s.breakShot(q); }
    // bulbs and hungry plants stop it dead; it has to get clear of one before it can hit it again
    if (!this.clear) this.clear = Math.hypot(B.x - this.start.x, B.y - this.start.y) > 24;
    if (this.clear && (s.traps.hit(B) || (this.meant() && s.simon.hit(B)))) { this.arrive(); return true; }
    return false;
  }

  // ------------------------------------------------------------------ looks
  anim(time) {
    const p = this.p, b = p.body, bat = this.bat ? '-bat' : ''; let frame = null, loop = null, still = false;
    if (time < p.hurtUntil) frame = 13;
    else if (this.mode === 'dash') frame = 37; else if (this.mode === 'grab') frame = time - this.at < 110 ? 42 : 14; else if (this.mode === 'run') loop = 'sophie-up'; else if (this.mode === 'swing') frame = 11; else if (this.mode === 'leap') frame = time - this.at < 130 ? 43 : 6;
    else if (this.mode === 'climb') frame = 38 + (Math.floor(b.bottom / 5) % 4 + 4) % 4;
    else if (time < p.actionUntil) frame = p.actionFrame; else if (this.blocking) frame = 8; else if (!p.onGround) frame = b.velocity.y < 0 ? 6 : 7;
    else if (Math.abs(b.velocity.x) > 12) loop = 'sophie-run' + bat;
    else { still = !p.frozen && !this.bat; loop = p.bored && p.anims.isPlaying && p.anims.getName() === 'sophie-warmup' ? 'sophie-warmup' : 'sophie-idle' + bat; }
    if (!still) { p.stillAt = time; p.bored = false; } else if (loop === 'sophie-idle') { if (p.bored) { p.bored = false; p.stillAt = time; } else if (time - (p.stillAt ?? time) > 2200) { p.bored = true; loop = 'sophie-warmup'; } }
    return { frame, loop };
  }

  // off the field: nothing of hers is left lying around
  leave() { this.settle(); this.home(); this.bat = false; this.ball.setVisible(false); }
}

// An elf's eyes: past the light, living things, torches and the like are dull blue outlines. Never the ground, so gaps are still on her
class DarkSight {
  constructor(s) {
    this.s = s; this.pool = []; this.near = new Map(); this.things = [...s.torches.map(t => t.sprite), ...s.wreaths, ...s.signs, s.candle, s.tree, ...s.secrets.ledges, s.secrets.box, ...(s.simon ? s.simon.bulbs.map(b => b.glass) : [])].filter(Boolean);
  }
  update(on, dt) {
    const s = this.s, p = s.player, R = SOPHIE.sight; let n = 0;
    if (on) for (const o of [...s.enemyGroup.getChildren(), ...this.things, ...s.items]) {
      if (!o.active || !o.visible || o.alive === false) continue;
      const cx = o.x + (0.5 - o.originX) * o.displayWidth, cy = o.y + (0.5 - o.originY) * o.displayHeight, d = Math.hypot(cx - p.x, cy - p.y); if (d > R) { this.near.delete(o); continue; }
      const want = Phaser.Math.Clamp(1 - s.dark.level(cx, cy) * 2.4, 0, 1) * Phaser.Math.Clamp((R - d) / 30, 0, 1) * 0.8, a = Phaser.Math.Linear(this.near.get(o) || 0, want, 1 - Math.exp(-7 * dt)); this.near.set(o, a);
      const key = o.texture.key + '-edge'; if (a < 0.02 || !s.textures.exists(key)) continue;
      const im = this.pool[n] || (this.pool[n] = s.add.image(0, 0, key).setDepth(33.9)); n++;
      im.setTexture(key, o.frame.name).setOrigin(o.originX, o.originY).setPosition(o.x, o.y).setFlipX(o.flipX).setRotation(o.rotation).setScale(o.scaleX, o.scaleY).setAlpha(a).setVisible(true);
    }
    for (; n < this.pool.length; n++) this.pool[n].setVisible(false);
  }
}

// Signs that only make sense for Wick, by how they start
// what its face does once it stops: [until ms, frame, looking left]. Stare. Blink. Stare. Blink blink. Did anyone see that? Oh.
const OH = [[520, 3], [640, 4], [980, 3], [1080, 4], [1170, 3], [1280, 4], [1510, 6, true], [1740, 6, false], [1e9, 5]];
const SOPHIE_TIP = 'CLICK to kick, click again while it flies for six bounces. RIGHT CLICK for pure joy. SPACE in mid-air to dash. S to block, or to hook a ledge as you fall. Run at walls!';
const SOPHIE_SIGNS = {
  'A / D to mov': 'A / D to move, SPACE to jump. Press it again in mid-air to dash, and once more to dash further. SHIFT or a double tap dashes too.',
  'S to duck. G': 'S to block. Goblin spears come straight back off the bat.',
  'No need to m': 'Get close to a foe and Sophie draws her bat and swings. Kicking, dashing or climbing puts it away.',
  'LEFT CLICK h': 'LEFT CLICK kicks the ball to the cursor. Click again while it flies to bounce it on, six in all. Off a lit torch it catches fire!',
  'RIGHT CLICK ': "RIGHT CLICK and the ball says hello to everyone on the screen. It takes a while to get over it. And run at walls: she climbs.",
  'Kobold mages': 'Kobold mages sling slow, seeking spells. Kick them out of the air, or block.',
  'Hobgoblins c': 'Hobgoblins carry big shields, and the ball bounces off the front. Bounce it in from behind, or just get in close.',
  'Ice mephits ': 'Ice mephits hover and spit fans of frost shards. Kick the mephits AND the shards.',
};

// What they say to each other when they trade places. Each list runs out before anything repeats
const JABS = {
  sophie: ["Couldn't handle it, could you?", 'Sit down, candle boy.', 'Were you losing on purpose?', "Hold my jacket. Don't sniff it.", "Nice belt. Yellow for 'help', right?", 'Aw, you got some on you.', 'Watch and learn. Mostly watch.', 'I was mid-pushup. This better be good.', 'You dodge so pretty. Now we hit things.', 'Did the little goblin hurt you?', 'Miss me? Course you did.', "Breathe. Sub's on."],
  wizard: ['Mind the beard.', 'Stand back. No, further.', 'Was that my left or my right?', 'I had that under control.', "Tall people. Always in a hurry.", 'Did somebody order pie?', "Don't touch the hat.", 'It worked in rehearsal.', 'Ooh, goblins. Hold my sandwich.', 'Nobody ask about the eyebrows.', 'Lovely kicking, dear. Very loud.', 'Wand, hat, boots... trousers! Good.'],
  'wick:wizard': ['Is that pie?', 'You were in a wall. Again.', 'Small, quiet, no glitter. Watch.', 'Your fair is leaving, old man.', 'I can hear your boots from here.', 'Hat first next time.'],
  'sophie:wizard': ['Cute shoes.', 'Was the butterfly on purpose?', 'Want a boost, short stuff?', 'You smell like popcorn.'],
  wick: ['Done shouting?', 'You left some for me. Sweet.', 'They heard you from the cellar.', 'Let me guess. You lost the ball.', 'Quietly, now. Like I showed you.', 'It had a door, you know.', 'My turn. Try not to stare.', "You're bleeding on my shadow.", 'Subtle. Really.', "Catch your breath. I'll catch the rest.", 'All that running, and still late.', 'Ladies first. Rogues finish.'],
};
class Banter {
  constructor(s) { this.s = s; this.text = s.add.text(0, 0, '', { fontFamily: FONT, fontStyle: '900', fontSize: '8.5px', color: '#fff', stroke: '#07080e', strokeThickness: 2.5, padding: { x: 3, y: 2 } }).setOrigin(0.5, 1).setResolution(2 * RES).setDepth(50).setVisible(false); this.until = 0; }
  say(name, was, line, by) {
    const who = JABS[`${name}:${was}`] ? `${name}:${was}` : name, bag = Banter.bags[who] = Banter.bags[who]?.length ? Banter.bags[who] : Phaser.Utils.Array.Shuffle(JABS[who].slice());
    this.by = by; this.text.setText(line || bag.pop()).setColor({ sophie: '#ffe08a', wizard: '#d8c0ff' }[name] || '#c4d0f0').setVisible(true).setAlpha(1); this.until = this.s.time.now + 2100;
  }
  update(time) {
    const t = this.text; if (!t.visible) return; const p = this.by || this.s.player, v = this.s.cameras.main.worldView, h = t.displayWidth / 2 + 5;
    t.setPosition(Phaser.Math.Clamp(p.x, v.x + h, Math.max(v.x + h, v.right - h)), p.y - 20).setAlpha(Phaser.Math.Clamp((this.until - time) / 350, 0, 1)); if (time > this.until || p.dead) t.setVisible(false);
  }
}
Banter.bags = {};
