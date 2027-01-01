// The credits are playable: the real Wick, seen close up, with nothing left to fight.
// He lives in his own patch of world far to the right, drawn over the picture by a second camera.
const CURTAIN = { k: 4.6, x0: 10000, floor: 470 };

class EndScene extends Phaser.Scene {
  constructor(key = 'End') { super(key); }

  create() {
    uiCamera(this); Gfx.grade(this);
    const W = VIEW_W, H = VIEW_H;
    this.cameras.main.setBackgroundColor(PAL.abyss0);
    this.cameras.main.fadeIn(800, 5, 7, 13);
    Sound.play('jingle');

    this.scape = nightScape(this, 5);
    this.add.image(700, 300, 'glow').setScale(13).setTint(0xffb050).setAlpha(0.24).setBlendMode('ADD');
    this.add.image(700, 468, 'shadow').setScale(6, 3);
    const tree = this.add.image(700, 472, 'treeBig', 1).setOrigin(0.5, 1).setScale(5);
    this.add.image(tree.x, 116, 'glow').setScale(4).setTint(0xffe08a).setAlpha(0.85).setBlendMode('ADD');
    const star = this.add.image(tree.x, 116, 'starBig').setScale(3.8);
    this.tweens.add({ targets: star, angle: { from: -7, to: 7 }, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.star = star;
    // fairy lights twinkle over the branches
    for (let i = 0; i < 30; i++) { const y = 170 + i * 8, w = (y - 130) * 0.37, l = this.add.image(tree.x + (Paint.hash(i, 3) * 2 - 1) * w, y, 'glow').setScale(0.5).setTint([0xff5b55, 0xffd75a, 0x4be0c8, 0xffffff][i % 4]).setAlpha(0.15).setBlendMode('ADD'); this.tweens.add({ targets: l, alpha: 0.5, duration: 500 + Paint.hash(i, 4) * 900, delay: i * 70, yoyo: true, repeat: -1 }); }

    this.add.text(262, 128, 'Merry\nChristmas!', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '58px', color: '#ffe6a8', align: 'center', padding: { x: 24, y: 16 }, shadow: { color: '#ff8a2a', blur: 30, fill: true } }).setOrigin(0.5);
    this.add.text(262, 238, 'Every candle burns bright.\nThe longest night is over.', { ...TXT, fontSize: '18px', color: '#d4e2ff', align: 'center', lineSpacing: 4 }).setOrigin(0.5);

    const secs = Math.round(((this.registry.get('endTime') || Date.now()) - (this.registry.get('startTime') || Date.now())) / 1000);
    const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const panel = this.add.graphics(); panel.fillStyle(0x080c20, 0.55).fillRoundedRect(132, 286, 260, 122, 18).lineStyle(1.2, 0xffffff, 0.12).strokeRoundedRect(132, 286, 260, 122, 18);
    const col = this.registry.get('collected') || {}, won = LEVELS.slice(0, XMAS).map((l, i) => col[l.key + ':stuffy'] ? i : -1).filter(i => i >= 0);
    won.forEach(i => this.add.image([590, 632, 768, 810, 852, 894][i], 474, 'stuffy' + i).setOrigin(0.5, 27 / 36).setScale(2.5));
    [['Candy canes', this.registry.get('canes') || 0], ['Stuffies', `${won.length} / ${XMAS}`], ['Songs', `${Secrets.owned(this.registry).length} / ${SONGBOOK.length}`], ['Knockouts', this.registry.get('deaths') || 0], ['Time', time]].forEach(([k, v], i) => {
      this.add.text(156, 304 + i * 21.5, k, { ...TXT, fontSize: '17px', color: '#d4e2ff' }).setOrigin(0, 0.5); this.add.text(368, 304 + i * 21.5, String(v), { ...TXT, fontStyle: '900', fontSize: '21px', color: '#ffe08a' }).setOrigin(1, 0.5);
    });
    const again = this.add.text(262, 460, 'ENTER to play again     X to swap', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '22px', color: '#fff4dc', padding: { x: 14, y: 8 }, shadow: { color: '#0a1030', blur: 12, fill: true } }).setOrigin(0.5);
    this.tweens.add({ targets: again, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });

    this.input.mouse.disableContextMenu();
    this.again = () => {
      freshRun(this.registry, 0);
      this.scene.start('Game', { level: 0 });
    };
    this.againBox = again.getBounds(); this.post(842, 128);
    this.time.delayedCall(800, () => this.input.keyboard.once('keydown-ENTER', this.again));
    this.curtain();
  }

