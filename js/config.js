// Shared constants. Tweak gameplay feel here.
const FONT = 'Nunito, "Trebuchet MS", sans-serif';                       // reading text
const FONT_TITLE = '"Cinzel Decorative", Georgia, serif';                 // titles
const FONT_POW = 'Bangers, Impact, sans-serif';                           // comic shouts

// The screen is laid out in 960x540 units and drawn at RES times that (2 = 1080p). The world shows 480x270 units.
const VIEW_W = 960, VIEW_H = 540;
const RES = (() => { const m = /[?&]res=([\d.]+)/.exec(location.search); return m ? Math.max(1, Math.min(4, +m[1])) : 2; })();
// A zoomed camera pivots on its centre, so anything with a scrollFactor other than 1 needs this nudge to line up
// with the top-left of the view: position + offset * (1 - scrollFactor).
const SCROLL_OX = (VIEW_W * RES - VIEW_W / 2) / 2, SCROLL_OY = (VIEW_H * RES - VIEW_H / 2) / 2;
const uiCamera = scene => scene.cameras.main.setOrigin(0, 0).setZoom(RES);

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
  // the Easter postcard
  { key: 'easter1', file: 'maps/easter1.tmj', music: 'spring', chapter: 'easter' },
  { key: 'easter2', file: 'maps/easter2.tmj', music: 'spring', chapter: 'easter' },
  { key: 'easter3', file: 'maps/easter3.tmj', music: 'spring', chapter: 'easter' },
  { key: 'easter4', file: 'maps/easter4.tmj', music: 'mountain', chapter: 'easter' },
];
const XMAS = 6;                                                            // how many of those are Christmas
const chapterStart = level => level >= XMAS ? XMAS : 0;
// who you've rescued, for good, in this browser. Only names of toys and bunnies ever go in
const Keepsakes = {
  key: 'wick-friends', all: null,
  load() { if (!this.all) { try { const v = JSON.parse(localStorage.getItem(this.key)); this.all = Array.isArray(v) ? v.filter(k => typeof k === 'string') : []; } catch { this.all = []; } } return this.all; },
  add(got) { const have = new Set(this.load()), more = Object.keys(got || {}).filter(k => got[k] && /:(stuffy$|bunny|gold$)/.test(k) && !have.has(k)); if (!more.length) return; this.all = [...have, ...more]; try { localStorage.setItem(this.key, JSON.stringify(this.all)); } catch { /* private window: they just won't stay */ } },
};
// a clean slate. Starting Easter over doesn't forget Christmas
function freshRun(registry, level) {
  const keep = level >= XMAS ? Object.fromEntries(Object.entries(registry.get('collected') || {}).filter(([k]) => !k.startsWith('easter'))) : {};
  registry.set('canes', 0); registry.set('deaths', 0); registry.set('collected', keep); registry.set('startTime', Date.now()); registry.set('endTime', null); registry.set('levelTitle', '');
  if (level < XMAS) { registry.set('eggs', {}); registry.set('ledges', {}); registry.set('tune', null); }
}

const TUNE = {
  gravity: 900, fallGravityExtra: 320, maxFall: 420,
  runSpeed: 118, crawlSpeed: 0, accelGround: 1200, decelGround: 1500, accelAir: 750,
  jumpV: 320, doubleJumpV: 290, jumpCutV: 130, coyote: 0.13, jumpBuffer: 0.16,
  hang: 420, hangV: 55, corner: 6, lip: 7,                     // jumps forgive: a little float at the top while you hold it, a nudge round a corner you bump (px), a hand up when you just miss a ledge (px)
  maxHp: 5, invulnMs: 1200,
  fireCooldown: 280, fireSpeed: 250, fireLife: 700,
  fogRadius: 46, fogDuration: 6000, fogRefill: 10,            // refill in seconds
  meleeRange: 20, meleeCooldown: 260, meleeDamage: 2,
};

const DEBUG = /[?&]debug/.test(location.search);
const START_LEVEL = (() => { const m = /[?&]level=(\d+)/.exec(location.search); return m ? Math.max(0, Math.min(LEVELS.length - 1, +m[1] - 1)) : 0; })();
