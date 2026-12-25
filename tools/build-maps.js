// Bootstraps the four levels as Tiled maps (maps/*.tmj).
//   node tools/build-maps.js          -> writes any level file that doesn't exist yet
//   node tools/build-maps.js --force  -> OVERWRITES all levels (loses edits made in Tiled!)
// After the first run, the .tmj files are the source of truth: open them in Tiled and edit away.
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, '..', 'maps');
fs.mkdirSync(OUT, { recursive: true });
const FORCE = process.argv.includes('--force');

// tile ids (local index in tiles.png; gid = index + 1)
const TL = { stone: 0, stoneTop: 1, stoneB: 2, stoneTopB: 3, plankL: 4, plankM: 5, plankR: 6, plankS: 7,
  brickA: 8, brickB: 9, brickC: 10, brickD: 11, pillar: 12, window: 13, chain: 14, bannerTop: 15,
  bannerBot: 16, garland: 17, stocking: 18, holly: 19, bones: 20, webL: 21, webR: 22, floorCandle: 23 };

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------------------
// Level definitions (tile units). ground: [x0, x1) floor segments; blocks: [x, y, w, h];
// plats: one-way planks [x, y, len]; objs: [type, x, y?, props?] (y omitted = stand on first surface from the top)
// ---------------------------------------------------------------------------
const LEVELS = [
  {
    file: 'level1', title: 'I. The Cellar Stair', W: 120, H: 17, seed: 11,
    ground: [[0, 24], [27, 52], [55, 84], [87, 120]],
    blocks: [[36, 13, 5, 2], [64, 11, 4, 4], [98, 12, 5, 3]],
    plats: [[10, 12, 4], [46, 11, 4], [74, 11, 4], [106, 11, 3]],
    objs: [
      ['player', 3],
      ['sign', 6, null, { text: 'A / D to move.  SPACE to jump - press it again in mid-air to double jump.' }],
      ['cane', 11], ['cane', 12],
      ['sign', 17, null, { text: 'S to duck. Goblin spears fly at chest height - duck right under them!' }],
      ['sign', 21, null, { text: 'No need to mash buttons: get close to a foe and Wick\'s fists fly on their own. POW!' }],
      ['goblin', 31],
      ['sign', 34, null, { text: 'LEFT CLICK hurls a firebolt at the cursor (hold to keep casting). It burns foes AND knocks spears and spells out of the air.' }],
      ['goblin', 38], ['cane', 39],
      ['cane', 47], ['cane', 48],
      ['goblin', 51],
      ['wreath', 57],
      ['sign', 59, null, { text: 'RIGHT CLICK conjures fog at the cursor. Foes can\'t see Wick through it, so they throw wild. It takes a while to refill.' }],
      ['goblin', 66], ['cane', 65],
      ['goblin', 72], ['goblin', 76], ['cane', 75],
      ['cookie', 81],
      ['sign', 90, null, { text: 'Kobold mages sling slow, seeking spells. A firebolt pops them.' }],
      ['cane', 95],
      ['kobold', 100],
      ['goblin', 107], ['goblin', 112],
      ['candle', 117],
      ...[8, 20, 32, 44, 58, 70, 82, 94, 104, 113].map(x => ['torch', x]),
    ],
  },
  {
    file: 'level2', title: 'II. The Hall of Shields', W: 150, H: 17, seed: 22,
    ground: [[0, 30], [34, 70], [74, 110], [114, 150]],
    blocks: [[44, 13, 6, 2], [94, 11, 5, 4], [120, 12, 3, 3]],
    plats: [[26, 12, 5], [52, 11, 4], [70, 12, 4], [86, 11, 4], [132, 11, 4]],
    objs: [
      ['player', 3],
      ['sign', 6, null, { text: 'Hobgoblins carry big shields - firebolts bounce off the front. Jump over and hit them from behind, or just get in close.' }],
      ['hobgoblin', 18],
      ['cane', 27], ['cane', 29],
      ['bat', 31, 7],
      ['goblin', 40], ['kobold', 46],
      ['cane', 53], ['hobgoblin', 60],
      ['wreath', 66],
      ['bat', 71, 6], ['bat', 77, 8],
      ['hobgoblin', 82], ['goblin', 87], ['cane', 91],
      ['kobold', 96], ['cookie', 101],
      ['wreath', 106],
      ['cane', 116], ['hobgoblin', 117], ['kobold', 121],
      ['bat', 127, 7], ['goblin', 133], ['hobgoblin', 140],
      ['candle', 146],
      ...[9, 21, 37, 49, 62, 78, 90, 103, 118, 130, 142].map(x => ['torch', x]),
    ],
  },
  {
    file: 'level3', title: 'III. The Hungering Ooze', W: 170, H: 17, seed: 33,
    ground: [[0, 20], [24, 45], [49, 60], [64, 90], [95, 120], [124, 140], [144, 170]],
    blocks: [[40, 12, 5, 3], [84, 11, 6, 4], [114, 12, 6, 3], [158, 12, 4, 3]],
    plats: [[20, 12, 4], [35, 11, 4], [52, 11, 5], [58, 9, 4], [70, 11, 3], [78, 10, 4], [92, 12, 3], [100, 11, 4], [108, 9, 4], [130, 11, 4], [150, 12, 3]],
    objs: [
      ['player', 4],
      ['slime', 0, null, { speed: 26 }],
      ['sign', 7, null, { text: 'Something hungry is oozing through the dark behind you... KEEP MOVING!' }],
      ['cane', 21], ['cane', 22],
      ['goblin', 37], ['cane', 41],
      ['bat', 47, 7],
      ['goblin', 54], ['cane', 59],
      ['wreath', 64],
      ['kobold', 67], ['cookie', 71],
      ['bat', 75, 6], ['goblin', 80], ['cane', 86], ['cane', 93],
      ['hobgoblin', 98], ['cane', 101],
      ['bat', 104, 6], ['kobold', 110], ['goblin', 116],
      ['wreath', 125],
      ['bat', 128, 7], ['kobold', 132], ['cane', 131], ['cookie', 136],
      ['hobgoblin', 147], ['cane', 151],
      ['goblin', 159],
      ['candle', 166],
      ...[10, 28, 46, 56, 68, 82, 98, 112, 128, 146, 162].map(x => ['torch', x]),
    ],
  },
  {
    file: 'level4', title: 'IV. The Frozen Vault', W: 140, H: 17, seed: 55,
    ground: [[0, 28], [32, 60], [64, 96], [100, 140]],
    blocks: [[40, 12, 4, 3], [76, 11, 5, 4], [112, 12, 6, 3]],
    plats: [[18, 12, 4], [28, 12, 4], [50, 11, 4], [60, 12, 4], [86, 11, 4], [96, 12, 4], [124, 11, 4]],
    objs: [
      ['player', 3],
      ['sign', 6, null, { text: 'Ice mephits hover and spit fans of frost shards. Firebolts melt mephits AND shards.' }],
      ['mephit', 16, 8], ['goblin', 23], ['cane', 21],
      ['sign', 33, null, { text: "Not every wreath down here is a checkpoint. Real wreaths don't blink." }],
      ['mimic', 37], ['kobold', 42], ['mephit', 48, 7], ['cane', 51],
      ['wreath', 66], ['hobgoblin', 72], ['mephit', 80, 6], ['goblin', 78], ['cookie', 84],
      ['mimic', 90], ['mephit', 98, 7],
      ['wreath', 103], ['goblin', 108], ['kobold', 115], ['mimic', 121], ['cane', 119],
      ['mephit', 128, 6], ['goblin', 125],
      ['candle', 136],
      ...[8, 20, 33, 46, 58, 70, 82, 94, 106, 118, 130].map(x => ['torch', x]),
    ],
  },
  {
    file: 'level5', title: 'V. The Blighted Grove', W: 150, H: 17, seed: 66,
    ground: [[0, 30], [34, 62], [66, 100], [104, 150]],
    blocks: [[46, 12, 5, 3], [84, 11, 6, 4], [126, 12, 4, 3]],
    plats: [[30, 12, 4], [54, 11, 4], [62, 12, 4], [92, 11, 4], [100, 12, 4], [138, 11, 4]],
    objs: [
      ['player', 3],
      ['sign', 6, null, { text: "Twig blights! Tiny, angry and they come in bunches. They'll nip you, but one good POW sends them flying." }],
      ['blight', 18], ['blight', 20], ['blight', 22], ['skeleton', 27], ['cane', 24],
      ['bat', 33, 7], ['blight', 40], ['blight', 42], ['kobold', 48], ['cane', 55],
      ['wreath', 60],
      ['mimic', 70], ['blight', 76], ['blight', 78], ['blight', 80], ['skeleton', 87], ['bat', 95, 6], ['goblin', 93], ['cookie', 97],
      ['wreath', 106], ['hobgoblin', 112], ['blight', 118], ['blight', 120], ['blight', 122], ['mephit', 124, 6],
      ['skeleton', 128], ['mimic', 134], ['bat', 140, 7], ['goblin', 139], ['cane', 132],
      ['candle', 146],
      ...[8, 21, 35, 50, 64, 78, 92, 106, 120, 134].map(x => ['torch', x]),
    ],
  },
  {
    file: 'level6', title: 'VI. The Great Hall', W: 110, H: 26, seed: 44,
    ground: [[0, 40], [43, 110]],
    blocks: [[20, 21, 4, 3], [80, 9, 30, 15]],
    plats: [[26, 19, 4], [50, 21, 4], [56, 18, 4], [62, 15, 4], [68, 12, 4], [74, 9, 5]],
    objs: [
      ['player', 3],
      ['sign', 6, null, { text: 'The Great Hall. A tree waits at the very top... and it\'s missing its star. Climb!' }],
      ['skeleton', 15], ['goblin', 21],
      ['bat', 25, 15], ['cane', 27], ['cane', 28],
      ['hobgoblin', 34], ['kobold', 38],
      ['wreath', 45],
      ['hobgoblin', 58, 23], ['goblin', 66, 23],
      ['skeleton', 63], ['bat', 66, 8],
      ['wreath', 70], ['cane', 69],
      ['kobold', 76],
      ['cookie', 84], ['skeleton', 86], ['cane', 88],
      ['hobgoblin', 92], ['bat', 96, 4],
      ['tree', 102],
      ...[8, 18, 31, 47, 60, 84, 90, 96].map(x => ['torch', x]),
    ],
  },
];

