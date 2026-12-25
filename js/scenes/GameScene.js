class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.checkpoint = data.checkpoint || null;
  }

  create() {
    const L = LEVELS[this.levelIndex];
    this.finishing = false;
    this.fogs = []; this.torchLights = []; this.torches = []; this.items = []; this.signs = []; this.wreaths = [];
    this.meleeCd = 0; this.fireCd = 0; this.fogCharge = 1; this.slime = null; this.candle = null; this.tree = null;

    // ---------- map ----------
    const map = this.make.tilemap({ key: L.key });
    this.map = map;
    const ts = map.addTilesetImage('dungeon', 'tiles');
    this.bgLayer = map.createLayer('background', ts, 0, 0).setDepth(0);
    this.decorLayer = map.createLayer('decor', ts, 0, 0).setDepth(1);
    this.platLayer = map.createLayer('platforms', ts, 0, 0).setDepth(3);
    this.groundLayer = map.createLayer('ground', ts, 0, 0).setDepth(4);
    this.mapW = map.widthInPixels; this.mapH = map.heightInPixels;
    this.title = (map.properties || []).find(p => p.name === 'title')?.value || L.key;

    this.groundLayer.setCollisionByExclusion([-1]);
    this.platLayer.forEachTile(t => { if (t.index > 0) t.setCollision(false, false, true, false); });

    // lighting: background walls are only revealed by light; platforms & characters stay readable
    this.useLights = this.game.renderer.type === Phaser.WEBGL;
    if (this.useLights) {
      this.lights.enable().setAmbientColor(0x353d5a);
      this.bgLayer.setPipeline('Light2D');
      this.decorLayer.setPipeline('Light2D');
    }

    // ---------- physics ----------
    this.physics.world.setBounds(0, -200, this.mapW, this.mapH + 400);
    this.physics.world.setBoundsCollision(true, true, false, false);
    // Must be a real physics group: Arcade skips colliders for plain groups. Enemy adds
    // itself to this group *before* configuring its body (adding resets body defaults).
    this.enemyGroup = this.physics.add.group();
    this.enemyShots = this.physics.add.group({ allowGravity: false });
    this.fireballs = this.physics.add.group({ allowGravity: false });

    // ---------- effects ----------
    this.dustEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 10, max: 40 }, angle: { min: 200, max: 340 }, lifespan: 350, scale: { start: 1, end: 0 }, tint: [0x4a6fb0, 0x8ea4cc, 0xc8d4ec], gravityY: -10 }).setDepth(22);
    this.bootEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 15, max: 55 }, angle: { min: 200, max: 340 }, gravityY: 160, lifespan: 380, scale: { start: 0.8, end: 0 }, tint: [PAL.gold2, 0xfff3c0, PAL.tealL], blendMode: 'ADD' }).setDepth(21);
    this.sparkEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 40, max: 130 }, lifespan: 300, scale: { start: 1, end: 0 }, tint: [PAL.gold2, 0xe07a20, 0xfff3c0], blendMode: 'ADD' }).setDepth(41);
    this.poofEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 20, max: 80 }, lifespan: 480, scale: { start: 1.6, end: 0 }, tint: [0x8ea4cc, 0x2f4a80, 0xe8e0c8] }).setDepth(41);
    this.tealEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 20, max: 70 }, lifespan: 420, scale: { start: 1.2, end: 0 }, tint: [PAL.teal, PAL.tealL], blendMode: 'ADD' }).setDepth(41);
    this.slimeEm = this.add.particles(0, 0, 'px', { emitting: false, speedX: { min: -15, max: 15 }, speedY: { min: 0, max: 40 }, gravityY: 260, lifespan: 700, scale: { start: 1.5, end: 0.5 }, tint: [PAL.teal, 0x1f6a62] }).setDepth(36);

    // ---------- objects ----------
    const collected = this.registry.get('collected') || {};
    const objs = map.getObjectLayer('objects')?.objects || [];
    const prop = (o, n) => (o.properties || []).find(p => p.name === n)?.value;
    let spawn = null;
    for (const o of objs) {
      const type = o.type || o.class || o.name;
      const cx = o.x + 8, bottom = o.y + 16;
      const skip = this.checkpoint && cx < this.checkpoint.x - 64;
      switch (type) {
        case 'player': spawn = { x: cx, y: bottom - 10 }; break;
        case 'goblin': case 'hobgoblin': case 'kobold': case 'skeleton':
          if (!skip) new Enemy(this, cx, bottom - 12, type); break;
        case 'mimic': if (!skip) { const m = new Enemy(this, cx, bottom - 8, 'mimic'); m.oid = o.id; } break;
        case 'blight': if (!skip) new Enemy(this, cx, bottom - 8, 'blight'); break;
        case 'bat': case 'mephit': if (!skip) new Enemy(this, cx, o.y + 8, type); break;
        case 'torch': this.addTorch(cx, o.y + 8); break;
        case 'cane': case 'cookie': {
          // treats hide in the dark until a nearby torch is lit
          const id = `${L.key}:${o.id}`; if (type === 'cane' && collected[id]) break;
          this.addItem(type, cx, o.y + 9, id, true); break;
        }
        case 'sign': { const s = this.add.image(cx, bottom, 'sign').setOrigin(0.5, 1).setDepth(5); s.text = prop(o, 'text') || ''; this.signs.push(s); break; }
        case 'wreath': {
          const w = this.add.sprite(cx, o.y + 8, 'wreath', 0).setDepth(5);
          if (this.checkpoint && Math.abs(this.checkpoint.x - cx) < 4) { w.setFrame(1); w.lit = true; }
          this.wreaths.push(w); break;
        }
        case 'candle': {
          this.candle = this.add.sprite(cx, bottom, 'candle', 0).setOrigin(0.5, 1).setDepth(6);
          this.add.image(cx, bottom - 12, 'glow').setScale(0.9).setTint(PAL.gold1).setAlpha(0.12).setBlendMode('ADD').setDepth(2);
          break;
        }
        case 'tree': {
          this.tree = this.add.sprite(o.x, o.y, 'tree', 0).setOrigin(0, 0).setDepth(6);
          this.add.image(o.x + 24, o.y + 40, 'glow').setScale(2.2).setTint(PAL.gold1).setAlpha(0.1).setBlendMode('ADD').setDepth(2);
          break;
        }
        case 'slime': this.slimeObj = { x: o.x, speed: prop(o, 'speed') || 26 }; break;
      }
    }
    if (this.checkpoint) spawn = { x: this.checkpoint.x, y: this.checkpoint.y };
    if (!spawn) spawn = { x: 40, y: 40 };

    this.player = new Player(this, spawn.x, spawn.y);
    this.player.setCollideWorldBounds(true);
    if (this.useLights) this.playerLight = this.lights.addLight(spawn.x, spawn.y, 95, 0x7f9ad6, 0.8);
    for (const t of this.torches) if (Math.abs(t.x - spawn.x) < 110) this.lightTorch(t, true);
    if (this.slimeObj) this.setupSlime();

    // ---------- colliders ----------
    const notDropping = (pl) => this.time.now >= pl.dropUntil;
    this.physics.add.collider(this.player, this.groundLayer);
    this.physics.add.collider(this.player, this.platLayer, null, notDropping);
    this.physics.add.collider(this.enemyGroup, this.groundLayer);
    this.physics.add.collider(this.enemyGroup, this.platLayer);
    this.physics.add.collider(this.enemyShots, this.groundLayer, (shot) => this.breakShot(shot));
    this.physics.add.collider(this.fireballs, this.groundLayer, (fb) => this.fizzle(fb));
    this.physics.add.overlap(this.fireballs, this.enemyShots, (fb, shot) => this.blockShot(fb, shot));
    this.physics.add.overlap(this.fireballs, this.enemyGroup, (fb, en) => this.fireHit(fb, en));
    this.physics.add.overlap(this.player, this.enemyShots, (pl, shot) => { if (this.hurtPlayer(shot.x)) this.breakShot(shot); });

    // ---------- camera ----------
    const cam = this.cameras.main;
    cam.setBackgroundColor(PAL.abyss0);
    cam.setBounds(0, 0, this.mapW, this.mapH);
    cam.setZoom(2);
    cam.startFollow(this.player, true, 0.1, 0.1);
    cam.setRoundPixels(true);
    cam.fadeIn(450, 5, 7, 13);

    // ---------- input ----------
    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', (p) => { if (p.rightButtonDown()) this.tryFog(p); });
    if (DEBUG) this.input.keyboard.on('keydown-N', () => this.nextLevel());

    // ---------- HUD / state ----------
    this.registry.set('hp', this.player.hp);
    this.registry.set('maxHp', TUNE.maxHp);
    this.registry.set('fog', 1);
    this.registry.set('sign', '');
    this.registry.set('levelTitle', this.title);
    if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
    this.scene.bringToTop('Hud');
    Sound.play(L.music);
  }

  // =====================================================================
  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const p = this.player;
    p.update(time, delta);

    // firebolt (hold left mouse)
    const ptr = this.input.activePointer;
    if (ptr.leftButtonDown() && !p.dead && !p.frozen && time >= this.fireCd) this.castFire(ptr);

    this.tryMelee(time);

    for (const e of this.enemyGroup.getChildren().slice()) e.update(time, delta);

    // enemy projectiles
    for (const s of this.enemyShots.getChildren().slice()) {
      const age = time - s.born;
      if (age > s.life || s.y > this.mapH + 40 || s.x < -40 || s.x > this.mapW + 40) { this.killShot(s); continue; }
      if (s.kind === 'orb' && s.homing && age < 1600 && !p.dead) {
        const want = Math.atan2(p.body.center.y - s.y, p.x - s.x), cur = Math.atan2(s.body.velocity.y, s.body.velocity.x);
        const turn = Phaser.Math.Clamp(Phaser.Math.Angle.Wrap(want - cur), -1.5 * dt, 1.5 * dt);
        const sp = s.body.velocity.length(); s.body.setVelocity(Math.cos(cur + turn) * sp, Math.sin(cur + turn) * sp);
      }
      if (s.kind === 'bone') s.angle += 720 * dt;
      if (s.kind === 'spear' || s.kind === 'shard') s.rotation = Math.atan2(s.body.velocity.y, s.body.velocity.x);
      if (s.glow) s.glow.setPosition(s.x, s.y);
      if (!s.whooshed && Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y) < 40) { s.whooshed = true; Sound.sfx.nearWhoosh(this.panOf(s.x)); }
    }
    // fireballs
    for (const f of this.fireballs.getChildren().slice()) {
      if (time - f.born > TUNE.fireLife) { this.fizzle(f); continue; }
      if (f.glow) f.glow.setPosition(f.x, f.y);
      for (const t of this.torches) if (!t.lit && Math.abs(f.x - t.x) < 9 && Math.abs(f.y - (t.y - 2)) < 10) this.lightTorch(t);
    }

    this.updateFog(time, dt);
    this.updateInteractables(time);
    if (this.slime) this.updateSlime(time, dt);

    // pits
    if (!p.dead && p.y > this.mapH + 24) this.fellInPit();

    // lights
    if (this.useLights) {
      this.playerLight.setPosition(p.x, p.y - 4);
      for (const t of this.torchLights) t.light.intensity = t.base + Math.sin(time / 90 + t.seed) * 0.12 + Math.sin(time / 37 + t.seed * 3) * 0.08;
    }
    // look ahead a little in the direction Wick faces
    const cam = this.cameras.main;
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, -p.facing * 28, 0.04);
  }

  // =====================================================================
  // Combat
  castFire(ptr) {
    const p = this.player;
    const w = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
    const ox = p.x + (w.x >= p.x ? 6 : -6), oy = p.body.center.y - 2;
    const a = Math.atan2(w.y - oy, w.x - ox);
    const f = this.fireballs.create(ox, oy, 'fire', 0).setDepth(26);
    f.play('fire'); f.rotation = a; f.born = this.time.now;
    f.body.setSize(6, 6); f.body.setVelocity(Math.cos(a) * TUNE.fireSpeed, Math.sin(a) * TUNE.fireSpeed);
    f.glow = this.add.image(ox, oy, 'glow').setScale(0.45).setTint(0xffa040).setAlpha(0.55).setBlendMode('ADD').setDepth(25);
    this.fireCd = this.time.now + TUNE.fireCooldown;
    if (!p.ducking) p.action(12, 150, w.x); else p.facing = w.x >= p.x ? 1 : -1;
    Sound.sfx.fire();
  }

  fizzle(f) { if (!f.active) return; this.sparkEm.explode(5, f.x, f.y); if (f.glow) f.glow.destroy(); f.destroy(); }

  blockShot(f, shot) {
    if (!f.active || !shot.active) return;
    this.sparkEm.explode(12, shot.x, shot.y);
    this.floatText(shot.x, shot.y - 4, shot.kind === 'orb' ? 'POP!' : 'FWASH!', '#ffd86b', 6);
    Sound.sfx.block(this.panOf(shot.x));
    this.killShot(shot); if (f.glow) f.glow.destroy(); f.destroy();
  }

  fireHit(f, en) {
    if (!f.active || !en.alive) return;
    const res = en.damage(1, f.x, 'fire');
    if (res === 'blocked') {
      Sound.sfx.clank(this.panOf(en.x));
      this.floatText(en.x + en.facing * 8, en.y - 6, 'CLANK!', '#8ea4cc', 6);
      this.sparkEm.explode(6, f.x, f.y);
    } else {
      Sound.sfx.enemyHit(this.panOf(en.x));
      this.sparkEm.explode(8, f.x, f.y);
    }
    if (f.glow) f.glow.destroy(); f.destroy();
  }

  tryMelee(time) {
    const p = this.player;
    if (p.dead || p.frozen || time < this.meleeCd) return;
    let best = null, bd = 1e9;
    for (const e of this.enemyGroup.getChildren()) {
      if (!e.alive) continue;
      if (e.biting && !e.bitten) continue;   // biters (bats, blights, mimics) land their bite first
      const dx = Math.abs(e.x - p.x);
      if (dx > TUNE.meleeRange + e.body.width / 2) continue;
      if (e.body.bottom < p.body.top - 6 || e.body.top > p.body.bottom + 4) continue;
      if (dx < bd) { bd = dx; best = e; }
    }
    if (!best) return;
    this.meleeCd = time + TUNE.meleeCooldown;
    p.combo = (p.combo + 1) % 3;
    p.action(p.ducking ? 8 : [9, 10, 11][p.combo], 170, best.x);
    best.damage(TUNE.meleeDamage, p.x, 'melee');
    const mx = (p.x + best.x) / 2, my = Math.min(p.body.center.y, best.body.center.y) - 4;
    this.pow(mx, my);
    this.sparkEm.explode(6, mx, my + 4);
    Sound.sfx.pow(this.panOf(mx));
    this.cameras.main.shake(70, 0.004);
  }

  // amount is in half hearts: 2 = a full heart, 1 = a chip (bat nip)
  hurtPlayer(srcX, noKnock, amount = 2) {
    const p = this.player, time = this.time.now;
    if (p.dead || p.frozen || this.finishing || time < p.invulnUntil) return false;
    const chip = amount < 2;
    p.hp -= amount; this.registry.set('hp', p.hp);
    p.invulnUntil = time + (chip ? 600 : TUNE.invulnMs); p.hurtUntil = time + (chip ? 120 : 260);
    if (!noKnock) p.body.setVelocity((p.x >= srcX ? 1 : -1) * 150, -170);
    Sound.sfx.hurt();
    this.cameras.main.shake(chip ? 70 : 140, chip ? 0.004 : 0.008);
    if (!chip) this.cameras.main.flash(80, 120, 20, 30);
    this.floatText(p.x, p.body.top - 4, chip ? 'NIP!' : 'OOF!', '#c23434', chip ? 6 : 7);
    if (p.hp <= 0) this.playerDie();
    return true;
  }

  playerDie() {
    const p = this.player;
    if (p.dead) return;
    p.dead = true; p.anims.stop(); p.setFrame(13);
    p.body.setVelocity(0, -200); p.body.setAllowGravity(true); p.body.checkCollision.none = true;
    this.registry.set('deaths', (this.registry.get('deaths') || 0) + 1);
    this.time.delayedCall(1100, () => {
      this.cameras.main.fadeOut(500, 5, 7, 13);
      this.cameras.main.once('camerafadeoutcomplete', () => this.scene.restart({ level: this.levelIndex, checkpoint: this.checkpoint }));
    });
  }

  fellInPit() {
    const p = this.player;
    p.body.setVelocity(0, 0);
    let safe = p.lastSafe;
    if (this.slime && safe.x < this.slime.x + 48) safe = this.findSafe(this.slime.x + 64) || safe;
    p.setPosition(safe.x, safe.y);
    const was = p.invulnUntil; p.invulnUntil = 0;
    this.hurtPlayer(p.x, true);
    if (!p.dead) p.invulnUntil = Math.max(was, this.time.now + TUNE.invulnMs);
  }

  findSafe(minX) {
    const startCol = Math.max(1, Math.floor(minX / 16));
    for (let c = startCol; c < this.map.width - 1; c++) {
      for (let r = 1; r < this.map.height; r++) {
        const t = this.groundLayer.getTileAt(c, r);
        if (t && t.collides) { if (r > 1 && !this.groundLayer.getTileAt(c, r - 1)) return { x: c * 16 + 8, y: r * 16 - 10 }; break; }
      }
    }
    return null;
  }

  // =====================================================================
  // Enemy projectiles
  spawnShot(kind, x, y, vx, vy, opts = {}) {
    const tex = { spear: 'spear', orb: 'orb', bone: 'bone', shard: 'shard' }[kind];
    const s = this.enemyShots.create(x, y, tex, 0).setDepth(24);
    s.kind = kind; s.born = this.time.now; s.life = kind === 'orb' ? 6500 : 5000;
    s.body.setVelocity(vx, vy);
    if (kind === 'spear' || kind === 'shard') { s.body.setSize(kind === 'spear' ? 10 : 6, 3); s.rotation = Math.atan2(vy, vx); }
    if (kind === 'orb') {
      s.play('orb'); s.body.setCircle(3, 2, 2); s.homing = !!opts.homing;
      s.glow = this.add.image(x, y, 'glow').setScale(0.4).setTint(PAL.teal).setAlpha(0.6).setBlendMode('ADD').setDepth(23);
    }
    if (kind === 'bone') { s.body.setAllowGravity(true); s.body.setGravityY(320 - TUNE.gravity); s.body.setSize(6, 4); }
    return s;
  }

  breakShot(s) {
    if (!s.active) return;
    if (s.kind === 'orb') this.tealEm.explode(8, s.x, s.y); else this.poofEm.explode(4, s.x, s.y);
    this.killShot(s);
  }
  killShot(s) { if (s.glow) s.glow.destroy(); s.destroy(); }

  // =====================================================================
  // Fog
  canSee(enemy) {
    const p = this.player;
    for (const f of this.fogs) {
      if (f.fading) continue;
      if (Phaser.Math.Distance.Between(f.x, f.y, p.x, p.y) < f.r) return false;
      if (Phaser.Math.Distance.Between(f.x, f.y, enemy.x, enemy.y) < f.r * 0.85) return false;
      if (segCircle(enemy.x, enemy.y - 6, p.x, p.y, f.x, f.y, f.r)) return false;
    }
    return true;
  }

  tryFog(ptr) {
    const p = this.player;
    if (p.dead || p.frozen || this.fogCharge < 1) { if (this.fogCharge < 1) Sound.sfx.tick(); return; }
    const w = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
    this.fogCharge = 0; this.registry.set('fog', 0);
    if (!p.ducking) p.action(12, 260, w.x);
    Sound.sfx.fog();
    const f = { x: w.x, y: w.y, r: TUNE.fogRadius, until: this.time.now + TUNE.fogDuration, puffs: [], fading: false };
    for (let i = 0; i < 11; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * f.r * 0.55;
      const pf = this.add.image(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 'puff').setDepth(30).setTint(i % 3 ? PAL.fog : 0x5a6e9a).setAlpha(0).setScale(0.2);
      this.tweens.add({ targets: pf, alpha: 0.5 + Math.random() * 0.2, scale: 1.1 + Math.random() * 0.7, duration: 350 + i * 25, ease: 'Quad.out' });
      this.tweens.add({ targets: pf, x: pf.x + Phaser.Math.Between(-6, 6), y: pf.y + Phaser.Math.Between(-4, 4), angle: Phaser.Math.Between(-40, 40), duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      f.puffs.push(pf);
    }
    // swirl streak from Wick's hand to the cloud
    const streak = this.add.particles(0, 0, 'px', { emitting: false, lifespan: 300, scale: { start: 1, end: 0 }, tint: [PAL.fog, 0xc8d4ec], speed: 10 }).setDepth(31);
    for (let i = 0; i <= 10; i++) streak.explode(1, Phaser.Math.Linear(p.x, f.x, i / 10), Phaser.Math.Linear(p.y - 4, f.y, i / 10));
    this.time.delayedCall(600, () => streak.destroy());
    this.fogs.push(f);
  }

  updateFog(time, dt) {
    if (this.fogCharge < 1) {
      this.fogCharge = Math.min(1, this.fogCharge + dt / TUNE.fogRefill);
      this.registry.set('fog', this.fogCharge);
      if (this.fogCharge >= 1) Sound.sfx.fogReady();
    }
    for (const f of this.fogs) {
      if (!f.fading && time > f.until) {
        f.fading = true;
        f.puffs.forEach(pf => this.tweens.add({ targets: pf, alpha: 0, scale: pf.scale * 1.3, duration: 700, onComplete: () => pf.destroy() }));
      }
    }
    this.fogs = this.fogs.filter(f => !(f.fading && time > f.until + 800));
  }

  // =====================================================================
  // Pickups, signs, checkpoints, goal
  updateInteractables(time) {
    const p = this.player; if (p.dead) return;
    const near = (o, rx, ry) => Math.abs(o.x - p.x) < rx && Math.abs(o.y - p.y) < ry;

    for (const it of this.items) {
      if (!it.active || it.hidden || !near(it, 11, 14)) continue;
      if (it.kind === 'cane') {
        const col = this.registry.get('collected') || {}; col[it.id] = true; this.registry.set('collected', col);
        this.registry.set('canes', (this.registry.get('canes') || 0) + 1);
        Sound.sfx.cane(); this.sparkEm.explode(6, it.x, it.y); this.floatText(it.x, it.y - 6, '+1', '#e8e0c8', 6);
        it.destroy();
      } else if (it.kind === 'cookie' && p.hp < TUNE.maxHp * 2) {
        p.hp = Math.min(TUNE.maxHp * 2, p.hp + 2); this.registry.set('hp', p.hp);
        Sound.sfx.cookie(); this.floatText(it.x, it.y - 6, 'NOM!', '#ffd86b', 6);
        it.destroy();
      }
    }
    this.items = this.items.filter(i => i.active);

    const sign = this.signs.find(s => near(s, 22, 28));
    const txt = sign ? sign.text : '';
    if (this.registry.get('sign') !== txt) this.registry.set('sign', txt);

    for (const w of this.wreaths) {
      if (!w.lit && near(w, 14, 30)) {
        w.lit = true; w.setFrame(1);
        this.checkpoint = { x: w.x, y: p.y };
        Sound.sfx.checkpoint(); this.sparkEm.explode(14, w.x, w.y);
        this.floatText(w.x, w.y - 12, 'CHECKPOINT', '#a8fff0', 6);
        if (p.hp < TUNE.maxHp * 2) { p.hp = TUNE.maxHp * 2; this.registry.set('hp', p.hp); }
        if (this.useLights) this.lights.addLight(w.x, w.y, 70, 0xffd86b, 0.7);
      }
    }

    // generous goal trigger: touching, brushing past, or hopping over the candle all count
    if (this.candle && !this.finishing) {
      const c = this.candle, b = p.body;
      const overlapX = b.right > c.x - 10 && b.left < c.x + 10;
      const crossed = this.lastPX !== undefined && (this.lastPX - c.x) * (p.x - c.x) <= 0;
      const inHeight = b.bottom > c.y - 64 && b.top < c.y + 4;
      if (inHeight && (overlapX || crossed)) this.lightCandle();
    }
    this.lastPX = p.x;
    if (this.tree && !this.finishing) {
      const t = this.tree;
      if (p.x > t.x + 6 && p.x < t.x + 42 && p.y > t.y && p.y < t.y + 80) this.placeStar();
    }
  }

  lightCandle() {
    this.finishing = true;
    const p = this.player, c = this.candle;
    p.frozen = true; p.body.setVelocity(0, p.body.velocity.y);
    p.action(15, 99999, c.x);
    c.play('candle-lit');
    const g = this.add.image(c.x, c.y - 18, 'glow').setTint(PAL.gold2).setBlendMode('ADD').setDepth(7).setAlpha(0).setScale(0.3);
    this.tweens.add({ targets: g, alpha: 0.75, scale: 2.4, duration: 900, ease: 'Quad.out' });
    if (this.useLights) { const l = this.lights.addLight(c.x, c.y - 18, 10, 0xffd86b, 2.2); this.tweens.add({ targets: l, radius: 220, duration: 1200 }); }
    this.sparkEm.explode(24, c.x, c.y - 20);
    Sound.sfx.candle();
    this.floatText(c.x, c.y - 34, 'THE CANDLE IS LIT!', '#ffd86b', 8, 2200);
    const cheers = [
      "You did great! The cellar's no match for a wee monk!",          // I. The Cellar Stair
      'Shields? Pfft! Ye went right round them. Moo-velous!',          // II. The Hall of Shields
      'Ye outran the ooze! My hooves were shakin\'!',                 // III. The Hungering Ooze
      'Brr! Ye melted that whole vault. Udderly brilliant!',          // IV. The Frozen Vault
      "Twigs and blights, and ye didnae get a splinter! Bonnie!",      // V. The Blighted Grove
    ];
    const cheer = cheers[this.levelIndex] || 'You did great!';
    this.time.delayedCall(300, () => this.registry.set('cheer', { text: cheer, t: Date.now() }));
    if (this.slime) this.slime.retreat = true;
    this.enemyShots.getChildren().slice().forEach(s => this.breakShot(s));
    this.time.delayedCall(3200, () => this.nextLevel());
  }

  nextLevel() {
    this.finishing = true;
    this.cameras.main.fadeOut(600, 5, 7, 13);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.levelIndex + 1 < LEVELS.length) this.scene.restart({ level: this.levelIndex + 1 });
      else this.finishGame();
    });
  }

  placeStar() {
    this.finishing = true;
    const p = this.player, T = this.tree;
    const topX = T.x + 24, topY = T.y + 2;
    p.frozen = true; p.body.setAllowGravity(false); p.body.setVelocity(0, 0); p.body.checkCollision.none = true;
    this.enemyShots.getChildren().slice().forEach(s => this.breakShot(s));
    this.enemyGroup.getChildren().slice().forEach(e => e.die());
    p.tuckUntil = this.time.now + 900; Sound.sfx.dbl();
    this.tweens.add({
      targets: p, x: topX - 12, y: topY - 4, duration: 800, ease: 'Sine.inOut',
      onComplete: () => {
        p.action(15, 999999, topX);
        const star = this.add.image(topX, topY - 4, 'star').setDepth(19).setScale(0);
        this.tweens.add({ targets: star, scale: 1, angle: 360, duration: 700, ease: 'Back.out' });
        this.add.image(topX, topY - 4, 'glow').setScale(2.5).setTint(PAL.gold2).setAlpha(0.6).setBlendMode('ADD').setDepth(18);
        this.add.image(topX, T.y + 40, 'glow').setScale(4).setTint(PAL.gold1).setAlpha(0.35).setBlendMode('ADD').setDepth(2);
        T.setFrame(1);
        if (this.useLights) { this.lights.addLight(topX, T.y + 30, 260, 0xffd86b, 2); this.lights.setAmbientColor(0x8a90b0); }
        Sound.sfx.star(); Sound.play('jingle');
        this.cameras.main.flash(300, 255, 230, 160);
        const confetti = this.add.particles(topX, topY, 'px', { speed: { min: 40, max: 140 }, angle: { min: 200, max: 340 }, gravityY: 120, lifespan: 2200, scale: { start: 1.5, end: 0.5 }, tint: [PAL.red, PAL.gold2, PAL.teal, PAL.bone], frequency: 40 }).setDepth(42);
        this.time.delayedCall(2500, () => confetti.stop());
        this.time.delayedCall(700, () => this.floatText(topX, topY - 24, 'MERRY CHRISTMAS!', '#ffd86b', 10, 4500));
        this.time.delayedCall(1200, () => this.registry.set('cheer', { text: 'Merry Christmas, Wick! Ye saved the night!', t: Date.now() }));
        this.time.delayedCall(5200, () => this.nextLevel());
      },
    });
  }

  finishGame() {
    this.registry.set('endTime', Date.now());
    this.scene.stop('Hud');
    this.scene.start('End');
  }

  // =====================================================================
  // The Hungering Ooze (level 3): a wall of slime that eats the map
  setupSlime() {
    const o = this.slimeObj;
    this.slime = {
      x: this.checkpoint ? this.checkpoint.x - 360 : o.x - 40, speed: o.speed,
      startAt: this.time.now + 2500, eatenCol: -1, retreat: false, lastGurgle: 0,
      g: this.add.graphics().setDepth(35),
      light: this.useLights ? this.lights.addLight(0, 0, 170, PAL.teal, 1.4) : null,
    };
    this.slime.eatenCol = Math.floor((this.slime.x - 6) / 16);
    for (let c = 0; c <= this.slime.eatenCol; c++) this.eatColumn(c, true);
  }

  updateSlime(time, dt) {
    const S = this.slime, p = this.player;
    if (time > S.startAt && !p.dead) {
      let sp = S.speed * 0.9; const dist = p.x - S.x;           // 10% slower than the map value
      if (dist > 260) sp += (dist - 260) * 0.45;
      if (S.retreat) sp = -70;
      S.x += sp * dt;
      if (!S.retreat && dist > 430) S.x = p.x - 430;
    }
    // The ooze only ever eats terrain well BEHIND Wick, so it can never take a platform he still needs.
    if (!S.retreat) { const safeCol = Math.floor((p.body.left - 56) / 16); const col = Math.min(Math.floor((S.x - 6) / 16), safeCol); while (S.eatenCol < col) { S.eatenCol++; this.eatColumn(S.eatenCol); } }

    // draw the ooze
    const g = S.g, view = this.cameras.main.worldView, t = time / 1000;
    const top = view.y - 20, bot = view.bottom + 20;
    const edge = y => S.x + Math.sin(y * 0.09 + t * 3) * 3 + Math.sin(y * 0.031 - t * 1.7) * 5;
    g.clear();
    if (S.x > view.x - 40) {
      g.fillStyle(0x0b2a28, 1); g.beginPath(); g.moveTo(S.x - 1200, top);
      for (let y = top; y <= bot; y += 4) g.lineTo(edge(y), y);
      g.lineTo(S.x - 1200, bot); g.closePath(); g.fillPath();
      g.fillStyle(0x1f6a62, 1); g.beginPath(); g.moveTo(S.x - 1200, top);
      for (let y = top; y <= bot; y += 4) g.lineTo(edge(y) - 5, y);
      g.lineTo(S.x - 1200, bot); g.closePath(); g.fillPath();
      g.fillStyle(0x0f3a36, 1); g.fillRect(S.x - 1200, top, 1180, bot - top);
      g.lineStyle(2, PAL.teal, 1); g.beginPath(); g.moveTo(edge(top), top);
      for (let y = top; y <= bot; y += 4) g.lineTo(edge(y), y);
      g.strokePath();
      for (let i = 0; i < 12; i++) {
        const by = top + ((i * 53 + t * 25 * (1 + i % 3)) % (bot - top));
        g.fillStyle(PAL.teal, 0.55); g.fillCircle(edge(by) - 6 - ((i * 17) % 34), by, 1 + (i % 3));
      }
      const ey = Phaser.Math.Clamp(p.y - 8, top + 24, bot - 24);
      [-5, 5].forEach(off => {
        const ex = edge(ey + off) - 11;
        g.fillStyle(0xe8e0c8, 1); g.fillCircle(ex, ey + off, 3);
        g.fillStyle(PAL.abyss0, 1); g.fillCircle(ex + 1.5, ey + off, 1.4);
      });
    }
    if (S.light) S.light.setPosition(S.x - 6, Phaser.Math.Clamp(p.y, top, bot));

    // contact: hurt and fling Wick forward
    if (!p.dead && !this.finishing && !S.retreat && p.body.left < S.x + 3) {
      this.hurtPlayer(S.x - 20, true);
      p.body.setVelocity(Math.max(p.body.velocity.x, 230), -260);
      if (p.x < S.x + 10) p.x = S.x + 10;
    }
    // the ooze swallows everything it reaches
    for (const e of this.enemyGroup.getChildren().slice()) if (e.alive && e.x < S.x - 4) { e.die(true); this.slimeEm.explode(6, e.x, e.y); }
    for (const s of this.enemyShots.getChildren().slice()) if (s.x < S.x) this.killShot(s);
    for (const it of this.items) if (it.active && it.x < S.x) it.destroy();
    this.items = this.items.filter(i => i.active);

    if (time - S.lastGurgle > 1600 && S.x > view.x - 120) { S.lastGurgle = time; Sound.sfx.slime(this.panOf(S.x)); }
  }

  eatColumn(c, silent) {
    if (c < 0 || c >= this.map.width) return;
    for (let y = 0; y < this.map.height; y++) {
      const had = this.groundLayer.getTileAt(c, y);
      this.groundLayer.removeTileAt(c, y, true, true);
      this.platLayer.removeTileAt(c, y, true, true);
      this.decorLayer.removeTileAt(c, y, true, false);
      this.bgLayer.removeTileAt(c, y, true, false);
      if (had && !silent && Math.random() < 0.5) this.slimeEm.explode(3, c * 16 + 8, y * 16 + 8);
    }
  }

  // =====================================================================
  // Little helpers
  addItem(kind, x, y, id, hidden) {
    const it = this.add.image(x, y, kind).setDepth(8); it.kind = kind; it.id = id; it.hidden = !!hidden;
    if (hidden) it.setVisible(false);
    this.tweens.add({ targets: it, y: y - 2, duration: 700 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.items.push(it);
    return it;
  }

  revealItem(it, quiet) {
    it.hidden = false; it.setVisible(true);
    if (quiet) return;
    it.setScale(0); this.tweens.add({ targets: it, scale: 1, duration: 350, ease: 'Back.out' });
    this.sparkEm.explode(10, it.x, it.y);
    Sound.sfx.reveal(this.panOf(it.x));
  }

  // Lighting a torch reveals hidden treats nearby. If none are hiding there, the torch
  // often conjures one (a fixed per-torch roll, so respawning can't farm extras).
  torchTreats(t, quiet) {
    const near = this.items.filter(it => it.active && it.hidden && Math.abs(it.x - t.x) < 120 && Math.abs(it.y - t.y) < 100);
    near.forEach((it, i) => this.time.delayedCall(quiet ? 0 : 250 + i * 120, () => it.active && this.revealItem(it, quiet)));
    if (near.length) return;
    const roll = frac(Math.sin(t.index * 12.9898 + this.levelIndex * 78.233) * 43758.5453);
    if (roll > 0.6) return;
    const kind = frac(roll * 97.13) < 0.72 ? 'cane' : 'cookie';
    const id = `${LEVELS[this.levelIndex].key}:torch${t.index}`;
    if (kind === 'cane' && (this.registry.get('collected') || {})[id]) return;
    const floorY = this.floorBelow(t.x, t.y);
    if (floorY == null) return;
    const side = roll < 0.3 ? -1 : 1;
    const it = this.addItem(kind, t.x + side * 18, floorY - 9, id, true);
    if (quiet) { this.revealItem(it, true); return; }
    // pops out of the flame and hops down to the floor
    it.setVisible(true).setPosition(t.x, t.y - 4).setScale(0.3); it.hidden = true;
    this.tweens.killTweensOf(it);
    this.tweens.add({ targets: it, scale: 1, duration: 300 });
    this.tweens.add({ targets: it, x: t.x + side * 18, duration: 600 });
    this.tweens.add({ targets: it, y: floorY - 9, duration: 600, ease: 'Bounce.out', onComplete: () => {
      it.hidden = false; this.sparkEm.explode(6, it.x, it.y); Sound.sfx.reveal(this.panOf(it.x));
      this.tweens.add({ targets: it, y: it.y - 2, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    } });
  }

  floorBelow(x, y) {
    for (let wy = y; wy < this.mapH; wy += 16) {
      if (this.groundLayer.getTileAtWorldXY(x, wy)?.collides || this.platLayer.getTileAtWorldXY(x, wy)) return Math.floor(wy / 16) * 16;
    }
    return null;
  }

  // a defeated mimic coughs up what was really inside the box
  mimicLoot(m) {
    const kind = Math.random() < 0.6 ? 'cookie' : 'cane';
    const id = `${LEVELS[this.levelIndex].key}:mimic${m.oid}`;
    if (kind === 'cane' && (this.registry.get('collected') || {})[id]) return;
    const floorY = this.floorBelow(m.x, m.y) ?? m.body.bottom;
    const it = this.addItem(kind, m.x, m.y, id, true);
    it.setVisible(true); this.tweens.killTweensOf(it);
    this.tweens.add({ targets: it, y: floorY - 9, duration: 550, ease: 'Bounce.out', onComplete: () => {
      it.hidden = false; this.tweens.add({ targets: it, y: it.y - 2, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    } });
  }

  // Torches start dark; a firebolt (or starting next to one) lights them for good.
  addTorch(x, y) {
    const t = { x, y, lit: false, index: this.torches.length };
    t.sprite = this.add.sprite(x, y, 'torch', 3).setDepth(2);
    t.glow = this.add.image(x, y - 4, 'glow').setScale(1.3).setTint(0xffa040).setAlpha(0).setBlendMode('ADD').setDepth(2);
    this.torches.push(t);
    return t;
  }

  lightTorch(t, quiet) {
    if (t.lit) return;
    t.lit = true;
    const light = this.useLights ? this.lights.addLight(t.x, t.y - 4, quiet ? 150 : 90, 0xffb050, quiet ? 1.5 : 0) : null;
    const catchFire = () => {
      t.sprite.play({ key: 'torch', startFrame: Phaser.Math.Between(0, 2) });
      if (light) this.torchLights.push({ light, base: 1.5, seed: Math.random() * 100 });
      this.torchTreats(t, quiet);
    };
    if (quiet) { t.glow.setAlpha(0.22); catchFire(); return; }

    // the flame sputters before it catches... and something in the dark flinches away
    Sound.sfx.ignite(this.panOf(t.x));
    this.sparkEm.explode(6, t.x, t.y - 4);
    this.shadowsFlee(t);
    const steps = [[0, 0.5], [90, 0], [170, 0.8], [270, 0.1], [400, 1.5]];
    steps.forEach(([ms, k], i) => this.time.delayedCall(ms, () => {
      const last = i === steps.length - 1;
      if (last) { catchFire(); this.sparkEm.explode(8, t.x, t.y - 4); this.tweens.add({ targets: t.glow, alpha: 0.22, duration: 300 }); }
      else { t.sprite.anims.stop(); t.sprite.setFrame(k > 0 ? Phaser.Math.Between(0, 2) : 3); t.glow.setAlpha(0.22 * k / 1.5); }
      if (light) {
        light.intensity = k;
        if (last) { light.radius = 90; this.tweens.add({ targets: light, radius: 150, duration: 450, ease: 'Quad.out' }); }
      }
    }));
  }

  // Shadow hands reach for Wick from the dark around a new torch, then recoil as it catches.
  // Sometimes a pair of eyes blinks once and is gone. Meant to be subtle.
  shadowsFlee(t) {
    const p = this.player;
    const n = Phaser.Math.Between(2, 3);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.9 + Phaser.Math.FloatBetween(-0.3, 0.3);
      const r = Phaser.Math.Between(30, 46);
      const hx = t.x + Math.cos(a) * r, hy = t.y - 4 + Math.sin(a) * r * 0.7 + 10;
      const toWick = Math.atan2(p.body.center.y - hy, p.x - hx);
      const h = this.add.image(hx, hy, 'shadowhand').setOrigin(0, 0.5).setRotation(toWick).setAlpha(0).setScale(0.7, 0.9).setDepth(29);
      this.tweens.add({ targets: h, alpha: 0.55, duration: 90, delay: i * 40 });
      this.tweens.add({ targets: h, x: hx + Math.cos(toWick) * 7, y: hy + Math.sin(toWick) * 7, scaleX: 1.1, duration: 320, delay: i * 40, ease: 'Sine.out' });
      const away = Math.atan2(hy - t.y, hx - t.x);
      this.tweens.add({ targets: h, x: hx + Math.cos(away) * 18, y: hy + Math.sin(away) * 18, scaleX: 0.4, alpha: 0, duration: 320, delay: 400 + i * 30, ease: 'Quad.in', onComplete: () => h.destroy() });
    }
    if (Math.random() < 0.6) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const ex = t.x + side * Phaser.Math.Between(44, 70), ey = t.y + Phaser.Math.Between(-16, 18);
      const e = this.add.image(ex, ey, 'eyes').setAlpha(0).setDepth(29);
      this.tweens.add({ targets: e, alpha: 0.6, duration: 80, delay: 60 });
      this.tweens.add({ targets: e, scaleY: 0.1, duration: 70, delay: 220, yoyo: true });
      this.tweens.add({ targets: e, alpha: 0, x: ex + side * 6, duration: 160, delay: 430, onComplete: () => e.destroy() });
    }
    this.time.delayedCall(420, () => Sound.sfx.shadowHiss(this.panOf(t.x)));
  }

  panOf(x) { const v = this.cameras.main.worldView; return Phaser.Math.Clamp((x - v.centerX) / (v.width / 2), -1, 1) * 0.7; }

  dust(x, y, n) { this.dustEm.explode(n, x, y); }

  bootSpark(x, y, n) { this.bootEm.explode(n, x, y - 1); }

  ring(x, y) {
    const r = this.add.image(x, y, 'puff').setTint(0x8ea4cc).setScale(0.15, 0.08).setAlpha(0.8).setDepth(19);
    this.tweens.add({ targets: r, scaleX: 0.7, scaleY: 0.25, alpha: 0, duration: 300, onComplete: () => r.destroy() });
    this.dustEm.explode(5, x, y);
  }

  poof(x, y) { this.poofEm.explode(14, x, y); }

  tell(e) { this.floatText(e.x + e.facing * 2, e.body.top - 9, '!', '#ffd86b', 8, 450); }

  pow(x, y) {
    const words = ['POW!', 'BAM!', 'WHAM!', 'BIFF!', 'THWACK!', 'KAPOW!', 'SOCK!', 'ZOK!'];
    const c = this.add.container(x, y).setDepth(50);
    const b = this.add.image(0, 0, 'burst').setScale(0.55);
    const t = this.add.text(0, 0, Phaser.Utils.Array.GetRandom(words), { fontFamily: FONT, fontSize: '8px', color: '#c23434', stroke: '#1a0f0f', strokeThickness: 3 }).setOrigin(0.5).setResolution(4);
    c.add([b, t]); c.setScale(0.2).setAngle(Phaser.Math.Between(-18, 18));
    this.tweens.add({ targets: c, scale: 1, duration: 110, ease: 'Back.out' });
    this.tweens.add({ targets: c, y: y - 10, alpha: 0, delay: 260, duration: 320, onComplete: () => c.destroy() });
  }

  floatText(x, y, txt, color, size = 8, life = 700) {
    const t = this.add.text(x, y, txt, { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#05070d', strokeThickness: 3, align: 'center' }).setOrigin(0.5).setResolution(4).setDepth(50);
    this.tweens.add({ targets: t, y: y - 12, alpha: 0, delay: life * 0.5, duration: life * 0.5, onComplete: () => t.destroy() });
  }
}

function frac(v) { return v - Math.floor(v); }

// does segment (x1,y1)-(x2,y2) pass through circle (cx,cy,r)?
function segCircle(x1, y1, x2, y2, cx, cy, r) {
  const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1;
  const t = Phaser.Math.Clamp(((cx - x1) * dx + (cy - y1) * dy) / l2, 0, 1);
  const px = x1 + dx * t - cx, py = y1 + dy * t - cy;
  return px * px + py * py < r * r;
}
