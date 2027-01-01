const PARTY_ORDER = ['wick', 'sophie', 'wizard'];          // X goes round; 1, 2, 3 go straight there
class GameScene extends Phaser.Scene {
  constructor() { super('Game'); }

  init(data) {
    this.levelIndex = data.level || 0;
    this.checkpoint = data.checkpoint || null; this.party = !!data.party; this.spring = !this.party && LEVELS[this.levelIndex].chapter === 'easter';
  }

  create() {
    const L = this.party ? PARTY : LEVELS[this.levelIndex];
    this.finishing = false;
    this.fogs = []; this.torchLights = []; this.torches = []; this.items = []; this.signs = []; this.wreaths = [];
    this.meleeCd = 0; this.fireCd = 0; this.fogCharge = 1; this.slime = null; this.candle = null; this.tree = null;
    // the ooze wakes in level 3 and hunts Wick through every level after it
    this.slimeObj = this.levelIndex >= 2 && !this.party && !this.spring ? { x: 0, speed: 26 } : null;

    // ---------- map ----------
    const map = this.make.tilemap({ key: L.key });
    this.map = map;
    const ts = map.addTilesetImage('dungeon', 'tiles');
    // tile layers drive collision and layout only; WorldArt paints what you see
    this.bgLayer = map.createLayer('background', ts, 0, 0).setVisible(false);
    this.decorLayer = map.createLayer('decor', ts, 0, 0).setVisible(false);
    this.platLayer = map.createLayer('platforms', ts, 0, 0).setVisible(false);
    this.groundLayer = map.createLayer('ground', ts, 0, 0).setVisible(false);
    this.mapW = map.widthInPixels; this.mapH = map.heightInPixels;
    this.title = (map.properties || []).find(p => p.name === 'title')?.value || L.key;

    this.groundLayer.setCollisionByExclusion([-1]);
    this.platLayer.forEachTile(t => { if (t.index > 0) t.setCollision(false, false, true, false); });

    // normal-mapped lights on walls and terrain; the ambient level is set per theme below
    this.useLights = true;
    this.lights.enable();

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
    this.poofEm = this.add.particles(0, 0, 'puff', { emitting: false, speed: { min: 20, max: 80 }, lifespan: 480, scale: { start: 0.42, end: 0.08 }, alpha: { start: 0.85, end: 0 }, tint: [0x8ea4cc, 0x6a7fc0, 0xe8e0c8] }).setDepth(41);
    this.tealEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 20, max: 70 }, lifespan: 420, scale: { start: 1.2, end: 0 }, tint: [PAL.teal, PAL.tealL], blendMode: 'ADD' }).setDepth(41);
    this.slimeEm = this.add.particles(0, 0, 'px', { emitting: false, speedX: { min: -15, max: 15 }, speedY: { min: 0, max: 40 }, gravityY: 260, lifespan: 700, scale: { start: 1.5, end: 0.5 }, tint: [PAL.teal, 0x1f6a62] }).setDepth(36);

    this.bloodEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 20, max: 95 }, gravityY: 260, lifespan: { min: 260, max: 520 }, scale: { start: 0.8, end: 0.2 }, tint: [0x8a1420, 0x5a0c16, 0xb02030] }).setDepth(32);
    this.glintEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 0, max: 5 }, lifespan: 260, scale: { start: 0.6, end: 0 }, alpha: { start: 0.5, end: 0 }, tint: 0xd8e0f4, blendMode: 'ADD' }).setDepth(35);
    this.trailEm = this.add.particles(0, 0, 'px', { emitting: false, speed: { min: 4, max: 22 }, lifespan: { min: 160, max: 380 }, scale: { start: 1, end: 0 }, alpha: { start: 0.9, end: 0 }, gravityY: -30, tint: [0xffe08a, 0xff9a3a, 0xff5a20], blendMode: 'ADD' }).setDepth(25);
    this.emberEm = this.add.particles(0, 0, 'px', { emitting: false, speedX: { min: -8, max: 8 }, speedY: { min: -34, max: -14 }, lifespan: { min: 600, max: 1300 }, scale: { start: 0.45, end: 0 }, tint: [0xffd86b, 0xff8a30], blendMode: 'ADD' }).setDepth(7);

    // ---------- objects ----------
    this.traps = new Traps(this); this.simon = null; let simonAt = null;
    const collected = this.registry.get('collected') || {};
    const objs = map.getObjectLayer('objects')?.objects || [];
    const prop = (o, n) => (o.properties || []).find(p => p.name === n)?.value;
    let spawn = null; this.secrets = new Secrets(this); this.kit = this.spring ? new Easter(this) : null;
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
        case 'sign': { const s = this.add.image(cx, bottom, this.spring ? 'signBare' : 'sign').setOrigin(0.5, 1).setDepth(5); s.text = prop(o, 'text') || ''; this.signs.push(s); break; }
        case 'wreath': {
          const w = this.add.sprite(cx, o.y + 8, this.spring ? 'ewreath' : 'wreath', 0).setDepth(5);
          if (this.checkpoint && Math.abs(this.checkpoint.x - cx) < 4) { w.setFrame(1); w.lit = true; }
          this.wreaths.push(w); break;
        }
        case 'candle': {
          this.candle = this.add.sprite(cx, bottom, 'candle', 0).setOrigin(0.5, 1).setDepth(6);
          this.add.image(cx, bottom - 12, 'glow').setScale(1.4).setTint(PAL.gold1).setAlpha(0.12).setBlendMode('ADD').setDepth(2);
          break;
        }
        case 'tree': {
          this.tree = this.add.sprite(o.x, o.y, 'tree', 0).setOrigin(0, 0).setDepth(6);
          this.add.image(o.x + 24, o.y + 40, 'glow').setScale(2.2).setTint(PAL.gold1).setAlpha(0.1).setBlendMode('ADD').setDepth(2);
          break;
        }
        case 'crumble': case 'mover': case 'blade': case 'icicle': case 'thorns': this.traps.add(type, o, prop); break;
        case 'secret': this.secrets.add(o, prop(o, 'treat')); break;
        case 'musicbox': this.secrets.hang(o); break;
        case 'simon': simonAt = o; break;
        case 'eggs': case 'nest': case 'bunny': case 'carrots': case 'roller': case 'marsh': case 'bun': case 'shell': case 'note': case 'boss': if (this.kit) this.kit.add(type, o, prop); break;
        case 'slime': this.slimeObj = { x: o.x, speed: prop(o, 'speed') || 26 }; break;
      }
    }
    if (this.checkpoint) spawn = { x: this.checkpoint.x, y: this.checkpoint.y };
    if (!spawn) spawn = { x: 40, y: 40 };

    this.dark = new Darkness(this);
    for (const t of this.torches) this.dark.hint(t.x, t.y, 22, 0.26);
    for (const w of this.wreaths) this.dark.hint(w.x, w.y, 26, 0.3);
    if (this.candle) this.dark.hint(this.candle.x, this.candle.y - 12, 46, 0.45, 0xffe0b0);
    if (this.tree) this.dark.hint(this.tree.x + 24, this.tree.y + 36, 80, 0.4, 0xffe0b0);
    this.theme = WorldArt.build(this, map, L.key, this.levelIndex, spawn.x);
    this.lights.setAmbientColor(0x7c7f8c); if (this.party) this.lights.ambientColor.set(1.9, 1.7, 1.5); if (this.spring) this.lights.ambientColor.set(1.12, 1.1, 1.06);
    this.lurkers = this.party ? { update() {} } : new Lurkers(this); this.dark.lift = this.party;          // somebody finally turned the lights on
    if (simonAt) this.simon = new Simon(this, simonAt);
    // torches in the open woods need something to hang on
    if (!this.theme.wall && !this.spring) for (const t of this.torches) { const f = this.floorBelow(t.x, t.y) || this.mapH; const g = this.add.graphics().setDepth(1.5); g.fillStyle(0x1a1222).fillRect(t.x - 1.9, t.y + 6, 3.8, f - t.y - 5); g.fillStyle(0x5a4038).fillRect(t.x - 1.2, t.y + 6, 1.4, f - t.y - 5); }

    this.player = new Player(this, spawn.x, spawn.y);
    this.player.setCollideWorldBounds(true);
    this.socks = new Stockings(this, this.stockings); this.sight = new DarkSight(this); this.banter = new Banter(this); this.swapCd = 0;
    this.player.swap(this.registry.get('hero') || 'wick'); this.friends = new Friends(this); this.player.wiz = this.player.wiz || new Wizard(this.player);
    if (this.useLights) { this.playerLight = this.lights.addLight(spawn.x, spawn.y, 112, 0xaab4cc, 0.72); this.glowFor(); }
    for (const t of this.torches) if (Math.abs(t.x - spawn.x) < 110) this.lightTorch(t, true);
    if (this.slimeObj) this.setupSlime();

    if (this.kit) this.kit.start();
    // ---------- colliders ----------
    this.traps.start();
    const notDropping = (pl) => this.time.now >= pl.dropUntil;
    this.physics.add.collider(this.player, this.groundLayer);
    this.physics.add.collider(this.player, this.platLayer, null, notDropping);
    this.physics.add.collider(this.enemyGroup, this.groundLayer);
    this.physics.add.collider(this.enemyGroup, this.platLayer);
    this.physics.add.collider(this.enemyShots, this.groundLayer, (shot) => this.breakShot(shot));
    this.physics.add.collider(this.fireballs, this.groundLayer, (fb) => { if (!fb.wild || !this.player.wiz.hop(fb)) this.fizzle(fb); });
    this.physics.add.overlap(this.fireballs, this.enemyShots, (fb, shot) => this.blockShot(fb, shot));
    this.physics.add.overlap(this.fireballs, this.enemyGroup, (fb, en) => this.fireHit(fb, en));
    this.physics.add.overlap(this.player, this.enemyShots, (pl, shot) => { if (shot.deflected) return; if (pl.blocks(pl.x - Math.sign(shot.body.velocity.x || 1) * 10)) this.deflect(shot); else if (this.hurtPlayer(shot.x)) this.breakShot(shot); });

    // ---------- camera ----------
    const cam = this.cameras.main;
    cam.setBackgroundColor(this.spring ? 0x7ab8e0 : PAL.abyss0);
    cam.setBounds(0, 0, this.mapW, this.mapH);
    cam.setZoom(2 * RES);
    Gfx.grade(this, this.spring);
    cam.startFollow(this.player, true, 0.1, 0.1);
    cam.setRoundPixels(false);
    cam.fadeIn(450, 5, 7, 13);

    // ---------- input ----------
    const after = () => { if (this.player.active) this.player.dress(this.time.now, this.game.loop.delta); for (const e of this.enemyGroup.getChildren()) e.glint(this.time.now); this.dark.update(); };
    this.events.on('postupdate', after); this.events.once('shutdown', () => this.events.off('postupdate', after));
    this.input.mouse.disableContextMenu();
    this.clickAt = -1e9;
    this.input.on('pointerdown', (p) => { if (!this.player.special(p) && p.leftButtonDown()) this.clickAt = this.time.now; });
    this.input.keyboard.on('keydown-X', () => this.swapHero()); ['ONE', 'TWO', 'THREE'].forEach((k, i) => this.input.keyboard.on('keydown-' + k, () => this.swapHero(PARTY_ORDER[i])));
    if (DEBUG) this.input.keyboard.on('keydown-N', () => this.nextLevel());

    // ---------- HUD / state ----------
    this.registry.set('hp', this.player.hp);
    this.registry.set('maxHp', TUNE.maxHp);
    this.registry.set('fog', 1); this.registry.set('kicks', SOPHIE.kicks); this.registry.set('hero', this.player.hero);
    this.registry.set('sign', '');
    this.registry.set('chapter', this.spring ? 'easter' : 'xmas'); this.registry.set('boss', null); this.registry.set('list', null);
    this.registry.set('levelTitle', this.title);
    if (!this.scene.isActive('Hud')) this.scene.launch('Hud');
    this.scene.bringToTop('Hud');
    this.registry.set('party', null);
    if (this.party) { this.presents = new Presents(this); this.joyStops = () => this.presents.stops(); this.presents.start(); Sound.stopMusic(); } else { this.presents = null; this.joyStops = this.kit ? () => this.kit.stops() : null; Sound.play(Secrets.tune(this.registry, this.levelIndex)); }
  }

  // =====================================================================
  // Phaser draws every sprite in the level, seen or not. Tell the camera to skip the ones well off screen.
  cull() {
    const cam = this.cameras.main, v = cam.worldView, cx = v.centerX, cy = v.centerY, hw = v.width / 2 + 48, hh = v.height / 2 + 48;
    for (const o of this.children.list) {
      if ((o.type !== 'Image' && o.type !== 'Sprite') || o.scrollFactorX !== 1 || o.scrollFactorY !== 1) continue;
      const r = Math.abs(o.displayWidth) + Math.abs(o.displayHeight);          // generous: any origin, any angle
      o.cameraFilter = Math.abs(o.x - cx) > hw + r || Math.abs(o.y - cy) > hh + r ? cam.id : 0;
    }
  }

  update(time, delta) {
    const dt = Math.min(delta, 50) / 1000;
    const p = this.player;
    p.update(time, delta);
    Gfx.watch(this, delta);
    for (const m of this.mists) m.tilePositionX += m.v * dt;

    // firebolt (hold left mouse)
    const ptr = this.input.activePointer;
    // a quick click counts even if it came and went between frames, or just before he's ready again
    if (p.sophie) { if (time - this.clickAt < 300 && !p.dead && !p.frozen) { this.clickAt = -1e9; const w = this.cameras.main.getWorldPoint(ptr.x, ptr.y); p.soph.kick(w); } p.soph.updateBall(time, dt); }          // one click, one kick
    else if ((ptr.leftButtonDown() || time - this.clickAt < 300) && !p.dead && !p.frozen && time >= this.fireCd) { this.clickAt = -1e9; this.castFire(ptr); }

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
      if (s.deflected) { const e = this.enemyGroup.getChildren().find(q => q.alive && Math.abs(q.x - s.x) < q.body.width / 2 + 6 && Math.abs(q.body.center.y - s.y) < q.body.height / 2 + 6); if (e) { e.damage(2, s.x - s.body.velocity.x, 'shot'); Sound.sfx.enemyHit(this.panOf(e.x)); this.breakShot(s); continue; } }
      if (s.kind === 'bone') s.angle += 720 * dt;
      if (s.kind === 'spear' || s.kind === 'shard') s.rotation = Math.atan2(s.body.velocity.y, s.body.velocity.x);
      if (s.glow) s.glow.setPosition(s.x, s.y);
      if (s.light) s.light.setPosition(s.x, s.y);
      if (s.kind !== 'orb' && Math.random() < 0.5) this.glintEm.emitParticleAt(s.x, s.y, 1);
      if (s.kind === 'orb' && Math.random() < 0.4) this.tealEm.emitParticleAt(s.x, s.y, 1);
      if (!s.whooshed && Phaser.Math.Distance.Between(s.x, s.y, p.x, p.y) < 40) { s.whooshed = true; Sound.sfx.nearWhoosh(this.panOf(s.x)); }
    }
    // fireballs
    for (const f of this.fireballs.getChildren().slice()) {
      if (time - f.born > (f.life || TUNE.fireLife)) { this.fizzle(f); continue; }
      if (f.glow) f.glow.setPosition(f.x, f.y);
      if (f.light) f.light.setPosition(f.x, f.y);
      if (f.wild) p.wiz.trail(f); else this.trailEm.emitParticleAt(f.x, f.y, 2);
      for (const t of this.torches) if (!t.lit && f.wild !== 'spritz' && Math.abs(f.x - t.x) < 9 && Math.abs(f.y - (t.y - 2)) < 10) this.lightTorch(t);
      this.socks.hit(f.x, f.y);
      if (this.traps.hit(f) || (this.kit && this.kit.hit(f)) || (this.simon && this.simon.hit(f))) this.fizzle(f);
    }

    this.friends.update(time, dt); if (p.wiz) p.wiz.update(time, dt); this.updateFog(time, dt); this.charges(time);
    this.updateInteractables(time);
    this.sight.update(p.sophie && !p.dead, dt); this.banter.update(time);
    this.secrets.update(time); if (this.presents) this.presents.update(time, dt);
    this.cull(); this.traps.update(time, dt); this.lurkers.update(time); this.socks.update(time, dt); if (this.simon) this.simon.update(time); if (this.kit) this.kit.update(time, dt);
    if (this.slime) this.updateSlime(time, dt);

    // pits
    if (!p.dead && p.y > this.mapH + 24 && !(p.sophie && p.soph.mode === 'swing')) this.fellInPit();          // a swing may dip below the edge

    // lights
    if (this.useLights) {
      this.playerLight.setPosition(p.x, p.y - 4); if (this.spring) this.playerLight.intensity = 0.72 * (1 - 0.9 * this.dark.dayAt(p.x, p.y - 4));
      for (const t of this.torchLights) if (Math.random() < 0.03) this.emberEm.emitParticleAt(t.light.x, t.light.y - 5, 1);
      for (const t of this.torchLights) t.light.intensity = t.base + Math.sin(time / 90 + t.seed) * 0.12 + Math.sin(time / 37 + t.seed * 3) * 0.08;
    }
    // look ahead a little in the direction Wick faces
    const cam = this.cameras.main;
    cam.followOffset.x = Phaser.Math.Linear(cam.followOffset.x, (this.simon && this.simon.busy) || (this.kit && this.kit.busy) ? 0 : -p.facing * 28, 0.04);
  }

  // =====================================================================
  // Combat
  swapHero(to) {
    const p = this.player, now = this.time.now, was = p.hero; to = to || PARTY_ORDER[(PARTY_ORDER.indexOf(was) + 1) % PARTY_ORDER.length]; if (to === was || p.dead || p.frozen || this.finishing || now < this.swapCd || (p.ducking && !p.canStand())) return; this.swapCd = now + 350;
    const over = this.friends ? this.friends.take(to) : (p.swap(to), false); this.registry.set('hero', p.hero); this.glowFor(); if (!over) this.poofEm.explode(7, p.x, p.y); this.ring(p.x, p.body.bottom); Sound.sfx.swap(); this.banter.say(p.hero, was);
    if (to !== 'wick' && !this.registry.get('met-' + to)) { this.registry.set('met-' + to, true); this.tipUntil = now + 9000; }
  }
  // he carries a little light about him; she doesn't need as much
  glowFor() { if (!this.playerLight) return; const [r, i] = { wick: [112, 0.72], sophie: [84, 0.6], wizard: [128, 0.8] }[this.player.hero]; this.playerLight.radius = r; this.playerLight.intensity = i; }

  // off the bat and back where it came from
  deflect(s) {
    const v = s.body.velocity; s.deflected = true; s.homing = false; s.born = this.time.now; s.body.setVelocity(-v.x * 1.35, -Math.abs(v.y) * 0.4 - 15); if (s.glow) s.glow.setTint(0xffe08a);
  }

  castFire(ptr) {
    const p = this.player; if (p.wizard) return p.wiz.cast(ptr);
    const w = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
    const ox = p.x + (w.x >= p.x ? 6 : -6), oy = p.body.center.y - 2;
    const a = Math.atan2(w.y - oy, w.x - ox);
    const f = this.fireballs.create(ox, oy, 'fire', 0).setDepth(26);
    f.play('fire'); f.rotation = a; f.born = this.time.now;
    f.body.setSize(6, 6); f.body.setVelocity(Math.cos(a) * TUNE.fireSpeed, Math.sin(a) * TUNE.fireSpeed);
    f.light = this.lights.addLight(ox, oy, 95, 0xff9a40, 1.5);
    f.glow = this.add.image(ox, oy, 'glow').setScale(0.75).setTint(0xffa040).setAlpha(0.55).setBlendMode('ADD').setDepth(25);
    this.fireCd = this.time.now + TUNE.fireCooldown;
    if (!p.ducking) p.action(12, 150, w.x); else p.facing = w.x >= p.x ? 1 : -1;
    Sound.sfx.fire();
  }

  fizzle(f) { if (!f.active) return; if (f.wild) this.player.wiz.glitter(f.x, f.y, f.hue, 9); else this.sparkEm.explode(7, f.x, f.y); if (f.wild === 'pie') Sound.sfx.splat(this.panOf(f.x)); this.flare(f.x, f.y, f.hue || 0xffa040, 0.7); this.killFire(f); }

  killFire(f) { if (f.glow) f.glow.destroy(); if (f.light) this.lights.removeLight(f.light); f.destroy(); }

  // quick bloom of light where something lands
  flare(x, y, tint, size = 1) {
    const g = this.add.image(x, y, 'glow').setTint(tint).setBlendMode('ADD').setDepth(40).setScale(size * 0.5).setAlpha(0.9);
    this.tweens.add({ targets: g, scale: size * 1.3, alpha: 0, duration: 220, ease: 'Quad.out', onComplete: () => g.destroy() });
  }
  shockring(x, y, tint, size = 0.6) {
    const r = this.add.image(x, y, 'ringfx').setTint(tint).setBlendMode('ADD').setDepth(40).setScale(0.08).setAlpha(0.8);
    this.tweens.add({ targets: r, scale: size, alpha: 0, duration: 280, ease: 'Cubic.out', onComplete: () => r.destroy() });
  }

  // characters pick up the colour of nearby light, so they sit in the scene without losing readability
  lightTint(x, y) {
    const day = this.dark ? this.dark.dayAt(x, y) : 0; let r = 0.66 + day * 0.34, g = 0.7 + day * 0.3, b = 0.84 + day * 0.14;
    for (const l of this.lights.lights) { const dx = l.x - x, dy = l.y - y, k = 1 - (dx * dx + dy * dy) / (l.radius * l.radius * 1.3); if (k > 0) { const q = k * l.intensity * 0.5; r += l.color.r * q; g += l.color.g * q; b += l.color.b * q; } }
    const c = v => Math.min(255, v * 255) | 0;
    return c(r) << 16 | c(g) << 8 | c(b);
  }

  blockShot(f, shot) {
    if (!f.active || !shot.active) return;
    this.sparkEm.explode(12, shot.x, shot.y);
    Sound.sfx.block(this.panOf(shot.x));
    this.shockring(shot.x, shot.y, 0xffd86b, 0.5); this.killShot(shot); this.killFire(f);
  }

  fireHit(f, en) {
    if (!f.active || !en.alive) return; if (f.wild) return this.player.wiz.hit(f, en);
    const res = en.damage(1, f.x, 'fire');
    if (res === 'blocked') {
      Sound.sfx.clank(this.panOf(en.x));
      this.sparkEm.explode(6, f.x, f.y);
    } else {
      Sound.sfx.enemyHit(this.panOf(en.x));
      this.sparkEm.explode(8, f.x, f.y);
    }
    this.flare(f.x, f.y, 0xffa040, 0.9); this.killFire(f);
  }

  tryMelee(time) {
    const p = this.player;
    if (p.dead || p.frozen || p.wizard || time < this.meleeCd) return;          // the wizard is no use up close
    let best = null, bd = 1e9;
    for (const e of this.enemyGroup.getChildren()) {
      if (!e.alive) continue;
      if (e.biting && !e.bitten) continue;   // biters (bats, blights, mimics) land their bite first
      const dx = Math.abs(e.x - p.x);
      if (dx > (p.sophie ? SOPHIE.batReach : TUNE.meleeRange) + e.body.width / 2) continue;
      if (e.body.bottom < p.body.top - 6 || e.body.top > p.body.bottom + 4) continue;
      if (dx < bd) { bd = dx; best = e; }
    }
    if (!best || (p.sophie && !p.soph.ready(time))) return;
    this.meleeCd = time + (p.sophie ? SOPHIE.swing : TUNE.meleeCooldown);
    p.combo = (p.combo + 1) % 3;
    p.action(p.ducking ? 8 : [9, 10, 11][p.combo], p.sophie ? 240 : 170, best.x);
    best.damage(p.sophie ? SOPHIE.batDamage : TUNE.meleeDamage, p.x, 'melee');
    const mx = (p.x + best.x) / 2, my = Math.min(p.body.center.y, best.body.center.y) - 4;
    this.pow(mx, my); 
    Sound.sfx.pow(this.panOf(mx));
    this.cameras.main.shake(70, 0.0011);
  }

  // amount is in half hearts: 2 = a full heart, 1 = a chip (bat nip)
  hurtPlayer(srcX, noKnock, amount = 2) {
    const p = this.player, time = this.time.now;
    if (p.dead || p.frozen || this.finishing || time < p.invulnUntil) return false;
    if (!noKnock && p.blocks(srcX)) return false;
    const chip = amount < 2;
    p.hp -= amount; this.registry.set('hp', p.hp);
    p.invulnUntil = time + (chip ? 600 : TUNE.invulnMs); p.hurtUntil = time + (chip ? 120 : 260);
    if (!noKnock) p.body.setVelocity((p.x >= srcX ? 1 : -1) * 150, -170);
    Sound.sfx.hurt(); if (p.wizard) p.wiz.ow();
    this.cameras.main.shake(chip ? 70 : 140, chip ? 0.0011 : 0.0024);
    Gfx.hurt(this, chip ? 0.35 : 1);
    this.bloodEm.explode(chip ? 5 : 12, p.x, p.body.center.y);
    if (p.hp <= 0) this.playerDie();
    return true;
  }

  playerDie() {
    const p = this.player;
    if (p.dead) return;
    p.settle(); p.dead = true; p.anims.stop(); p.setFrame(13); if (p.sophie) p.soph.ball.setVisible(false);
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
    p.body.reset(safe.x, safe.y);          // not setPosition: that keeps this frame's fall and can bury him in the floor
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
    const s = this.enemyShots.create(x, y, tex, 0).setDepth(36);          // above the darkness: you always see what's coming, rarely who sent it
    if (kind !== 'orb') s.glow = this.add.image(x, y, 'glow').setScale(0.34).setTint(kind === 'shard' ? 0x9fdcff : 0xffc890).setAlpha(0.4).setBlendMode('ADD').setDepth(35);
    s.kind = kind; s.born = this.time.now; s.life = kind === 'orb' ? 6500 : 5000;
    s.body.setVelocity(vx, vy);
    if (kind === 'spear' || kind === 'shard') { s.body.setSize(kind === 'spear' ? 10 : 6, 3); s.rotation = Math.atan2(vy, vx); }
    if (kind === 'orb') {
      s.play('orb'); s.body.setCircle(3, 5, 5); s.homing = !!opts.homing;
      s.light = this.lights.addLight(x, y, 42, PAL.teal, 0.9);
      s.glow = this.add.image(x, y, 'glow').setScale(0.7).setTint(PAL.teal).setAlpha(0.6).setBlendMode('ADD').setDepth(35);
    }
    if (kind === 'bone') { s.body.setAllowGravity(true); s.body.setGravityY(320 - TUNE.gravity); s.body.setSize(6, 4); }
    return s;
  }

  breakShot(s) {
    if (!s.active) return;
    if (s.kind === 'orb') this.tealEm.explode(8, s.x, s.y); else this.poofEm.explode(4, s.x, s.y);
    this.killShot(s);
  }
  killShot(s) { if (s.glow) s.glow.destroy(); if (s.light) this.lights.removeLight(s.light); s.destroy(); }

  // =====================================================================
  // Fog
  canSee(enemy) {
    if (this.time.now < (enemy.dazzled || 0)) return false;          // ooh, streamers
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
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.random() * f.r * 0.55;
      const pf = this.add.image(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, 'puff').setDepth(30).setTint(i % 3 ? 0x9fb4e4 : 0x6f86c4).setAlpha(0).setScale(0.2);
      this.tweens.add({ targets: pf, alpha: 0.42 + Math.random() * 0.2, scale: 1.2 + Math.random() * 0.8, duration: 350 + i * 25, ease: 'Quad.out' });
      this.tweens.add({ targets: pf, x: pf.x + Phaser.Math.Between(-6, 6), y: pf.y + Phaser.Math.Between(-4, 4), angle: Phaser.Math.Between(-40, 40), duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      f.puffs.push(pf);
    }
    // swirl streak from Wick's hand to the cloud
    const streak = this.add.particles(0, 0, 'px', { emitting: false, lifespan: 300, scale: { start: 1, end: 0 }, tint: [PAL.fog, 0xc8d4ec], speed: 10 }).setDepth(31);
    for (let i = 0; i <= 10; i++) streak.explode(1, Phaser.Math.Linear(p.x, f.x, i / 10), Phaser.Math.Linear(p.y - 4, f.y, i / 10));
    this.time.delayedCall(600, () => streak.destroy());
    this.fogs.push(f);
  }

  // everybody's big move recharges, whoever is on the field
  charges(time) {
    const p = this.player, r = this.registry, f = (at, secs) => Phaser.Math.Clamp(Math.floor((1 - (at - time) / (secs * 1000)) * 90) / 90, 0, 1);
    for (const [k, v] of [['joy', p.soph ? f(p.soph.joyAt, SOPHIE.joy.refill) : 1], ['whirl', p.wiz ? f(p.wiz.whirlAt, WIZARD.whirl.refill) : 1], ['blink', p.wiz ? f(p.wiz.blinkAt, WIZARD.blink.rest / 1000) : 1]]) { const old = r.get(k); if (old === v) continue; r.set(k, v); if (v >= 1 && old < 1 && k !== 'blink') Sound.sfx.fogReady(); }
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
      if (!it.active || (it.hidden && !(it.ghost > this.time.now)) || !(near(it, 11, 14) || it.grabbed > this.time.now)) continue;
      if (it.kind === 'egg') { this.kit.keep(it.id); this.kit.count(); Sound.sfx.cane(); this.sparkEm.explode(6, it.x, it.y); it.destroy(); }
      else if (it.kind === 'cane') {
        const col = this.registry.get('collected') || {}; col[it.id] = true; this.registry.set('collected', col);
        this.registry.set('canes', (this.registry.get('canes') || 0) + (it.worth || 1));
        Sound.sfx.cane(); this.sparkEm.explode(6, it.x, it.y); this.floatText(it.x, it.y - 6, '+' + (it.worth || 1), it.worth ? '#a8f0c0' : '#e8e0c8', it.worth ? 8 : 6);
        it.destroy();
      } else if (it.kind === 'stuffy') {
        const col = this.registry.get('collected') || {}; col[it.id] = true; this.registry.set('collected', col);
        const n = Object.keys(col).filter(k => k.endsWith(':stuffy')).length;
        p.hp = TUNE.maxHp * 2; this.registry.set('hp', p.hp); Sound.sfx.star(); this.sparkEm.explode(20, it.x, it.y); this.shockring(it.x, it.y, 0xffe6b0, 1.2);
        this.floatText(it.x, it.y - 14, `${STUFFIES[this.levelIndex]}! ${n} of ${XMAS}`, '#ffe6b0', 8, 2200); it.destroy();
      } else if (it.kind === 'cookie' && p.hp < TUNE.maxHp * 2) {
        p.hp = Math.min(TUNE.maxHp * 2, p.hp + 2); this.registry.set('hp', p.hp);
        Sound.sfx.cookie(); this.floatText(it.x, it.y - 6, '+ heart', '#d8b080', 6);
        it.destroy();
      }
    }
    this.items = this.items.filter(i => i.active);

    const sign = this.signs.find(s => near(s, 22, 28)); if (sign && sign.read) sign.read();
    const [book, tip] = { sophie: [SOPHIE_SIGNS, SOPHIE_TIP], wizard: [WIZARD_SIGNS, WIZARD_TIP] }[this.player.hero] || [{}, ''], txt = sign ? book[sign.text.slice(0, 12)] || sign.text : time < this.tipUntil && this.player.y - this.cameras.main.worldView.y > 130 ? tip : '';
    if (this.registry.get('sign') !== txt) this.registry.set('sign', txt);

    for (const w of this.wreaths) {
      if (!w.lit && near(w, 14, 30)) {
        w.lit = true; w.setFrame(1);
        this.checkpoint = { x: w.x, y: p.y };
        Sound.sfx.checkpoint(); this.sparkEm.explode(14, w.x, w.y);
        this.floatText(w.x, w.y - 12, 'Checkpoint', '#c8d4e8', 6);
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
    const g = this.add.image(c.x, c.y - 18, 'glow').setTint(0xffc860).setBlendMode('ADD').setDepth(5.5).setAlpha(0).setScale(0.3);
    this.tweens.add({ targets: g, alpha: 0.34, scale: 2.8, duration: 900, ease: 'Quad.out' });
    if (this.useLights) { const l = this.lights.addLight(c.x, c.y - 18, 10, 0xffb860, 1.5); this.tweens.add({ targets: l, radius: 220, duration: 1200 }); }
    this.sparkEm.explode(34, c.x, c.y - 20); this.shockring(c.x, c.y - 18, 0xffd86b, 3);
    Sound.sfx.candle();
    this.floatText(c.x, c.y - 34, 'The candle is lit', '#e8c890', 8, 2200);
    const cheers = [
      "You did great! The cellar's no match for a wee monk!",          // I. The Cellar Stair
      'Shields? Pfft! Ye went right round them. Moo-velous!',          // II. The Hall of Shields
      'Ye outran the ooze! My hooves were shakin\'!',                 // III. The Hungering Ooze
      'Brr! Ye melted that whole vault. Udderly brilliant!',          // IV. The Frozen Vault
      "Twigs and blights, and ye didnae get a splinter! Bonnie!",      // V. The Blighted Grove
      '', 'Eggs-ellent! ...Sorry. I had tae.', 'Out of one hole and into another! Ye\'re a natural, hen!', 'Runnin\' on eggs, and no\' a shell broken! Who\'s this B, then?',          // Easter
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
      if (this.party) this.finishGame();
      else if (this.spring && this.levelIndex + 1 === LEVELS.length) { this.registry.set('endTime', Date.now()); this.scene.stop('Hud'); this.scene.start('EasterEnd'); }
      else if (this.levelIndex + 1 !== XMAS) this.scene.restart({ level: this.levelIndex + 1 });
      else { this.registry.set('endTime', Date.now()); this.scene.restart({ level: this.levelIndex, party: true }); }
    });
  }

  placeStar() {
    this.finishing = true;
    const p = this.player, T = this.tree;
    const topX = T.x + 24, topY = T.y + 2;
    p.settle(); p.frozen = true; p.body.setAllowGravity(false); p.body.setVelocity(0, 0); p.body.checkCollision.none = true;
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
        this.time.delayedCall(700, () => this.floatText(topX, topY - 24, 'Merry Christmas', '#e8c890', 10, 4500));
        this.time.delayedCall(1200, () => this.registry.set('cheer', { text: 'Merry Christmas, Wick! Ye saved the night!', t: Date.now() }));
        this.time.delayedCall(5200, () => this.nextLevel());
      },
    });
  }

  finishGame() {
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
    this.slime.cliffs = this.cliffs(); this.slime.eatenCol = Math.floor((this.slime.x - 6) / 16);
    for (let c = 0; c <= this.slime.eatenCol; c++) this.eatColumn(c, true);
  }

  // Wick at the bottom of a cliff with nothing left to jump on: a friend speaks up
  strand(time, [x, top]) {
    const S = this.slime, p = this.player; if (p.sophie || p.body.bottom < top + 90 || p.x > x) { S.stuckAt = 0; return; } S.stuckAt = S.stuckAt || time; if (time - S.stuckAt < 2200 || time < (S.saidAt || 0) || this.banter.text.visible) return;
    S.saidAt = time + 9000; const m = this.friends.mates.find(q => q.hero === 'sophie'); this.banter.say('sophie', null, 'Want a lift? Press ' + (p.hero === 'wick' ? 'X' : '2') + '!', m && !m.gone ? m : null);
  }
  // walls nobody can jump: [x of the face, height of the top]. Measured up from the bottom, before the ooze eats anything
  cliffs() {
    const g = this.groundLayer, H = this.map.height, top = x => { let y = H; while (y > 1 && g.getTileAt(x, y - 1)?.collides) y--; return y; }, out = []; let was = top(1);
    for (let x = 2; x < this.map.width - 1; x++) { const t = top(x); if (was < H && was - t >= 7) out.push([x * 16, t * 16]); was = t; } return out;
  }
  updateSlime(time, dt) {
    const S = this.slime, p = this.player;
    if (time > S.startAt && !p.dead) {
      let sp = S.speed * 0.9; const dist = p.x - S.x;           // 10% slower than the map value
      if (dist > 260) sp += (dist - 260) * 0.45;
      if (S.retreat) sp = -70;
      S.x += sp * dt;
      if (!S.retreat && dist > 430) S.x = p.x - 430;
      // it waits at the foot of a big cliff until you're over the top: the planks are gone, but there's still time for somebody who can climb
      const c = S.retreat ? null : S.cliffs.find(([x, top]) => S.x > x - 100 && S.x < x && !(p.x > x && p.body.bottom < top + 6)); if (c) { S.x = Math.min(S.x, Math.max(c[0] - 92, S.x - sp * dt)); this.strand(time, c); } else S.stuckAt = 0;
    }
    // The ooze only ever eats terrain well BEHIND Wick, so it can never take a platform he still needs.
    if (!S.retreat) { const safeCol = Math.floor((p.body.left - 56) / 16); const col = Math.min(Math.floor((S.x - 6) / 16), safeCol); while (S.eatenCol < col) { S.eatenCol++; this.eatColumn(S.eatenCol); } }

    // draw the ooze
    this.drawSlime(S, time);
    const view = this.cameras.main.worldView, top = view.y - 20, bot = view.bottom + 20;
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

  drawSlime(S, time) {
    const g = S.g, p = this.player, view = this.cameras.main.worldView, t = time / 1000, top = view.y - 10, bot = view.bottom + 10, left = Math.min(view.x, S.x) - 60;
    const edge = (y, d = 0) => S.x - d + Math.sin(y * 0.09 + t * 3 + d * 0.1) * 3 + Math.sin(y * 0.031 - t * 1.7 + d * 0.05) * 6 + Math.sin(y * 0.23 + t * 5) * 1;
    g.clear();
    // what it has eaten is gone: hide the painted terrain behind it, even after it retreats
    const eaten = S.retreat ? (S.eatenCol + 1) * 16 : Math.min((S.eatenCol + 1) * 16, S.x - 14); g.fillStyle(0x020a0c, 1).fillRect(left - 400, top - 40, Math.max(0, eaten - left + 400), bot - top + 80);
    if (S.x > view.x - 60) {
      const body = (d, col, a) => { const pts = [{ x: left, y: top }]; for (let y = top; y <= bot; y += 3) pts.push({ x: edge(y, d), y }); pts.push({ x: left, y: bot }); g.fillStyle(col, a).fillPoints(pts, true, true); };
      body(-1.6, 0x04201f, 1); [[0, 0x7dffe0], [1.6, 0x35c9ac], [6, 0x1f8f80], [14, 0x146560], [26, 0x0d4546], [44, 0x082c30], [80, 0x041619]].forEach(([d, c]) => body(d, c, 1));
      for (let i = 0; i < 26; i++) {
        const r = 1.2 + (i * 7 % 5) * 0.9, by = bot - ((i * 53 + t * 16 * (1 + i % 3)) % (bot - top)), bx = edge(by, 9 + (i * 29) % 62) + Math.sin(t * 2 + i) * 2;
        g.fillStyle(0x5cf0d0, 0.22).fillCircle(bx, by, r); g.lineStyle(0.5, 0xaffff0, 0.6).strokeCircle(bx, by, r); g.fillStyle(0xffffff, 0.8).fillCircle(bx - r * 0.35, by - r * 0.35, r * 0.24);
      }
      const ey = Phaser.Math.Clamp(p.y - 8, top + 34, bot - 34), bl = (t * 0.45) % 1 < 0.05 ? 0.15 : 1;
      [[-9, 6.4], [8, 5]].forEach(([off, r]) => {
        const ex = edge(ey + off, 15), a = Math.atan2(p.y - ey - off, p.x - ex);
        g.fillStyle(0x04201f, 1).fillEllipse(ex, ey + off, r * 2.5, r * 2.5 * bl); g.fillStyle(0xfff8dc, 1).fillEllipse(ex, ey + off, r * 2, r * 2 * bl);
        if (bl === 1) { g.fillStyle(0xe05a20, 1).fillCircle(ex + Math.cos(a) * r * 0.42, ey + off + Math.sin(a) * r * 0.42, r * 0.55); g.fillStyle(0x0a0508, 1).fillCircle(ex + Math.cos(a) * r * 0.5, ey + off + Math.sin(a) * r * 0.5, r * 0.32); g.fillStyle(0xffffff, 1).fillCircle(ex + r * 0.2, ey + off - r * 0.35, r * 0.18); }
      });
    }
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
    it.hidden = false; it.ghost = 0; it.setVisible(true).setAlpha(1);
    if (quiet) return;
    it.setScale(0); this.tweens.add({ targets: it, scale: 1, duration: 350, ease: 'Back.out' });
    this.sparkEm.explode(10, it.x, it.y);
    Sound.sfx.reveal(this.panOf(it.x));
  }

  // Lighting a torch reveals hidden treats nearby. If none are hiding there, the torch
  // often conjures one (a fixed per-torch roll, so respawning can't farm extras).
  torchTreats(t, quiet) {
    const near = this.items.filter(it => it.active && it.hidden && it.kind !== 'stuffy' && Math.abs(it.x - t.x) < 120 && Math.abs(it.y - t.y) < 100);
    near.forEach((it, i) => this.time.delayedCall(quiet ? 0 : 250 + i * 120, () => it.active && this.revealItem(it, quiet)));
    if (near.length || this.spring) return;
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

  // the whole string of lights comes on at once, and for an instant it's all teeth
  mimicScare(m) {
    Sound.sfx.mimicSting(this.panOf(m.x));
    const f = this.add.image(m.x, m.y - 2, this.spring ? 'eggface' : 'mimicface').setDepth(48).setScale(1.2).setAlpha(1);
    this.tweens.add({ targets: f, scale: 5.2, duration: 210, ease: 'Expo.out' }); this.tweens.add({ targets: f, alpha: 0, duration: 200, delay: 170, onComplete: () => f.destroy() });
    this.flare(m.x, m.y, 0xff5a3a, 4); this.shockring(m.x, m.y, 0xffd040, 2.2);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, b = this.add.image(m.x, m.y, 'glow').setScale(0.3).setTint([0xff4a40, 0xffd040, 0x40ffb0, 0x50a8ff][i % 4]).setBlendMode('ADD').setDepth(47); this.tweens.add({ targets: b, x: m.x + Math.cos(a) * 62, y: m.y + Math.sin(a) * 46, alpha: 0, duration: 420 + (i % 3) * 90, ease: 'Cubic.out', onComplete: () => b.destroy() }); }
    this.cameras.main.shake(200, 0.0034); this.cameras.main.flash(90, 120, 30, 20);
  }

  // a defeated mimic coughs up what was really inside the box
  mimicLoot(m) {
    const kind = this.spring || Math.random() < 0.6 ? 'cookie' : 'cane';
    const id = `${LEVELS[this.levelIndex].key}:mimic${m.oid}`;
    if (kind === 'cane' && (this.registry.get('collected') || {})[id]) return;
    const floorY = this.floorBelow(m.x, m.y) ?? m.body.bottom;
    const it = this.addItem(kind, m.x, m.y, id, true); if (this.spring) it.setTexture('bun');
    it.setVisible(true); this.tweens.killTweensOf(it);
    this.tweens.add({ targets: it, y: floorY - 9, duration: 550, ease: 'Bounce.out', onComplete: () => {
      it.hidden = false; this.tweens.add({ targets: it, y: it.y - 2, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    } });
  }

  // Torches start dark; a firebolt (or starting next to one) lights them for good.
  addTorch(x, y) {
    const t = { x, y, lit: false, index: this.torches.length };
    t.sprite = this.add.sprite(x, y, 'torch', 3).setDepth(2);
    t.glow = this.add.image(x, y - 4, 'glow').setScale(2.2).setTint(0xffa040).setAlpha(0).setBlendMode('ADD').setDepth(2);
    this.torches.push(t);
    return t;
  }

  lightTorch(t, quiet) {
    if (t.lit) return;
    t.lit = true;
    const light = this.useLights ? this.lights.addLight(t.x, t.y - 4, quiet ? 185 : 90, 0xff9a48, quiet ? 1.5 : 0) : null;
    const catchFire = () => {
      t.sprite.play({ key: 'torch', startFrame: Phaser.Math.Between(0, 7) });
      if (light) this.torchLights.push({ light, base: 1.5, seed: Math.random() * 100 });
      this.torchTreats(t, quiet);
    };
    if (quiet) { t.glow.setAlpha(0.5); catchFire(); return; }

    // the flame sputters before it catches... and something in the dark flinches away
    Sound.sfx.ignite(this.panOf(t.x));
    this.sparkEm.explode(6, t.x, t.y - 4);
    this.shadowsFlee(t);
    const steps = [[0, 0.5], [90, 0], [170, 0.8], [270, 0.1], [400, 1.5]];
    steps.forEach(([ms, k], i) => this.time.delayedCall(ms, () => {
      const last = i === steps.length - 1;
      if (last) { catchFire(); this.sparkEm.explode(8, t.x, t.y - 4); this.tweens.add({ targets: t.glow, alpha: 0.5, duration: 300 }); }
      else { t.sprite.anims.stop(); t.sprite.setFrame(k > 0 ? Phaser.Math.Between(0, 2) : 3); t.glow.setAlpha(0.22 * k / 1.5); }
      if (light) {
        light.intensity = k;
        if (last) { light.radius = 90; this.tweens.add({ targets: light, radius: 185, duration: 900, ease: 'Quad.out' }); }
      }
    }));
  }

  // Shadow hands reach for Wick from the dark around a new torch, then recoil as it catches.
  // Sometimes a pair of eyes blinks once and is gone. Meant to be subtle.
  shadowsFlee(t) {
    const p = this.player;
    if (Math.random() < 0.45) return;
    const n = Phaser.Math.Between(1, 2);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.9 + Phaser.Math.FloatBetween(-0.3, 0.3);
      const r = Phaser.Math.Between(30, 46);
      const hx = t.x + Math.cos(a) * r, hy = t.y - 4 + Math.sin(a) * r * 0.7 + 10;
      const toWick = Math.atan2(p.body.center.y - hy, p.x - hx);
      const h = this.add.image(hx, hy, 'shadowhand').setOrigin(0, 0.5).setRotation(toWick).setAlpha(0).setScale(0.7, 0.9).setDepth(29);
      this.tweens.add({ targets: h, alpha: 0.15, duration: 160, delay: i * 40 });
      this.tweens.add({ targets: h, x: hx + Math.cos(toWick) * 7, y: hy + Math.sin(toWick) * 7, scaleX: 1.1, duration: 320, delay: i * 40, ease: 'Sine.out' });
      const away = Math.atan2(hy - t.y, hx - t.x);
      this.tweens.add({ targets: h, x: hx + Math.cos(away) * 18, y: hy + Math.sin(away) * 18, scaleX: 0.4, alpha: 0, duration: 320, delay: 400 + i * 30, ease: 'Quad.in', onComplete: () => h.destroy() });
    }
    if (Math.random() < 0.4) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const ex = t.x + side * Phaser.Math.Between(44, 70), ey = t.y + Phaser.Math.Between(-16, 18);
      const e = this.add.image(ex, ey, 'eyes').setAlpha(0).setDepth(29);
      this.tweens.add({ targets: e, alpha: 0.3, duration: 120, delay: 60 });
      this.tweens.add({ targets: e, scaleY: 0.1, duration: 70, delay: 220, yoyo: true });
      this.tweens.add({ targets: e, alpha: 0, x: ex + side * 6, duration: 160, delay: 430, onComplete: () => e.destroy() });
    }
    this.time.delayedCall(420, () => Sound.sfx.shadowHiss(this.panOf(t.x)));
  }

  panOf(x) { const v = this.cameras.main.worldView; return Phaser.Math.Clamp((x - v.centerX) / (v.width / 2), -1, 1) * 0.7; }

  dust(x, y, n) { this.dustEm.explode(n, x, y); }

  bootSpark(x, y, n) { this.bootEm.explode(n, x, y - 1); }

  ring(x, y) {
    this.shockring(x, y, 0x8fc4ff, 0.5);
    const r = this.add.image(x, y, 'puff').setTint(0xc4dcff).setScale(0.15, 0.08).setAlpha(0.4).setDepth(19);
    this.tweens.add({ targets: r, scaleX: 0.7, scaleY: 0.25, alpha: 0, duration: 300, onComplete: () => r.destroy() });
    this.dustEm.explode(5, x, y);
  }

  poof(x, y) { this.poofEm.explode(14, x, y); }

  // no warning mark for something you can't see: only its eyes flare
  tell(e) { if (this.dark.level(e.x, e.body.center.y) < 0.3) return; this.floatText(e.x + e.facing * 2, e.body.top - 9, '!', '#ffd86b', 8, 450); }

  // a blade stroke: arc of steel, a spray of dark blood
  pow(x, y) {
    const d = this.player.facing, s = this.add.image(x - d * 3, y + 3, 'slash').setDepth(40).setBlendMode('ADD').setFlipX(d < 0).setAngle(d * [-28, 12, -62][this.player.combo]).setScale(0.45).setAlpha(0.95);
    this.tweens.add({ targets: s, scale: 0.78, alpha: 0, angle: s.angle + d * 26, duration: 170, ease: 'Quad.out', onComplete: () => s.destroy() });
    this.bloodEm.explode(9, x + d * 4, y + 3);
  }

  floatText(x, y, txt, color, size = 8, life = 700) {
    const t = this.add.text(x, y, txt, { fontFamily: FONT_TITLE, fontStyle: '700', fontSize: size * 1.3 + 'px', color, stroke: '#07080e', strokeThickness: 2.5, align: 'center', padding: { x: 3, y: 2 } }).setOrigin(0.5).setResolution(2 * RES).setDepth(50);
    { const v = this.cameras.main.worldView, h = t.displayWidth / 2 + 6; t.x = Phaser.Math.Clamp(t.x, v.x + h, Math.max(v.x + h, v.right - h)); }   // stay on screen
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
