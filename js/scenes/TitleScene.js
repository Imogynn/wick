// Moonlit mountains, drifting layers, snowy ledge and snowfall: the backdrop of the title and the ending.
function nightScape(scene, theme) {
  const T = THEMES[theme], W = VIEW_W, H = VIEW_H, k = 'scape' + theme + ':', tex = scene.textures;
  if (!tex.exists(k + 'sky')) {
    Paint.bake(scene, k + 'sky', WorldArt.sky(W * 2, H * 2, T), W, H);
    [0, 1, 2].forEach(i => Paint.bake(scene, k + i, WorldArt.strip(560, 270, T, i), 1120, 540));
    const cv = Paint.canvas(W * 2, 220), c = cv.getContext('2d'); c.scale(2, 2); c.beginPath(); c.moveTo(0, 110); for (let x = 0; x <= W; x += 3) c.lineTo(x, 34 - Paint.noise(x / 120, 5) * 16 - Paint.noise(x / 30, 6) * 3); c.lineTo(W, 110); c.fillStyle = Paint.lin(c, 0, 14, 0, 100, ['#f4f8ff', '#8fa8e0', '#26386c', '#0c1430']); c.fill();
    Paint.bake(scene, k + 'ledge', cv, W, 110);
  }
  scene.add.image(0, 0, k + 'sky').setOrigin(0);
  const par = [0, 1, 2].map(i => scene.add.image(-80, i * 6, k + i).setOrigin(0).setTint(T.day ? 0xffffff : 0xa4a8b8));
  const mist = scene.add.tileSprite(W / 2, 430, W, 128, 'mist').setTint(T.mist).setAlpha(0.35).setBlendMode('SCREEN');
  scene.add.image(0, 432, k + 'ledge').setOrigin(0).setTint(T.day ? 0x7cc45a : 0x6c7284);
  if (T.day) scene.add.graphics().fillGradientStyle(0x6cbc4c, 0x6cbc4c, 0x3c8a40, 0x3c8a40, 0, 0, 1, 1).fillRect(0, 462, W, 30).fillGradientStyle(0x3c8a40, 0x3c8a40, 0x2a6a36, 0x2a6a36, 1).fillRect(0, 492, W, 60);
  const snow = (n, s, v, d) => scene.add.particles(0, 0, 'px', { x: { min: -20, max: W + 160 }, y: -10, lifespan: 16000, speedY: { min: v, max: v * 1.7 }, speedX: { min: -34, max: -8 }, scale: { min: s * 0.5, max: s }, alpha: { min: 0.35, max: 0.95 }, frequency: n, advance: 14000 }).setDepth(d);
  if (T.day) { snow(500, 1.6, 20, 0).setParticleTint(T.petal); snow(1400, 2.8, 30, 5).setParticleTint(T.petal); } else { snow(110, 0.8, 34, 0); snow(700, 2.6, 60, 5); }
  return time => { par.forEach((p, i) => { p.x = -80 + Math.sin(time / 9000) * (6 + i * 13); }); mist.tilePositionX = time * 0.012; };
}

