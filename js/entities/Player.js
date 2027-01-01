// The body on the field: Wick the halfling monk, or Sophie or the gnome wizard when swapped in (Sophie.js and Wizard.js hold everything that is theirs).
// Handles movement feel; combat is driven by GameScene.
class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'wick', 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.setDepth(20);
    // the painted frame is roomier than the body: feet sit 10 below the sprite's position
    this.setOrigin(0.5, 19 / 32);
    this.cloak = new Cloak(scene);
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(5);
    this.body.setSize(10, 14).setOffset(13, 15);
    this.body.setMaxVelocity(500, TUNE.maxFall);
    this.facing = 1;
    this.hp = TUNE.maxHp * 2;          // counted in half hearts
    this.coyote = 0; this.buffer = 0; this.jumps = 0;
    this.ducking = false; this.dead = false; this.frozen = false;
    this.invulnUntil = 0; this.hurtUntil = 0; this.actionUntil = 0; this.actionFrame = 0; this.tuckUntil = 0;
    this.dropUntil = 0; this.wasGround = false; this.prevVy = 0; this.combo = 0;
    this.lastSafe = { x, y };
    this.hero = 'wick'; this.soph = this.wiz = null;          // made the first time they're needed

    const kb = scene.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE,SHIFT');
  }

  // one body, three people
  swap(hero) {
    if (hero === this.hero) return;
    if (this.sophie) this.soph.leave(); if (this.wizard) this.wiz.leave();
    this.setDuck(false); this.hero = hero; this.bored = false; this.stillAt = this.scene.time.now; this.actionUntil = 0; this.setRotation(0);
    if (hero === 'sophie') { this.soph = this.soph || new Sophie(this); this.setTexture('sophie', 16).setOrigin(0.5, 25 / 40); this.body.setOffset(22, 21); this.soph.home(); }
    else { if (hero === 'wizard') this.wiz = this.wiz || new Wizard(this); this.setTexture(hero === 'wizard' ? 'wiz' : 'wick', 16).setOrigin(0.5, 19 / 32); this.body.setOffset(13, 15); this.cloak.p = this.cloak.q = null; }
    this.cloak.g.setVisible(hero === 'wick');
  }
  get sophie() { return this.hero === 'sophie'; }
  get wizard() { return this.hero === 'wizard'; }
  // a mouse button went down that isn't just 'shoot': true if it's been dealt with
  special(ptr) {
    const s = this.scene, right = ptr.rightButtonDown(); if (!right) return false; if (this.dead || this.frozen) return true;
    if (this.sophie) this.soph.joy(); else if (!this.wizard) s.tryFog(ptr); else if (!ptr.leftButtonDown() || !this.wiz.carnival(ptr)) { if (ptr.button === 2) this.wiz.blink(ptr); else return false; }
    return true;
  }
  settle() { if (this.sophie) this.soph.settle(); if (this.wizard) this.wiz.settle(); }          // let go of walls, ledges and dashes
  blocks(srcX) { return this.sophie && this.soph.blocks(srcX); }

  landing(ground) {
    const b = this.body; if (ground && !this.wasGround && this.prevVy > 220) { this.scene.dust(this.x, b.bottom, 4); if (!this.sophie) this.scene.bootSpark(this.x, b.bottom, 3); Sound.sfx.land(); }
    this.wasGround = ground; this.prevVy = b.velocity.y;
  }
  // remember the last solid footing for pit respawns
  footing(time, ground) { if (ground && this.supported() && time - (this.safeT || 0) > 250) { this.lastSafe = { x: this.x, y: this.y }; this.safeT = time; } }

  // the game meets you halfway: bump a corner with your head and you slide round it; fall a few pixels short of a ledge and you still make it
  assist() {
    const b = this.body, g = this.scene.groundLayer, at = (x, y) => !!g.getTileAtWorldXY(x, y)?.collides;
    if (b.blocked.up && this.prevVy < -40) {
      const l = at(b.left + 0.5, b.top - 3), r = at(b.right - 0.5, b.top - 3); if (l === r) return;
      for (let d = 1; d <= TUNE.corner; d++) { const q = l ? d : -d; if (!at(b.left + 0.5 + q, b.top - 3) && !at(b.right - 0.5 + q, b.top - 3) && !at((l ? b.right : b.left) + q, b.center.y)) { this.x += q; b.setVelocityY(this.prevVy); return; } }
    } else if (!b.blocked.down && (b.blocked.left || b.blocked.right) && b.velocity.y > -70) {
      const d = b.blocked.right ? 1 : -1, k = this.keys, push = d > 0 ? k.D.isDown || k.RIGHT.isDown : k.A.isDown || k.LEFT.isDown, x = (d > 0 ? b.right : b.left) + d * 3, top = Math.floor((b.bottom - 1) / 16) * 16;
      if (push && at(x, b.bottom - 1) && b.bottom - top <= TUNE.lip && !at(x, top - 4) && !at(x, top - 13)) { this.y -= b.bottom - top + 1; this.x += d * 2; b.setVelocity(d * 60, 0); }
    }
  }
  float(held) { const v = this.body.velocity.y; this.body.setGravityY(held && Math.abs(v) < TUNE.hangV && !this.onGround ? -TUNE.hang : v > 0 ? TUNE.fallGravityExtra : 0); if (v >= 0) this.sprung = false; }

  get onGround() { return this.body.blocked.down || this.body.touching.down; }

  action(frame, ms, faceX) {
    this.actionFrame = frame; this.actionUntil = this.scene.time.now + ms;
    if (faceX != null) this.facing = faceX >= this.x ? 1 : -1;
  }

  setDuck(d) {
    if (d === this.ducking) return;
    this.ducking = d;
    if (d) this.body.setSize(10, 8).setOffset(13, 21);
    else this.body.setSize(10, 14).setOffset(13, 15);
  }

  canStand() {
    const g = this.scene.groundLayer, b = this.body;
    const y = b.bottom - 15;
    return !(g.getTileAtWorldXY(b.left + 1, y)?.collides || g.getTileAtWorldXY(b.right - 1, y)?.collides);
  }

  onPlatform() {
    const p = this.scene.platLayer, b = this.body;
    return !!(p.getTileAtWorldXY(b.center.x, b.bottom + 2));
  }

  supported() {
    const b = this.body, y = b.bottom + 2, g = this.scene.groundLayer, p = this.scene.platLayer;
    const at = x => (g.getTileAtWorldXY(x, y)?.collides) || p.getTileAtWorldXY(x, y);
    return at(b.left - 7) && at(b.right + 7);          // a little back from the edge
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const b = this.body, k = this.keys;
    if (this.dead) return;

    if (this.frozen) { this.settle(); b.setVelocityX(0); this.anim(time); return; }
    if (this.sophie) { this.soph.update(time, dt); this.anim(time); return; }

    if (this.wizard && this.wiz.stuck) { this.wiz.wiggle(time); this.anim(time); return; }

    this.assist(); const ground = this.onGround;
    if (ground) { this.sprung = false; this.coyote = TUNE.coyote; this.jumps = 0; } else this.coyote -= dt;

    this.landing(ground);

    const left = k.A.isDown || k.LEFT.isDown, right = k.D.isDown || k.RIGHT.isDown, down = k.S.isDown || k.DOWN.isDown;
    const jumpDown = Phaser.Input.Keyboard.JustDown(k.SPACE) | Phaser.Input.Keyboard.JustDown(k.W) | Phaser.Input.Keyboard.JustDown(k.UP);
    const jumpHeld = k.SPACE.isDown || k.W.isDown || k.UP.isDown;

    if (jumpDown) this.buffer = TUNE.jumpBuffer; else this.buffer -= dt;

    // duck (only on the ground; stay ducked if there's no headroom)
    this.setDuck((down && ground) || (this.ducking && !this.canStand()));

    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    if (dir !== 0 && time > this.actionUntil) this.facing = dir;
    const target = dir * (this.ducking ? TUNE.crawlSpeed : TUNE.runSpeed * (this.wizard ? WIZARD.run : 1));
    const accel = ground ? (dir ? TUNE.accelGround : TUNE.decelGround) : TUNE.accelAir;
    const vx = b.velocity.x;
    b.setVelocityX(vx < target ? Math.min(target, vx + accel * dt) : Math.max(target, vx - accel * dt));

    // jumping
    if (this.buffer > 0) {
      if (down && ground && this.onPlatform()) {            // drop through a plank
        this.dropUntil = time + 260; this.buffer = 0; this.setDuck(false);
      } else if (this.coyote > 0) {
        this.setDuck(false);
        b.setVelocityY(-TUNE.jumpV); this.coyote = 0; this.buffer = 0; this.jumps = 1;
        Sound.sfx.jump(); this.scene.dust(this.x, b.bottom, 3);
      } else if (this.jumps < 2) {
        b.setVelocityY(-TUNE.doubleJumpV); this.jumps = 2; this.buffer = 0; this.tuckUntil = time + 320;
        Sound.sfx.dbl(); this.scene.ring(this.x, b.bottom); this.scene.bootSpark(this.x, b.bottom, 9); this.ghostUntil = time + 260;
      }
    }
    if (!jumpHeld && !this.sprung && b.velocity.y < -TUNE.jumpCutV) b.setVelocityY(-TUNE.jumpCutV);   // variable jump height
    this.float(jumpHeld);

    // magic boots: the odd spark while running, a little burst on double jumps & landings
    if (ground && Math.abs(b.velocity.x) > 80 && Math.random() < 0.035) this.scene.bootSpark(this.x - this.facing * 2, b.bottom, 2);

    this.footing(time, ground);
    this.anim(time);
  }

  anim(time) {
    const b = this.body;
    let frame = null, loop = null, still = false; const me = this.wizard ? 'wiz' : 'wick';
    if (this.sophie) ({ frame, loop } = this.soph.anim(time));
    else if (time < this.hurtUntil) frame = 13;
    else if (time < this.actionUntil) frame = this.actionFrame;
    else if (this.ducking) frame = 8;
    else if (this.wizard && this.wiz.stuck) frame = 7;
    else if (!this.onGround) frame = time < this.tuckUntil ? 14 : (b.velocity.y < 0 ? 6 : 7);
    else if (Math.abs(b.velocity.x) > 12) loop = me + '-run';
    else { still = !this.frozen; loop = this.bored && this.anims.isPlaying && this.anims.getName() === me + '-bored' ? me + '-bored' : me + '-idle'; }
    // left alone for a moment, he practises. Any input drops straight out of it
    if (this.sophie) {} else if (!still) { this.stillAt = time; this.bored = false; }
    else if (loop === me + '-idle') { if (this.bored) { this.bored = false; this.stillAt = time; } else if (time - (this.stillAt ?? time) > 2200) { this.bored = true; loop = me + '-bored'; } }
    if (loop) this.anims.play(loop, true);
    else { this.anims.stop(); this.setFrame(frame); }
    this.setFlipX(this.facing < 0);
    if (this.swallowed) { this.setAlpha(0); return; }
    this.setAlpha(time < this.invulnUntil && !this.frozen ? (Math.floor(time / 70) % 2 ? 0.35 : 1) : 1);
  }

  // purely visual follow-through; runs after physics so nothing lags behind the body
  dress(time, delta) {
    const s = this.scene, tuck = this.frame.name === 14, neck = this.ducking ? 3.6 : tuck ? 1 : -2.4;
    if (this.hero === 'wick') this.cloak.update(this.x - this.facing * 1.6, this.y + neck, this.facing, delta / 1000, this.alpha, this.body.blocked.down ? this.body.bottom : 1e9);
    const floor = this.dead ? null : s.floorBelow(this.x, this.y + 6), up = floor == null ? 99 : floor - (this.y + 10);
    this.shadow.setVisible(up < 90 && !this.swallowed).setPosition(this.x, (floor || 0) + 0.8).setAlpha(Math.max(0, 0.9 - Math.max(0, up) / 90)).setScale(0.62 + Math.max(0, up) / 200, 1);
    if (time < (this.ghostUntil || 0) && time > (this.nextGhost || 0)) {
      this.nextGhost = time + 45;
      const g = s.add.image(this.x, this.y, this.texture.key, this.frame.name).setOrigin(this.originX, this.originY).setFlipX(this.flipX).setDepth(18).setTintFill(0x05060b).setAlpha(0.5);
      s.tweens.add({ targets: g, alpha: 0, duration: 260, onComplete: () => g.destroy() });
    }
  }
}
