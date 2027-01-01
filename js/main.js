// Wait for the fonts (with a timeout so a slow/blocked font CDN never stalls the game)
const fonts = ['16px Bangers', '900 16px "Cinzel Decorative"', '700 16px "Cinzel Decorative"', '700 16px Nunito', '900 16px Nunito'];
const fontReady = document.fonts ? Promise.race([Promise.all(fonts.map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2000))]) : Promise.resolve();

fontReady.finally(() => {
  window.game = new Phaser.Game({
    type: Phaser.WEBGL,
    parent: 'game',
    width: VIEW_W * RES,
    height: VIEW_H * RES,
    backgroundColor: '#05070d',
    antialias: true,
    roundPixels: false,
    physics: { default: 'arcade', arcade: { gravity: { y: TUNE.gravity }, debug: DEBUG && /[?&]hitbox/.test(location.search) } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { maxLights: 24, powerPreference: 'high-performance' },
    callbacks: { postBoot: game => Gfx.install(game) },
    audio: { noAudio: true },
    fps: { forceSetTimeOut: /[?&]headless/.test(location.search) },   // automated tests: headless Chrome doesn't tick rAF
    scene: [BootScene, TitleScene, GameScene, HudScene, EndScene, EasterEndScene],
  });
});