class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    this.started = false;
    uiCamera(this); Gfx.grade(this);
    const W = VIEW_W, H = VIEW_H;
    this.cameras.main.setBackgroundColor(PAL.abyss0);
    this.scape = nightScape(this, 0);

    // Wick and the candle, sharing a snowy ledge
    this.add.image(672, 372, 'glow').setScale(8).setTint(0xff8a30).setAlpha(0.26).setBlendMode('ADD');
    this.halo = this.add.image(742, 352, 'glow').setScale(4.2).setTint(0xff9a40).setAlpha(0.6).setBlendMode('ADD');
    this.add.image(742, 467, 'shadow').setScale(3.4, 2.4); this.add.image(632, 467, 'shadow').setScale(3.4, 2.4);
    this.add.sprite(742, 468, 'candleBig', 1).setOrigin(0.5, 1).setScale(5.6).play('candle-big');
    this.cloak = new Cloak(this, { scale: 6.4, depth: 0 });
    this.soph = this.add.sprite(626, 468, 'sophieBig', 0).setOrigin(0.5, 35 / 40).setScale(6.4).play('sophie-big'); this.sball = this.add.image(560, 452, 'ball', 0).setScale(5.2).setRotation(0.3);
    this.wiz = this.add.sprite(632, 468, 'wizBig', 0).setOrigin(0.5, 29 / 32).setScale(6.4).play('wiz-big');
    this.wick = this.add.sprite(632, 468, 'wickBig', 0).setOrigin(0.5, 29 / 32).setScale(6.4).play('wick-big');
    this.add.particles(742, 336, 'px', { speedY: { min: -46, max: -16 }, speedX: { min: -14, max: 14 }, lifespan: 2200, scale: { start: 1, end: 0 }, tint: [0xffd86b, 0xff8a30], frequency: 150, blendMode: 'ADD' });

    const title = this.add.text(278, 120, 'Wick', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '124px', color: '#d8ccb4', padding: { x: 34, y: 20 }, shadow: { color: '#a0461a', blur: 26, fill: true } }).setOrigin(0.5);
    const g = title.context.createLinearGradient(0, 30, 0, title.height); g.addColorStop(0.1, '#e9e2d2'); g.addColorStop(0.5, '#b09a78'); g.addColorStop(0.95, '#6e3a22'); title.setFill(g);
    this.add.text(278, 202, 'and friends save the holidays!', { ...TXT, fontFamily: FONT_TITLE, fontSize: '23px', color: '#9aa4ba', padding: { x: 10, y: 8 }, shadow: { color: '#0a1030', blur: 10, fill: true } }).setOrigin(0.5);

    // the card on the left belongs to whoever is standing in the snow; X swaps them
    const CARDS = {
      wick: [['A  D', 'move'], ['SPACE', 'jump, and again in mid-air'], ['S', 'duck'], ['LEFT CLICK', 'firebolt'], ['RIGHT CLICK', 'fog cloud'], ['GET CLOSE', 'daggers']],
      sophie: [['A  D', 'move. Run at walls!'], ['SPACE', 'jump, then dash twice'], ['S', 'block, or hook a ledge'], ['LEFT CLICK', 'kick, up to six bounces'], ['RIGHT CLICK', 'pure joy'], ['GET CLOSE', 'cricket bat']],
      wizard: [['A  D', 'move, in large boots'], ['SPACE', 'jump, and again in mid-air'], ['LEFT CLICK', 'wild magic, or pie'], ['RIGHT CLICK', 'teleport, mostly'], ['BOTH CLICKS', 'the whole fair'], ['SPARE HAND', 'fetches, lights, points']],
    };
    const panel = this.add.graphics(); panel.fillStyle(0x080c20, 0.5).fillRoundedRect(98, 236, 360, 226, 18).lineStyle(1.2, 0xffffff, 0.12).strokeRoundedRect(98, 236, 360, 226, 18);
    const who = this.add.text(278, 254, '', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '17px', color: '#ffe08a', padding: { x: 8, y: 4 } }).setOrigin(0.5);
    const row = (k, v, y, hot) => { const key = this.add.text(172, y, k, { ...TXT, fontStyle: '900', fontSize: hot ? '15px' : '12px', color: hot ? '#1a1206' : '#d8ccb4' }).setOrigin(0.5).setDepth(1), w = key.width + 18, h = hot ? 23 : 20, g = this.add.graphics(); g.fillStyle(hot ? 0xffc53a : 0x1c1f2a, 1).fillRoundedRect(172 - w / 2, y - h / 2, w, h, 4).lineStyle(hot ? 1.6 : 1, hot ? 0xfff2b8 : 0x7a6a4c, 0.9).strokeRoundedRect(172 - w / 2, y - h / 2, w, h, 4); return [key, g, this.add.text(238, y, v, { ...TXT, fontStyle: hot ? '900' : '700', fontSize: '16px', color: hot ? '#ffd24a' : '#c4cad8' }).setOrigin(0, 0.5)]; };
    const glow = this.add.image(172, 424, 'glow').setScale(0.95).setTint(0xffb020).setBlendMode('ADD').setAlpha(0.5); this.tweens.add({ targets: glow, alpha: 0.12, scale: 1.25, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const xs = row('X', '', 424, true); row('M   ESC', 'music, pause', 447); let card = [];
    this.show = hero => {
      this.hero = hero; this.registry.set('hero', hero); const next = { wick: 'Sophie', sophie: 'the Wizard', wizard: 'Wick' }[hero]; card.flat().forEach(o => o.destroy()); card = CARDS[hero].map(([k, v], i) => row(k, v, 279 + i * 23.6)); who.setText({ wick: 'Wick', sophie: 'Sophie', wizard: 'The Wizard' }[hero]); xs[2].setText('play as ' + next);
      this.wick.setVisible(hero === 'wick'); this.cloak.g.setVisible(hero === 'wick'); this.soph.setVisible(hero === 'sophie'); this.sball.setVisible(hero === 'sophie'); this.wiz.setVisible(hero === 'wizard');
    };
    this.show(this.registry.get('hero') || 'wick');
    this.input.keyboard.on('keydown-X', () => { if (this.started) return; Sound.init(); Sound.sfx.swap(); this.show(PARTY_ORDER[(PARTY_ORDER.indexOf(this.hero) + 1) % 3]); const t = { wick: this.wick, sophie: this.soph, wizard: this.wiz }[this.hero]; this.tweens.killTweensOf(t); t.setScale(6.4); this.tweens.add({ targets: t, scaleY: { from: 5.5, to: 6.4 }, scaleX: { from: 7.1, to: 6.4 }, duration: 260, ease: 'Back.out' }); });

    this.residents();

    // for now you can go straight to Easter, or to the end of Christmas
    const pc = this.add.image(862, 96, 'postcard').setScale(0.95).setAngle(6); this.tweens.add({ targets: pc, angle: 2, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); this.pcBox = new Phaser.Geom.Rectangle(788, 42, 150, 148);
    [['E', 'straight to Easter', 164], ['K', 'skip to the end of Christmas', 188]].forEach(([k, v, y]) => this.add.text(938, y, `${k}   ${v}`, { ...TXT, fontStyle: '900', fontSize: '13px', color: '#ffe8b0', stroke: '#0a0a1c', strokeThickness: 4 }).setOrigin(1, 0.5));
    this.input.keyboard.once('keydown-E', () => this.begin(XMAS)); this.input.keyboard.once('keydown-K', () => this.begin('end'));

    const go = this.add.text(278, 490, 'Click to begin', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '24px', color: '#d8ccb4', padding: { x: 14, y: 8 }, shadow: { color: '#a0461a', blur: 12, fill: true } }).setOrigin(0.5);
    this.tweens.add({ targets: go, alpha: 0.35, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.input.mouse.disableContextMenu();
    this.input.once('pointerdown', p => this.begin(this.pcBox.contains(p.x / RES, p.y / RES) ? XMAS : undefined));
    this.input.keyboard.once('keydown-SPACE', () => this.begin());
    this.input.keyboard.once('keydown-ENTER', () => this.begin());
    if (/[?&]autostart/.test(location.search)) this.time.delayedCall(100, () => this.begin());
  }

  // everyone you've ever saved has moved in: toys along the back, bunnies wherever they like
  residents() {
    const have = Keepsakes.load(), toys = LEVELS.map((l, i) => have.includes(l.key + ':stuffy') ? i : -1).filter(i => i >= 0), bunnies = have.filter(k => k.includes(':bunny')), gold = have.filter(k => k.endsWith(':gold')).length;
    toys.forEach((n, i) => { const x = 806 + i * 27, y = 470 - (i % 2) * 5; this.add.image(x, y, 'shadow').setScale(1.5, 1.2).setAlpha(0.6); const q = this.add.image(x, y, 'stuffy' + n).setOrigin(0.5, 27 / 36).setScale(1.9).setTint(0xd8d4ec); this.tweens.add({ targets: q, angle: { from: -3, to: 3 }, duration: 1500 + i * 170, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); });
    for (let i = 0; i < gold; i++) this.add.image(676 + i * 17, 474, 'eggGold').setScale(1).setAngle(i * 9 - 8);
    bunnies.slice(0, 12).forEach((k, i) => { const lo = 500, hi = 930, q = this.add.image(lo + Paint.hash(i, 71) * (hi - lo), 492 + (i % 4) * 9, 'bunny', 0).setOrigin(11 / 24, 21 / 24).setScale(1.9 + (i % 4) * 0.16).setTint(0xdcd8f0).setDepth(2 + (i % 4) * 0.1); q.home = q.y; q.setFlipX(i % 2 === 1);
      const hop = () => { const dx = (q.flipX ? -1 : 1) * Phaser.Math.Between(16, 34); if (Math.random() < 0.3 || q.x + dx < lo || q.x + dx > hi) { q.setFlipX(!q.flipX); return this.time.delayedCall(Phaser.Math.Between(500, 2400), hop); } q.setFrame(3); this.tweens.add({ targets: q, x: q.x + dx, duration: 340 }); this.tweens.add({ targets: q, y: q.home - 20, duration: 170, yoyo: true, ease: 'Quad.out', onComplete: () => { q.setFrame(0); if (Math.random() < 0.4) this.time.delayedCall(260, () => q.active && q.setFrame(1).setFrame(Math.random() < 0.5 ? 1 : 0)); this.time.delayedCall(Math.random() < 0.5 ? 60 : Phaser.Math.Between(700, 3200), hop); } }); };
      this.time.delayedCall(300 + i * 260, hop); });
  }

  update(time, delta) {
    this.scape(time);
    this.cloak.update(622, 390, 1, delta / 1000, 1, 468);
    this.halo.setAlpha(0.5 + Math.sin(time / 90) * 0.05 + Math.sin(time / 37) * 0.04);
  }

  begin(where) {
    if (this.started) return; this.started = true;
    Sound.init();
    Sound.sfx.candle();
    const level = typeof where === 'number' ? where : START_LEVEL; freshRun(this.registry, 0);
    this.cameras.main.fadeOut(400, 5, 7, 13);
    this.cameras.main.once('camerafadeoutcomplete', () => where === 'end' ? this.scene.start('End') : this.scene.start('Game', { level, party: /[?&]party/.test(location.search) }));
  }
}
