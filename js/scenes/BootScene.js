class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const { width, height } = this.scale;
    const bar = this.add.graphics();
    this.load.on('progress', p => { bar.clear(); bar.fillStyle(PAL.blue0); bar.fillRect(width / 2 - 150, height / 2 - 4, 300, 8); bar.fillStyle(PAL.gold2); bar.fillRect(width / 2 - 150, height / 2 - 4, 300 * p, 8); });

    this.load.image('tiles', 'assets/tiles.png');
    this.load.spritesheet('tilesheet', 'assets/tiles.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('wick', 'assets/wick.png', { frameWidth: 20, frameHeight: 20 });
    ['goblin', 'hobgoblin', 'kobold', 'skeleton'].forEach(k => this.load.spritesheet(k, `assets/${k}.png`, { frameWidth: 24, frameHeight: 24 }));
    this.load.spritesheet('bat', 'assets/bat.png', { frameWidth: 16, frameHeight: 12 });
    this.load.spritesheet('mimic', 'assets/mimic.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('mephit', 'assets/mephit.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('blight', 'assets/blight.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('coo', 'assets/coo.png', { frameWidth: 40, frameHeight: 36 });
    this.load.spritesheet('orb', 'assets/orb.png', { frameWidth: 10, frameHeight: 10 });
    this.load.spritesheet('fire', 'assets/fire.png', { frameWidth: 12, frameHeight: 8 });
    this.load.spritesheet('heart', 'assets/heart.png', { frameWidth: 8, frameHeight: 7 });
    this.load.spritesheet('wreath', 'assets/wreath.png', { frameWidth: 16, frameHeight: 16 });
    this.load.spritesheet('candle', 'assets/candle.png', { frameWidth: 12, frameHeight: 24 });
    this.load.spritesheet('torch', 'assets/torch.png', { frameWidth: 8, frameHeight: 16 });
    this.load.spritesheet('tree', 'assets/tree.png', { frameWidth: 48, frameHeight: 72 });
    ['spear', 'bone', 'shard', 'cane', 'cookie', 'sign', 'star', 'shadowhand', 'eyes'].forEach(k => this.load.image(k, `assets/${k}.png`));
    LEVELS.forEach(l => this.load.tilemapTiledJSON(l.key, l.file));
  }

  create() {
    this.makeTextures();
    this.makeAnims();
    this.scene.start('Title');
  }

  makeTextures() {
    const radial = (key, size, stops) => {
      const t = this.textures.createCanvas(key, size, size); const c = t.getContext();
      const g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(([o, a]) => g.addColorStop(o, `rgba(255,255,255,${a})`));
      c.fillStyle = g; c.fillRect(0, 0, size, size); t.refresh();
      t.setFilter(Phaser.Textures.FilterMode.LINEAR);
    };
    radial('glow', 64, [[0, 1], [0.35, 0.4], [1, 0]]);
    radial('puff', 48, [[0, 0.9], [0.5, 0.5], [1, 0]]);

    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff); g.fillRect(0, 0, 2, 2); g.generateTexture('px', 2, 2); g.clear();

    // comic-book starburst for POW!
    const star = (cx, cy, n, ro, ri) => { const pts = []; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2; const r = i % 2 ? ri : ro; pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }); } return pts; };
    g.fillStyle(PAL.blood); g.fillPoints(star(24, 24, 11, 24, 15), true);
    g.fillStyle(PAL.gold2); g.fillPoints(star(24, 24, 11, 20, 12), true);
    g.fillStyle(0xfff3c0); g.fillCircle(24, 24, 9);
    g.generateTexture('burst', 48, 48); g.clear();

    // crosshair
    g.lineStyle(2, PAL.gold2); g.strokeCircle(12, 12, 7);
    g.lineStyle(2, PAL.tealL); g.lineBetween(12, 0, 12, 6); g.lineBetween(12, 18, 12, 24); g.lineBetween(0, 12, 6, 12); g.lineBetween(18, 12, 24, 12);
    g.fillStyle(PAL.gold2); g.fillRect(11, 11, 2, 2);
    g.generateTexture('crosshair', 24, 24); g.destroy();
  }

  makeAnims() {
    const a = (key, tex, frames, rate, repeat = -1) => this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, { frames }), frameRate: rate, repeat });
    a('wick-idle', 'wick', [0, 1], 3);
    a('wick-run', 'wick', [2, 3, 4, 5], 12);
    a('gob-idle', 'goblin', [0, 1], 3);
    a('hob-walk', 'hobgoblin', [0, 1], 4);
    a('kob-idle', 'kobold', [0, 1], 3);
    a('skel-idle', 'skeleton', [0, 1], 2);
    a('bat-fly', 'bat', [0, 1, 2, 1], 12);
    a('mephit-fly', 'mephit', [0, 1], 8);
    a('blight-walk', 'blight', [0, 1], 9);
    a('torch', 'torch', [0, 1, 2], 9);
    a('candle-lit', 'candle', [1, 2], 6);
    a('fire', 'fire', [0, 1, 2], 16);
    a('orb', 'orb', [0, 1], 8);
  }
}