function build(L) {
  const { W, H } = L; const r = rng(L.seed);
  const solid = Array.from({ length: H }, () => new Array(W).fill(false));
  const plat = Array.from({ length: H }, () => new Array(W).fill(0));
  const set = (x, y) => { if (x >= 0 && y >= 0 && x < W && y < H) solid[y][x] = true; };
  const floor = 2;
  // frame: ceiling + side walls
  for (let x = 0; x < W; x++) set(x, 0);
  for (let y = 0; y < H; y++) { set(0, y); set(W - 1, y); }
  L.ground.forEach(([x0, x1]) => { for (let x = x0; x < x1; x++) for (let y = H - floor; y < H; y++) set(x, y); });
  L.blocks.forEach(([x, y, w, h]) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set(x + i, y + j); });
  L.plats.forEach(([x, y, len]) => {
    for (let i = 0; i < len; i++) plat[y][x + i] = len === 1 ? TL.plankS + 1 : (i === 0 ? TL.plankL + 1 : i === len - 1 ? TL.plankR + 1 : TL.plankM + 1);
  });
  const isSolid = (x, y) => x >= 0 && y >= 0 && x < W && y < H && solid[y][x];
  const empty = (x, y) => x > 0 && y > 0 && x < W - 1 && y < H && !solid[y][x] && !plat[y][x];
  const surfaceRow = (x) => { for (let y = 1; y < H; y++) if (isSolid(x, y) || plat[y][x]) return y; return H; };

  // ground layer
  const ground = new Array(W * H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (solid[y][x]) {
    const top = !isSolid(x, y - 1);
    const v = r() < 0.18;
    ground[y * W + x] = 1 + (top ? (v ? TL.stoneTopB : TL.stoneTop) : (v ? TL.stoneB : TL.stone));
  }
  const platforms = [].concat(...plat);

  // background: dark brick, pillars, windows
  const bg = new Array(W * H).fill(0);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = r(); bg[y * W + x] = 1 + (k < 0.6 ? TL.brickA : k < 0.75 ? TL.brickB : k < 0.9 ? TL.brickC : TL.brickD);
  }
  for (let x = 7; x < W; x += 16) for (let y = 1; y < H; y++) bg[y * W + x] = 1 + TL.pillar;
  for (let x = 14; x < W - 2; x += 23) { const y = 3 + Math.floor(r() * 2); if (bg[y * W + x] !== 1 + TL.pillar) bg[y * W + x] = 1 + TL.window; }

  // decor
  const decor = new Array(W * H).fill(0);
  const put = (x, y, t) => { if (empty(x, y) && !decor[y * W + x]) { decor[y * W + x] = 1 + t; return true; } return false; };
  for (let x = 2; x < W - 2; x++) {
    if (r() < 0.07) { const len = 1 + Math.floor(r() * 3); for (let y = 1; y <= len; y++) put(x, y, TL.chain); }
    if (r() < 0.05) { if (r() < 0.5) put(x, 1, TL.webL); else put(x, 1, TL.webR); }
    const s = surfaceRow(x);
    if (s < H && s > 2 && r() < 0.06) put(x, s - 1, r() < 0.6 ? TL.bones : TL.floorCandle);
    if (r() < 0.03) put(x, 2 + Math.floor(r() * 3), TL.holly);
  }
  for (let x = 10; x < W - 6; x += 18 + Math.floor(r() * 6)) {           // banners
    if (empty(x, 3) && empty(x, 4)) { decor[3 * W + x] = 1 + TL.bannerTop; decor[4 * W + x] = 1 + TL.bannerBot; }
  }
  for (let x = 4; x < W - 8; x += 26 + Math.floor(r() * 8)) {            // garlands with stockings
    const len = 3 + Math.floor(r() * 4);
    for (let i = 0; i < len; i++) { put(x + i, 2, TL.garland); if (i % 2 === 1 && r() < 0.7) put(x + i, 3, TL.stocking); }
  }

  // objects
  let oid = 1; const objects = [];
  for (const [type, x, yIn, props] of L.objs) {
    let y = yIn == null ? surfaceRow(x) - 1 : yIn;
    if (type === 'torch' && yIn == null) y = Math.min(surfaceRow(x), H - floor) - 3;
    if (type === 'wreath' && yIn == null) y = surfaceRow(x) - 2;
    let px = x * 16, py = y * 16, w = 16, h = 16;
    if (type === 'tree') { w = 48; h = 72; px = x * 16 + 8 - 24; py = surfaceRow(x) * 16 - 72; }
    const o = { id: oid++, name: type, type, x: px, y: py, width: w, height: h, rotation: 0, visible: true };
    if (props) o.properties = Object.entries(props).map(([name, value]) => ({ name, type: typeof value === 'number' ? (Number.isInteger(value) ? 'int' : 'float') : 'string', value }));
    objects.push(o);
  }

  const layer = (id, name, data) => ({ id, name, type: 'tilelayer', width: W, height: H, x: 0, y: 0, opacity: 1, visible: true, data });
  return {
    compressionlevel: -1, width: W, height: H, infinite: false, orientation: 'orthogonal', renderorder: 'right-down',
    tiledversion: '1.10.2', version: '1.10', type: 'map', tilewidth: 16, tileheight: 16,
    nextlayerid: 6, nextobjectid: oid,
    properties: [{ name: 'title', type: 'string', value: L.title }],
    layers: [
      layer(1, 'background', bg),
      layer(2, 'decor', decor),
      layer(3, 'platforms', platforms),
      layer(4, 'ground', ground),
      { id: 5, name: 'objects', type: 'objectgroup', draworder: 'topdown', opacity: 1, visible: true, x: 0, y: 0, objects },
    ],
    tilesets: [{ firstgid: 1, name: 'dungeon', image: '../assets/tiles.png', imagewidth: 128, imageheight: 64, tilewidth: 16, tileheight: 16, tilecount: 32, columns: 8, margin: 0, spacing: 0 }],
  };
}

for (const L of LEVELS) {
  const file = path.join(OUT, L.file + '.tmj');
  if (fs.existsSync(file) && !FORCE) { console.log('skip (exists)', L.file + '.tmj'); continue; }
  fs.writeFileSync(file, JSON.stringify(build(L)));
  console.log('wrote', L.file + '.tmj');
}
