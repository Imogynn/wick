// D&D-flavored dungeon monsters. Frames: 0-1 idle, 2 windup, 3 throw/cast, 4 hurt.
const ENEMY_DEFS = {
  goblin: { tex: 'goblin', feet: 12, hp: 2, w: 10, h: 14, cd: [2200, 3100], windup: 480, anim: 'gob-idle', shot: 'spear' },
  hobgoblin: { tex: 'hobgoblin', feet: 12, hp: 5, w: 12, h: 19, cd: [2700, 3600], windup: 560, anim: 'hob-walk', shot: 'spear', shield: true, speed: 22 },
  kobold: { tex: 'kobold', feet: 12, hp: 3, w: 10, h: 14, cd: [2600, 3500], windup: 700, anim: 'kob-idle', shot: 'orb' },
  skeleton: { tex: 'skeleton', feet: 12, hp: 3, w: 10, h: 17, cd: [2200, 3000], windup: 520, anim: 'skel-idle', shot: 'bone' },
  bat: { tex: 'bat', hp: 1, w: 16, h: 12, fly: true, anim: 'bat-fly', cd: [1800, 2800], windup: 420, hurtFrame: 1 },
  // wreaths that bite back (presents are always safe). Frames: 0 idle, 1 blink, 2 open, 3 lunge, 4 hurt
  mimic: { tex: 'mimic', feet: 8, hp: 2, w: 12, h: 12, cd: [0, 0], windup: 560, hurtFrame: 4 },
  // frost imps that spit a fan of slow ice shards. Frames: 0-1 fly, 2 cast, 3 hurt
  mephit: { tex: 'mephit', hp: 2, w: 10, h: 10, fly: true, anim: 'mephit-fly', cd: [2600, 3400], windup: 550, shot: 'shard', hurtFrame: 3 },
  // tiny angry walking trees that rush in packs. Frames: 0-1 walk, 2 lunge, 3 hurt
  // a jelly with things in it. Hops
  cube: { tex: 'cube', feet: 12, hp: 5, w: 19, h: 20, anim: 'cube-walk', speed: 24, hurtFrame: 3, bite: 2, reach: 21 },
  blight: { tex: 'blight', feet: 8, hp: 1, w: 8, h: 12, anim: 'blight-walk', speed: 55, hurtFrame: 3 },
};

