// Wait for the pixel font (with a timeout so a slow/blocked font CDN never stalls the game)
const fontReady = document.fonts ? Promise.race([document.fonts.load('16px "Press Start 2P"'), new Promise(r => setTimeout(r, 2000))]) : Promise.resolve();

fontReady.finally(() => {
  window.game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 960,
    height: 540,
    backgroundColor: '#05070d',
    pixelArt: true,
    roundPixels: true,
    physics: { default: 'arcade', arcade: { gravity: { y: TUNE.gravity }, debug: DEBUG && /[?&]hitbox/.test(location.search) } },
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { maxLights: 24 },
    audio: { noAudio: true },
    fps: { forceSetTimeOut: /[?&]headless/.test(location.search) },   // automated tests: headless Chrome doesn't tick rAF
    scene: [BootScene, TitleScene, GameScene, HudScene, EndScene],
  });
});
