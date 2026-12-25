// Wick, the halfling monk. Handles movement feel; combat is driven by GameScene.
class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'wick', 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    this.setDepth(20);
    this.body.setSize(10, 14).setOffset(5, 6);
    this.body.setMaxVelocity(500, TUNE.maxFall);
    this.facing = 1;
    this.hp = TUNE.maxHp * 2;          // counted in half hearts
    this.coyote = 0; this.buffer = 0; this.jumps = 0;
    this.ducking = false; this.dead = false; this.frozen = false;
    this.invulnUntil = 0; this.hurtUntil = 0; this.actionUntil = 0; this.actionFrame = 0; this.tuckUntil = 0;
    this.dropUntil = 0; this.wasGround = false; this.prevVy = 0; this.combo = 0;
    this.lastSafe = { x, y };

    const kb = scene.input.keyboard;
    this.keys = kb.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT,SPACE');
  }

  get onGround() { return this.body.blocked.down || this.body.touching.down; }

  action(frame, ms, faceX) {
    this.actionFrame = frame; this.actionUntil = this.scene.time.now + ms;
    if (faceX != null) this.facing = faceX >= this.x ? 1 : -1;
  }

  setDuck(d) {
    if (d === this.ducking) return;
    this.ducking = d;
    if (d) this.body.setSize(10, 8).setOffset(5, 12);
    else this.body.setSize(10, 14).setOffset(5, 6);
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
    return at(b.left + 1) && at(b.right - 1);
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const b = this.body, k = this.keys;
    if (this.dead) return;

    if (this.frozen) { b.setVelocityX(0); this.anim(time); return; }

    const ground = this.onGround;
    if (ground) { this.coyote = TUNE.coyote; this.jumps = 0; } else this.coyote -= dt;

    // landing puff
    if (ground && !this.wasGround && this.prevVy > 220) { this.scene.dust(this.x, b.bottom, 4); this.scene.bootSpark(this.x, b.bottom, 3); Sound.sfx.land(); }
    this.wasGround = ground; this.prevVy = b.velocity.y;

    const left = k.A.isDown || k.LEFT.isDown, right = k.D.isDown || k.RIGHT.isDown, down = k.S.isDown || k.DOWN.isDown;
    const jumpDown = Phaser.Input.Keyboard.JustDown(k.SPACE) | Phaser.Input.Keyboard.JustDown(k.W) | Phaser.Input.Keyboard.JustDown(k.UP);
    const jumpHeld = k.SPACE.isDown || k.W.isDown || k.UP.isDown;

    if (jumpDown) this.buffer = TUNE.jumpBuffer; else this.buffer -= dt;

    // duck (only on the ground; stay ducked if there's no headroom)
    this.setDuck((down && ground) || (this.ducking && !this.canStand()));

    const dir = (right ? 1 : 0) - (left ? 1 : 0);
    if (dir !== 0 && time > this.actionUntil) this.facing = dir;
    const target = dir * (this.ducking ? TUNE.crawlSpeed : TUNE.runSpeed);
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
        Sound.sfx.dbl(); this.scene.ring(this.x, b.bottom); this.scene.bootSpark(this.x, b.bottom, 6);
      }
    }
    if (!jumpHeld && b.velocity.y < -TUNE.jumpCutV) b.setVelocityY(-TUNE.jumpCutV);   // variable jump height
    b.setGravityY(b.velocity.y > 0 ? TUNE.fallGravityExtra : 0);

    // magic boots: the odd spark while running, a little burst on double jumps & landings
    if (ground && Math.abs(b.velocity.x) > 80 && Math.random() < 0.035) this.scene.bootSpark(this.x - this.facing * 2, b.bottom, 2);

    // remember the last solid footing for pit respawns
    if (ground && this.supported() && time - (this.safeT || 0) > 250) { this.lastSafe = { x: this.x, y: this.y }; this.safeT = time; }

    this.anim(time);
  }

  anim(time) {
    const b = this.body;
    let frame = null, loop = null;
    if (time < this.hurtUntil) frame = 13;
    else if (time < this.actionUntil) frame = this.actionFrame;
    else if (this.ducking) frame = 8;
    else if (!this.onGround) frame = time < this.tuckUntil ? 14 : (b.velocity.y < 0 ? 6 : 7);
    else if (Math.abs(b.velocity.x) > 12) loop = 'wick-run';
    else loop = 'wick-idle';
    if (loop) this.anims.play(loop, true);
    else { this.anims.stop(); this.setFrame(frame); }
    this.setFlipX(this.facing < 0);
    this.setAlpha(time < this.invulnUntil && !this.frozen ? (Math.floor(time / 70) % 2 ? 0.35 : 1) : 1);
  }
}
