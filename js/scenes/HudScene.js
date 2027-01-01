// Screen-space overlay: hearts, fog meter, candy canes, signs, crosshair, pause.
const TXT = { fontFamily: FONT, fontStyle: '700', resolution: RES, stroke: '#0a0a1c', strokeThickness: 0 };

class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    uiCamera(this);
    const W = VIEW_W, H = VIEW_H;
    this.W = W; this.H = H;

    // hearts
    this.hearts = [];
    for (let i = 0; i < TUNE.maxHp; i++) this.hearts.push(this.add.image(42 + i * 34, 40, 'heart', 0).setScale(3.2).setTint(0xb8a0a0));

    // what the one on the field has in hand: Sophie's kicks, or how soon the wizard can hop again
    this.fogName = this.add.text(30, 66, '', { ...TXT, fontStyle: '900', fontSize: '12px', color: '#dfe8ff' });
    this.fogBar = this.add.graphics();

    // the party: everyone's big move, all charging at once. Gold and bright means ready.
    // Painted once: Phaser works out every rounded corner of a Graphics again on every frame
    const card = (key, fill, edge, lw) => Paint.image(this, key, 158, 46, c => { c.beginPath(); c.roundRect(2, 2, 154, 42, 10); c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = edge; c.stroke(); }, { ox: 0, oy: 0, hd: 3 });
    card('hud-row', 'rgba(10,14,34,.55)', 'rgba(255,255,255,.14)', 1.2); card('hud-row-on', 'rgba(28,35,72,.85)', 'rgba(255,224,138,.9)', 2); Paint.image(this, 'hud-bar', 102, 10, c => { c.beginPath(); c.roundRect(0, 0, 102, 10, 5); c.fillStyle = 'rgba(4,6,15,.85)'; c.fill(); }, { ox: 0, oy: 0, hd: 3 });
    Paint.image(this, 'hud-fill', 100, 8, c => { c.beginPath(); c.roundRect(0, 0, 100, 8, 4); c.fillStyle = '#ffffff'; c.fill(); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 4, 100, 4); }, { ox: 0, oy: 0, hd: 3 });
    this.rows = [['wick', 'Wick', 'FOG', 'fog', 0x9fb4e4, 'wick'], ['sophie', 'Sophie', 'PURE JOY', 'joy', 0xffa850, 'sophie'], ['wizard', 'Wizard', 'THE FAIR', 'whirl', 0xc890ff, 'wiz']].map(([hero, name, move, key, tint, tex], i) => {
      const x = W - 178, y = 78 + i * 47, r = { hero, key, tint, x, y, box: this.add.image(x - 2, y - 2, 'hud-row').setOrigin(0), glow: this.add.image(x + 22, y + 21, 'glow').setScale(0.95).setTint(tint).setBlendMode('ADD').setAlpha(0) };
      r.face = this.add.image(x + 22, y + 39, tex, 16).setOrigin(0.5, tex === 'sophie' ? 35 / 40 : 29 / 32).setScale(1.55); r.name = this.add.text(x + 44, y + 4, name, { ...TXT, fontStyle: '900', fontSize: '13px', color: '#c4cad8' }); r.move = this.add.text(x + 146, y + 6, move, { ...TXT, fontStyle: '900', fontSize: '9px', color: '#9fb0c8' }).setOrigin(1, 0);
      this.add.image(x + 44, y + 24, 'hud-bar').setOrigin(0); r.bar = this.add.image(x + 45, y + 25, 'hud-fill').setOrigin(0); r.x1 = this.add.text(x - 15, y + 21, 'X', { ...TXT, fontStyle: '900', fontSize: '14px', color: '#1a1206', backgroundColor: '#ffc53a', padding: { x: 5, y: 1 } }).setOrigin(0.5); return r;
    });

    // candy canes
    const pill = this.add.graphics(); pill.fillStyle(0x0a0e22, 0.55).fillRoundedRect(W - 122, 20, 98, 42, 21).lineStyle(1.5, 0xffffff, 0.14).strokeRoundedRect(W - 122, 20, 98, 42, 21);
    this.caneIcon = this.add.image(W - 98, 41, 'cane').setScale(2.5);
    this.caneText = this.add.text(W - 78, 41, '0', { ...TXT, fontStyle: '900', fontSize: '24px', color: '#fff4dc' }).setOrigin(0, 0.5);

    // at Easter that corner counts eggs, and the egg itself knows when you're close to one
    this.warmEgg = this.add.image(W - 98, 41, 'egg1').setScale(2.2).setVisible(false); this.warmText = this.add.text(W - 134, 41, '', { ...TXT, fontStyle: '900', fontSize: '13px', color: '#9ad8ff', stroke: '#14203a', strokeThickness: 4 }).setOrigin(1, 0.5).setVisible(false);
    // whoever is in charge down there
    this.bossBar = this.add.graphics().setVisible(false); this.bossName = this.add.text(W / 2, H - 54, '', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '17px', color: '#ffe8b0', stroke: '#1a0a24', strokeThickness: 5, padding: { x: 8, y: 6 } }).setOrigin(0.5).setVisible(false);

    // level title banner
    this.banner = this.add.text(W / 2, H / 2 - 70, '', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '38px', color: '#d8ccb4', padding: { x: 14, y: 10 }, shadow: { color: '#000000', blur: 14, fill: true } }).setOrigin(0.5).setAlpha(0);

    // sign panel
    this.bannerLine = this.add.graphics().setAlpha(0);
    this.signBox = this.add.graphics().setVisible(false);
    this.signText = this.add.text(W / 2, 135, '', { ...TXT, fontSize: '18px', color: '#fff4dc', align: 'center', lineSpacing: 5, wordWrap: { width: 490 } }).setOrigin(0.5).setVisible(false);

    // pause + music indicators
    this.pauseShade = this.add.rectangle(W / 2, H / 2, W, H, 0x060818, 0.72).setVisible(false);
    this.pauseText = this.add.text(W / 2, H / 2 - 90, 'PAUSED', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '46px', color: '#d8ccb4', padding: { x: 14, y: 10 }, shadow: { color: '#000000', blur: 14, fill: true } }).setOrigin(0.5).setVisible(false);
    const menuItem = (y, label, fn) => {
      const t = this.add.text(W / 2, y, label, { ...TXT, fontStyle: '800', fontSize: '20px', color: '#e8e0c8', padding: { x: 20, y: 4 } }).setOrigin(0.5).setVisible(false).setInteractive({ useHandCursor: false });
      t.on('pointerover', () => t.setColor('#ffd86b')); t.on('pointerout', () => t.setColor('#e8e0c8'));
      t.on('pointerdown', fn); return t;
    };
    this.pauseMenu = [
      menuItem(H / 2 - 20, 'Resume  (Esc)', () => this.togglePause()),
      menuItem(H / 2 + 20, 'Restart level  (R)', () => this.restartLevel()),
      menuItem(H / 2 + 60, 'New run  (N)', () => this.newRun()),
      menuItem(H / 2 + 100, 'Back to title  (T)', () => this.toTitle()),
      this.songItem = menuItem(H / 2 + 150, '', () => this.nextSong()),
    ];
    this.musicText = this.add.text(W - 28, H - 24, '', { ...TXT, fontSize: '13px', color: '#9fb4dc' }).setOrigin(1, 1);

    // the Highland coo who cheers Wick on at the end of each level
    this.coo = this.add.container(W - 150, H + 160).setDepth(90);
    const cooImg = this.add.sprite(0, 0, 'coo', 0).setScale(3.6);
    this.cooBubble = this.add.graphics();
    this.cooText = this.add.text(-160, -98, '', { ...TXT, fontStyle: '800', fontSize: '18px', color: '#2a1810', align: 'center', wordWrap: { width: 240 } }).setOrigin(0.5);
    this.coo.add([this.cooBubble, this.cooText, cooImg]);
    this.time.addEvent({ delay: 1800, loop: true, callback: () => { cooImg.setFrame(1); this.time.delayedCall(140, () => cooImg.setFrame(0)); } });

    this.cross = this.add.image(W / 2, H / 2, 'crosshair').setDepth(100);

    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-R', () => this.restartLevel());
    this.input.keyboard.on('keydown-T', () => this.toTitle());
    this.input.keyboard.on('keydown-N', () => this.newRun());
    this.input.keyboard.on('keydown-M', () => { const on = Sound.toggleMusic(); this.musicText.setText(on ? '' : 'MUSIC OFF'); });

    this.registry.events.on('changedata', this.onData, this);
    this.events.once('shutdown', () => this.registry.events.off('changedata', this.onData, this));
    ['hp', 'fog', 'joy', 'hero', 'canes', 'chapter', 'basket', 'warm', 'boss', 'sign'].forEach(k => this.onData(null, k, this.registry.get(k)));
    if (this.registry.get('levelTitle')) this.onData(null, 'levelTitle', this.registry.get('levelTitle'));
  }

  onData(parent, key, value) {
    if (key === 'hp') {
      // value is in half hearts. frames: 0 full, 1 empty, 2 half
      const worth = f => (f === 0 ? 2 : f === 2 ? 1 : 0);
      this.hearts.forEach((h, i) => {
        const v = value - i * 2; const frame = v >= 2 ? 0 : v === 1 ? 2 : 1;
        const dropped = worth(frame) < worth(h.frame.name);
        h.setFrame(frame);
        if (dropped) this.tweens.add({ targets: h, scale: 4.2, duration: 90, yoyo: true });
      });
    }
    if (key === 'fog' || key === 'kicks' || key === 'joy') this.drawFog();
    if (key === 'hero' || key === 'whirl' || key === 'blink') this.drawFog();
    if (key === 'chapter') { const e = value === 'easter'; this.caneIcon.setVisible(!e); this.warmEgg.setVisible(e); this.warmText.setVisible(e); this.caneText.setFontSize(e ? 17 : 24).setText(String(this.registry.get('canes') || 0)); if (e) this.onData(null, 'basket', this.registry.get('basket')); }
    if (key === 'basket' && value) { this.caneText.setText(`${value.got}/${value.of}`); this.tweens.killTweensOf(this.warmEgg); this.tweens.add({ targets: this.warmEgg, scale: { from: 3, to: 2.2 }, duration: 260, ease: 'Back.out' }); }
    if (key === 'warm') { const w = value ?? -1; this.warm = w; this.warmEgg.setTexture(w < 0 ? 'egg3' : w < 3 ? 'egg1' : w < 7 ? 'egg2' : 'egg0'); this.warmText.setText(w <= 0 ? '' : w < 3 ? 'cold' : w < 6 ? 'warmer' : w < 9 ? 'warm!' : 'HOT!').setColor(w < 3 ? '#9ad8ff' : w < 6 ? '#ffe08a' : w < 9 ? '#ffae5a' : '#ff6a6a'); }
    if (key === 'boss') { const on = !!value, g = this.bossBar.clear().setVisible(on), w = 420, x = this.W / 2 - w / 2, y = this.H - 36; this.bossName.setVisible(on); if (on) { this.bossName.setText(value.name); g.fillStyle(0x140820, 0.85).fillRoundedRect(x - 4, y - 4, w + 8, 18, 9); if (value.q > 0.02) g.fillStyle(value.shield ? 0x7cc8e8 : 0xe0487a, 1).fillRoundedRect(x, y, w * value.q, 10, 5); [1 / 3, 2 / 3].forEach(k => g.fillStyle(0x140820, 1).fillRect(x + w * k - 1.5, y - 1, 3, 12)); } }
    if (key === 'list') this.showList(!!value);
    if (key === 'canes' && this.registry.get('chapter') !== 'easter') { this.caneText.setText(String(value || 0)); if (value) this.tweens.add({ targets: this.caneIcon, scale: { from: 3.4, to: 2.5 }, duration: 260, ease: 'Back.out' }); }
    if (key === 'sign') {
      const on = !!value;
      this.signBox.setVisible(on); this.signText.setVisible(on).setText(value || '');
      if (on) {
        const w = this.signText.width + 56, h = this.signText.height + 34, x = this.W / 2 - w / 2, y = 135 - h / 2; this.signBox.clear();
        this.signBox.fillStyle(0x0a0e22, 0.82).fillRoundedRect(x, y, w, h, 16);
        this.signBox.lineStyle(1.5, 0x7a6a4c, 0.8).strokeRoundedRect(x, y, w, h, 16);
        [this.signBox, this.signText].forEach(o => { o.setAlpha(0); this.tweens.killTweensOf(o); this.tweens.add({ targets: o, alpha: 1, duration: 160 }); });
      }
    }
    if (key === 'party') this.drawParty(value);
    if (key === 'cheer' && value) this.cheer(value.text);
    if (key === 'levelTitle' && value) {
      this.banner.setText(value).setAlpha(0).setY(this.H / 2 - 60);
      const w = this.banner.width / 2, g = this.bannerLine.clear(); [-1, 1].forEach(d => g.fillGradientStyle(0xffd86b, 0xffd86b, 0xffd86b, 0xffd86b, d < 0 ? 0 : 0.9, d < 0 ? 0.9 : 0, d < 0 ? 0 : 0.9, d < 0 ? 0.9 : 0).fillRect(d < 0 ? this.W / 2 - w : this.W / 2, this.H / 2 - 40, w, 1.5));
      this.tweens.killTweensOf([this.banner, this.bannerLine]);
      this.bannerLine.setAlpha(0);
      this.tweens.add({ targets: this.bannerLine, alpha: 1, duration: 600, hold: 1800, yoyo: true });
      this.tweens.add({ targets: this.banner, alpha: 1, y: this.H / 2 - 70, duration: 600, ease: 'Quad.out', hold: 1800, yoyo: true });
    }
  }

  // the mini game: clock on top, presents under it, and the count at the end
  drawParty(v) {
    const { W, H } = this;
    if (!this.pt) {
      const t = (y, size, color, o = {}) => this.add.text(W / 2, y, '', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: size + 'px', color, align: 'center', padding: { x: 20, y: 12 }, shadow: { color: '#000000', blur: 14, fill: true }, ...o }).setOrigin(0.5).setDepth(95);
      this.pt = { shade: this.add.rectangle(W / 2, H / 2, W, H, 0x060818, 0.6).setDepth(94), clock: t(44, 44, '#ffe08a'), count: t(88, 24, '#ffffff', { fontFamily: FONT }), big: t(H / 2 - 30, 130, '#ffe08a'), tally: t(H / 2 - 40, 150, '#ffe08a'), say: t(H / 2 + 112, 24, '#ffffff', { fontFamily: FONT, lineSpacing: 6 }) }; this.shownK = 0;
    }
    const q = this.pt; if (!v) { Object.values(q).forEach(o => o.setVisible(false)); return; }
    const over = v.tally != null; q.shade.setVisible(over); q.tally.setVisible(over); q.say.setVisible(over); q.clock.setVisible(!over).setText(String(v.left)).setColor(v.left <= 5 ? '#ff7a6a' : '#ffe08a'); q.count.setVisible(!over).setText(v.count + ' unwrapped');
    if (v.text) { q.big.setVisible(true).setText(v.text).setAlpha(1).setScale(1.5).setFontSize(v.text.length > 2 ? 84 : 130); this.tweens.killTweensOf(q.big); this.tweens.add({ targets: q.big, scale: 1, duration: 200, ease: 'Back.out' }); this.tweens.add({ targets: q.big, alpha: 0, delay: 480, duration: 240 }); } else if (v.text === '' || over) q.big.setVisible(false);
    if (over) { const c = { n: 0 }; q.tally.setText('0'); q.say.setText('').setAlpha(1); let last = 0; this.tweens.add({ targets: c, n: v.tally, duration: 1500, ease: 'Cubic.out', onUpdate: () => { q.tally.setText(String(Math.round(c.n))); if (this.time.now > last + 55) { last = this.time.now; Sound.sfx.tick(); } }, onComplete: () => { q.tally.setText(String(v.tally)); q.say.setText('presents unwrapped, out of ' + v.of + '\n' + v.say); Sound.sfx.solve(); this.tweens.add({ targets: q.tally, scale: { from: 1.25, to: 1 }, duration: 300, ease: 'Back.out' }); } }); }
  }

  // what he dropped on the way out
  showList(on) {
    if (this.list) { const l = this.list; this.list = null; this.tweens.add({ targets: l, y: this.H + 320, angle: 14, duration: 500, ease: 'Back.in', onComplete: () => l.destroy() }); } if (!on) return;
    const owed = Easter.found(this.registry, 'bunny'), k = 'the-list', add = (y, str, o = {}) => this.add.text(o.x ?? -128, y, str, { ...TXT, fontFamily: FONT, fontStyle: '800', fontSize: '17px', color: '#3a2a20', ...o }).setOrigin(o.ox ?? 0, 0.5); Paint.image(this, k, 330, 390, c => { c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 18; Paint.rr(c, 12, 10, 306, 366, 5, '#fbf1d8'); c.shadowBlur = 0; for (let y = 92; y < 360; y += 27) Paint.line(c, [[26, y], [304, y]], 0.6, 'rgba(90,120,170,.3)'); Paint.blob(c, 268, 344, 23, 23, '#a02838'); Paint.blob(c, 268, 344, 17, 17, '#c03a4c'); }, { ox: 0, oy: 0, hd: 2 });
    const cross = (y, w) => this.add.rectangle(-106 + w / 2, y, w, 3, 0xa02838).setAngle(-2), l = this.list = this.add.container(this.W / 2, this.H + 300).setDepth(97).setAngle(-5); l.add([this.add.image(0, 0, k), add(-146, 'HOLIDAYS TO ACQUIRE', { x: 0, ox: 0.5, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '20px', color: '#7a1a2a' }), add(-104, '1.  Christmas'), cross(-103, 92), add(-77, '2.  Easter'), cross(-76, 66), add(-104, 'who did this??', { x: 22, fontSize: '13px', color: '#c03a4c' }), add(-77, owed ? `${owed} ${owed > 1 ? 'bunnies' : 'bunny'} OWED!!` : 'my EGGS!!', { x: 22, fontSize: '13px', color: '#c03a4c' }), add(-50, '3.  (soda stain)', { color: '#a88a6a' }), add(-23, '4.  (bigger soda stain)', { color: '#a88a6a' }), add(22, 'THE OTHER LIST', { x: 0, ox: 0.5, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '17px', color: '#7a1a2a' }), add(58, 'the small one in the hood'), add(85, 'the tall one. DO NOT TOUCH THE BALL', { fontSize: '14px' }), add(112, 'the one with the hat (get name)'), add(150, '- Mr. Big', { fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '18px' }), this.add.text(103, 149, 'B', { ...TXT, fontFamily: FONT_TITLE, fontStyle: '900', fontSize: '24px', color: '#ffe0d0' }).setOrigin(0.5)]);
    this.tweens.add({ targets: l, y: this.H / 2, duration: 620, ease: 'Back.out' });
  }

  cheer(text) {
    const { W, H } = this;
    this.cooText.setText(text);
    const b = this.cooText, cx = this.cooText.x, cy = this.cooText.y;
    const w = Math.max(160, b.width + 36), h = b.height + 28;
    this.cooBubble.clear();
    this.cooBubble.fillStyle(0xf4eedc, 1); this.cooBubble.fillRoundedRect(cx - w / 2, cy - h / 2, w, h, 10);
    this.cooBubble.fillTriangle(cx + w / 2 - 30, cy + h / 2 - 2, cx + w / 2 - 6, cy + h / 2 - 2, cx + w / 2 + 14, cy + h / 2 + 22);
    this.cooBubble.lineStyle(3, PAL.gold1); this.cooBubble.strokeRoundedRect(cx - w / 2, cy - h / 2, w, h, 10);
    this.tweens.killTweensOf(this.coo);
    this.coo.setPosition(W - 150, H + 160).setAngle(0);
    this.tweens.add({ targets: this.coo, y: H - 80, duration: 450, ease: 'Back.out' });
    this.tweens.add({ targets: this.coo, angle: { from: -3, to: 3 }, duration: 260, yoyo: true, repeat: 3, delay: 450 });
    this.tweens.add({ targets: this.coo, y: H + 160, duration: 400, ease: 'Back.in', delay: 2700 });
    this.time.delayedCall(200, () => Sound.sfx.moo());
  }

  // one meter: his fog filling up, or her kicks left in this run of the ball
  drawFog() {
    const get = (k, d) => this.registry.get(k) ?? d, hero = get('hero', 'wick'), so = hero === 'sophie', wz = hero === 'wizard', v = so ? get('kicks', 0) / SOPHIE.kicks : get('blink', 1), g = this.fogBar; g.clear(); this.fogName.setText(so ? 'KICKS' : wz ? 'TELEPORT' : '');
    if (so || wz) {
      const x = so ? 78 : 102, y = 70, w = 122, h = 9; g.fillStyle(0x0a0e22, 0.7).fillRoundedRect(x - 2, y - 2, w + 4, h + 4, 6.5);
      if (v > 0.06) { g.fillStyle(v >= 1 ? 0x8fa4c0 : 0x56648a).fillRoundedRect(x, y, w * v, h, 4.5); g.fillStyle(0xffffff, 0.45).fillRoundedRect(x + 3, y + 1.4, Math.max(1, w * v - 6), 2.4, 1.2); }
      if (so) for (let i = 1; i < SOPHIE.kicks; i++) g.fillStyle(0x0a0e22, 1).fillRect(x + w * i / SOPHIE.kicks - 1.5, y - 1, 3, h + 2);
    }
    const next = PARTY_ORDER[(PARTY_ORDER.indexOf(hero) + 1) % PARTY_ORDER.length];
    for (const r of this.rows) {
      const q = get(r.key, 1), on = r.hero === hero, ready = q >= 1, { x, y } = r; r.x1.setVisible(r.hero === next); if (r.was === q && r.on === on) continue;
      r.box.setTexture(on ? 'hud-row-on' : 'hud-row'); r.bar.setVisible(q > 0.02).setDisplaySize(Math.max(3, 100 * q), 8).setTint(ready ? r.tint : 0x56648a);
      r.face.setAlpha(on || ready ? 1 : 0.55); r.name.setColor(on ? '#ffffff' : '#c4cad8'); r.move.setColor(ready ? '#ffe08a' : '#7f8ba6');
      if (r.ready !== ready) { this.tweens.killTweensOf(r.glow); if (ready) { r.glow.setAlpha(0.75); this.tweens.add({ targets: r.glow, alpha: 0.28, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); if (r.was != null) this.tweens.add({ targets: r.face, scale: { from: 2.1, to: 1.55 }, duration: 380, ease: 'Back.out' }); } else r.glow.setAlpha(0); }
      r.was = q; r.on = on; r.ready = ready;
    }
  }

  get paused() { return this.scene.isPaused('Game'); }

  // once there's a carol in the songbook, the pause menu can play it anywhere
  songLabel() { const n = Secrets.owned(this.registry), q = n.find(x => x[0] === this.registry.get('tune')); this.songItem.setText(`Music: ${q ? q[1] : "the level's own"}   (${n.length} of ${SONGBOOK.length} found)`).setVisible(this.paused && n.length > 0); }
  nextSong() {
    const n = [null, ...Secrets.owned(this.registry).map(q => q[0])], at = Math.max(0, n.indexOf(this.registry.get('tune') ?? null)); this.registry.set('tune', n[(at + 1) % n.length]);
    Sound.play(Secrets.tune(this.registry, this.scene.get('Game').levelIndex)); this.songLabel();
  }

  setPauseUi(on) {
    this.pauseShade.setVisible(on); this.pauseText.setVisible(on);
    this.pauseMenu.forEach(m => m.setVisible(on).setColor('#e8e0c8')); this.songItem.setVisible(false); if (on) this.songLabel();
  }

  togglePause() {
    if (!this.scene.isActive('Game') && !this.paused) return;
    if (this.paused) { this.scene.resume('Game'); this.setPauseUi(false); }
    else { this.scene.pause('Game'); this.setPauseUi(true); }
  }

  restartLevel() {
    if (!this.paused) return;
    const g = this.scene.get('Game');
    this.setPauseUi(false);
    g.scene.restart({ level: g.levelIndex, party: g.party });     // restart() also un-pauses
  }

  newRun() {
    if (!this.paused) return;
    const g = this.scene.get('Game');
    const first = chapterStart(g.levelIndex); freshRun(this.registry, first);
    this.setPauseUi(false);
    g.scene.restart({ level: first });
  }

  toTitle() {
    if (!this.paused) return;
    Sound.play('title');
    this.scene.stop('Game');
    this.scene.start('Title');                    // replaces this HUD scene
  }

  update() {
    const p = this.input.activePointer;
    if (this.warm > 0) this.warmEgg.setAngle(Math.sin(this.time.now / (260 - this.warm * 20)) * this.warm * 1.8); else this.warmEgg.setAngle(0);
    this.cross.setPosition(p.x / RES, p.y / RES).setScale(p.isDown ? 0.84 : 1).setAngle(this.time.now * 0.02);
  }
}
