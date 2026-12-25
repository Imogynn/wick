// Screen-space overlay: hearts, fog meter, candy canes, signs, crosshair, pause.
class HudScene extends Phaser.Scene {
  constructor() { super('Hud'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.W = W; this.H = H;

    // falling snow motes drifting down through grates in the ceiling
    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: W }, y: -8, lifespan: 12000, speedY: { min: 14, max: 34 }, speedX: { min: -10, max: 10 },
      scale: { min: 1, max: 2.5 }, alpha: { start: 0.35, end: 0 }, tint: [0xc8d4ec, 0x9fb4dc], frequency: 260,
    });

    // hearts
    this.hearts = [];
    for (let i = 0; i < TUNE.maxHp; i++) this.hearts.push(this.add.image(28 + i * 36, 28, 'heart', 0).setScale(4).setOrigin(0, 0));

    // fog meter
    this.add.text(28, 70, 'FOG', { fontFamily: FONT, fontSize: '12px', color: '#8ea4cc' });
    this.fogBar = this.add.graphics();
    this.fogLabel = this.add.text(208, 70, '', { fontFamily: FONT, fontSize: '10px', color: '#a8fff0' });

    // candy canes
    this.add.image(W - 120, 26, 'cane').setScale(3).setOrigin(0, 0);
    this.caneText = this.add.text(W - 88, 36, 'x 0', { fontFamily: FONT, fontSize: '16px', color: '#e8e0c8' });

    // level title banner
    this.banner = this.add.text(W / 2, H / 2 - 70, '', { fontFamily: FONT, fontSize: '22px', color: '#ffd86b', stroke: '#05070d', strokeThickness: 6 }).setOrigin(0.5).setAlpha(0);

    // sign panel
    this.signBox = this.add.graphics().setVisible(false);
    this.signText = this.add.text(W / 2, 135, '', { fontFamily: FONT, fontSize: '13px', color: '#e8e0c8', align: 'center', lineSpacing: 10, wordWrap: { width: W - 220 } }).setOrigin(0.5).setVisible(false);

    // pause + music indicators
    this.pauseShade = this.add.rectangle(W / 2, H / 2, W, H, PAL.abyss0, 0.6).setVisible(false);
    this.pauseText = this.add.text(W / 2, H / 2 - 90, 'PAUSED', { fontFamily: FONT, fontSize: '28px', color: '#ffd86b', stroke: '#05070d', strokeThickness: 6 }).setOrigin(0.5).setVisible(false);
    const menuItem = (y, label, fn) => {
      const t = this.add.text(W / 2, y, label, { fontFamily: FONT, fontSize: '16px', color: '#e8e0c8', stroke: '#05070d', strokeThickness: 4 }).setOrigin(0.5).setVisible(false).setInteractive({ useHandCursor: false });
      t.on('pointerover', () => t.setColor('#ffd86b')); t.on('pointerout', () => t.setColor('#e8e0c8'));
      t.on('pointerdown', fn); return t;
    };
    this.pauseMenu = [
      menuItem(H / 2 - 20, 'ESC  resume', () => this.togglePause()),
      menuItem(H / 2 + 20, 'R    restart level', () => this.restartLevel()),
      menuItem(H / 2 + 60, 'N    new run', () => this.newRun()),
      menuItem(H / 2 + 100, 'T    back to title', () => this.toTitle()),
    ];
    this.musicText = this.add.text(W - 28, H - 24, '', { fontFamily: FONT, fontSize: '10px', color: '#4a6fb0' }).setOrigin(1, 1);

    // the Highland coo who cheers Wick on at the end of each level
    this.coo = this.add.container(W - 150, H + 160).setDepth(90);
    const cooImg = this.add.sprite(0, 0, 'coo', 0).setScale(4);
    this.cooBubble = this.add.graphics();
    this.cooText = this.add.text(-150, -92, '', { fontFamily: FONT, fontSize: '14px', color: '#1a0f0f', align: 'center', wordWrap: { width: 230 } }).setOrigin(0.5);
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
    ['hp', 'fog', 'canes', 'sign'].forEach(k => this.onData(null, k, this.registry.get(k)));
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
        if (dropped) this.tweens.add({ targets: h, scale: 5, duration: 90, yoyo: true });
      });
    }
    if (key === 'fog') this.drawFog(value);
    if (key === 'canes') this.caneText.setText('x ' + (value || 0));
    if (key === 'sign') {
      const on = !!value;
      this.signBox.setVisible(on); this.signText.setVisible(on).setText(value || '');
      if (on) {
        const b = this.signText.getBounds(); this.signBox.clear();
        this.signBox.fillStyle(PAL.abyss1, 0.92); this.signBox.fillRoundedRect(b.x - 24, b.y - 18, b.width + 48, b.height + 36, 6);
        this.signBox.lineStyle(3, PAL.blue1); this.signBox.strokeRoundedRect(b.x - 24, b.y - 18, b.width + 48, b.height + 36, 6);
        this.signBox.lineStyle(2, PAL.gold0); this.signBox.strokeRoundedRect(b.x - 18, b.y - 12, b.width + 36, b.height + 24, 4);
      }
    }
    if (key === 'cheer' && value) this.cheer(value.text);
    if (key === 'levelTitle' && value) {
      this.banner.setText(value).setAlpha(0).setY(this.H / 2 - 60);
      this.tweens.killTweensOf(this.banner);
      this.tweens.add({ targets: this.banner, alpha: 1, y: this.H / 2 - 70, duration: 600, ease: 'Quad.out', hold: 1800, yoyo: true });
    }
  }

  cheer(text) {
    const { W, H } = this;
    this.cooText.setText(text);
    const b = this.cooText.getBounds(), cx = this.cooText.x, cy = this.cooText.y;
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

  drawFog(v) {
    const g = this.fogBar; g.clear();
    const x = 80, y = 70, w = 116, h = 14;
    g.fillStyle(PAL.abyss0, 0.9); g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(PAL.blue0); g.fillRect(x, y, w, h);
    g.fillStyle(v >= 1 ? 0xc8d4ec : PAL.blue2); g.fillRect(x, y, Math.round(w * v), h);
    this.fogLabel.setText(v >= 1 ? 'READY' : '');
  }

  get paused() { return this.scene.isPaused('Game'); }

  setPauseUi(on) {
    this.pauseShade.setVisible(on); this.pauseText.setVisible(on);
    this.pauseMenu.forEach(m => m.setVisible(on).setColor('#e8e0c8'));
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
    g.scene.restart({ level: g.levelIndex });     // restart() also un-pauses
  }

  newRun() {
    if (!this.paused) return;
    const g = this.scene.get('Game');
    this.registry.set('canes', 0); this.registry.set('deaths', 0); this.registry.set('collected', {});
    this.registry.set('startTime', Date.now()); this.registry.set('levelTitle', '');
    this.setPauseUi(false);
    g.scene.restart({ level: 0 });
  }

  toTitle() {
    if (!this.paused) return;
    Sound.play('title');
    this.scene.stop('Game');
    this.scene.start('Title');                    // replaces this HUD scene
  }

  update() {
    const p = this.input.activePointer;
    this.cross.setPosition(p.x, p.y);
  }
}
