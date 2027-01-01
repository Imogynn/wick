// Moving and breaking things. Placed as objects on the map:
//   crumble  a 2-tile plank that gives way under you, then grows back
//   mover    a 3-tile raft; `dx` tiles of travel, `period` seconds there and back
//   blade    a pendulum hung at its tile; `len` px of chain, `amp` swing (radians), `period`, `phase`
//   icicle   hangs under a ceiling, shakes when you come near, then drops
//   thorns   `len` tiles of bed with a hungry plant in it: step in and it swallows you, chews, and spits you out ahead.
//            A firebolt in the mouth shuts it up for a while
class Traps {
  constructor(scene) { this.s = scene; this.list = []; this.solids = []; }

  add(kind, o, prop) {
    const s = this.s, n = (k, d) => { const v = prop(o, k); return v === undefined ? d : v; };
    const t = { kind, x: o.x, y: o.y, len: n('len', 1), dx: n('dx', 4) * 16, period: n('period', 4), amp: n('amp', 0.36), phase: n('phase', 0) };
    if (kind === 'crumble' || kind === 'mover') {
      t.w = kind === 'mover' ? 48 : 32;
      const im = t.im = s.physics.add.image(o.x + t.w / 2, o.y + 3, kind).setDepth(4.5);
      im.body.setAllowGravity(false); im.setImmovable(true); im.body.setSize(t.w, 6).setOffset((im.width - t.w) / 2, (im.height - 6) / 2);
      im.body.checkCollision.down = im.body.checkCollision.left = im.body.checkCollision.right = false;
      im.trap = t; t.state = 'whole'; this.solids.push(im);
    } else if (kind === 'blade') { t.x += 8; t.len = n('len', 190); t.chain = s.add.image(t.x, t.y, this.chain(t.len)).setOrigin(0.5, 4 / (t.len + 4)).setDisplaySize(8, t.len + 4).setDepth(3.5); t.im = s.add.image(t.x, t.y + t.len, 'blade').setDepth(12); }
    else if (kind === 'icicle') { t.x += 8; t.im = s.add.image(t.x, t.y, 'icicle').setOrigin(0.5, 0).setDepth(6); t.state = 'hang'; }
    else if (kind === 'thorns') { t.w = t.len * 16; for (let i = 0; i < t.len; i++) s.add.image(o.x + i * 16 + 8, o.y + 17, 'thorns').setOrigin(0.5, 1).setDepth(6).setFlipX(Paint.hash(i, o.x) > 0.5); t.root = o.x + t.w / 2; t.floor = o.y + 16; t.hx = t.root; t.hy = t.floor - 24; t.open = 0; t.rot = 0; t.state = 'idle'; t.at = 0; t.im = s.add.sprite(t.hx, t.hy, 'pod', 0).setOrigin(18 / 56, 0.5).setDepth(21); }
    this.list.push(t);
  }