  // slides in a moment after the applause, and waits
  post(x, y) {
    this.gone = false;
    const glow = this.add.image(x, y, 'glow').setScale(5).setTint(0xfff0c0).setBlendMode('ADD').setAlpha(0), card = this.card = this.add.image(x + 260, y - 60, 'postcard').setAngle(40).setScale(1.22), t = this.add.text(x, y + 82, 'E   You have post!', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '18px', color: '#ffe8b0', padding: { x: 10, y: 6 }, shadow: { color: '#0a1030', blur: 10, fill: true } }).setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: card, x, y, angle: 7, delay: 1500, duration: 700, ease: 'Back.out', onComplete: () => { Sound.sfx.reveal(0.4); this.tweens.add({ targets: card, angle: 3, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.tweens.add({ targets: [glow, t], alpha: { from: 0, to: 1 }, duration: 400 }); this.tweens.add({ targets: glow, alpha: 0.25, scale: 6, delay: 400, duration: 800, yoyo: true, repeat: -1 }); } });
    this.openPost = () => { if (this.gone) return; this.gone = true; Sound.init(); Sound.sfx.swish(0); freshRun(this.registry, XMAS); this.tweens.killTweensOf(card); card.setDepth(200); this.tweens.add({ targets: card, x: VIEW_W / 2, y: VIEW_H / 2, angle: 0, scale: 6.6, duration: 800, ease: 'Cubic.in', onComplete: () => this.scene.start('Game', { level: XMAS }) }); this.cameras.main.fadeOut(900, 255, 250, 235); };
    this.input.keyboard.on('keydown-E', this.openPost); this.cardBox = new Phaser.Geom.Rectangle(x - 92, y - 66, 184, 168);
  }

  curtain() {
    const { k, x0, floor } = CURTAIN, fy = this.fy = floor / k, w = VIEW_W / k, px = (o, d) => this.add.particles(0, 0, o.tex || 'px', { emitting: false, ...o.cfg }).setDepth(d);
    CharArt.buildHero(this); SophieArt.buildHero(this); WizardArt.buildHero(this);
    this.ui = this.cameras.main; this.cameras.main = this.cameras.add(0, 0, this.scale.width, this.scale.height).setOrigin(0, 0).setZoom(RES * k).setScroll(x0, 0);
    this.cameras.main.fadeIn(800, 5, 7, 13);
    // just enough of a level for him to stand in
    const tile = { collides: true }; this.groundLayer = { getTileAtWorldXY: (x, y) => y >= fy ? tile : null }; this.platLayer = { getTileAtWorldXY: () => null };
    this.physics.world.setBounds(x0 + 4, -400, w - 8, fy + 400);
    this.fireballs = this.physics.add.group({ allowGravity: false }); this.fogs = []; this.fogCharge = 1; this.fireCd = this.meleeCd = 0; this.clickAt = -1e9;
    const sm = a => ({ scale: { start: a, end: 0 } });
    this.dustEm = px({ cfg: { speed: { min: 10, max: 40 }, angle: { min: 200, max: 340 }, lifespan: 350, ...sm(1), tint: [0x8ea4cc, 0xc8d4ec, 0xffffff], gravityY: -10 } }, 22);
    this.bootEm = px({ cfg: { speed: { min: 15, max: 55 }, angle: { min: 200, max: 340 }, gravityY: 160, lifespan: 380, ...sm(0.8), tint: [PAL.gold2, 0xfff3c0, PAL.tealL], blendMode: 'ADD' } }, 21);
    this.sparkEm = px({ cfg: { speed: { min: 40, max: 130 }, lifespan: 300, ...sm(1), tint: [PAL.gold2, 0xe07a20, 0xfff3c0], blendMode: 'ADD' } }, 41);
    this.bloodEm = this.sparkEm;          // the daggers still need something to throw; no blood at Christmas
    this.trailEm = px({ cfg: { speed: { min: 4, max: 22 }, lifespan: { min: 160, max: 380 }, ...sm(1), alpha: { start: 0.9, end: 0 }, gravityY: -30, tint: [0xffe08a, 0xff9a3a, 0xff5a20], blendMode: 'ADD' } }, 25);
    // what Sophie expects of a level: nobody to hit here, just a star worth kicking at
    Object.assign(this, { traps: { solids: [], hit: () => false }, enemyGroup: { getChildren: () => [] }, enemyShots: { getChildren: () => [] }, torches: [], items: [], simon: null, socks: { hit: () => {} }, mapH: fy + 60, poofEm: this.dustEm, glintEm: this.trailEm, swapCd: 0, finishing: false });
    this.joyStops = () => [{ x: x0 + this.star.x / k, y: this.star.y / k }, ...[[640, 300], [740, 220], [800, 380]].map(([x, y]) => ({ x: x0 + x / k, y: y / k }))];
    this.banter = new Banter(this); this.banter.text.setScale(0.5); this.input.keyboard.on('keydown-X', () => this.swapHero()); ['ONE', 'TWO', 'THREE'].forEach((k, i) => this.input.keyboard.on('keydown-' + k, () => this.swapHero(PARTY_ORDER[i]))); this.floatText = () => {};
    this.player = new Player(this, x0 + 500 / k, fy - 10); this.player.setCollideWorldBounds(true); this.player.swap(this.registry.get('hero') || 'wick');
    this.cross = this.add.image(-50, -50, 'crosshair').setDepth(100);
    this.input.on('pointerdown', p => { if (this.player.special(p)) return; if (this.againBox.contains(p.x / RES, p.y / RES)) return this.again(); if (this.cardBox && this.cardBox.contains(p.x / RES, p.y / RES)) return this.openPost(); this.clickAt = this.time.now; });
    const after = () => { const p = this.player; if (!p.active) return; const big = { wick: 'wickHero', sophie: 'sophieHero', wiz: 'wizHero' }[p.texture.key]; if (big) p.setTexture(big, p.frame.name); p.dress(this.time.now, this.game.loop.delta); };
    this.events.on('postupdate', after); this.events.once('shutdown', () => this.events.off('postupdate', after));
  }

  floorBelow() { return this.fy; }

  get ballBig() { return 1; }          // the stage is already close up
  playBall(time, dt, ptr) {
    const p = this.player, B = p.soph.ball, w = this.cameras.main.getWorldPoint(ptr.x, ptr.y);
    if (time - this.clickAt < 300) {
      if (Math.abs(w.x - p.x) < 22 && Math.abs(w.y - p.y) < 18) { if (time > this.meleeCd && p.soph.ready(time)) { this.clickAt = -1e9; this.meleeCd = time + SOPHIE.swing; p.combo = (p.combo + 1) % 3; p.action([9, 10, 11][p.combo], 240, w.x); this.pow(p.x + p.facing * 13, p.body.center.y - 4); Sound.sfx.pow(this.panOf(p.x)); } }
      else { this.clickAt = -1e9; p.soph.kick(w); }
    }
    p.soph.updateBall(time, dt);
    const sx = CURTAIN.x0 + this.star.x / CURTAIN.k, sy = this.star.y / CURTAIN.k, on = p.soph.state !== 'held' && Math.hypot(B.x - sx, B.y - sy) < 12; if (on && !this.starHit) { this.sparkEm.explode(40, sx, sy); this.shockring(sx, sy, 0xffe6a0, 1.6); Sound.sfx.star(); } this.starHit = on;
  }

  update(time, delta) {
    this.scape(time); const p = this.player, ptr = this.input.activePointer; if (!p || !p.active) return;
    this.cross.setPosition(ptr.x / RES, ptr.y / RES); p.update(time, delta); this.updateFog(time, delta / 1000); this.banter.update(time);
    if (p.wiz) p.wiz.update(time, Math.min(delta, 50) / 1000);
    if (p.sophie) this.playBall(time, Math.min(delta, 50) / 1000, ptr);
    const over = this.againBox.contains(ptr.x / RES, ptr.y / RES) || (this.cardBox && this.cardBox.contains(ptr.x / RES, ptr.y / RES));
    if (!over && !p.sophie && (ptr.leftButtonDown() || time - this.clickAt < 300) && time >= this.fireCd) {
      const w = this.cameras.main.getWorldPoint(ptr.x, ptr.y); this.clickAt = -1e9;
      if (!p.wizard && Math.abs(w.x - p.x) < 20 && Math.abs(w.y - p.y) < 16) {          // close by: daggers
        this.fireCd = time + TUNE.meleeCooldown; p.combo = (p.combo + 1) % 3; p.action(p.ducking ? 8 : [9, 10, 11][p.combo], 170, w.x); this.pow(p.x + p.facing * 9, p.body.center.y - 4); Sound.sfx.pow(this.panOf(p.x));
      } else this.castFire(ptr);
    }
    const sx = CURTAIN.x0 + this.star.x / CURTAIN.k, sy = this.star.y / CURTAIN.k;
    for (const f of this.fireballs.getChildren().slice()) {
      if (Math.hypot(f.x - sx, f.y - sy) < 11) { this.sparkEm.explode(40, sx, sy); this.shockring(sx, sy, 0xffe6a0, 1.6); Sound.sfx.star(); this.fizzle(f); continue; }
      if (time - f.born > (f.life || TUNE.fireLife) || f.y > this.fy) { this.fizzle(f); continue; }
      f.glow.setPosition(f.x, f.y); f.light.setPosition(f.x, f.y); if (f.wild) p.wiz.trail(f); else this.trailEm.emitParticleAt(f.x, f.y, 2);
    }
  }
}
// the same moves, not a copy of them
for (const m of ['castFire', 'tryFog', 'updateFog', 'fizzle', 'killFire', 'flare', 'shockring', 'ring', 'dust', 'bootSpark', 'panOf', 'pow', 'swapHero', 'glowFor']) EndScene.prototype[m] = GameScene.prototype[m];