class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y, kind) {
    const d = ENEMY_DEFS[kind];
    super(scene, x, y, d.tex, 0);
    scene.add.existing(this); scene.physics.add.existing(this);
    scene.enemyGroup.add(this);           // join first: the physics group resets body defaults on add
    this.kind = kind; this.def = d;
    this.hp = d.hp; this.maxHp = d.hp; this.alive = true;
    this.facing = -1; this.state = 'idle'; this.stateUntil = 0; this.stunUntil = 0;
    this.nextAttack = scene.time.now + Phaser.Math.Between(2200, 3500);   // short grace period on level start
    this.sees = true; this.seeCheck = 0; this.seed = Math.random() * 10; this.turnAt = 0;
    const fw = this.frame.width, fh = this.frame.height;
    this.body.setSize(d.w, d.h);
    if (d.fly) { this.body.setAllowGravity(false); this.body.setOffset((fw - d.w) / 2, (fh - d.h) / 2); this.home = { x, y }; }
    else {
      // frames are painted with a 1px (3px mimic) margin under the feet; d.feet = distance from sprite centre to the ground
      const foot = fh - (kind === 'mimic' ? 4 : 1);
      this.setOrigin(0.5, (foot - d.feet) / fh); this.body.setOffset((fw - d.w) / 2, foot - d.h); this.body.setDragX(500);
    }
    this.shadow = scene.add.image(x, y, 'shadow').setDepth(5).setVisible(false);
    this.setDepth(10);
    if (d.anim) this.play(d.anim); else this.setFrame(0);
    this.disguised = kind === 'mimic'; if (scene.spring && kind === 'mimic') this.setTexture('eggmimic', 0);
    // it's Easter, so they're in costume
    const at = scene.spring && { goblin: [2, -18.5], hobgoblin: [2.4, -22.5], kobold: [1.6, -18], skeleton: [2.4, -21.5], bat: [0, -5], blight: [0.8, -13] }[kind]; if (at) { this.ears = scene.add.image(x, y, 'ears').setDepth(10.1).setScale(kind === 'bat' || kind === 'blight' ? 0.7 : 0.9); this.earAt = at; }
    this.biting = false; this.bitten = false;
    const eye = EYES[kind];
    this.eyes = eye ? eye.slice(1).map(() => scene.add.image(x, y, 'eye').setTint(eye[0]).setBlendMode('ADD').setDepth(34)) : [];
    this.bar = scene.add.graphics().setDepth(45);
    this.q = scene.add.text(x, y, '?', { fontFamily: FONT, fontStyle: '900', fontSize: '12px', color: '#a8fff0', stroke: '#05070d', strokeThickness: 3 }).setOrigin(0.5, 1).setResolution(2 * RES).setDepth(46).setVisible(false);
  }

  update(time) {
    if (!this.alive) return;
    const s = this.scene, p = s.player, d = this.def;
    const view = s.cameras.main.worldView;
    const onScreen = this.x > view.x - 8 && this.x < view.right + 8 && this.y > view.y - 16 && this.y < view.bottom + 16;
    const engaged = onScreen && !p.dead && !s.finishing;
    if (time > this.seeCheck) { this.sees = s.canSee(this); this.seeCheck = time + 120; }
    const dx = p.x - this.x;

    this.q.setVisible(engaged && !this.sees).setPosition(this.x, this.body.top - 7 + Math.sin(time / 150) * 1.5);
    this.drawBar();
    const air = this.def.fly ? s.floorBelow(this.x, this.y) : this.body.bottom;
    this.shadow.setVisible(!this.disguised && air != null && (this.def.fly || this.body.blocked.down)).setPosition(this.x, (air || 0) + 0.8).setScale(this.def.w / 17, 1).setAlpha(this.def.fly ? 0.45 : 0.85);
    if (!this.tintFill) this.setTint(s.lightTint(this.x, this.body.center.y));

    if (time < this.stunUntil) { this.anims.stop(); this.setFrame(d.hurtFrame ?? 4); return; }
    if (this.wasStunned) {
      this.wasStunned = false; this.biting = false;
      if (this.kind === 'mimic') { this.state = 'rest'; this.stateUntil = time + 300; this.setFrame(2); }
      else { this.state = 'idle'; if (d.anim) this.play(d.anim, true); }
    }

    // facing: hobgoblins turn slowly (so you can get behind the shield)
    const want = dx >= 0 ? 1 : -1;
    if (this.sees && engaged && want !== this.facing && this.state === 'idle') {
      if (this.kind === 'hobgoblin') { if (!this.turnAt) this.turnAt = time + 900; if (time >= this.turnAt) { this.facing = want; this.turnAt = 0; } }
      else this.facing = want;
    } else this.turnAt = 0;

    if (this.kind === 'bat') return this.updateBat(time, engaged);
    if (this.kind === 'mephit') return this.updateMephit(time, engaged);
    if (this.kind === 'mimic') return this.updateMimic(time, engaged, dx);
    if (this.kind === 'blight' || this.kind === 'cube') return this.updateBlight(time, engaged, dx);

    this.setFlipX(this.facing < 0);

    // hobgoblins advance slowly, but never off a ledge
    if (this.kind === 'hobgoblin' && this.state === 'idle') {
      const ahead = this.x + this.facing * 10;
      const floor = s.groundLayer.getTileAtWorldXY(ahead, this.body.bottom + 4)?.collides || s.platLayer.getTileAtWorldXY(ahead, this.body.bottom + 4);
      const wall = s.groundLayer.getTileAtWorldXY(ahead, this.body.bottom - 8)?.collides;
      if (engaged && this.sees && Math.abs(dx) > 34 && floor && !wall && this.body.blocked.down) this.body.setVelocityX(d.speed * this.facing);
      else if (this.body.blocked.down && Math.abs(this.body.velocity.x) <= d.speed + 1) this.body.setVelocityX(0);
      if (Math.abs(this.body.velocity.x) > 1) this.anims.play(d.anim, true); else { this.anims.stop(); this.setFrame(0); }
    }

    if (this.state === 'idle') {
      const inFront = this.kind !== 'hobgoblin' || dx * this.facing > 0 || !this.sees;
      if (engaged && time >= this.nextAttack && inFront) {
        this.state = 'windup'; this.stateUntil = time + d.windup;
        this.anims.stop(); this.setFrame(2);
        if (d.shot === 'orb') Sound.sfx.spell(s.panOf(this.x), 0.6);
        s.tell(this);
      }
    } else if (this.state === 'windup') {
      if (time >= this.stateUntil) { this.release(); this.state = 'recover'; this.stateUntil = time + 380; this.setFrame(3); }
    } else if (this.state === 'recover') {
      if (time >= this.stateUntil) {
        this.state = 'idle'; this.play(d.anim, true);
        this.nextAttack = time + Phaser.Math.Between(d.cd[0], d.cd[1]);
      }
    }
  }

  release() {
    const s = this.scene, p = this.scene.player, d = this.def;
    const ox = this.x + this.facing * 7, oy = this.body.bottom - 10;
    const tx = p.body.center.x, ty = p.body.center.y;
    const pan = s.panOf(this.x);
    if (d.shot === 'spear') {
      let ang;
      if (!this.sees) ang = Math.random() * Math.PI * 2;
      else if (Math.abs(p.body.bottom - this.body.bottom) < 12 || p.ducking) ang = this.facing > 0 ? 0 : Math.PI;   // level throw at chest height: duck it!
      else ang = Math.atan2(ty - oy, tx - ox);
      s.spawnShot('spear', ox, oy, Math.cos(ang) * 105, Math.sin(ang) * 105);
      Sound.sfx.throwWhoosh(pan, 0.8);
    } else if (d.shot === 'orb') {
      const ang = this.sees ? Math.atan2(ty - oy, tx - ox) : Math.random() * Math.PI * 2;
      s.spawnShot('orb', ox, oy - 4, Math.cos(ang) * 62, Math.sin(ang) * 62, { homing: this.sees });
      Sound.sfx.spell(pan, 1);
    } else if (d.shot === 'shard') {
      const base = this.sees ? Math.atan2(ty - this.y, tx - this.x) : Math.random() * Math.PI * 2;
      [-0.3, 0, 0.3].forEach(o => s.spawnShot('shard', this.x + this.facing * 5, this.y, Math.cos(base + o) * 78, Math.sin(base + o) * 78));
      Sound.sfx.frost(pan);
    } else if (d.shot === 'bone') {
      let vx, vy;
      if (this.sees) {
        const g = 320, dx = tx - ox, dy = ty - oy;
        const T = Phaser.Math.Clamp(Math.abs(dx) / 110, 0.75, 1.5);
        vx = dx / T; vy = (dy - 0.5 * g * T * T) / T;
      } else { vx = Phaser.Math.Between(40, 120) * (Math.random() < 0.5 ? -1 : 1); vy = -Phaser.Math.Between(150, 260); }
      s.spawnShot('bone', ox, oy - 4, vx, vy);
      Sound.sfx.lob(pan, 1);
    }
  }

  updateBat(time, engaged) {
    const s = this.scene, p = s.player, b = this.body;
    if (this.state === 'idle') {
      const hx = this.home.x + Math.sin(time / 700 + this.seed) * 22, hy = this.home.y + Math.sin(time / 380 + this.seed) * 6;
      b.setVelocity((hx - this.x) * 2.5, (hy - this.y) * 2.5);
      const near = Math.abs(p.x - this.x) < 140 && Math.abs(p.y - this.y) < 120;
      if (engaged && near && time >= this.nextAttack) {
        this.state = 'windup'; this.stateUntil = time + this.def.windup;
        b.setVelocity(0, -25); Sound.sfx.screech(s.panOf(this.x)); s.tell(this);
      }
    } else if (this.state === 'windup') {
      if (time >= this.stateUntil) {
        let tx = p.x, ty = p.body.center.y;
        if (!this.sees) { tx = this.x + Phaser.Math.Between(-100, 100); ty = this.y + Phaser.Math.Between(-20, 80); }
        const a = Math.atan2(ty - this.y, tx - this.x);
        b.setVelocity(Math.cos(a) * 115, Math.sin(a) * 115);
        this.state = 'swoop'; this.stateUntil = time + 950; this.biting = true; this.bitten = false;
        Sound.sfx.throwWhoosh(s.panOf(this.x), 0.7);
      }
    } else if (this.state === 'swoop') {
      // the bite reaches a bit farther than Wick's punch, so a swooping bat always nips first
      if (!this.bitten && !p.dead && Phaser.Math.Distance.Between(this.x, this.y, p.x, p.body.center.y) < 30) {
        this.bitten = true; s.hurtPlayer(this.x, true, 1);
      }
      if (time >= this.stateUntil || b.blocked.down || b.blocked.left || b.blocked.right || b.blocked.up) { this.state = 'return'; this.biting = false; }
    } else if (this.state === 'return') {
      const a = Math.atan2(this.home.y - this.y, this.home.x - this.x);
      b.setVelocity(Math.cos(a) * 70, Math.sin(a) * 70);
      if (Phaser.Math.Distance.Between(this.x, this.y, this.home.x, this.home.y) < 8) {
        this.state = 'idle'; this.nextAttack = time + Phaser.Math.Between(this.def.cd[0], this.def.cd[1]);
      }
    }
    this.setFlipX(b.velocity.x < 0);
    if (!this.anims.isPlaying) this.play(this.def.anim);
  }

  // a bite lands once per lunge/swoop, and lands before Wick's auto-punch can
  tryBite(range, amount) {
    const p = this.scene.player;
    if (this.bitten || p.dead) return;
    if (Phaser.Math.Distance.Between(this.x, this.body.center.y, p.x, p.body.center.y) < range) { this.bitten = true; this.scene.hurtPlayer(this.x, amount < 2, amount); }
  }

  updateMephit(time, engaged) {
    const s = this.scene, p = s.player, b = this.body, d = this.def;
    const hx = this.home.x + Math.sin(time / 900 + this.seed) * 26, hy = this.home.y + Math.sin(time / 450 + this.seed) * 7;
    b.setVelocity((hx - this.x) * 2, (hy - this.y) * 2);
    this.setFlipX(p.x < this.x);
    if (this.state === 'idle') {
      if (!this.anims.isPlaying) this.play(d.anim);
      if (engaged && time >= this.nextAttack) {
        this.state = 'windup'; this.stateUntil = time + d.windup;
        this.anims.stop(); this.setFrame(2); s.tell(this);
      }
    } else if (this.state === 'windup' && time >= this.stateUntil) {
      this.facing = p.x >= this.x ? 1 : -1;
      this.release(); this.state = 'idle'; this.play(d.anim);
      this.nextAttack = time + Phaser.Math.Between(d.cd[0], d.cd[1]);
    }
  }

  updateMimic(time, engaged, dx) {
    const s = this.scene, p = s.player, b = this.body;
    const dist = Math.abs(dx), dy = Math.abs(p.body.bottom - b.bottom);
    if (this.state === 'idle') {                                   // pretending to be a present
      this.disguised = true;
      // the tell: real wreaths don't blink
      if (!this.blinkAt) this.blinkAt = time + 1200 + Math.random() * 2000;
      if (time >= this.blinkAt) { this.blinkUntil = time + 160; this.blinkAt = time + 2000 + Math.random() * 2200; if (Math.random() < 0.35) this.blinkAt = time + 330; }
      this.setFrame(time < (this.blinkUntil || 0) ? 1 : 0);
      if (engaged && dist < 38 && dy < 24) {
        this.disguised = false; this.state = 'reveal'; this.stateUntil = time + this.def.windup;
        this.biting = true; this.bitten = false;
        this.facing = dx >= 0 ? 1 : -1; this.setFrame(2);
        this.lightUp();
        if (!this.shouted) { this.shouted = true; s.mimicScare(this); } else Sound.sfx.growl(s.panOf(this.x));
      }
    } else if (this.state === 'reveal') {
      if (time >= this.stateUntil) {
        this.facing = dx >= 0 ? 1 : -1;
        b.setVelocity(this.facing * 120, -140);
        this.state = 'lunge'; this.stateUntil = time + 750; this.setFrame(3);
        Sound.sfx.chomp(s.panOf(this.x));
      }
    } else if (this.state === 'lunge') {
      this.tryBite(14, 2);
      if (time >= this.stateUntil || (b.blocked.down && time > this.stateUntil - 520)) {
        this.state = 'rest'; this.biting = false; this.stateUntil = time + 1600; this.setFrame(2);
      }
    } else if (this.state === 'rest') {                            // mouth open: punch it now!
      if (time >= this.stateUntil) {
        if (engaged && dist < 60) { this.state = 'reveal'; this.stateUntil = time + 560; this.biting = true; this.bitten = false; }
        else this.state = 'idle';
      }
    }
    this.setFlipX(this.facing < 0);
  }

  updateBlight(time, engaged, dx) {
    const s = this.scene, p = s.player, b = this.body, d = this.def;
    const dist = Math.abs(dx), dy = Math.abs(p.body.bottom - b.bottom);
    if (this.state === 'idle') {
      if (!b.blocked.down) { /* falling */ }
      else if (engaged && this.sees) {
        this.facing = dx >= 0 ? 1 : -1;
        const ahead = this.x + this.facing * 8;
        const floor = s.groundLayer.getTileAtWorldXY(ahead, b.bottom + 4)?.collides || s.platLayer.getTileAtWorldXY(ahead, b.bottom + 4);
        const wall = s.groundLayer.getTileAtWorldXY(ahead, b.bottom - 6)?.collides;
        if (dist < 32 && dy < 20 && time >= this.nextAttack) {
          b.setVelocity(this.facing * 125, -115);
          this.state = 'lunge'; this.stateUntil = time + 650; this.biting = true; this.bitten = false;
          this.anims.stop(); this.setFrame(2); Sound.sfx.chitter(s.panOf(this.x));
        } else if (floor && !wall && dist > 12) { b.setVelocityX(this.facing * d.speed * (0.85 + (this.seed % 1) * 0.3)); this.anims.play(d.anim, true); }
        else { b.setVelocityX(0); this.anims.stop(); this.setFrame(0); }
      } else if (engaged) {                                        // lost in the fog: wander about
        b.setVelocityX(Math.sin(time / 500 + this.seed) * 25); this.anims.play(d.anim, true);
        this.facing = b.velocity.x >= 0 ? 1 : -1;
      } else b.setVelocityX(0);
    } else if (this.state === 'lunge') {
      this.tryBite(d.reach || 16, d.bite || 1);
      if (time >= this.stateUntil || (b.blocked.down && time > this.stateUntil - 450)) {
        this.state = 'idle'; this.biting = false; this.nextAttack = time + 900; this.play(d.anim, true);
      }
    }
    this.setFlipX(this.facing < 0);
  }

  // kind: 'fire' | 'melee'. Returns 'blocked' | 'hit' | 'dead' | 'none'
  damage(n, srcX, kind) {
    if (!this.alive) return 'none';
    const s = this.scene, time = s.time.now;
    if (this.def.shield && (kind === 'fire' || kind === 'ball') && (srcX - this.x) * this.facing > 0 && this.stunUntil < time) return 'blocked';
    if (this.disguised) { this.disguised = false; this.state = 'rest'; this.stateUntil = time + 500; }
    this.hp -= n;
    this.setTintFill(0xffffff); s.time.delayedCall(70, () => this.active && this.clearTint());
    const away = this.x >= srcX ? 1 : -1;
    if (kind === 'melee') {
      this.stunUntil = time + 420; this.wasStunned = true;
      this.body.setVelocityX(away * 80); if (this.def.fly) this.body.setVelocityY(-40);
      if (this.state !== 'idle') { this.state = 'idle'; }
      this.nextAttack = Math.max(this.nextAttack, time + 900);
    } else {
      this.stunUntil = time + 160; this.wasStunned = true;
      this.body.setVelocityX(away * 30);
      if (this.state === 'windup') this.state = 'idle';
    }
    if (this.hp <= 0) { this.die(); return 'dead'; }
    return 'hit';
  }

  die(silent) {
    if (!this.alive) return;
    this.alive = false;
    const s = this.scene;
    if (this.ears) { const e = this.ears; s.tweens.add({ targets: e, y: e.y - 26, angle: 260, alpha: 0, duration: 620, ease: 'Quad.out', onComplete: () => e.destroy() }); }
    this.bar.destroy(); this.q.destroy(); this.shadow.destroy(); this.eyes.forEach(e => e.destroy()); if (this.bulbs) { this.bulbs.forEach(b => b.destroy()); this.scene.lights.removeLight(this.glare); }
    this.body.enable = false;
    if (!silent) { Sound.sfx.enemyDie(s.panOf(this.x)); s.poof(this.x, this.y); if (this.kind === 'mimic') s.mimicLoot(this); }
    s.tweens.add({ targets: this, alpha: 0, angle: (Math.random() < 0.5 ? -1 : 1) * 90, y: this.y - 6, duration: 380, onComplete: () => this.destroy() });
  }

  // runs after physics: in the dark only the eyes are left, slowly shifting and now and then blinking out
  glint(time) {
    if (this.ears && this.alive) { const d = this.flipX ? -1 : 1, t2 = time / 260 + this.seed; this.ears.setPosition(this.x + this.earAt[0] * d, this.y + (this.def.fly ? 0 : this.def.feet) + this.earAt[1] + (this.frame.name >= 4 ? Math.sin(t2 * 2) * 0.3 : 0)).setFlipX(d < 0).setRotation(Math.sin(t2) * 0.08 - this.body.velocity.x * 0.002).setTint(this.tintTopLeft).setAlpha(this.alpha); this.ears.tintFill = this.tintFill; }
    if (!this.alive || !this.eyes.length) return;
    if (this.kind === 'mimic') return this.glintMimic(time);
    const lit = this.scene.dark.level(this.x, this.body.center.y), t = time / 1000 + this.seed * 7, shut = time < this.stunUntil || (t % (3.1 + this.seed * 0.3)) < 0.13;
    const a = shut ? 0 : Phaser.Math.Clamp(1.05 - lit * 1.9, 0, 1) * (0.62 + Math.sin(t * 2.3) * 0.16 + (this.state === 'windup' ? 0.3 : 0));
    const dir = this.flipX ? -1 : 1, base = this.def.fly ? 0 : this.def.feet;
    this.eyes.forEach((e, i) => { const [ex, ey] = EYES[this.kind][i + 1]; e.setPosition(this.x + ex * dir, this.y + base + ey).setAlpha(a); });
  }

  // a wreath with a faint, sickly pair of eyes. Once it turns on you, every bulb on it blazes
  glintMimic(time) {
    const dir = this.flipX ? -1 : 1, blink = this.frame.name === 1 || time < this.stunUntil, a = blink ? 0 : this.disguised ? 0.34 + Math.sin(time / 420 + this.seed) * 0.12 : 1;
    this.eyes.forEach((e, i) => e.setPosition(this.x + EYES.mimic[i + 1][0] * dir, this.y - 4).setAlpha(a).setScale(this.disguised ? 1 : 1.5).setTint(this.disguised ? 0xa8ff5a : 0xff5a2a));
    if (this.bulbs) { this.bulbs.forEach((b, i) => { const on = (Math.floor(time / 85) + i) % 3; b.setPosition(this.x + b.bx, this.y + b.by).setAlpha(this.disguised ? 0 : on ? 0.95 : 0.25); }); this.glare.setPosition(this.x, this.y); this.glare.intensity = this.disguised ? 0 : 1.1 + (Math.floor(time / 85) % 2) * 0.5; }
  }
  lightUp() {
    if (this.bulbs) return; const s = this.scene; if (s.spring) { this.bulbs = []; this.glare = s.lights.addLight(this.x, this.y, 60, 0xff7a50, 0); return; }
    this.bulbs = [[-0.5, -6.4, 0xff4a40], [4.4, -4.6, 0xffd040], [6.4, 0.6, 0x40ffb0], [4.6, 4.4, 0xff4a40], [-4.4, 4.6, 0x50a8ff], [-6.4, 0.6, 0xffd040], [-5.6, -4.4, 0x40ffb0]].map(([bx, by, c]) => { const b = s.add.image(this.x + bx, this.y + by, 'glow').setScale(0.2).setTint(c).setBlendMode('ADD').setDepth(44); b.bx = bx; b.by = by; return b; });
    this.glare = s.lights.addLight(this.x, this.y, 135, 0xff7a50, 1.4);
  }

  drawBar() {
    const g = this.bar; g.clear();
    if (this.disguised) return;
    if (this.hp >= this.maxHp) return;                       // clean until they've been hurt
    const w = 16, x = this.x - w / 2, y = this.body.top - 8 - (this.def.w > 11 ? 3 : 0), k = Phaser.Math.Clamp(this.hp / this.maxHp, 0, 1);
    this.shown = Phaser.Math.Linear(this.shown ?? 1, k, 0.12);
    g.fillStyle(0x070914, 0.85).fillRoundedRect(x - 0.8, y - 0.8, w + 1.6, 3.6, 1.8);
    if (this.shown > 0.02) g.fillStyle(0xffe9c8, 0.9).fillRect(x, y, w * this.shown, 2);
    if (k > 0) { g.fillStyle(0xe0323e, 1).fillRect(x, y, w * k, 2); g.fillStyle(0xff8a80, 1).fillRect(x, y, w * k, 0.7); }
  }
}
