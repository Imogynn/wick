class EndScene extends Phaser.Scene {
  constructor() { super('End'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.cameras.main.setBackgroundColor(PAL.abyss0);
    this.cameras.main.fadeIn(800, 5, 7, 13);
    Sound.play('jingle');

    this.add.tileSprite(W / 2, H / 2, W / 4, H / 4, 'tilesheet', 8).setScale(4).setAlpha(0.35);
    this.add.image(W / 2 + 180, H / 2 + 20, 'glow').setScale(9).setTint(PAL.gold1).setAlpha(0.3).setBlendMode('ADD');
    const tree = this.add.sprite(W / 2 + 180, H / 2 + 150, 'tree', 1).setOrigin(0.5, 1).setScale(4.5);
    const star = this.add.image(tree.x, tree.y - 72 * 4.5 + 6, 'star').setScale(3.5);
    this.tweens.add({ targets: star, angle: 8, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.add.sprite(W / 2 + 40, H / 2 + 150, 'wick', 15).setOrigin(0.5, 1).setScale(5);
    // twinkle the tree by swapping lit/unlit frames now and then
    this.time.addEvent({ delay: 450, loop: true, callback: () => tree.setFrame(Math.random() < 0.85 ? 1 : 0) });

    this.add.text(W / 2 - 170, 110, 'MERRY\nCHRISTMAS!', { fontFamily: FONT, fontSize: '40px', color: '#ffd86b', align: 'center', lineSpacing: 14, stroke: '#1e2f55', strokeThickness: 8 }).setOrigin(0.5);
    this.add.text(W / 2 - 170, 220, 'Every candle burns bright.\nThe longest night is over.', { fontFamily: FONT, fontSize: '12px', color: '#8ea4cc', align: 'center', lineSpacing: 10 }).setOrigin(0.5);

    const secs = Math.round(((this.registry.get('endTime') || Date.now()) - (this.registry.get('startTime') || Date.now())) / 1000);
    const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    const stats = [
      `Candy canes ... ${this.registry.get('canes') || 0}`,
      `Knockouts ..... ${this.registry.get('deaths') || 0}`,
      `Time .......... ${time}`,
    ];
    this.add.text(W / 2 - 330, 290, stats.join('\n'), { fontFamily: FONT, fontSize: '13px', color: '#e8e0c8', lineSpacing: 12 });

    const again = this.add.text(W / 2, H - 50, 'CLICK TO PLAY AGAIN', { fontFamily: FONT, fontSize: '16px', color: '#e8e0c8' }).setOrigin(0.5);
    this.tweens.add({ targets: again, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });

    this.add.particles(0, 0, 'px', {
      x: { min: 0, max: W }, y: -10, lifespan: 9000, speedY: { min: 25, max: 60 }, speedX: { min: -15, max: 15 },
      scale: { min: 1, max: 3 }, alpha: { start: 0.7, end: 0.1 }, tint: [0xc8d4ec, 0x9fb4dc, PAL.gold2], frequency: 60,
    });

    this.input.mouse.disableContextMenu();
    this.time.delayedCall(1200, () => this.input.once('pointerdown', () => {
      this.registry.set('canes', 0); this.registry.set('deaths', 0); this.registry.set('collected', {}); this.registry.set('startTime', Date.now()); this.registry.set('levelTitle', '');
      this.scene.start('Game', { level: 0 });
    }));
  }
}