  // painted once per length, then only turned
  chain(len) {
    const key = 'chain' + len, k = 4; if (this.s.textures.exists(key)) return key;
    const cv = Paint.canvas(8 * k, (len + 4) * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(4, 4);
    c.fillStyle = '#2a3148'; c.fillRect(-0.75, 0, 1.5, len); const dot = (y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(0, y, r, 0, 7); c.fill(); };
    for (let y = 0; y < len; y += 7) dot(y, 1.1, '#6a7692'); dot(0, 4, '#3c4560');
    this.s.textures.addCanvas(key, cv); return key;
  }

  start() {
    const s = this.s; this.g = s.add.graphics().setDepth(34); this.stalks = s.add.graphics().setDepth(20.5);
    s.physics.add.collider(s.player, this.solids, (p, im) => {
      const t = im.trap;
      if (t.kind === 'crumble' && t.state === 'whole' && p.body.touching.down) { t.state = 'shake'; t.at = s.time.now + 480; Sound.sfx.creak(s.panOf(im.x)); }
    }, (p, im) => p.body.velocity.y >= 0 && p.body.bottom <= im.body.top + 7);
  }

  update(time, dt) {
    const s = this.s, p = s.player, v = s.cameras.main.worldView, g = this.g.clear(); this.stalks.clear();
    for (const t of this.list) {
      const reach = (t.w || 120) + (t.kind === 'mover' ? t.dx : 0), seen = t.x + reach > v.x - 40 && t.x - 120 < v.right + 40;
      if (t.kind === 'mover') {
        const want = t.x + t.w / 2 + t.dx / 2 * (1 - Math.cos((time / 1000 / t.period + t.phase) * Math.PI * 2));
        t.im.setVelocityX(Phaser.Math.Clamp((want - t.im.x) / Math.max(dt, 0.008), -260, 260));
        if (seen) g.fillStyle(0xc8dcff, 0.34).fillRect(t.im.x - 23, t.im.y - 3.4, 46, 0.8);
      } else if (t.kind === 'crumble') {
        const im = t.im, top = t.y + 3;
        if (t.state === 'shake') { im.setPosition(t.x + 16 + Math.sin(time / 14) * 0.9, top + Math.random() * 0.6); if (Math.random() < 0.3) s.dust(im.x + Phaser.Math.Between(-14, 14), t.y + 6, 1); if (time > t.at) { t.state = 'gone'; t.at = time + 2600; im.body.enable = false; Sound.sfx.crumble(s.panOf(im.x)); s.dust(im.x, t.y + 4, 8); s.tweens.add({ targets: im, y: top + 90, angle: 24, alpha: 0, duration: 520, ease: 'Quad.in' }); } }
        else if (t.state === 'gone' && time > t.at) { t.state = 'whole'; s.tweens.killTweensOf(im); im.setPosition(t.x + 16, top).setAngle(0).setAlpha(0); im.body.enable = true; im.body.reset(t.x + 16, top); s.tweens.add({ targets: im, alpha: 1, duration: 260 }); }
        if (seen && t.state !== 'gone') g.fillStyle(t.state === 'shake' ? 0xff9a5a : 0xd8c8a8, t.state === 'shake' ? 0.7 : 0.34).fillRect(im.x - 15, im.y - 3.2, 30, 0.8);
      } else if (!seen) continue;
      else if (t.kind === 'blade') {
        const a = t.amp * Math.sin((time / 1000 / t.period + t.phase) * Math.PI * 2), bx = t.x + Math.sin(a) * t.len, by = t.y + Math.cos(a) * t.len;
        t.im.setPosition(bx, by).setRotation(-a);
        t.chain.setRotation(-a);
        g.lineStyle(0.9, 0xdce8ff, 0.5).beginPath().arc(bx, by - 2, 12, 0.35 - a, Math.PI - 0.35 - a).strokePath();         // the edge always catches a little light
        const side = Math.sign(a); if (side !== t.side) { t.side = side; if (Math.abs(p.x - t.x) < 200) Sound.sfx.swing(s.panOf(t.x)); }
        if (!p.dead && Math.abs(p.x - bx) < 14 && by + 9 > p.body.top && by - 7 < p.body.bottom) s.hurtPlayer(bx);
      } else if (t.kind === 'icicle') {
        const im = t.im;
        if (t.state === 'hang' && !p.dead && Math.abs(p.x - t.x) < 84 && p.y > t.y) { t.state = 'shake'; t.at = time + 360; Sound.sfx.frost(s.panOf(t.x)); }
        else if (t.state === 'shake') { im.x = t.x + Math.sin(time / 12) * 0.9; if (time > t.at) { t.state = 'fall'; t.vy = 60; } }
        else if (t.state === 'fall') {
          t.vy += 760 * dt; im.y += t.vy * dt;
          if (!p.dead && Math.abs(im.x - p.x) < 8 && im.y + 17 > p.body.top && im.y < p.body.bottom) { s.hurtPlayer(im.x); this.shatter(t, time); }
          else if (im.y + 15 > (t.floor ??= s.floorBelow(t.x, t.y + 20) ?? s.mapH + 60)) this.shatter(t, time);
        } else if (t.state === 'gone' && time > t.at) { t.state = 'hang'; im.setPosition(t.x, t.y).setVisible(true).setScale(0.1); s.tweens.add({ targets: im, scale: 1, duration: 500 }); }
        if (t.state !== 'gone') g.fillStyle(0xd8f2ff, t.state === 'hang' ? 0.3 : 0.75).fillTriangle(im.x - 1.3, im.y + 9, im.x + 1.3, im.y + 9, im.x, im.y + 17);
      } else if (t.kind === 'thorns') {
this.plant(t, time, dt);
      }
    }
  }

  plant(t, time, dt) {
    const s = this.s, p = s.player, dx = p.x - t.root, near = !p.dead && Math.abs(dx) < t.w / 2 + 90, side = Math.sign(p.x - t.hx) || 1, sway = Math.sin(time / 620 + t.x);
    const inBed = p.body.right > t.x + 3 && p.body.left < t.x + t.w - 3 && p.body.bottom > t.y + 9 && p.body.bottom < t.y + 20;
    let x = t.root + sway * 4, y = t.floor - 25 + Math.cos(time / 480 + t.x) * 1.5, open = 0.16 + 0.1 * Math.sin(time / 300), rot = sway * 0.12, k = 5, face = t.face || 1;
    const go = (st, ms) => { t.state = st; t.at = time + ms; };
    if (t.state === 'idle') {
      if (near) { x = t.root + Phaser.Math.Clamp(dx * 0.35, 14 - t.w / 2, t.w / 2 - 14); open = 0.42 + 0.22 * Math.sin(time / 90); face = side; rot = Phaser.Math.Clamp(Math.atan2(p.y - t.hy, Math.abs(p.x - t.hx) + 12), -0.9, 0.4); }
      if (inBed && !p.dead && !p.frozen && !s.finishing && time >= p.invulnUntil) { go('lunge', 130); Sound.sfx.hiss(s.panOf(t.hx)); }
    } else if (t.state === 'lunge') {
      face = side; x = p.x - face * 9; y = p.y - 2; open = 1; rot = 0.1; k = 26;
      if (time > t.at) {
        if (p.dead || p.frozen || Math.abs(p.x - t.root) > t.w / 2 + 26 || p.y < t.floor - 58) { go('idle', 0); Sound.sfx.snap(s.panOf(t.hx)); }
        else { go('chew', 880); t.out = p.facing; t.bite = 0; p.frozen = p.swallowed = true; p.body.setVelocity(0, 0); t.open = 0; Sound.sfx.snap(s.panOf(p.x)); s.cameras.main.shake(120, 0.0028); s.poofEm.explode(3, p.x, p.y); }
      }
    } else if (t.state === 'chew') {
      x = t.root + Math.sin(time / 110) * 2; y = t.floor - 32; rot = -0.45; open = 0.12 + 0.12 * Math.sin(time / 48); k = 9;
      if (time > t.at - 640 + t.bite * 210 && t.bite < 3) { t.bite++; Sound.sfx.munch(s.panOf(t.hx)); }
      if (p.dead) { p.swallowed = false; go('full', 900); }
      else if (time > t.at) {          // out he comes, the way he was going, one heart lighter
        p.frozen = p.swallowed = false; p.facing = t.face = face = t.out; p.body.reset(Phaser.Math.Clamp(t.hx, t.x + 6, t.x + t.w - 6), t.floor - 32);
        s.hurtPlayer(t.root, true); if (!p.dead) p.body.setVelocity(t.out * 240, -250); t.open = 1; go('full', 1700); Sound.sfx.spit(s.panOf(p.x)); s.dust(p.x, p.y, 6);
      }
    } else { x = t.root - face * 6; y = t.floor - 15 + sway; rot = 0.5; open = t.state === 'sting' ? 0 : 0.08; k = 4; if (time > t.at) go('idle', 0); }          // full, or stung: harmless for now
    const e = 1 - Math.exp(-k * dt); t.hx += (x - t.hx) * e; t.hy += (y - t.hy) * e; t.rot += (rot - t.rot) * e; t.open += (open - t.open) * (1 - Math.exp(-Math.max(k, 12) * dt)); t.face = face;
    const gulp = t.state === 'chew' ? Math.sin(time / 48) * 0.07 : 0;
    t.im.setPosition(t.hx, t.hy).setFlipX(face < 0).setOrigin(face < 0 ? 38 / 56 : 18 / 56, 0.5).setRotation(t.rot * face).setFrame(Math.round(Phaser.Math.Clamp(t.open, 0, 1) * 6)).setScale(1 + gulp + (t.state === 'chew' ? 0.12 : 0), 1 - gulp + (t.state === 'chew' ? 0.12 : 0));
    // stalk, and a sickly light of its own so nobody can say they weren't warned
    const c = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(t.root, t.floor), new Phaser.Math.Vector2(t.root - face * 15, t.floor - 20), new Phaser.Math.Vector2(t.hx - face * 4, t.hy)).getPoints(9);
    this.stalks.lineStyle(6.4, 0x0e2018, 1).strokePoints(c).lineStyle(4.8, 0x2f7a4a, 1).strokePoints(c).lineStyle(1.2, 0x8fdc8c, 0.8).strokePoints(c);
    if (!t.hint) { s.dark.hint(t.hx, t.hy, 52, 0.8, 0xc8ffb8); t.hint = s.dark.fixed[s.dark.fixed.length - 1]; s.dark.hint(t.root, t.floor - 4, t.w / 2 + 14, 0.5, 0xb8ffc0); }
    t.hint.x = t.hx + face * 8; t.hint.y = t.hy;
  }

  // true if a firebolt went down the hatch
  hit(f) {
    const t = this.list.find(q => q.kind === 'thorns' && (q.state === 'idle' || q.state === 'lunge') && Math.abs(f.x - q.hx - (q.face || 1) * 9) < 15 && Math.abs(f.y - q.hy) < 14); if (!t) return false;
    t.state = 'sting'; t.at = this.s.time.now + 2600; t.open = 0; Sound.sfx.hiss(this.s.panOf(t.hx)); this.s.dust(t.hx, t.hy, 4); return true;
  }

  shatter(t, time) { const s = this.s; t.state = 'gone'; t.at = time + 3200; t.im.setVisible(false); Sound.sfx.shatter(s.panOf(t.x)); s.glintEm.explode(9, t.im.x, t.im.y + 14); s.dust(t.im.x, t.im.y + 15, 3); }
}
