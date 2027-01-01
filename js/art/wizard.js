// The gnome: smaller than Wick, mostly hat, beard and boots. Same conventions and pose numbers as Wick's sheet, so he fits the same body.
const WizardArt = (() => {
  const { blob, rr, poly, soft, line, lin, rad, joint } = Paint, TAU = Math.PI * 2, { sin, cos } = Math;
  const star = (c, x, y, r, col) => { const p = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; p.push([x + cos(a) * q, y + sin(a) * q]); } poly(c, p, col); };

  function hat(c, x, y, r, tip) {
    c.save(); c.translate(x, y); c.rotate(r);
    soft(c, [[-3.9, 0.3], [-2.9, -3.4], [-2.6 - tip, -7.4], [-6.2 - tip, -9], [-3 - tip, -10.4], [0.6, -7.6], [2.6, -3.6], [3.9, 0.3]], lin(c, -4, -6, 4, 0, ['#27246e', '#5a54c8', '#37329a'])); line(c, [[-2.4 - tip * 0.5, -7], [0.3, -6.6]], 0.4, '#25215f');
    star(c, 0.9, -3.3, 1.15, '#ffe08a'); star(c, -1.4, -5.6, 0.75, '#ffe08a'); rr(c, 0.9, -7.1, 1.6, 1.5, 0.3, '#b0563a'); blob(c, -6.1 - tip, -8.9, 0.8, 0.8, '#ffe08a');
    c.beginPath(); c.ellipse(0, 0.2, 5.6, 1.35, 0, 0, TAU); c.fillStyle = lin(c, 0, -1, 0, 1.6, ['#6a64d8', '#2c2880']); c.fill(); line(c, [[-3.4, -0.5], [0, -0.1], [3.4, -0.5]], 0.9, '#d9a441'); c.restore();
  }
  function staff(c, x, y, r) { c.save(); c.translate(x, y); c.rotate(r); line(c, [[-5, 0.2], [0, -0.2], [5.4, 0.1]], 1.15, '#7a4e2a'); line(c, [[-4, 0], [4.6, -0.2]], 0.35, '#b98448'); line(c, [[5, 0], [6.4, -1.5], [7.9, -0.7]], 0.9, '#7a4e2a'); line(c, [[5, 0], [6.4, 1.5], [7.9, 0.7]], 0.9, '#7a4e2a'); blob(c, 7, 0, 1.3, 1.3, rad(c, 6.6, -0.4, 1.8, [[0, '#ffffff'], [0.6, '#e8dcff'], [1, '#a890ff']])); c.restore(); }

  function gnome(c, p = {}) {
    const o = Object.assign({ bob: 0, lean: 0, rot: 0, dx: 0, crouch: 0, fF: [1.9, 0], fB: [-1.9, 0], toeF: 0, toeB: 0, hF: [4.2, -6], hB: [-3, -5], dF: -1.35, head: [0, 0, 0], on: 1, st: 1, shut: 0, tip: 0, x: 0 }, p);
    c.save(); c.scale(0.9, 0.9); c.translate(o.dx, 0); if (o.rot) { c.translate(0, -7); c.rotate(o.rot); c.translate(0, 7); }
    const hip = [-o.lean * 2, -4.4 + o.bob + o.crouch], neck = [o.lean * 6, -9.6 + o.bob + o.crouch * 1.9], sh = [neck[0], neck[1] + 1.5];
    // goofy great boots, toes curling up
    const boot = ([x, y], toe, back) => { line(c, [[hip[0] + (back ? -0.9 : 0.9), hip[1]], [x, y - 2]], 1.9, back ? '#3a2c5c' : '#54427e'); c.save(); c.translate(x, y); c.rotate(toe); c.beginPath(); c.moveTo(-1.9, -3.1); c.lineTo(1.1, -3.1); c.quadraticCurveTo(1.4, -2.3, 3.2, -2.3); c.quadraticCurveTo(5.3, -2.2, 5.2, -3.9); c.quadraticCurveTo(6.7, -1.6, 4.9, 0); c.lineTo(-2, 0); c.closePath(); c.fillStyle = lin(c, 0, -3, 0, 0, back ? ['#7a4a24', '#4a2a14'] : ['#d08a42', '#8a5226']); c.fill(); line(c, [[-2, -0.2], [4.9, -0.2]], 0.55, '#3a2212'); rr(c, -2.2, -3.7, 3.6, 1.1, 0.5, back ? '#b9a88c' : '#f4e8cc'); c.restore(); };
    const arm = (h, back) => { const s = [sh[0] + (back ? 0.7 : -0.4), sh[1]], e = joint(s, h, 2.9, 2.9, 1), col = back ? '#2a2670' : '#4c46b4'; line(c, [s, e], 2.1, col); line(c, [e, h], 2.5, col); blob(c, h[0], h[1], 1.1, 1.05, back ? '#c08a6a' : '#f0bc94'); };
    if (o.st < 0.5) staff(c, -5.6, -5.2, -1.45);
    arm(o.hB, true); boot(o.fB, o.toeB, true); boot(o.fF, o.toeF, false);
    soft(c, [[neck[0] - 2.2, neck[1] + 0.4], [hip[0] - 3.2, hip[1] - 0.4], [hip[0] - 3.9 - o.x, hip[1] + 2.5], [hip[0], hip[1] + 2], [hip[0] + 3.9 - o.x, hip[1] + 2.4], [hip[0] + 3.2, hip[1] - 0.6], [neck[0] + 2.4, neck[1] + 0.4]], lin(c, -4, 0, 4, 0, ['#2b2777', '#5650c4', '#322d8a']));
    line(c, [[hip[0] - 3.4 - o.x, hip[1] + 2], [hip[0], hip[1] + 1.7], [hip[0] + 3.4 - o.x, hip[1] + 2]], 0.7, '#d9a441'); line(c, [[hip[0] - 2.9, hip[1] - 0.9], [hip[0] + 2.9, hip[1] - 0.9]], 1, '#7a4a24'); star(c, hip[0] - 1.9, hip[1] + 0.6, 0.6, '#ffe08a');
    c.save(); c.translate(neck[0] + 0.4 + o.head[0], neck[1] - 2 + o.head[1]); c.rotate(o.head[2]);
    soft(c, [[-3.1, -0.6], [-2.6, 1.8], [0, 2.8], [2.6, 1.8], [3.2, -0.5], [2.2, -2.9], [-2, -3]], lin(c, -3, -2, 3, 2, ['#c08a6a', '#f6c8a0', '#e0a478'])); soft(c, [[-2, -0.6], [-3.6, -1.7], [-3.1, 0.8]], '#e0a478');
    if (o.on < 0.95) { blob(c, 0.4, -2.3, 1.4, 0.5, 'rgba(255,255,255,.5)'); soft(c, [[-2.4, -1.8], [-4.6, -2.2], [-4, 0.4], [-2.6, 0.9]], '#f4f0ea'); }          // bald as an egg under there
    soft(c, [[-2.7, 0.3], [-1.9, 4], [-0.2 - o.x, 7.6], [1.6 - o.x * 0.6, 6.4], [3.2, 3.2], [3.3, 0.9], [0.6, 1]], lin(c, -2, 0, 3, 7, ['#ffffff', '#f1ece4', '#bdb8c8'])); line(c, [[-0.9, 2.2], [0 - o.x * 0.5, 5.6]], 0.35, '#b8b2c2'); line(c, [[1.2, 2.4], [1.1 - o.x * 0.5, 5.2]], 0.35, '#b8b2c2'); soft(c, [[0.6, 1.1], [1.9, 0.5], [3.9, 1.7], [2, 2]], '#ffffff');
    if (o.shut > 0.5) line(c, [[0.8, -0.5], [1.9, -0.4]], 0.45, '#3a2212'); else { blob(c, 1.4, -0.5, 0.85, 0.95, '#ffffff'); blob(c, 1.65, -0.45, 0.42, 0.5, '#1c1638'); } line(c, [[0.4, -1.8], [2.4, -1.6]], 0.8, '#ffffff'); blob(c, 2.9, 0.5, 1.35, 1.15, rad(c, 2.6, 0.1, 1.5, [[0, '#ffc8a4'], [1, '#d87a5c']]));
    if (o.on > 0.5) hat(c, 0, -2.1, -0.1, o.tip); c.restore();
    if (o.on <= 0.5) hat(c, o.hF[0] + 1, o.hF[1] + 0.6, 0.5, 0);
    if (o.st >= 0.5) staff(c, o.hF[0], o.hF[1], o.dF); arm(o.hF, false); c.restore();
  }

  const P = {
    6: { bob: -1, fF: [2.8, -3], fB: [-2.6, -1.2], toeB: 0.6, toeF: -0.3, hF: [4.6, -9], hB: [-4.2, -8.4], tip: -1, x: 0.6, dF: -1 },
    7: { bob: -0.4, fF: [2.8, -0.8], fB: [-2.8, -0.2], toeF: 0.3, toeB: 0.4, hF: [4.8, -10.4], hB: [-4.6, -10], tip: 1.6, x: -0.4, dF: -1.7 },
    8: { crouch: 2.2, fF: [3.4, 0], fB: [-3.2, 0], hF: [4.8, -4], hB: [-3.6, -3], head: [0.4, 1.3, 0.1], dF: -0.3 },
    9: { dx: 0.8, lean: 0.24, fF: [3.2, 0], fB: [-3.2, 0], toeB: 0.3, hF: [5.6, -7.6], hB: [-2.4, -6], dF: 0.25, tip: 1.2, x: 0.6 },
    10: { dx: 1, lean: 0.3, fF: [3.6, 0], fB: [-3.2, 0], toeB: 0.3, hF: [5.6, -5], hB: [-2, -6], dF: 0.8, tip: 1.6, x: 0.8 },
    11: { lean: -0.05, fF: [3.2, 0], fB: [-3.2, 0], hF: [4, -11], hB: [-3, -7], dF: -1.9, tip: -0.6 },
    12: { lean: 0.12, fF: [3, 0], fB: [-2.8, 0], hF: [5.4, -7.6], hB: [-4.2, -8.6], dF: -0.35, tip: 1.3, x: 0.7 },
    13: { dx: -0.6, lean: -0.3, fF: [3.6, -2], fB: [-1.4, -0.4], toeF: -0.6, hF: [4.6, -10.6], hB: [-4.4, -10], head: [-0.4, 0, -0.25], tip: 1.8, shut: 1 },
    14: { rot: 0.5, bob: -1, crouch: 1.3, fF: [2.6, -4], fB: [0, -3.4], hF: [3.4, -6], hB: [2.2, -6.2], head: [0.6, 0.8, 0.2], tip: 1 },
    15: { bob: -0.5, hF: [4.8, -12], hB: [-3.2, -6], dF: -1.5, head: [0, 0, -0.16] },
  };
  // little legs, big steps
  const run = t => { const foot = q => { q = (q % 1 + 1) % 1; if (q < 0.5) return { p: [3.6 - q * 14.4, 0], r: q > 0.36 ? (q - 0.36) * 4 : 0 }; const s = (q - 0.5) * 2; return { p: [-3.6 + s * 7.2, -sin(s * Math.PI) * 3.6], r: (1 - s) * 0.8 - s * 0.35 }; }, a = foot(t), b = foot(t + 0.5), w = cos(t * TAU); return { fF: a.p, fB: b.p, toeF: a.r, toeB: b.r, bob: -0.4 - Math.abs(sin(t * TAU)) * 1.3, lean: 0.18, hF: [4 - w * 0.9, -6.4], hB: [-1 + w * 3.6, -6.2], dF: -0.95 + w * 0.1, tip: 1.2 + sin(t * TAU * 2) * 0.7, x: 0.9 + sin(t * TAU * 2) * 0.4, head: [0.3, sin(t * TAU * 2) * 0.2, sin(t * TAU) * 0.05] }; };
  const idle = t => ({ bob: 0.2 + sin(t * TAU) * 0.3, hF: [4.2, -6 + sin(t * TAU - 0.6) * 0.3], hB: [-3, -5 + sin(t * TAU - 0.6) * 0.3], tip: sin(t * TAU - 1) * 0.3, head: [0, sin(t * TAU - 0.5) * 0.15, 0] });
  // hat off, mop the brow. Whew. This is hard
  const REST = { bob: 0.2, lean: 0, rot: 0, dx: 0, crouch: 0, fF: [1.9, 0], fB: [-1.9, 0], toeF: 0, toeB: 0, hF: [4.2, -6], hB: [-3, -5], dF: -1.35, head: [0, 0, 0], on: 1, st: 1, shut: 0, tip: 0, x: 0 }, OFF = { ...REST, on: 0, st: 0, hF: [4.4, -4.6], crouch: 0.5, head: [0.2, 0.3, 0.1] };
  const phew = CharArt.timeline(REST, [
    [{ ...REST, st: 0 }, 3, 2], [{ ...REST, st: 0, hF: [3.4, -12.4] }, 4, 2], [OFF, 5, 4], [{ ...OFF, hB: [-0.8, -12.8], shut: 1 }, 4, 2], [{ ...OFF, hB: [3.4, -12.6], shut: 1, head: [-0.2, 0.3, -0.12] }, 4, 1], [{ ...OFF, hB: [-0.8, -12.8], shut: 1 }, 4, 1], [{ ...OFF, hB: [3.4, -12.6], shut: 1, head: [-0.2, 0.3, -0.12] }, 4, 2],
    [{ ...OFF, hB: [4.6, -7], crouch: 1.3, bob: 0.6, head: [0.5, 0.8, 0.25], shut: 1 }, 4, 8], [OFF, 4, 3], [{ ...REST, st: 0, hF: [3.4, -12.4] }, 5, 2], [REST, 5, 2],
  ]);
  const COUNT = 36 + phew.frames.length, frame = (c, i) => gnome(c, i >= 36 ? phew.frames[i - 36] : i >= 24 ? run((i - 24) / 12) : i >= 16 ? idle((i - 16) / 8) : P[i] || {});

  // what comes out of the staff: 0 white, 1 fire, 2 ice, 3 pie, 4 water, 5-6 butterfly
  function wild(c, i) {
    if (i === 0) { star(c, 0, 0, 4.6, '#d8c8ff'); star(c, 0, 0, 3, '#ffffff'); }
    if (i === 1) { soft(c, [[4, 0], [1.4, 2.6], [-2.4, 1.9], [-6, 0.6], [-3, -0.4], [-5, -2], [0.6, -2.7]], lin(c, -6, 0, 4, 0, ['#c2301a', '#ff8a2a', '#ffe07a'])); blob(c, 1.3, 0, 1.6, 1.3, '#fff6cc'); }
    if (i === 2) { poly(c, [[5.6, 0], [1, -2.1], [-4.6, -0.8], [-4.6, 0.8], [1, 2.1]], lin(c, 0, -2, 0, 2, ['#f4feff', '#8ad8ff', '#3a8ad8'])); line(c, [[-3.6, 0], [4, 0]], 0.5, '#ffffff'); }
    if (i === 3) { soft(c, [[-5, -0.3], [-3.8, 2.8], [3.8, 2.8], [5, -0.3]], lin(c, 0, 0, 0, 3, ['#e0a050', '#9a5a26'])); for (let k = -3; k <= 3; k++) blob(c, k * 1.4, -0.4, 1, 0.8, '#f0c078'); soft(c, [[-4, -0.7], [-2.6, -2.9], [0.2, -4.4], [2.8, -2.8], [4, -0.7]], '#fffaf0'); blob(c, 0.2, -4.4, 1.1, 1.1, '#e03a3a'); }
    if (i === 4) { [[2.6, 0, 1.8], [-0.6, -1, 1.3], [-1, 1.3, 1], [-3.4, 0, 0.9]].forEach(([x, y, r]) => { blob(c, x, y, r, r * 0.85, '#5ab8f4'); blob(c, x + 0.3, y - 0.3, r * 0.4, r * 0.35, '#ffffff'); }); }
    if (i === 7) { soft(c, [[-5.4, -0.6], [-3, 0.4], [0.4, -0.4], [3.6, 0.6], [2.6, 4], [-2.4, 4.2], [-4.6, 2.2]], lin(c, 0, -1, 0, 4, ['#ffe85a', '#f0b41e'])); blob(c, 1.8, -2.4, 2.9, 2.7, '#ffe04a'); soft(c, [[4, -3], [6.6, -2], [4, -1.1]], '#ff8a2a'); blob(c, 2.8, -3.1, 0.6, 0.7, '#2a1610'); line(c, [[-2.4, 1.6], [0, 2.4], [1, 1.2]], 0.5, '#c88a14'); return; }
    if (i > 4) { const k = i === 5 ? 1 : 0.35; [-1, 1].forEach(d => { soft(c, [[0, -0.6], [d * 4.4 * k, -4.2], [d * 4.8 * k, -0.9], [0, 0.3]], '#ff9ad0'); soft(c, [[0, 0], [d * 3.4 * k, 0.5], [d * 2.8 * k, 3.4], [0, 1.2]], '#ffd24a'); }); line(c, [[0, -1.8], [0, 2]], 0.8, '#3a2240'); }
  }
  // a fairground in pieces: bear, prize ring, candy floss, corn dog, carousel horse, popcorn, balloon
  // the fair, as a cartoon scuffle: one flat, lumpy, many-coloured cloud with an ink edge. Four drawings, flicked through
  const INK = '#1c1430', CANDY = ['#d8506c', '#dca43c', '#4caa74', '#4a8fd0', '#9a62c8', '#d87a40'];
  function brawl(c, f) {
    const rnd = n => { const v = sin(n * 127.1 + f * 311.7) * 43758.5; return v - Math.floor(v); }, puffs = [];
    for (let i = 0; i < 12; i++) { const a = (i + rnd(i) * 0.7) / 12 * TAU, R = 28 + rnd(i + 20) * 9; puffs.push([cos(a) * R * 1.06, sin(a) * R * 0.9, 11 + rnd(i + 40) * 7.5, CANDY[(i * 5 + f) % 6], a]); }
    for (let i = 0; i < 9; i++) { const a = rnd(i + 60) * TAU, R = 5 + rnd(i + 80) * 19; puffs.push([cos(a) * R, sin(a) * R * 0.88, 10 + rnd(i + 90) * 6, CANDY[(i + f * 2) % 6], a]); }
    const dot = (x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = col; c.fill(); };
    puffs.forEach(([x, y, r]) => dot(x, y, r + 1.4, INK)); dot(0, 0, 27, CANDY[f]);
    // each puff sits over the last, inked along its outer side only, like a brush drawing
    puffs.forEach(([x, y, r, col, a], i) => { dot(x, y, r, col); if (i < 12) return; c.beginPath(); c.arc(x, y, r, a - 1.15, a + 1.15); c.lineWidth = 1.2; c.lineCap = 'round'; c.strokeStyle = INK; c.stroke(); });
    // speed lines and a dizzy curl, somewhere different in every drawing
    for (let i = 0; i < 4; i++) { const a = rnd(i + 120) * TAU, R = 29 + rnd(i + 130) * 6; c.beginPath(); c.arc(0, 0, R, a, a + 0.5); c.lineWidth = 1.1; c.strokeStyle = INK; c.stroke(); }
    const ox = (rnd(150) - 0.5) * 24, oy = (rnd(151) - 0.5) * 20, p = []; for (let k = 0; k < 20; k++) { const a = k * 0.45 + f; p.push([ox + cos(a) * k * 0.3, oy + sin(a) * k * 0.3]); } line(c, p, 1.2, INK);
  }
  // what flies off a scuffle: a star, a bolt, a bang, a curl
  function oof(c, i) {
    const col = CANDY[[1, 5, 0, 3][i]];
    if (i === 0) { star(c, 0, 0, 7.6, INK); star(c, 0, 0, 5.6, col); }
    else if (i === 1) { const z = [[-2, -7], [3.5, -7], [1, -1.6], [4.4, -1.6], [-2.6, 7.4], [-0.6, 0.8], [-4, 0.8]]; line(c, [...z, z[0]], 2.2, INK); poly(c, z, col); }
    else if (i === 2) { line(c, [[0.6, -6], [0, 1.2]], 4.6, INK); blob(c, -0.2, 5.6, 2.5, 2.5, INK); line(c, [[0.6, -6], [0, 1.2]], 2.6, col); blob(c, -0.2, 5.6, 1.5, 1.5, col); }
    else { const p = []; for (let k = 0; k < 20; k++) p.push([cos(k * 0.5) * k * 0.33, sin(k * 0.5) * k * 0.33]); line(c, p, 3, INK); line(c, p, 1.5, col); }
  }
  function carny(c, i) {
    if (i === 0) { [-3.6, 3.6].forEach(x => { blob(c, x, -3.9, 2, 2, '#a8683a'); blob(c, x, -3.9, 1, 1, '#f0c8a0'); }); blob(c, 0, 0, 5.6, 5.1, '#b87844'); blob(c, 0, 1.8, 2.6, 2, '#f4d8b4'); blob(c, 0, 0.9, 1, 0.7, '#2a1610'); [-2, 2].forEach(x => blob(c, x, -1, 0.7, 0.8, '#2a1610')); soft(c, [[0, 5.2], [-3.4, 3.8], [-3.2, 6.8]], '#ff4a5a'); soft(c, [[0, 5.2], [3.4, 3.8], [3.2, 6.8]], '#ff4a5a'); }
    if (i === 1) { c.beginPath(); c.ellipse(0, 0, 5.6, 4.8, 0, 0, TAU); c.lineWidth = 2.4; c.strokeStyle = '#ff5a4a'; c.stroke(); for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(0, 0, 5.6, 4.8, 0, k * TAU / 6, k * TAU / 6 + 0.5); c.strokeStyle = '#ffffff'; c.stroke(); } }
    if (i === 2) { poly(c, [[-1, 1.5], [1, 1.5], [0.2, 8.4], [-0.2, 8.4]], '#fff4dc'); [[-2.6, 0, 3], [2.6, 0, 3], [0, -2.8, 3.6], [-1, -5, 2.4], [0, 1, 3]].forEach(([x, y, r]) => blob(c, x, y, r, r, '#ff9ad4')); blob(c, -1, -3.6, 2, 1.6, '#ffd0ec'); }
    if (i === 3) { line(c, [[0, 3], [0, 8.4]], 0.9, '#f0dcb0'); rr(c, -2.4, -7, 4.8, 11, 2.4, lin(c, -2, 0, 2, 0, ['#f0b050', '#c87828'])); line(c, [[-1, -5], [1, -3.4], [-1, -1.8], [1, -0.2], [-1, 1.4]], 0.9, '#ffe04a'); }
    if (i === 4) { line(c, [[0.4, -8.6], [0.4, 8.6]], 1, '#ffd24a'); soft(c, [[-5, -0.6], [-2, -1.8], [2.4, -1.6], [3.4, -5.4], [6.6, -4.2], [5, -2], [4.4, 1.8], [-4, 2]], '#ffffff'); [[-3.6, 1, -5, 5], [-2, 1, -1.6, 5.2], [3, 1, 5, 4.2], [2, 1, 2.6, 5.2]].forEach(([a, b, x, y]) => line(c, [[a, b], [x, y]], 1.2, '#f0ecf4')); soft(c, [[2.2, -1.6], [2.6, -6], [4.4, -6.2], [3.6, -3]], '#ff6ab0'); soft(c, [[-4.6, -0.6], [-7.4, 1], [-6, 3.2], [-4.4, 1]], '#ff6ab0'); rr(c, -1.6, -2.4, 3.2, 2.6, 0.8, '#5a8aff'); blob(c, 5, -4, 0.45, 0.5, '#20142a'); }
    if (i === 5) { poly(c, [[-3.6, -1], [3.6, -1], [2.7, 7], [-2.7, 7]], '#ffffff'); [-2.4, 0, 2.4].forEach(x => poly(c, [[x - 0.65, -1], [x + 0.65, -1], [x * 0.78 + 0.5, 7], [x * 0.78 - 0.5, 7]], '#f0402e')); [[-3, -2], [-1, -2.6], [1.2, -2.3], [3, -1.9], [-2, -4.2], [0.3, -4.9], [2.2, -4], [4.6, -6]].forEach(([x, y]) => { blob(c, x, y, 1.6, 1.4, '#fff0b0'); blob(c, x + 0.4, y - 0.4, 0.7, 0.6, '#ffffff'); }); }
    if (i === 6) { line(c, [[0, 3.6], [0.8, 5.6], [-0.4, 8.4]], 0.4, '#ffffff'); blob(c, 0, -1.6, 4.5, 5.3, rad(c, -1.4, -3.4, 7, [[0, '#c8f4ff'], [0.5, '#3ac8e8'], [1, '#187a9a']])); poly(c, [[-0.9, 4.3], [0.9, 4.3], [0, 3.3]], '#187a9a'); }
  }
  return { COUNT, phew,
    build(s) {
      Paint.sheet(s, 'wiz', 36, 32, COUNT, frame, { ox: 18, oy: 29, rim: 0.55, outline: 0.42, shade: 0.3 });
      Paint.sheet(s, 'wild', 16, 14, 8, wild, { ox: 8, oy: 7, outline: 0.3, hd: 6 }); Paint.sheet(s, 'brawl', 112, 106, 4, brawl, { ox: 56, oy: 53, hd: 4 }); Paint.sheet(s, 'oof', 18, 18, 4, oof, { ox: 9, oy: 9, hd: 6 }); Paint.sheet(s, 'carny', 20, 22, 7, carny, { ox: 10, oy: 11, outline: 0.45, hd: 6 });
      Paint.image(s, 'streamer', 60, 9, c => { const p = []; for (let x = 0; x <= 60; x += 1) p.push([x, sin(x * 0.42) * 2.8 * Math.min(1, x / 12)]); line(c, p, 1.5, '#ffffff'); }, { ox: 0, oy: 4.5, hd: 5 }); Paint.image(s, 'blush', 7, 4, c => { [-1.9, 1.9].forEach(x => blob(c, x, 0, 1.4, 0.95, 'rgba(255,70,90,.8)')); }, { ox: 3.5, oy: 2, hd: 8 });
      Paint.image(s, 'iceblock', 24, 26, c => { rr(c, -10, -24, 20, 24, 3, lin(c, -10, -24, 10, 0, ['rgba(220,248,255,.75)', 'rgba(110,190,250,.45)', 'rgba(190,236,255,.7)'])); line(c, [[-7, -20], [-7, -11]], 1.2, 'rgba(255,255,255,.9)'); line(c, [[-4, -21], [-4, -18]], 1, 'rgba(255,255,255,.8)'); line(c, [[3, -5], [6, -9], [5, -13]], 0.5, 'rgba(255,255,255,.7)'); }, { ox: 12, oy: 25, hd: 5 });
      Paint.image(s, 'splat', 18, 16, c => { [[0, 0, 5], [-4, -2, 2.6], [4, -1.6, 2.8], [2.4, 3.4, 2.4], [-3, 3.4, 2.6], [0, -4, 2.6], [-6.6, 1.6, 1.2], [6.8, 3, 1]].forEach(([x, y, r]) => blob(c, x, y, r, r * 0.9, '#fffaf0')); blob(c, 1.4, -1, 1.2, 1.1, '#e03a3a'); soft(c, [[-3, 1], [-1, 2.4], [0.4, 1]], '#d89a4a'); }, { ox: 9, oy: 8, outline: 0.3, hd: 6 });
    },
    buildHero(s) { Paint.sheet(s, 'wizHero', 36, 32, COUNT, frame, { ox: 18, oy: 29, hd: 7, rim: 0.4, outline: 0.3, shade: 0.3 }); },
    buildBig(s) { Paint.sheet(s, 'wizBig', 36, 32, 8, (c, i) => gnome(c, idle(i / 8)), { ox: 18, oy: 29, hd: 11, rim: 0.3, outline: 0.15, shade: 0.4, rimColor: '#c08a50', rimAlpha: 0.4 }); },
  };
})();
