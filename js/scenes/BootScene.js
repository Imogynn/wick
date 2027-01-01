class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const width = VIEW_W, height = VIEW_H; uiCamera(this);
    const bar = this.add.graphics();
    this.load.on('progress', p => { bar.clear(); bar.fillStyle(PAL.blue0); bar.fillRoundedRect(width / 2 - 150, height / 2 - 3, 300, 6, 3); bar.fillStyle(PAL.gold2); if (p > 0.03) bar.fillRoundedRect(width / 2 - 150, height / 2 - 3, 300 * p, 6, 3); });

    this.load.image('tiles', 'assets/tiles.png');      // only for Tiled/collision; everything you see is painted by js/art
    [...LEVELS, PARTY].forEach(l => this.load.tilemapTiledJSON(l.key, l.file));
  }

  create() {
    CharArt.build(this); PropArt.build(this); PropArt.buildStar(this); WorldArt.buildShared(this);
    SophieArt.build(this); SophieArt.buildBig(this); WizardArt.build(this); WizardArt.buildBig(this); GiftArt.build(this); EasterArt.build(this);
    CharArt.buildBig(this); PropArt.buildBig(this);
    this.makeAnims();
    for (const e of ['setdata', 'changedata-collected']) this.registry.events.on(e, (_, a, b) => { if (e !== 'setdata') Keepsakes.add(a); else if (a === 'collected') Keepsakes.add(b); });
    this.scene.start('Title');
  }

  makeAnims() {
    const a = (key, tex, first, n, rate) => this.anims.create({ key, frames: this.anims.generateFrameNumbers(tex, { start: first, end: first + n - 1 }), frameRate: rate, repeat: -1 });
    a('wick-idle', 'wick', 16, 8, 7);
    a('wick-run', 'wick', 24, 12, 26);
    const routine = (key, tex, first, { count, hold }) => this.anims.create({ key, frames: Array.from({ length: count }, (_, i) => { const h = hold.find(q => q[0] === i); return { key: tex, frame: first + i, duration: h ? h[1] * 70 : 0 }; }), frameRate: 16, repeat: 0 });
    routine('wick-bored', 'wick', 38, CharArt.kata); routine('sophie-warmup', 'sophie', 70, { count: SophieArt.warm.frames.length, hold: SophieArt.warm.hold });
    a('sophie-idle', 'sophie', 16, 8, 7); a('sophie-run', 'sophie', 24, 12, 26); a('sophie-idle-bat', 'sophie', 44, 8, 7); a('sophie-run-bat', 'sophie', 52, 12, 26); a('sophie-up', 'sophie', 64, 6, 22);
    a('wiz-idle', 'wiz', 16, 8, 7); a('wiz-run', 'wiz', 24, 12, 30); routine('wiz-bored', 'wiz', 36, { count: WizardArt.phew.frames.length, hold: WizardArt.phew.hold });
    a('gob-idle', 'goblin', 5, 8, 8);
    a('hob-walk', 'hobgoblin', 5, 8, 9);
    a('kob-idle', 'kobold', 5, 8, 7);
    a('skel-idle', 'skeleton', 5, 8, 7);
    a('bat-fly', 'bat', 3, 8, 18);
    a('mephit-fly', 'mephit', 4, 8, 16);
    a('blight-walk', 'blight', 4, 8, 18);
    a('torch', 'torch', 4, 8, 13);
    a('candle-lit', 'candle', 1, 8, 12);
    a('candle-big', 'candleBig', 1, 8, 12);
    a('stubs', 'd-stubs', 0, 8, 11);
    a('fire', 'fire', 0, 6, 20);
    a('orb', 'orb', 0, 8, 12);
    a('wick-big', 'wickBig', 0, 8, 7); a('sophie-big', 'sophieBig', 0, 8, 7); a('wiz-big', 'wizBig', 0, 8, 7);
  }
}
