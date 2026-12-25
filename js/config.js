// Shared constants. Tweak gameplay feel here.
const FONT = '"Press Start 2P", monospace';

const PAL = {
  abyss0: 0x05070d, abyss1: 0x0a0f1c, abyss2: 0x111a2e,
  blue0: 0x1e2f55, blue1: 0x2f4a80, blue2: 0x4a6fb0,
  gold0: 0x8a6a1c, gold1: 0xc9a227, gold2: 0xffd86b,
  bone: 0xe8e0c8, blood: 0x9e2b2b, red: 0xc23434, teal: 0x3fb8a6, tealL: 0xa8fff0, fog: 0x8ea4cc,
};

const LEVELS = [
  { key: 'level1', file: 'maps/level1.tmj', music: 'carol' },
  { key: 'level2', file: 'maps/level2.tmj', music: 'carol' },
  { key: 'level3', file: 'maps/level3.tmj', music: 'chase' },
  { key: 'level4', file: 'maps/level4.tmj', music: 'carol' },
  { key: 'level5', file: 'maps/level5.tmj', music: 'chase' },
  { key: 'level6', file: 'maps/level6.tmj', music: 'carol' },
];

const TUNE = {
  gravity: 900, fallGravityExtra: 320, maxFall: 420,
  runSpeed: 118, crawlSpeed: 0, accelGround: 1200, decelGround: 1500, accelAir: 750,
  jumpV: 320, doubleJumpV: 290, jumpCutV: 130, coyote: 0.09, jumpBuffer: 0.12,
  maxHp: 5, invulnMs: 1200,
  fireCooldown: 280, fireSpeed: 250, fireLife: 700,
  fogRadius: 46, fogDuration: 6000, fogRefill: 10,            // refill in seconds
  meleeRange: 20, meleeCooldown: 260, meleeDamage: 2,
};

const DEBUG = /[?&]debug/.test(location.search);
const START_LEVEL = (() => { const m = /[?&]level=(\d)/.exec(location.search); return m ? Math.max(0, Math.min(LEVELS.length - 1, +m[1] - 1)) : 0; })();
