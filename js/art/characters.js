// Wick and the monsters: little posable rigs, painted once per animation frame.
// Every rig draws in world units, facing right, with its feet at (0, 0) (flyers: centre at 0, 0).
const CharArt = (() => {
  const { blob, rr, poly, soft, line, limb, lin, rad, joint } = Paint;
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;

  const santaHat = (c, x, y, s, tilt = 0) => {
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
    c.beginPath(); c.moveTo(-3.4, -0.4); c.quadraticCurveTo(-2.6, -4.6, -5.6, -4.4); c.quadraticCurveTo(-1.6, -8.4, 3.4, -0.4); c.closePath();
    c.fillStyle = lin(c, 2, -6, -4, 0, ['#ff5a52', '#c4242c', '#7e1420']); c.fill();
    rr(c, -4.1, -1.3, 8.2, 2.4, 1.2, lin(c, 0, -1.3, 0, 1.1, ['#ffffff', '#c9d3ea'])); blob(c, -5.8, -4, 1.35, 1.35, '#ffffff');
    c.restore();
  };
  // a rag of a hood over the top of the head
  const cowl = (c, r, hi, lo) => { soft(c, [[-r, 2], [-r * 1.15, -1], [-r * 1.5, -3.2], [-r * 0.5, -r * 1.05], [r * 0.45, -r], [r * 0.95, -1.9], [0.6, -2.3], [-1.9, -1], [-2.4, 2.6]], lin(c, -r, -r, r, 2, [lo, hi, lo])); line(c, [[r * 0.9, -2], [0.6, -2.4], [-1.9, -1], [-2.3, 2.3]], 0.4, '#79503f'); };
  // dented iron crown for the long dead
  const crown = c => { poly(c, [[-3.7, -2], [-4.2, -5.4], [-2.4, -4], [-1.3, -6.2], [0.1, -4.2], [1.7, -6], [2.5, -3.9], [4, -4.8], [3.6, -1.8]], lin(c, -4, -6, 4, -2, ['#2a2c34', '#7c7a70', '#33302e'])); line(c, [[-3.7, -2.1], [3.6, -1.9]], 0.6, '#94886a'); };
  const xEyes = (c, pts, r, col) => pts.forEach(([x, y]) => { line(c, [[x - r, y - r], [x + r, y + r]], 0.55, col); line(c, [[x + r, y - r], [x - r, y + r]], 0.55, col); });

  // ================= WICK =================
  // A hooded halfling rogue. The cloak behind him is simulated live, see fx/Cloak.js.
  function wick(c, p = {}) {
    const o = Object.assign({ bob: 0, lean: 0, fF: [1.9, 0], fB: [-1.9, 0], hF: [3, -5.2], hB: [-2.8, -5.2], head: [0, 0, 0], eyes: 'open', rot: 0, dx: 0, crouch: 0, toeF: 0, toeB: 0, dF: 2.5, dB: 2.2 }, p);
    c.save(); c.translate(o.dx, 0);
    if (o.rot) { c.translate(0, -8); c.rotate(o.rot); c.translate(0, 8); }
    const hip = [-o.lean * 2, -7 + o.bob + o.crouch * 1.35], neck = [o.lean * 8, -13 + o.bob + o.crouch * 2.1], sh = [neck[0], neck[1] + 1.4];
    const dagger = ([x, y], r) => { c.save(); c.translate(x, y); c.rotate(r); line(c, [[-1.3, 0], [0.7, 0]], 0.9, '#3a2a20'); line(c, [[0.9, -1], [0.9, 1]], 0.6, '#8a7444'); poly(c, [[1.1, -0.75], [5, -0.35], [6.3, 0.35], [1.1, 0.75]], lin(c, 0, -0.8, 0, 0.8, ['#eef3ff', '#8c97b2', '#4b556e'])); c.restore(); };
    const leg = ([x, y], toe, back) => {
      limb(c, [hip[0] + (back ? -0.7 : 0.7), hip[1]], [x, y - 1.6], 3, 3, -1, 2.05, back ? '#14151d' : '#23252f');
      c.save(); c.translate(x, y); c.rotate(toe); c.beginPath(); c.moveTo(-1.15, -3.4); c.lineTo(1, -3.4); c.lineTo(1, -1.5); c.quadraticCurveTo(2.7, -1.2, 2.9, 0); c.lineTo(-1.2, 0); c.closePath(); c.fillStyle = lin(c, -1, -3, 2, 0, back ? ['#211a18', '#100d0e'] : ['#463630', '#1e1716']); c.fill(); line(c, [[-1.1, -2.5], [1, -2.3]], 0.45, '#6a5440'); c.restore();
    };
    const arm = (h, back, r) => {
      const s = [sh[0] + (back ? 0.9 : -0.6), sh[1]], q = [h[0], h[1] * 1.3], e = joint(s, q, 3.4, 3.4, 1);
      dagger(q, r); line(c, [s, e], 2.1, back ? '#181a24' : '#2c303f'); line(c, [e, q], 1.75, back ? '#1e1815' : '#4a3a30'); blob(c, q[0], q[1], 1.05, 1, back ? '#1a1614' : '#2f2622');
    };
    arm(o.hB, true, o.dB); leg(o.fB, o.toeB, true); leg(o.fF, o.toeF, false);
    // leathers, long coat split at the hip
    soft(c, [[neck[0] - 2.6, neck[1] + 0.6], [hip[0] - 2.3, hip[1] - 1.4], [hip[0] - 3.3, hip[1] + 2.6], [hip[0] - 0.4, hip[1] + 1.6], [hip[0] + 2.7, hip[1] + 2.4], [hip[0] + 2.3, hip[1] - 1.4], [neck[0] + 2.7, neck[1] + 0.8]], lin(c, -3, 0, 3, 0, ['#191b26', '#3a3e50', '#242735']));
    line(c, [[neck[0] + 1.8, neck[1] + 1], [hip[0] - 2, hip[1] - 1]], 0.8, '#5a4534'); line(c, [[hip[0] - 2.5, hip[1] - 0.6], [hip[0], hip[1] - 0.2], [hip[0] + 2.5, hip[1] - 0.7]], 1.5, '#a87818'); line(c, [[hip[0] - 2.5, hip[1] - 0.85], [hip[0], hip[1] - 0.45], [hip[0] + 2.5, hip[1] - 0.95]], 0.7, '#f2c83c');
    // yellow belt: past the first lesson, nowhere near the last. Knot and two loose ends
    line(c, [[hip[0] + 1, hip[1] - 0.3], [hip[0] + 0.5, hip[1] + 2.9]], 0.95, '#e0b02c'); line(c, [[hip[0] + 1.1, hip[1] - 0.3], [hip[0] + 2.3, hip[1] + 2.5]], 0.95, '#f2c83c'); blob(c, hip[0] + 1, hip[1] - 0.4, 0.95, 0.8, '#ffdc5a');
    // mantle and hood
    soft(c, [[neck[0] - 3.9, neck[1] + 3], [neck[0] - 3.5, neck[1] + 0.3], [neck[0], neck[1] - 1.2], [neck[0] + 3.3, neck[1] + 0.4], [neck[0] + 3.2, neck[1] + 2.5], [neck[0] + 0.6, neck[1] + 3.5]], lin(c, -3, neck[1] - 1, 3, neck[1] + 3, ['#3d4358', '#262a3a', '#171924']));
    line(c, [[neck[0] - 2.9, neck[1] + 0.5], [neck[0] + 0.2, neck[1] + 1.5], [neck[0] + 2.9, neck[1] + 0.5]], 1.1, '#a81c28');      // what's left of the old scarf; the loose thread is in fx/Cloak.js
    c.save(); c.translate(neck[0] + 0.5 + o.head[0], neck[1] - 2.3 + o.head[1]); c.rotate(o.head[2]);
    soft(c, [[-3.1, 2.7], [-3.9, 0.2], [-5, -2.6], [-2, -4.3], [1.5, -4.2], [3.6, -2], [3.5, 0.5], [2.4, 2.9]], lin(c, -3, -4, 3, 3, ['#4c5470', '#2c3145', '#191b28']));
    soft(c, [[0.1, -2.5], [2.9, -2.4], [3.7, -0.3], [2.7, 2.1], [0.6, 2.3], [-0.5, 0]], '#07070c');                   // the face is lost in shadow
    soft(c, [[1.6, 0.9], [3.2, 0.6], [2.7, 2.1], [1.2, 2.3]], '#8a6450'); line(c, [[2, 1.55], [2.9, 1.4]], 0.3, '#3a221c');        // only the jaw catches light
    line(c, [[0.2, -2.9], [2.5, -2.6], [3.7, -0.6]], 0.45, '#6a7492');
    if (o.eyes === 'x') { line(c, [[1, -0.4], [1.9, -0.2]], 0.4, '#a8a08a'); } else if (o.eyes !== 'shut') { const f = o.eyes === 'fierce'; [[1.25, 0.62], [2.75, 0.5]].forEach(([x, r]) => { blob(c, x, -0.3, r * 1.9, r * 1.5, 'rgba(255,214,140,.22)'); soft(c, [[x - r, -0.55], [x + r, -0.25 - (f ? 0.1 : 0)], [x + r * 0.6, 0.1], [x - r * 0.8, -0.05]], '#ffe6ae'); }); }
    c.restore();
    arm(o.hF, false, o.dF);
    c.restore();
  }
  const G = (x, y = 0) => [x, y];
  const POSES = {
    0: {}, 1: { bob: 0.4 }, 2: {}, 3: {}, 4: {}, 5: {},
    6: { bob: -1, lean: 0.08, fF: G(2.6, -3.4), fB: G(-2.6, -1.4), toeB: 0.6, toeF: -0.1, hF: G(4.4, -8.6), hB: G(-4.2, -8.6), head: [0.2, 0, -0.1], hem: 0.4 },
    7: { bob: -0.4, fF: G(2.6, -0.8), fB: G(-2.8, -0.2), toeB: 0.4, hF: G(4.8, -10), hB: G(-4.8, -9.6), head: [0, 0, 0.08], hem: -0.7 },
    8: { crouch: 2.7, bob: -0.4, fF: G(3.6), fB: G(-3.4), hF: G(5, -3.6), hB: G(-3.8, -2.6), eyes: 'fierce', head: [0.6, 1.3, 0.1] },
    9: { dx: 0.8, lean: 0.22, fF: G(3.2), fB: G(-3.4), toeB: 0.3, hF: G(8, -8), hB: G(-2.4, -7), dF: 0, eyes: 'fierce', hem: 0.7 },
    10: { dx: 0.8, lean: 0.26, fF: G(3.6), fB: G(-3.4), toeB: 0.3, hF: G(1, -6.4), hB: G(8.2, -7.8), dB: -0.15, eyes: 'fierce', hem: 0.7 },
    11: { dx: 0.6, lean: 0.14, fF: G(3.6), fB: G(-3.6), toeB: 0.3, hF: G(6.6, -11), hB: G(-3.4, -7.6), dF: -0.9, eyes: 'fierce' },
    12: { lean: 0.1, fF: G(3), fB: G(-2.8), hF: G(7.2, -8.8), hB: G(-3.4, -6.6), dF: -1.5, eyes: 'fierce', hem: 0.5 },
    13: { dx: -0.6, lean: -0.28, fF: G(3.4, -1.6), fB: G(-1.4, -0.4), toeF: -0.5, hF: G(5, -11.4), hB: G(-4.6, -11), eyes: 'x', head: [-0.4, 0, -0.22] },
    14: { rot: 0.5, bob: -1, crouch: 1.6, fF: G(2.8, -4.4), fB: G(-0.2, -3.8), hF: G(3.6, -6.2), hB: G(2.4, -6.4), eyes: 'fierce', head: [0.6, 1, 0.2] },
    15: { bob: -0.5, hF: G(5.8, -12.4), dF: -1.2, hB: G(-3.2, -5.6), head: [0, 0, -0.18], lean: 0.05 },
  };
  function runPose(t) {
    const foot = q => { q = (q % 1 + 1) % 1; if (q < 0.5) return { p: [4.4 - q * 17.6, 0], r: q > 0.38 ? (q - 0.38) * 4 : 0 }; const s = (q - 0.5) * 2; return { p: [-4.4 + s * 8.8, -sin(s * Math.PI) * 3.6], r: (1 - s) * 0.9 }; };
    const a = foot(t), b = foot(t + 0.5), sw = cos(t * TAU);
    return { fF: a.p, fB: b.p, toeF: a.r, toeB: b.r, bob: -0.5 - Math.abs(sin(t * TAU)) * 1.1, lean: 0.2, hF: [0.8 - sw * 4.6, -7 - Math.max(0, -sw) * 1.6], hB: [1 + sw * 4.6, -7 - Math.max(0, sw) * 1.6], hem: 0.9 + sin(t * TAU * 2) * 0.3, head: [0.3, sin(t * TAU * 2) * 0.25, 0.03] };
  }
  const idlePose = t => ({ bob: 0.25 + sin(t * TAU) * 0.3, hF: [3.4, -5.2 + sin(t * TAU - 0.6) * 0.35], hB: [-2.7, -5 + sin(t * TAU - 0.6) * 0.3], head: [0, sin(t * TAU - 0.5) * 0.15, 0], eyes: 'open' });
  // A short kata for when nobody is pressing anything. Each key pose is [pose, frames to reach it, frames held].
  const STAND = { bob: 0.25, lean: 0, rot: 0, dx: 0, crouch: 0, fF: [1.9, 0], fB: [-1.9, 0], toeF: 0, toeB: 0, hF: [3.4, -5.2], hB: [-2.7, -5], dF: 2.5, dB: 2.2, head: [0, 0, 0] };
  const KATA = [
    [{ bob: 0, hF: [2.6, -8.2], hB: [1.8, -7.6], dF: -1.3, dB: -1.7, head: [0.3, 0.7, 0.16] }, 4, 3],                                  // bow, blades together
    [{ crouch: 1.9, fF: [4.2, 0], fB: [-4.2, 0], hF: [5.2, -6], hB: [-4.6, -6], dF: -0.5, dB: 3.6, head: [0.3, 0.4, 0] }, 4, 3],       // sink into horse stance
    [{ crouch: 1.5, lean: 0.16, dx: 0.4, fF: [4.6, 0], fB: [-4, 0], hF: [8.2, -7.6], hB: [-2.6, -6.4], dF: 0, dB: 2.9 }, 2, 4],        // front hand
    [{ crouch: 1.5, lean: 0.2, dx: 0.6, fF: [4.6, 0], fB: [-4, 0], hF: [0.8, -6.2], hB: [8.2, -7.8], dF: 0.6, dB: -0.1 }, 2, 4],       // back hand
    [{ bob: -0.7, lean: -0.06, fF: [1.8, -5.4], fB: [-0.6, 0], toeF: -0.15, hF: [4.6, -11.4], hB: [-5, -10.6], dF: -1.1, dB: 4, head: [0, 0, -0.06] }, 5, 5],   // crane
    [{ bob: -0.5, lean: -0.24, dx: -0.4, fF: [7.6, -7.2], fB: [-0.8, 0], toeF: -0.9, hF: [1.6, -8.4], hB: [-4.6, -7.2], dF: -0.6, dB: 2.9 }, 2, 4],             // and the kick
    [{ crouch: 1.2, fF: [3.4, 0], fB: [-3.2, 0], hF: [4.8, -7.6], hB: [2, -6.2], dF: -0.9, dB: -0.5 }, 4, 3],                          // land on guard
    [STAND, 5, 2],
  ];
  // key poses -> frames. Used for the things people do when nobody is pressing anything
  function timeline(rest, keys) {
    const mix = (a, b, t) => { const o = {}; for (const k in rest) { const x = a[k] ?? rest[k], y = b[k] ?? rest[k]; o[k] = Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * t) : x + (y - x) * t; } return o; };
    const frames = [], hold = []; let from = rest; for (const [to, go, h] of keys) { for (let i = 1; i <= go; i++) { const t = i / go; frames.push(mix(from, to, t * t * (3 - 2 * t))); } hold.push([frames.length - 1, h]); from = to; } return { frames, hold };
  }
  const kata = timeline(STAND, KATA), kataFrames = kata.frames;
  // 0-15 keep the game's original pose numbers; 16-23 breathe, 24-35 run, 36-37 blink, 38+ kata
  function wickFrame(c, i) { wick(c, i >= 38 ? kataFrames[i - 38] : i >= 36 ? { ...idlePose(0.1), eyes: 'shut' } : i >= 24 ? runPose((i - 24) / 12) : i >= 16 ? idlePose((i - 16) / 8) : i >= 2 && i <= 5 ? runPose((i - 2) / 4) : POSES[i]); }

  // ================= monsters: frames 0-1 idle, 2 windup, 3 throw, 4 hurt, 5-12 smooth idle/walk loop =================
  const mPose = (i, windup, thrown) => {
    if (i >= 5) { const t = (i - 5) / 8; return { t, arm: 'hold', eyes: 'open', bob: sin(t * TAU) * 0.35 }; }
    return { t: i === 1 ? 0.5 : 0, bob: 0, arm: ['hold', 'hold', windup, thrown, 'hurt'][i], eyes: i === 4 ? 'x' : 'open' };
  };
  const spearDraw = (c, x, y, rot, len = 19) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    line(c, [[-len / 2, 0], [len / 2 - 2, 0]], 0.95, '#6e4a26'); line(c, [[-len / 2, -0.25], [len / 2 - 2, -0.25]], 0.35, '#c08d50');
    line(c, [[len / 2 - 3.2, 0], [len / 2 - 2, 0]], 1.4, '#c43038');
    poly(c, [[len / 2 - 2, -1.4], [len / 2 + 2.2, 0], [len / 2 - 2, 1.4], [len / 2 - 1.3, 0]], lin(c, 0, -1.4, 0, 1.4, ['#ffffff', '#8b9ab8'])); c.restore();
  };

  function goblin(c, i) {
    const o = mPose(i, 'windup', 'throw'), y = o.bob, L = o.arm === 'windup' ? -0.9 : o.arm === 'throw' ? 1.2 : 0;
    const skin = (x, yy, r) => rad(c, x + r * 0.3, yy - r * 0.4, r * 1.7, [[0, '#c6dc6a'], [0.55, '#8aa843'], [1, '#4c6428']]);
    if (o.arm === 'windup') spearDraw(c, -1, -12.6, -0.08);
    limb(c, [-1.2, -4], [-2.2, -1], 1.9, 1.9, -1, 1.9, '#4c6428'); limb(c, [1.2, -4], [2.2, -1], 1.9, 1.9, -1, 1.9, '#6d8736');
    blob(c, -1.7, -0.7, 2, 0.95, '#3a2416'); blob(c, 2.8, -0.7, 2, 0.95, '#5a3a22');
    line(c, [[L - 1.8, -7.6 + y], [-3.4, -5 + y]], 1.6, '#5f7a30');
    soft(c, [[-2.6 + L, -9 + y], [-3.8, -4.4], [-3.4, -2.6], [0, -2.1], [3.4, -2.6], [3.8, -4.4], [2.6 + L, -9 + y]], lin(c, -3, -8, 3, -2, ['#a8693a', '#74421f', '#3f2212']));
    line(c, [[-3.4, -4.6 + y * 0.5], [0, -4.1 + y * 0.5], [3.4, -4.6 + y * 0.5]], 0.9, '#2c170c'); rr(c, -0.2, -5 + y * 0.5, 1.6, 1.4, 0.3, '#f2c14e');
    c.save(); c.translate(L * 1.25, -11 + y); c.rotate(o.eyes === 'x' ? -0.25 : L * 0.05);
    soft(c, [[-2, -0.8], [-6, -2.8], [-9, -2.6], [-6, 0.8], [-2, 1.6]], '#7d9a3c'); soft(c, [[-2.6, -0.3], [-5.4, -1.8], [-7.4, -1.9], [-5.2, 0.4]], '#c7786a');
    blob(c, 0, 0, 4.1, 3.7, skin(0, 0, 4)); soft(c, [[2.4, -0.6], [5, 0.2], [7, 1.5], [5, 2], [2.6, 1.4]], '#9dbb4c');
    if (o.eyes === 'x') xEyes(c, [[1.4, -0.7], [3.4, -0.7]], 0.65, '#1c220c');
    else { blob(c, 1.3, -0.7, 1.25, 1.1, '#ffe14d'); blob(c, 3.4, -0.7, 0.9, 0.95, '#ffe14d'); blob(c, 1.7, -0.6, 0.4, 0.75, '#2a1406'); blob(c, 3.7, -0.6, 0.32, 0.65, '#2a1406'); line(c, [[-0.1, -2.2], [2.2, -1.6]], 0.7, '#415622'); line(c, [[4.4, -2], [2.9, -1.6]], 0.6, '#415622'); }
    c.beginPath(); c.moveTo(0.2, 1.7); c.quadraticCurveTo(2, 3.4, 3.8, 2.1); c.closePath(); c.fillStyle = '#3b1010'; c.fill(); poly(c, [[0.8, 2], [1.2, 1.1], [1.6, 2.2]], '#fff6d8'); poly(c, [[2.8, 2.3], [3.1, 1.3], [3.5, 2.1]], '#fff6d8');
    cowl(c, 4.3, '#4a2a26', '#1e1214'); c.restore();
    if (o.arm === 'hold') { spearDraw(c, 5, -9 + y, -Math.PI / 2 + 0.04, 18); line(c, [[1.8, -7.6 + y], [3.4, -5.4 + y], [5, -6.4 + y]], 1.7, '#93b047'); blob(c, 5, -6.4 + y, 1.15, 1.1, '#a9c654'); }
    if (o.arm === 'windup') { line(c, [[0.6, -7.8], [-1.6, -9.6], [-1.6, -12.4]], 1.7, '#93b047'); blob(c, -1.6, -12.5, 1.15, 1.1, '#a9c654'); }
    if (o.arm === 'throw') { line(c, [[2.4, -7.8], [5, -8], [7.6, -7]], 1.7, '#93b047'); blob(c, 7.8, -6.9, 1.15, 1.1, '#a9c654'); }
    if (o.arm === 'hurt') { spearDraw(c, 6, -7, -1.1, 17); line(c, [[1.8, -7.6], [5, -9]], 1.7, '#93b047'); }
  }

  function hobgoblin(c, i) {
    const o = mPose(i, 'windup', 'throw'), w = i >= 5 ? sin(o.t * TAU) : 0, y = i >= 5 ? -Math.abs(w) * 0.5 : 0, L = o.arm === 'windup' ? -0.8 : o.arm === 'throw' ? 1 : 0;
    const steel = (x0, y0, x1, y1) => lin(c, x0, y0, x1, y1, ['#b9c8e8', '#5e7099', '#2a3452']);
    if (o.arm === 'hold') spearDraw(c, -3.2, -12 + y, -Math.PI / 2 - 0.06, 24);
    if (o.arm === 'windup') spearDraw(c, -2, -18, -0.06, 22);
    if (o.arm === 'hurt') spearDraw(c, -4, -11, -2, 22);
    [[-1.7, -w * 2.4, Math.max(0, w) * 1.2, '#39456a'], [1.7, w * 2.4, Math.max(0, -w) * 1.2, '#53628e']].forEach(([x, d, up, col]) => { limb(c, [x, -6.4 + y], [x + d, -1.4 - up], 2.9, 2.9, -1, 2.7, col); rr(c, x + d - 1.7, -1.9 - up, 4.2, 1.9, [0.8, 1.2, 0.3, 0.3], '#20283f'); });
    soft(c, [[-3.6 + L, -14 + y], [-4.5, -9.6 + y], [-4.2, -4.6 + y], [0, -3.8 + y], [4.2, -4.6 + y], [4.6, -9.6 + y], [3.6 + L, -14 + y]], steel(-3, -14, 4, -4));
    [-10.4, -8.4, -6.4].forEach(q => line(c, [[-4, q + y], [0, q + 0.8 + y], [4, q + y]], 0.4, 'rgba(12,16,36,.65)'));
    line(c, [[-4, -5.6 + y], [0, -4.9 + y], [4, -5.6 + y]], 1, '#c9922a');
    blob(c, -3.4 + L, -13 + y, 2.4, 1.8, steel(-5, -15, -2, -11));
    c.save(); c.translate(0.6 + L * 1.3, -16.4 + y); if (o.eyes === 'x') c.rotate(-0.2);
    blob(c, 0, 0.4, 3.6, 3.4, rad(c, 1.4, -0.6, 5, [[0, '#ff9a5c'], [0.6, '#d0592c'], [1, '#7c2b14']])); soft(c, [[2.6, -0.2], [4.8, 0.8], [2.8, 1.6]], '#e06a36');
    if (o.eyes === 'x') xEyes(c, [[1.2, 0], [3, 0]], 0.6, '#2a0c06'); else { blob(c, 1.4, 0, 0.9, 0.62, '#ffe14d'); blob(c, 3.1, 0, 0.65, 0.55, '#ffe14d'); blob(c, 1.8, 0, 0.3, 0.55, '#2a0c06'); blob(c, 3.3, 0, 0.25, 0.5, '#2a0c06'); }
    line(c, [[0.6, 2.4], [2.8, 2.2]], 0.55, '#3b0d08'); poly(c, [[0.9, 2.5], [1.2, 1], [1.7, 2.4]], '#fff6d8'); poly(c, [[2.3, 2.4], [2.6, 1.2], [3, 2.3]], '#fff6d8');
    c.beginPath(); c.moveTo(-4, 1.8); c.quadraticCurveTo(-4.6, -4.8, 0.2, -4.9); c.quadraticCurveTo(4, -4.7, 4.2, -1); c.lineTo(0.1, -1.1); c.lineTo(-0.9, 2); c.closePath(); c.fillStyle = steel(-3, -5, 3, 2); c.fill(); line(c, [[-0.7, -1.2], [4.2, -1.1]], 0.7, '#dbe5fa');
    c.beginPath(); c.moveTo(1.4, -4.6); c.bezierCurveTo(0, -9.6, -6.6, -8.4, -6.6, -2); c.quadraticCurveTo(-4.4, -5, -2.6, -4); c.closePath(); c.fillStyle = lin(c, 0, -8, -6, -2, ['#ff5a52', '#8e1622']); c.fill();
    [[-0.6, -4.9, 0.5], [1.8, -5, -0.5]].forEach(([x, q, r]) => blob(c, x, q, 1.4, 0.7, '#3f8a4c', r)); blob(c, 0.6, -5, 0.65, 0.65, '#ff4545');
    c.restore();
    if (o.arm === 'windup') { line(c, [[-2.4, -13.4], [-4.4, -15.4], [-2.6, -17.8]], 2.1, '#d0592c'); }
    if (o.arm === 'throw') { line(c, [[1, -13], [5, -14], [8.6, -13]], 2.1, '#d0592c'); blob(c, 8.8, -13, 1.4, 1.3, '#e87a42'); }
    // tower shield with a candle on it
    c.save(); c.translate(6 + w * 0.3, -8.4 + y);
    soft(c, [[-3, -6.2], [0, -7], [3, -6.2], [3.4, 0], [2.2, 5], [0, 7.6], [-2.2, 5], [-3.4, 0]], '#dbe5fa'); soft(c, [[-2.4, -5.2], [0, -6], [2.4, -5.2], [2.7, 0], [1.7, 4.2], [0, 6.2], [-1.7, 4.2], [-2.7, 0]], lin(c, -2, -6, 2, 6, ['#e04a48', '#9c1f2c', '#5a0f1c']));
    rr(c, -0.65, -0.6, 1.3, 3.8, 0.3, '#ffe9a8'); soft(c, [[0, -4], [1.1, -1.8], [0, -0.7], [-1.1, -1.8]], '#ffc23c'); line(c, [[-2.3, -4.6], [-2.6, 0]], 0.5, 'rgba(255,255,255,.55)');
    c.restore();
  }

  function kobold(c, i) {
    const o = mPose(i, 'cast1', 'cast2'), y = o.bob, s = sin(o.t * TAU) * 0.6;
    c.beginPath(); c.moveTo(-3, -3.4); c.bezierCurveTo(-7, -1, -8, -4, -10 + s, -2.6 + s); c.bezierCurveTo(-8, -1, -6, 1, -2, -0.8); c.closePath(); c.fillStyle = lin(c, -10, 0, -2, 0, ['#8a4524', '#d97a3e']); c.fill();
    const staff = (x0, y0, x1, y1, hot) => {
      line(c, [[x0, y0], [x1, y1]], 1.1, '#4a2f1c'); line(c, [[x0 - 0.2, y0], [x1 - 0.2, y1]], 0.35, '#a5713e');
      blob(c, x1, y1 - 1.6, hot ? 5.2 : 3.4, hot ? 5.2 : 3.4, rad(c, x1, y1 - 1.6, hot ? 5.2 : 3.4, [[0, hot ? 'rgba(130,255,235,.9)' : 'rgba(80,230,210,.5)'], [1, 'rgba(60,220,200,0)']]));
      poly(c, [[x1, y1 - 4.4], [x1 + 1.5, y1 - 1.7], [x1, y1 + 0.6], [x1 - 1.5, y1 - 1.7]], lin(c, x1 - 1, y1 - 4, x1 + 1, y1, ['#ffffff', '#63f0da', '#1f8f86'])); };
    if (o.arm === 'hold') staff(5.4, 0, 5.2, -14.6 + y); if (o.arm === 'cast1') staff(4.8, -4, 5.4, -18.4, true); if (o.arm === 'cast2') staff(1.6, -4, 8, -14.6, true); if (o.arm === 'hurt') staff(4, -13, 7.6, -1);
    blob(c, -1.8, -0.6, 1.9, 0.9, '#a55428'); blob(c, 2.4, -0.6, 1.9, 0.9, '#d97a3e');
    c.beginPath(); c.moveTo(-2.4, -10 + y); c.bezierCurveTo(-4, -7, -5, -4, -5.2 + s, -0.8); c.quadraticCurveTo(-2.6, -1.7, 0, -0.7); c.quadraticCurveTo(2.6, -1.7, 5 + s, -0.8); c.bezierCurveTo(4.4, -4, 3.6, -7, 2.6, -10 + y); c.closePath();
    c.fillStyle = lin(c, -4, -10, 4, 0, ['#6a63d8', '#3f3a9c', '#1f1c56']); c.fill(); c.save(); c.clip();
    line(c, [[-6 + s, -1.6], [-2.6, -2.5], [0, -1.6], [2.6, -2.5], [6 + s, -1.6]], 0.8, '#5ce8d2'); line(c, [[0.8, -9], [1.2, -2]], 0.5, 'rgba(10,8,50,.6)'); c.restore();
    c.save(); c.translate(0.4, -11.4 + y); if (o.eyes === 'x') c.rotate(-0.25);
    soft(c, [[-4.4, 2.6], [-4.8, -1.4], [-4.8, -5.2], [-1, -5.2], [3, -3.6], [3.6, 0], [2.6, 3]], lin(c, -4, -5, 3, 3, ['#857eec', '#4a44ac', '#262160'])); soft(c, [[-0.8, -2.6], [2.8, -2.6], [3.4, 0.4], [2, 2.7], [-0.8, 2.2]], '#0c0a24');
    soft(c, [[0.8, 0], [3.8, -0.4], [6.8, 0.9], [6.4, 2.2], [2.6, 2.8], [0.6, 2]], lin(c, 0, 0, 0, 3, ['#f0985a', '#a55428'])); blob(c, 6, 0.8, 0.3, 0.25, '#3a1508'); line(c, [[3, 2.1], [6.2, 1.8]], 0.35, '#5e260e');
    if (o.eyes === 'x') xEyes(c, [[1.9, -1]], 0.7, '#7ff5e2'); else { blob(c, 1.9, -1, 2.2, 1.8, rad(c, 1.9, -1, 2.2, [[0, 'rgba(110,255,235,.8)'], [1, 'rgba(110,255,235,0)']])); blob(c, 1.9, -1, 0.95, 0.8, '#c8fff6'); blob(c, 2.2, -1, 0.28, 0.7, '#08302c'); }
    blob(c, -2.6, -4.6, 1.5, 0.7, '#3f8a4c', 0.5); blob(c, -0.4, -4.8, 1.5, 0.7, '#57a862', -0.4); blob(c, -1.5, -5, 0.65, 0.65, '#ff4545'); c.restore();
    const hand = { hold: [5.2, -6.6 + y], cast1: [5, -10.4], cast2: [5, -9.4], hurt: [5, -10] }[o.arm]; line(c, [[1.6, -8 + y], [3.2, -6.4 + y], hand], 1.9, '#4f49b4'); blob(c, hand[0], hand[1], 1.1, 1.05, '#e58a4c');
  }

  const boneDraw = (c, x, y, rot, len = 6) => { c.save(); c.translate(x, y); c.rotate(rot); const g = lin(c, 0, -1.4, 0, 1.4, ['#fffdf0', '#b9ac90']); rr(c, -len / 2, -0.6, len, 1.2, 0.5, g); [-1, 1].forEach(s => [-0.75, 0.75].forEach(q => blob(c, s * len / 2, q, 0.95, 0.9, g))); c.restore(); };
  function skeleton(c, i) {
    const o = mPose(i, 'windup', 'throw'), y = o.bob, L = o.arm === 'windup' ? -1 : o.arm === 'throw' ? 1.3 : 0, B = '#f6efd8', D = '#a89a80';
    const jaw = i >= 5 ? Math.max(0, sin(o.t * TAU * 2)) * 0.7 : (i === 1 || i === 3 ? 0.8 : 0);
    [[-1.6, D], [1.7, B]].forEach(([x, col]) => { limb(c, [x * 0.8, -6], [x, -0.8], 2.8, 2.8, -1, 1.05, col); blob(c, x + 0.7, -0.6, 1.8, 0.7, col); blob(c, x * 0.95 + 0.3, -3.4, 0.8, 0.75, col); });
    soft(c, [[-2.6, -7], [0, -6.6], [2.6, -7], [1.8, -4.8], [0, -5.4], [-1.8, -4.8]], lin(c, 0, -7, 0, -5, [B, D]));
    line(c, [[0, -6.4], [L * 0.4 - 0.3, -9 + y], [L, -12.4 + y]], 1.1, D);
    [[-12, 3], [-10.4, 3.2], [-8.8, 2.6]].forEach(([q, w], k) => { const x = L * (1 - k * 0.3); c.beginPath(); c.ellipse(x, q + y, w, 1.5, 0, Math.PI * 0.95, Math.PI * 2.55); c.lineWidth = 0.95; c.strokeStyle = B; c.stroke(); });
    line(c, [[L - 1.6, -12.4 + y], [-3.8, -9.6 + y], [-3.4, -7 + y]], 0.95, D);
    c.save(); c.translate(0.7 + L * 1.25, -15.4 + y); if (o.eyes === 'x') c.rotate(-0.3);
    rr(c, -1.2, 2 + jaw, 4.6, 1.7, 0.8, D); blob(c, 0.2, -0.4, 4, 3.6, rad(c, 1.4, -1.6, 6, [[0, '#ffffff'], [0.55, '#f0e7cc'], [1, '#9c8e72']])); rr(c, -0.6, 1.4, 4.1, 1.8, 0.6, '#efe6ca');
    [0.3, 1.3, 2.3].forEach(x => line(c, [[x, 1.9], [x, 3.1]], 0.35, '#5c5040'));
    blob(c, 0.9, -0.2, 1.2, 1.3, '#17101c'); blob(c, 3.1, -0.2, 0.85, 1.15, '#17101c'); poly(c, [[2.1, 0.8], [2.6, 1.6], [1.7, 1.6]], '#3a2c30');
    if (o.eyes === 'x') { blob(c, 0.9, 0, 0.3, 0.3, '#7c5a5a'); } else { [[1.1, 0.6], [3.2, 0.5]].forEach(([x, r]) => { blob(c, x, -0.1, r * 2.6, r * 2.6, rad(c, x, -0.1, r * 2.6, [[0, 'rgba(255,90,60,.8)'], [1, 'rgba(255,60,40,0)']])); blob(c, x, -0.1, r, r, '#ffb07a'); }); }
    crown(c); c.restore();
    if (o.arm === 'hold') { line(c, [[L + 1.4, -12.2 + y], [3, -9.6 + y], [4.6, -7.4 + y]], 1.05, B); boneDraw(c, 6.4, -8 + y, -0.6); }
    if (o.arm === 'windup') { line(c, [[0.4, -12.2], [-3.4, -12.6], [-4.8, -16]], 1.05, B); boneDraw(c, -5.6, -17.4, 0.5); }
    if (o.arm === 'throw') line(c, [[2.6, -12.2], [5.4, -12.8], [8.4, -11.4]], 1.05, B);
    if (o.arm === 'hurt') line(c, [[1.4, -12.2], [4, -13], [5, -15.6]], 1.05, B);
  }

  // bats & mephits: centre origin. 0-2 legacy poses, 3-10 smooth flap
  function bat(c, i) {
    const a = i < 3 ? [0.9, 0, -0.9][i] : cos((i - 3) / 8 * TAU) * 1.05, dy = -a * 0.7;
    const wing = (s) => {
      c.save(); c.translate(s * 1.2, dy); c.scale(s, 1); c.rotate(-a * 0.45); const t = -a * 2.4;
      c.beginPath(); c.moveTo(0, -1); c.quadraticCurveTo(3.4, -5 - a, 6, -3.4 + t * 0.6); c.quadraticCurveTo(9.6, -3 + t, 11.6, 0.6 + t * 1.5);
      c.quadraticCurveTo(9, -0.4 + t, 7.8, 2.8 + t * 0.6); c.quadraticCurveTo(6, 0.6 + t * 0.4, 4.4, 3.4); c.quadraticCurveTo(2.6, 1.2, 0, 2.2); c.closePath();
      c.fillStyle = lin(c, 0, 0, 11, 0, ['#4a3f7e', '#7b5fc0', '#3e2f70']); c.fill(); [[11.4, 0.6 + t * 1.5], [7.8, 2.6 + t * 0.6], [4.4, 3.1]].forEach(p => line(c, [[0.4, -0.6], [6, -3.2 + t * 0.6], p], 0.4, '#a78ce8')); c.restore(); };
    wing(-1); wing(1);
    poly(c, [[-2.4, -1.6 + dy], [-2.6, -5.4 + dy], [-0.4, -2.8 + dy]], '#4b3a80'); poly(c, [[2.4, -1.6 + dy], [2.6, -5.4 + dy], [0.4, -2.8 + dy]], '#4b3a80');
    blob(c, 0, dy, 2.9, 3.1, rad(c, 0.6, -1 + dy, 4.4, [[0, '#8f77d8'], [0.6, '#51408c'], [1, '#2a2050']]));
    [-1.05, 1.05].forEach(x => { blob(c, x, -0.7 + dy, 1.9, 1.9, rad(c, x, -0.7 + dy, 1.9, [[0, 'rgba(255,80,60,.75)'], [1, 'rgba(255,60,60,0)']])); blob(c, x, -0.7 + dy, 0.72, 0.8, '#ffd0a0'); blob(c, x, -0.6 + dy, 0.3, 0.55, '#8e1010'); });
    c.beginPath(); c.arc(0, 0.7 + dy, 1.2, 0, Math.PI); c.fillStyle = '#1a0a1c'; c.fill(); poly(c, [[-0.9, 0.7 + dy], [-0.35, 0.7 + dy], [-0.62, 1.7 + dy]], '#ffffff'); poly(c, [[0.9, 0.7 + dy], [0.35, 0.7 + dy], [0.62, 1.7 + dy]], '#ffffff');
  }

  // 0-1 legacy fly, 2 cast, 3 hurt, 4-11 smooth fly
  function mephit(c, i) {
    const t = i >= 4 ? (i - 4) / 8 : i === 1 ? 0.5 : 0, a = i === 2 ? 1 : i === 3 ? -0.6 : cos(t * TAU), ice = (x, y, x1, y1) => lin(c, x, y, x1, y1, ['#f4fdff', '#9adcff', '#3b7fd0']);
    const wing = s => { c.save(); c.scale(s, 1); c.translate(1.4, -1); c.rotate(-a * 0.55);
      c.globalAlpha = 0.88; [[-0.5, 10.4], [0.1, 9.6], [0.65, 7.4]].forEach(([r, l]) => { c.save(); c.rotate(r); poly(c, [[0, -0.8], [l * 0.65, -1.4], [l, 0], [l * 0.6, 0.9], [0, 0.8]], ice(0, -1, l, 1)); line(c, [[0.5, 0], [l * 0.9, 0]], 0.25, '#ffffff'); c.restore(); }); c.restore(); };
    wing(-1); wing(1);
    line(c, [[-0.4, 3.4], [-1.8, 5.8], [-0.4, 7.4]], 0.9, '#5fb0ec'); poly(c, [[-1, 7], [0.8, 6.6], [0, 8.8]], '#dff7ff');
    soft(c, [[-2.2, -0.6], [-2.4, 2.4], [0, 4.6], [2.4, 2.4], [2.2, -0.6]], ice(-2, -1, 2, 5)); poly(c, [[-0.8, 1], [0.9, 0.4], [0.4, 3]], 'rgba(255,255,255,.55)');
    poly(c, [[-2.6, -5], [-4, -9], [-1, -6.4]], ice(-4, -9, -1, -5)); poly(c, [[2.6, -5], [4, -9], [1, -6.4]], ice(4, -9, 1, -5)); poly(c, [[-0.8, -6.6], [0, -9], [0.8, -6.6]], '#dff7ff');
    blob(c, 0.2, -3.6, 3.5, 3.1, rad(c, 1, -4.8, 5, [[0, '#ffffff'], [0.45, '#b4e6ff'], [1, '#3b7fd0']]));
    if (i === 3) xEyes(c, [[-0.4, -3.6], [2, -3.6]], 0.7, '#123060'); else { [-0.5, 2].forEach(x => { blob(c, x, -3.6, 0.95, i === 2 ? 1.3 : 1.1, '#0c2a5c'); blob(c, x + 0.2, -3.9, 0.4, 0.45, '#8ffcff'); }); line(c, [[-1.7, -5.3], [0.1, -4.8]], 0.45, '#2b62ac'); line(c, [[3.1, -5.2], [1.5, -4.8]], 0.45, '#2b62ac'); }
    if (i === 2) { blob(c, 0.9, -1.8, 0.9, 0.7, '#0c2a5c'); blob(c, 6, -0.4, 3.6, 3.6, rad(c, 6, -0.4, 3.6, [[0, 'rgba(255,255,255,.95)'], [0.4, 'rgba(140,225,255,.7)'], [1, 'rgba(90,190,255,0)']])); line(c, [[1.8, 0.4], [4.8, -0.2]], 1.2, '#9adcff'); } else line(c, [[0.2, -1.8], [1, -1.5], [1.7, -1.9]], 0.4, '#123060');
  }

  // wreath (checkpoint) and the mimic wearing the same disguise. centre origin.
  function wreathBase(c, lit, eyes, mouth, squash = 1) {
    const h = Paint.hash; c.save(); c.scale(1 / Math.sqrt(squash), squash);
    c.beginPath(); c.arc(0, 0, 5.4, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#0f2a1c'; c.stroke();
    for (let k = 0; k < 90; k++) { const a = h(k, 1) * TAU, r = 5.2 + (h(k, 2) - 0.5) * 3.2, l = 2.2, d = a + Math.PI / 2 + (h(k, 3) - 0.5) * 1.8; const x = cos(a) * r, y = sin(a) * r;
      line(c, [[x, y], [x + cos(d) * l, y + sin(d) * l]], 0.6, [lit ? '#2f7a45' : '#1e5232', lit ? '#4da55f' : '#2c6b40', lit ? '#7bd184' : '#3f8653'][k % 3]); }
    if (mouth) { blob(c, 0, 0, 4.1, 3.3, '#1a0408'); blob(c, 0, 1.6, 2.2, 1.2, '#b8323e'); for (let k = -2; k <= 2; k++) { poly(c, [[k * 1.45 - 0.7, -3.1 + Math.abs(k) * 0.45], [k * 1.45 + 0.7, -3.1 + Math.abs(k) * 0.45], [k * 1.45, -1]], '#fff6dc'); poly(c, [[k * 1.45 - 0.7, 3.1 - Math.abs(k) * 0.45], [k * 1.45 + 0.7, 3.1 - Math.abs(k) * 0.45], [k * 1.45, 1.2]], '#fff6dc'); } }
    [[-0.5, -6.4], [4.4, -4.6], [6.4, 0.6], [-5.6, -4.4], [-6.4, 0.6], [-4.4, 4.6], [4.6, 4.4]].forEach(([x, y], k) => { const col = lit ? ['#ffd75a', '#4be0c8', '#ff5b55', '#ffffff'][k % 4] : ['#6d5a34', '#2f5a54', '#6e2e30', '#66604f'][k % 4];
      if (lit) blob(c, x, y, 2.4, 2.4, rad(c, x, y, 2.4, [[0, Paint.css(col, 0.7)], [1, Paint.css(col, 0)]])); blob(c, x, y, 0.95, 0.95, col); blob(c, x - 0.3, y - 0.35, 0.3, 0.3, 'rgba(255,255,255,.8)'); });
    if (eyes) [-2.6, 2.6].forEach(x => { if (eyes === 'x') return xEyes(c, [[x, -4]], 0.8, '#0a0a0a'); if (eyes === 'shut') return line(c, [[x - 0.9, -4], [x, -3.7], [x + 0.9, -4]], 0.5, '#0d2417'); if (eyes === 'open') { blob(c, x, -4, 0.95, 0.95, '#8c8156'); blob(c, x - 0.3, -4.35, 0.3, 0.3, 'rgba(255,255,255,.8)'); return; } blob(c, x, -4, 1.05, 1, '#ff6a3a'); blob(c, x + 0.15, -3.9, 0.35, 0.65, '#1a0a04'); if (eyes === 'mad') line(c, [[x - Math.sign(x) * 1.3, -4.6], [x + Math.sign(x) * 1.2, -5.6]], 0.7, '#0f2a1c'); });
    const red = lin(c, 0, 4, 0, 8, ['#ff6a62', '#b01c2a']); soft(c, [[0, 5.6], [-3.4, 3.8], [-3.8, 6.8]], red); soft(c, [[0, 5.6], [3.4, 3.8], [3.8, 6.8]], red); line(c, [[-0.4, 6], [-1.6, 8.6]], 1.1, '#b01c2a'); line(c, [[0.4, 6], [1.6, 8.6]], 1.1, '#d6323a'); blob(c, 0, 5.6, 1.1, 1, '#ff8078');
    c.restore();
  }
  function mimic(c, i) { c.translate(0, -8); wreathBase(c, false, ['open', 'shut', 'mad', 'mad', 'x'][i], i === 2 || i === 3, i === 3 ? 0.88 : 1); }

  // 0-1 legacy walk, 2 lunge, 3 hurt, 4-11 smooth scuttle
  function blight(c, i) {
    const t = i >= 4 ? (i - 4) / 8 : i === 1 ? 0.5 : 0, w = i === 2 || i === 3 ? 0 : sin(t * TAU), L = i === 2 ? 0.28 : i === 3 ? -0.2 : 0.06 * w, bark = '#7c5230', dark = '#432817';
    line(c, [[-1, -3.4], [-2.4, -1.8], [-2 - w * 2.2, -Math.max(0, w) * 1.4 - 0.4]], 1.2, dark); line(c, [[1, -3.4], [2.4, -1.8], [2 + w * 2.2, -Math.max(0, -w) * 1.4 - 0.4]], 1.3, bark);
    c.save(); c.translate(0, -2.6 - Math.abs(w) * 0.5); c.rotate(L);
    const twig = (pts, col) => { line(c, pts, 1.05, col); const [x, y] = pts[pts.length - 1], [q, r] = pts[pts.length - 2], a = Math.atan2(y - r, x - q); [-0.6, 0, 0.6].forEach(d => line(c, [[x, y], [x + cos(a + d) * 2, y + sin(a + d) * 2]], 0.5, col)); };
    twig(i === 2 ? [[-1, -4], [1, -6], [3, -7.4]] : [[-1, -3.6], [-3.6, -4.2], [-5, -6.2 + w]], dark);
    soft(c, [[-2.1, 0.2], [-1.9, -3], [-2.3, -6.4], [2.3, -6.4], [2, -3], [2.2, 0.2]], lin(c, -2, 0, 2.4, 0, ['#4a2c18', '#96683e', '#5d3a20'])); line(c, [[-0.8, -0.4], [-0.6, -3]], 0.35, '#2c180c');
    [[0, -6.4, 5.4, 2.6], [0, -8.8, 4.2, 2.6], [0, -11.2, 2.8, 2.8]].forEach(([x, y, r, hh], k) => { poly(c, [[x - r, y + 0.6], [x - r * 0.55, y - 0.5], [x - r * 0.3, y + 0.9], [x, y + 0.2], [x + r * 0.35, y + 0.9], [x + r * 0.6, y - 0.3], [x + r, y + 0.6], [x + 0.4, y - hh - 0.8], [x - 0.4, y - hh - 0.8]], lin(c, -r, 0, r, 0, [['#143522', '#1c4a2e', '#266039'][k], ['#2f7a47', '#3f9457', '#59b46c'][k]])); });
    line(c, [[-3.4, -6.8], [-2.4, -7.6]], 0.6, '#e6f0ff'); line(c, [[-0.6, -13.6], [0.4, -13.8]], 0.7, '#e6f0ff');
    if (i === 3) xEyes(c, [[0.2, -3.7], [2, -3.7]], 0.6, '#160a04'); else { [[0.1, 0.8], [2, 0.65]].forEach(([x, r]) => { blob(c, x, -3.7, r * 2.4, r * 2.4, rad(c, x, -3.7, r * 2.4, [[0, 'rgba(255,90,50,.8)'], [1, 'rgba(255,60,30,0)']])); blob(c, x, -3.7, r, r * 0.8, '#ffc06a'); }); line(c, [[-0.8, -5], [0.8, -4.4]], 0.5, dark); }
    c.beginPath(); c.moveTo(-0.6, -2.2); c.lineTo(0.2, -1.5); c.lineTo(0.9, -2.2); c.lineTo(1.6, -1.5); c.lineTo(2.1, -2.2); c.lineWidth = 0.55; c.strokeStyle = '#1c0d06'; c.stroke();
    blob(c, -3.6, -4.6, 1.3, 1.3, rad(c, -4, -5, 2, [[0, '#ff9a90'], [0.5, '#e0393f'], [1, '#7c1420']])); rr(c, -4, -6.3, 0.8, 0.6, 0.1, '#ffd75a');
    twig(i === 2 ? [[1.4, -3.6], [4, -4.4], [6.4, -4.6]] : [[1.6, -3.6], [3.8, -5], [4.8, -7 - w]], bark); c.restore();
  }

  // the Highland coo who cheers between levels. 0 awake, 1 blink. centre origin.
  function coo(c, i) {
    const h = Paint.hash;
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 9, -8); c.bezierCurveTo(s * 17, -6, s * 22, -11, s * 21, -19); c.bezierCurveTo(s * 18, -12, s * 14, -13, s * 8, -12); c.closePath(); c.fillStyle = lin(c, s * 8, 0, s * 21, -18, ['#8f7c5c', '#f6ead0', '#5c4a3a']); c.fill(); soft(c, [[s * 10, -7], [s * 18, -7], [s * 19, -2], [s * 11, -2]], '#b0602a'); soft(c, [[s * 11.5, -5.8], [s * 16.6, -5.8], [s * 17, -3.2], [s * 12, -3]], '#e39a86'); });
    soft(c, [[-12, -10], [-14, 2], [-10, 13], [0, 17], [10, 13], [14, 2], [12, -10], [0, -15]], rad(c, -3, -8, 28, [[0, '#f0a055'], [0.5, '#cf7430'], [1, '#7c3a16']]));
    for (let k = 0; k < 130; k++) { const a = h(k, 5) * TAU, r = 7 + h(k, 6) * 6.5, x = cos(a) * r, y = sin(a) * r * 1.05; line(c, [[x, y - 1], [x * 1.05 + 0.4, y + 1.4], [x * 1.08, y + 3.6]], 0.6, ['#e8954a', '#a9561f', '#f5b468', '#8a4218'][k % 4]); }
    blob(c, 0, 8, 8.6, 6.4, rad(c, -1.5, 5, 11, [[0, '#ffd3c2'], [0.6, '#eaa08e'], [1, '#b0665a']])); [-3.2, 3.2].forEach(x => blob(c, x, 6.6, 1.3, 1.7, '#7c3a34', x * 0.08)); c.beginPath(); c.arc(0, 8.6, 3.4, 0.35, Math.PI - 0.35); c.lineWidth = 0.7; c.lineCap = 'round'; c.strokeStyle = '#7c3a34'; c.stroke();
    [-6.4, 6.4].forEach(x => { if (i) { c.beginPath(); c.arc(x, -2.6, 1.8, 0.2, Math.PI - 0.2); c.lineWidth = 0.8; c.strokeStyle = '#2a1208'; c.stroke(); } else { blob(c, x, -2, 2, 2.4, '#2a1208'); blob(c, x + 0.7, -2.9, 0.8, 0.9, '#ffffff'); blob(c, x - 0.6, -1.1, 0.4, 0.4, '#a86a3c'); } blob(c, x * 1.4, 2.4, 2, 1.2, 'rgba(255,120,100,.4)'); });
    for (let k = 0; k < 34; k++) { const x = -10.5 + k * 0.64, l = 6 + h(k, 9) * 5 - Math.abs(x) * 0.12; c.beginPath(); c.moveTo(x * 0.55, -14); c.bezierCurveTo(x * 0.9, -12, x * 1.1 + 0.6, -8, x + (h(k, 8) - 0.5) * 2, -13 + l); c.lineWidth = 1.2 - (k % 3) * 0.25; c.strokeStyle = ['#ffc47c', '#d98238', '#f3a658', '#b9662a'][k % 4]; c.stroke(); }
    santaHat(c, 1.5, -13.4, 1.75, 0.1);
  }

  return { wick, wickFrame, goblin, hobgoblin, kobold, skeleton, bat, mephit, wreathBase, mimic, blight, coo, spearDraw, boneDraw, idlePose, POSES, kata: { count: kataFrames.length, hold: kata.hold }, timeline,
    build(s) {
      const char = { rim: 0.55, outline: 0.42, shade: 0.35 };
      Paint.sheet(s, 'wick', 36, 32, 38 + kataFrames.length, wickFrame, { ox: 18, oy: 29, ...char });
      [['goblin', goblin], ['hobgoblin', hobgoblin], ['kobold', kobold], ['skeleton', skeleton]].forEach(([k, f]) => Paint.sheet(s, k, 40, 32, 13, f, { ox: 20, oy: 31, ...char }));
      Paint.sheet(s, 'bat', 32, 24, 11, bat, { ox: 16, oy: 12, ...char }); Paint.sheet(s, 'mephit', 32, 28, 12, mephit, { ox: 16, oy: 14, rim: 0.4, outline: 0.35, outlineColor: '#0c2148' });
      Paint.sheet(s, 'mimic', 24, 24, 5, mimic, { ox: 12, oy: 20, rim: 0.4, outline: 0.35 }); Paint.image(s, 'mimicface', 24, 24, c => wreathBase(c, true, 'mad', true, 0.88), { ox: 12, oy: 12, hd: 22, outline: 0.35 }); Paint.sheet(s, 'wreath', 24, 24, 2, (c, i) => wreathBase(c, !!i), { ox: 12, oy: 12, rim: 0.4, outline: 0.35 });
      Paint.sheet(s, 'blight', 28, 24, 12, blight, { ox: 14, oy: 23, ...char }); Paint.sheet(s, 'coo', 50, 46, 2, coo, { ox: 25, oy: 26, hd: 8, rim: 0.6, outline: 0.5 });
    },
    // poster-sized Wick for the title & ending
    buildHero(s) { Paint.sheet(s, 'wickHero', 36, 32, 38 + kataFrames.length, wickFrame, { ox: 18, oy: 29, hd: 9, rim: 0.4, outline: 0.25, shade: 0.4 }); },          // every pose, sharp enough for the close-up at the end
    buildBig(s) { Paint.sheet(s, 'wickBig', 36, 32, 9, (c, i) => i === 8 ? wick(c, POSES[15]) : wick(c, idlePose(i / 8)), { ox: 18, oy: 29, hd: 11, rim: 0.3, outline: 0.15, shade: 0.5, rimColor: '#c08a50', rimAlpha: 0.4 }); },
  };
})();
