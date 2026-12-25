class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.cameras.main.setBackgroundColor(PAL.abyss0);

    // dim brick wall that fades to black at the edges
    this.add.tileSprite(W / 2, H / 2, W / 4, H / 4, 'tilesheet', 8).setScale(4).setAlpha(0.55);
    const vignette = this.add.graphics();
    for (let i = 0; i < 14; i++) { vignette.fillStyle(PAL.abyss0, 0.07); vignette.fillRect(0, 0, W, 40 + i * 6); vignette.fillRect(0, H - 40 - i * 6, W, 40 + i * 6); }

    // candle + warm glow
    this.add.image(W / 2 + 190, H / 2 + 40, 'glow').setScale(5).setTint(PAL.gold1).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD);
    this.add.sprite(W / 2 + 190, H / 2 + 110, 'candle', 1).setOrigin(0.5, 1).setScale(5).play('candle-lit');
    this.add.sprite(W / 2 + 110, H / 2 + 110, 'wick', 0).setOrigin(0.5, 1).setScale(5).play('wick-idle');

    const title = this.add.text(W / 2 - 110, 120, 'WICK', { fontFamily: FONT, fontSize: '72px', color: '#ffd86b', stroke: '#1e2f55', strokeThickness: 10 }).setOrigin(0.5);
    title.setShadow(0, 6, '#05070d', 0, true, true);
    this.add.text(W / 2 - 110, 190, 'and the Longest Night', { fontFamily: FONT, fontSize: '16px', color: '#4a6fb0' }).setOrigin(0.5);

    const help = [
      'A / D ........ move',
      'SPACE ........ jump (twice!)',
      'S ............ duck',
      'LEFT CLICK ... firebolt',
      'RIGHT CLICK .. fog cloud',
      'get close .... POW!',
      'M music   ESC pause',
    ];
    this.add.text(W / 2 - 330, 250, help.join('\n'), { fontFamily: FONT, fontSize: '12px', color: '#8ea4cc', lineSpacing: 10 });

    const go = this.add.text(W / 2, H - 60, 'CLICK TO BEGIN', { fontFamily: FONT, fontSize: '18px', color: '#e8e0c8' }).setOrigin(0.5);
    this.tweens.add({ targets: go, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });

    // drifting snow
    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: W }, y: -10, lifespan: 9000, speedY: { min: 20, max: 45 }, speedX: { min: -12, max: 12 },
      scale: { min: 1, max: 2 }, alpha: { start: 0.5, end: 0 }, tint: [0xc8d4ec, 0x9fb4dc], frequency: 120,
    });

    this.input.mouse.disableContextMenu();
    this.input.once('pointerdown', () => this.begin());
    this.input.keyboard.once('keydown-SPACE', () => this.begin());
    this.input.keyboard.once('keydown-ENTER', () => this.begin());
    if (/[?&]autostart/.test(location.search)) this.time.delayedCall(100, () => this.begin());
  }

  begin() {
    if (this.started) return; this.started = true;
    Sound.init();
    Sound.sfx.candle();
    this.registry.set('canes', 0);
    this.registry.set('deaths', 0);
    this.registry.set('collected', {});
    this.registry.set('startTime', Date.now());
    this.cameras.main.fadeOut(400, 5, 7, 13);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('Game', { level: START_LEVEL }));
  }
}
