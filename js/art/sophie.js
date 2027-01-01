// Sophie: an elf who plays rugby. Blonde ponytail, track suit, hockey pads carved out of wood, and a cricket bat with teeth.
// Same conventions as characters.js: world units, facing right, feet at (0, 0).
const SophieArt = (() => {
  const { blob, rr, poly, soft, line, lin, rad, joint } = Paint, TAU = Math.PI * 2, { sin, cos } = Math;
  const SKIN = ['#ffdcb8', '#e0a47c', '#a8694c'], WOOD = ['#d9a866', '#9c6a38', '#5c3a1e'];

  const TALL = 1.12;          // the tallest of the heroes, a shade under a hobgoblin in his helmet

  // grip at (0,0), blade along +x
  function bat(c, [x, y], r) {
    c.save(); c.translate(x, y); c.rotate(r);
    line(c, [[-2, 0], [3, 0]], 1.3, '#3a2620'); [-1, 0.4, 1.8].forEach(q => line(c, [[q, -0.6], [q + 0.5, 0.6]], 0.4, '#c9503c'));
    for (let i = 0; i < 5; i++) { const q = 5 + i * 1.75; poly(c, [[q - 0.7, -1.3], [q + 0.7, -1.3], [q + 0.1, -2.9]], '#fff4dc'); poly(c, [[q - 0.7, 1.3], [q + 0.7, 1.3], [q + 0.1, 2.9]], '#e6d3ae'); }
    c.beginPath(); c.moveTo(3, -0.7); c.lineTo(4.4, -1.6); c.lineTo(13, -1.7); c.quadraticCurveTo(14.4, 0, 13, 1.7); c.lineTo(4.4, 1.6); c.lineTo(3, 0.7); c.closePath(); c.fillStyle = lin(c, 0, -1.7, 0, 1.7, ['#f0cf96', '#c9975a', '#7d5430']); c.fill();
    line(c, [[5, -0.4], [12.6, -0.5]], 0.3, '#8a5e34'); line(c, [[5.6, 0.6], [12, 0.6]], 0.3, '#8a5e34'); c.restore();
  }

  function sophie(c, p = {}) {
    const o = Object.assign({ bob: 0, lean: 0, rot: 0, dx: 0, dy: 0, crouch: 0, fF: [2, 0], fB: [-2, 0], toeF: 0, toeB: 0, hF: [3.2, -7.2], hB: [-3, -7.2], head: [0, 0, 0], eyes: 'open', pony: 0, bat: null }, p);
    c.save(); c.scale(TALL, TALL); c.translate(o.dx, o.dy); if (o.rot) { c.translate(0, -8); c.rotate(o.rot); c.translate(0, 8); }
    const hip = [-o.lean * 2, -8 + o.bob + o.crouch * 1.3], neck = [o.lean * 9, -15 + o.bob + o.crouch * 2], sh = [neck[0], neck[1] + 1.6];
    const pad = (a, b, w) => { const r = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.hypot(b[0] - a[0], b[1] - a[1]); c.save(); c.translate(a[0], a[1]); c.rotate(r); rr(c, 0, -w / 2, L, w, w * 0.35, lin(c, 0, -w / 2, 0, w / 2, ['#5c3a1e', '#a8743e', '#e0b070'])); line(c, [[L * 0.35, -w / 2], [L * 0.35, w / 2]], 0.35, '#4a2e18'); line(c, [[L * 0.72, -w / 2], [L * 0.72, w / 2]], 0.35, '#4a2e18'); c.restore(); };
    const leg = ([x, y], toe, back) => {
      const h = [hip[0] + (back ? -0.9 : 0.9), hip[1]], a = [x, y - 1.4], k = joint(h, a, 3.6, 3.5, -1), suit = back ? '#143c46' : '#226676';
      line(c, [h, k], 2.8, suit); line(c, [k, a], 2.2, suit); if (!back) line(c, [[h[0] - 0.4, h[1]], [k[0] - 0.3, k[1]]], 0.5, '#f2ead8');
      pad([k[0] + (a[0] - k[0]) * 0.08 + 0.35, k[1] + (a[1] - k[1]) * 0.08], [k[0] + (a[0] - k[0]) * 0.86 + 0.35, k[1] + (a[1] - k[1]) * 0.86], 2.3); blob(c, k[0] + 0.3, k[1], 1.45, 1.35, back ? '#6a4524' : '#b9813f');
      c.save(); c.translate(x, y); c.rotate(toe); c.beginPath(); c.moveTo(-1.5, -2.2); c.lineTo(1, -2.2); c.quadraticCurveTo(3.1, -1.6, 3.2, 0); c.lineTo(-1.6, 0); c.closePath(); c.fillStyle = back ? '#8f8a86' : '#f4efe6'; c.fill(); line(c, [[-1.5, -0.1], [3.1, -0.1]], 0.6, '#c9503c'); c.restore();
    };
    const arm = (h, back) => {
      const s = [sh[0] + (back ? 0.9 : -0.5), sh[1]], e = joint(s, h, 3.9, 3.9, 1), suit = back ? '#123640' : '#2a7888';
      if (!back && o.bat != null) bat(c, h, o.bat);
      line(c, [s, e], 2.3, suit); line(c, [e, h], 1.9, suit); pad([e[0] + (h[0] - e[0]) * 0.1, e[1] + (h[1] - e[1]) * 0.1], [e[0] + (h[0] - e[0]) * 0.78, e[1] + (h[1] - e[1]) * 0.78], 2); blob(c, h[0], h[1], 1.15, 1.1, back ? SKIN[2] : SKIN[1]);
      if (!back) { soft(c, [[s[0] - 2.1, s[1] + 1.1], [s[0] - 1.9, s[1] - 1.5], [s[0] + 0.6, s[1] - 2], [s[0] + 2, s[1] - 0.3], [s[0] + 1.6, s[1] + 1.4]], lin(c, 0, s[1] - 2, 0, s[1] + 1.4, WOOD)); line(c, [[s[0] - 1.6, s[1] - 0.2], [s[0] + 1.6, s[1] - 0.1]], 0.35, '#4a2e18'); }
    };
    if (o.bat == null) bat(c, [neck[0] + 1.4, neck[1] - 1.6], 2.08);                                  // slung across her back
    arm(o.hB, true); leg(o.fB, o.toeB, true); leg(o.fF, o.toeF, false);
    // track jacket: cream stripe, zip, a wooden chest plate on leather straps
    soft(c, [[neck[0] - 2.9, neck[1] + 0.6], [hip[0] - 2.5, hip[1] - 1.6], [hip[0] - 2.6, hip[1] + 1.2], [hip[0], hip[1] + 1.7], [hip[0] + 2.6, hip[1] + 1.2], [hip[0] + 2.4, hip[1] - 1.6], [neck[0] + 3, neck[1] + 0.8]], lin(c, -3, 0, 3, 0, ['#164450', '#2f8496', '#1b5462']));
    line(c, [[hip[0] - 2.4, hip[1] + 0.5], [hip[0], hip[1] + 0.9], [hip[0] + 2.4, hip[1] + 0.5]], 0.9, '#f2ead8');
    soft(c, [[neck[0] - 0.9, neck[1] + 1.7], [neck[0] + 2.6, neck[1] + 1.5], [(neck[0] + hip[0]) / 2 + 2.6, (neck[1] + hip[1]) / 2 + 0.6], [(neck[0] + hip[0]) / 2 + 0.2, (neck[1] + hip[1]) / 2 + 1.2]], lin(c, 0, neck[1] + 1, 0, hip[1] - 2, WOOD)); line(c, [[neck[0] - 2.4, neck[1] + 1.5], [neck[0] + 1, neck[1] + 2.4]], 0.6, '#4a2e22');
    // head: ponytail, pointed ear, freckles
    c.save(); c.translate(neck[0] + 0.5 + o.head[0], neck[1] - 2.9 + o.head[1]); c.rotate(o.head[2]); c.scale(0.88, 0.88);
    c.save(); c.translate(-3, -1.6); c.rotate(o.pony); soft(c, [[0.6, -0.9], [-2.4, -1.2], [-5, 1.2], [-5.6, 5], [-4, 4.2], [-2.6, 2.2], [0.4, 0.9]], lin(c, -5, 0, 0, 2, ['#b98528', '#f2cc60', '#ffe9a0'])); line(c, [[-1, -0.2], [-3.6, 1], [-4.7, 3.8]], 0.4, '#a87420'); blob(c, -0.2, 0, 0.8, 1, '#c9503c'); c.restore();
    line(c, [[-0.4, 2], [-0.5, 4]], 2, SKIN[2]); soft(c, [[-3, -1.6], [-2.6, 1.6], [0, 3.3], [2.4, 2.4], [3.3, 0.3], [2.9, -2.4], [0, -3.4]], lin(c, -3, -3, 3, 3, [SKIN[1], SKIN[0], SKIN[1]]));
    soft(c, [[2.6, -1.7], [1, -2.3], [-0.9, -1], [-1.9, 1.3], [-3.5, 1], [-3.9, -1.6], [-2.4, -4], [0.6, -4.5], [3.1, -3.3]], lin(c, -3, -4, 3, 0, ['#c9942e', '#f7d774', '#ffeeb0'])); line(c, [[-2.9, -2.9], [0, -3.9], [2.4, -3]], 0.45, '#fff6cc');
    soft(c, [[-1.6, 0.9], [-2, -0.6], [-5.2, -3], [-3.2, 0.7]], SKIN[0]); line(c, [[-2, 0.1], [-4, -1.7]], 0.35, SKIN[2]);
    if (o.eyes === 'shut') line(c, [[1, -0.1], [2.3, 0]], 0.45, '#5a3526'); else if (o.eyes === 'x') { line(c, [[1, -0.6], [2.2, 0.4]], 0.45, '#5a3526'); line(c, [[2.2, -0.6], [1, 0.4]], 0.45, '#5a3526'); }
    else { blob(c, 1.7, -0.1, 0.75, 0.85, '#ffffff'); blob(c, 1.95, -0.05, 0.5, 0.65, '#2f7fd0'); blob(c, 2, -0.05, 0.25, 0.35, '#0c1826'); line(c, [[0.9, o.eyes === 'fierce' ? -1.4 : -1.3], [2.7, o.eyes === 'fierce' ? -0.8 : -1.4]], 0.5, '#a87420'); }
    line(c, [[1.2, 1.7], [2, 2], [2.7, 1.4]], 0.4, '#a04838'); blob(c, 0.6, 0.9, 0.7, 0.4, 'rgba(230,110,90,.35)'); c.restore();
    arm(o.hF, false); c.restore();
  }

  const P = {
    6: { bob: -1, lean: 0.1, fF: [3, -4], fB: [-2.8, -1.2], toeB: 0.6, hF: [5, -14], hB: [-4.6, -12], pony: 0.5, head: [0.2, 0, -0.1] },
    7: { bob: -0.4, fF: [3, -1], fB: [-3, -0.2], toeB: 0.4, hF: [6, -15], hB: [-6, -14], pony: -1.1, head: [0, 0, 0.1] },
    8: { crouch: 1.6, fF: [3.6, 0], fB: [-4, 0], hF: [5.2, -6], hB: [4.4, -7.4], bat: -1.42, eyes: 'fierce', head: [0, 0.3, 0.06], pony: 0.1 },
    9: { dx: 1, lean: 0.24, fF: [4.4, 0], fB: [-4.2, 0], toeB: 0.3, hF: [7.6, -10], hB: [5.6, -9.4], bat: 0.12, eyes: 'fierce', pony: 0.9 },
    10: { dx: 1, lean: 0.3, crouch: 0.6, fF: [4.6, 0], fB: [-4.2, 0], toeB: 0.3, hF: [7, -6.4], hB: [5, -7], bat: 0.8, eyes: 'fierce', pony: 1.1 },
    11: { lean: 0.05, fF: [3.6, 0], fB: [-3.8, 0], hF: [5.6, -17], hB: [3.6, -15.4], bat: -0.95, eyes: 'fierce', pony: -0.3 },
    12: { dx: -0.6, lean: -0.2, fF: [7.4, -6.6], fB: [-1, 0], toeF: -0.7, hF: [-3.6, -11], hB: [5.4, -12], eyes: 'fierce', pony: 0.7 },
    13: { dx: -0.6, lean: -0.28, fF: [3.6, -1.6], fB: [-1.4, -0.4], toeF: -0.5, hF: [5.4, -15.6], hB: [-5, -15], eyes: 'x', head: [-0.4, 0, -0.22], pony: -0.5 },
    14: { rot: 0.5, bob: -1, crouch: 1.5, fF: [3, -5], fB: [0, -4.4], hF: [4, -7.4], hB: [2.8, -7.6], eyes: 'fierce', head: [0.6, 1, 0.2], pony: 0.8 },
    15: { bob: -0.5, hF: [5, -20], hB: [-3.6, -8], head: [0, 0, -0.18], lean: 0.04, pony: 0.1 },
    36: { lean: 0.02, fF: [3, 0], fB: [-3, 0], hF: [-1.4, -18.6], hB: [-3.4, -9], bat: -2.3, eyes: 'fierce' },                    // reaching back for the bat
    37: { dx: 0.8, lean: 0.5, crouch: 1.5, fF: [6.6, -0.4], fB: [-6.4, -1.4], toeF: -0.2, toeB: 0.9, hF: [-4, -9], hB: [-6, -8], eyes: 'fierce', pony: 1.5, head: [0.6, 0.4, 0.1] },   // dash
    42: { bob: -2.4, fF: [1.6, -0.4], fB: [-1.4, 0.4], toeF: 0.8, toeB: 0.8, hF: [2.4, -24], hB: [-1.4, -24], pony: -0.3, head: [0, 0, -0.3] },         // hanging
    43: { lean: -0.2, fF: [5.2, -5], fB: [4.6, -2], toeF: -1.1, toeB: -1, hF: [1, -18], hB: [-5, -14], pony: -0.8 },                        // pushing off a wall
  };
  function run(t, withBat) {
    const foot = q => { q = (q % 1 + 1) % 1; if (q < 0.5) return { p: [5 - q * 20, 0], r: q > 0.38 ? (q - 0.38) * 4 : 0 }; const s = (q - 0.5) * 2; return { p: [-5 + s * 10, -sin(s * Math.PI) * 4.6], r: (1 - s) * 0.9 }; };
    const a = foot(t), b = foot(t + 0.5), w = cos(t * TAU);
    return { fF: a.p, fB: b.p, toeF: a.r, toeB: b.r, bob: -0.6 - Math.abs(sin(t * TAU)) * 1.2, lean: 0.24, hF: withBat ? [4.6, -7.4 + w * 0.8] : [1.2 - w * 5, -9.6 - Math.max(0, -w) * 2], hB: [1.2 + w * 5, -9.6 - Math.max(0, w) * 2], bat: withBat ? -0.75 + w * 0.12 : null, pony: 0.95 + sin(t * TAU * 2) * 0.35, head: [0.3, sin(t * TAU * 2) * 0.25, 0.03] };
  }
  const idle = (t, withBat) => ({ bob: 0.2 + sin(t * TAU) * 0.3, hF: withBat ? [4.6, -7.4] : [3.6, -7 + sin(t * TAU - 0.6) * 0.35], hB: [-3.2, -7 + sin(t * TAU - 0.6) * 0.3], bat: withBat ? -0.9 : null, pony: sin(t * TAU - 0.9) * 0.1, head: [0, sin(t * TAU - 0.5) * 0.15, 0] });
  const climb = t => { const w = sin(t * TAU); return { dx: 1.4, lean: 0.12, bob: -1, fF: [3.4, -3 - w * 2.4], fB: [2.6, -3 + w * 2.4], toeF: -0.9, toeB: -0.9, hF: [5, -17 + w * 3.4], hB: [5, -17 - w * 3.4], pony: -0.25 + w * 0.1, head: [0, 0, -0.35] }; };

  // hands and feet stay on the floor while the rest of her goes up and down
  const pushup = k => {
    const rot = 1.08 + 0.3 * k, toFloor = 8 - 8 * cos(rot), local = (x, y) => { const X = x, Y = y + 8 - toFloor, r = -rot; return [X * cos(r) - Y * sin(r), X * sin(r) + Y * cos(r) - 8]; };
    return { rot, dy: toFloor, dx: 0, fF: [0.5, 0], fB: [-0.5, 0], toeF: -0.7, toeB: -0.7, hF: local(6.6, -0.8), hB: local(5.4, -0.8), head: [0, 0, -0.5], pony: -0.7 - k * 0.2 };
  };
  const REST = { bob: 0.2, lean: 0, rot: 0, dx: 0, dy: 0, crouch: 0, fF: [2, 0], fB: [-2, 0], toeF: 0, toeB: 0, hF: [3.6, -7], hB: [-3.2, -7], head: [0, 0, 0], pony: 0 };
  const WARMUP = [
    [{ bob: -0.6, hF: [1.8, -23], hB: [-1, -23], head: [0, 0, -0.25] }, 5, 4],                                                   // reach up
    [{ bob: -0.3, rot: 0.3, hF: [1.8, -22.5], hB: [-1, -22.5], head: [0, 0, -0.1], pony: -0.3 }, 4, 3], [{ bob: -0.3, rot: -0.3, hF: [1.8, -22.5], hB: [-1, -22.5], pony: 0.3 }, 5, 3],        // side to side
    [{ crouch: 2.4, lean: 0.08, fF: [6.4, 0], fB: [-6.2, -0.6], toeB: 0.8, hF: [5, -6.6], hB: [3.4, -6.4] }, 5, 5],                // lunge
    [pushup(0), 6, 1], [pushup(1), 3, 1], [pushup(0), 3, 1], [pushup(1), 3, 1], [pushup(0), 3, 1], [pushup(1), 3, 1], [pushup(0), 3, 2],
    [{ ...REST, crouch: 2.2 }, 4, 1], [{ ...REST, hF: [2.6, -9.4], hB: [-2.6, -9.4], pony: -0.2 }, 4, 3], [REST, 4, 2],
  ];
  const warm = CharArt.timeline(REST, WARMUP);

  // 0-15 share Wick's pose numbers; 16-23 idle, 24-35 run, 36 draw, 37 dash, 38-41 climb, 42 hang, 43 push off,
  // 44-51 idle with the bat, 52-63 run with the bat, 64-69 up the wall, 70+ warm-up
  const COUNT = 70 + warm.frames.length;
  function frame(c, i) {
    sophie(c, i >= 70 ? warm.frames[i - 70] : i >= 64 ? { ...run((i - 64) / 6), rot: -1.02, dx: 1.2 } : i >= 52 ? run((i - 52) / 12, true) : i >= 44 ? idle((i - 44) / 8, true) : i >= 38 && i < 42 ? climb((i - 38) / 4) : P[i] || (i >= 24 && i < 36 ? run((i - 24) / 12) : idle((i - 16) / 8)));
  }
  function ball(c, hot) {
    c.rotate(-0.35); blob(c, 0, 0, 5, 3.3, rad(c, -1.4, -1.4, 6, hot ? [[0, '#fff2b0'], [0.5, '#ff9a3a'], [1, '#c2401a']] : [[0, '#ffe2b8'], [0.5, '#c97a3e'], [1, '#6e3616']]));
    line(c, [[-4.6, 0], [0, -0.5], [4.6, 0]], 0.4, '#5a2c14'); line(c, [[-1.5, -3.1], [-1.9, 0], [-1.5, 3.1]], 1.2, '#f4ead4'); line(c, [[1.5, -3.1], [1.9, 0], [1.5, 3.1]], 1.2, '#f4ead4'); line(c, [[-3.4, -1.3], [-1, -2.2]], 0.5, 'rgba(255,255,255,.6)');          // rugby, not gridiron: fat, banded, no laces
  }

  function ballFace(c, i) {
    blob(c, 0, 0, 5, 3.6, rad(c, -1.4, -1.6, 6, i === 2 ? [[0, '#fff2b0'], [0.5, '#ff9a3a'], [1, '#c2401a']] : [[0, '#ffe2b8'], [0.5, '#c97a3e'], [1, '#6e3616']])); [-3.9, 3.9].forEach(x => line(c, [[x, -1.9], [x * 1.1, 0], [x, 1.9]], 0.8, '#f4ead4'));
    const ink = '#2a1208', arc = (x, y, r, a, b) => { c.beginPath(); c.arc(x, y, r, a, b); c.lineWidth = 0.55; c.lineCap = 'round'; c.strokeStyle = ink; c.stroke(); };
    if (i === 2) { [-1.5, 1.5].forEach(x => arc(x, -0.5, 0.9, Math.PI, TAU)); c.beginPath(); c.arc(0, 0.5, 1.7, 0, Math.PI); c.closePath(); c.fillStyle = '#7a1420'; c.fill(); blob(c, 0, 1.6, 0.9, 0.5, '#ff8a8a'); return; }
    if (i === 4) { [-1.5, 1.5].forEach(x => line(c, [[x - 0.9, -0.6], [x + 0.9, -0.6]], 0.55, ink)); line(c, [[-0.5, 1.5], [0.5, 1.5]], 0.5, ink); return; }
    // 3 wide-eyed, 5 eyes down, 6 a sideways glance, 7 looking up to see if she's cross
    const [lx, ly] = { 5: [0.2, 0.5], 6: [0.65, 0], 7: [0.5, -0.4] }[i] || [0, 0]; [-1.5, 1.5].forEach(x => { blob(c, x, -0.7, 1.15, i === 3 || i === 6 ? 1.4 : 1.05, '#ffffff'); blob(c, x + lx, -0.7 + ly, 0.5, 0.55, ink); });
    if (i === 6) { line(c, [[-0.7, 1.9], [0.7, 1.7]], 0.5, ink); return; }
    if (i === 3) blob(c, 0, 1.8, 0.5, 0.6, ink); else { arc(0, 2.5, 1, Math.PI * 1.15, Math.PI * 1.85); line(c, [[-2.6, -2.3], [-1, -2.7]], 0.45, ink); line(c, [[2.6, -2.3], [1, -2.7]], 0.45, ink); }
  }

  // ---- darkvision: a second copy of a sprite sheet that is only its outline ----
  function edge(s, key) {
    const src = s.textures.exists(key) && s.textures.get(key), to = key + '-edge'; if (!src || s.textures.exists(to)) return;
    const im = src.getSourceImage(), cv = Paint.canvas(im.width, im.height), c = cv.getContext('2d'), names = src.getFrameNames(), f0 = src.get(names[0]), px = (f0.u1 - f0.u0) * im.width / f0.width, r = 0.55 * px;
    for (let k = 0; k < 8; k++) c.drawImage(im, cos(k * TAU / 8) * r, sin(k * TAU / 8) * r);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = '#6f97d8'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'destination-out'; c.drawImage(im, 0, 0);
    const t = s.textures.addCanvas(to, cv);
    for (const n of names) { const f = src.get(n); Paint.shrink(t.add(n, 0, f.cutX, f.cutY, (f.u1 - f.u0) * im.width, (f.v1 - f.v0) * im.height), f.width, f.height); }
  }
  const SEEN = ['goblin', 'hobgoblin', 'kobold', 'skeleton', 'bat', 'mephit', 'blight', 'mimic', 'torch', 'candle', 'sign', 'wreath', 'tree', 'sprig', 'cane', 'cookie', 'caneMint', 'cookiePink', 'secret', 'musicbox'];

  return { frame, COUNT, warm,
    // sharper, for the big stage at the end
    buildBig(s) { Paint.sheet(s, 'sophieBig', 54, 40, 8, (c, i) => sophie(c, idle(i / 8)), { ox: 27, oy: 35, hd: 10, rim: 0.3, outline: 0.15, shade: 0.4, rimColor: '#c08a50', rimAlpha: 0.4 }); },
    buildHero(s) { Paint.sheet(s, 'sophieHero', 54, 40, COUNT, frame, { ox: 27, oy: 35, rim: 0.5, outline: 0.42, shade: 0.28, hd: 6 }); },
    build(s) {
      Paint.sheet(s, 'sophie', 54, 40, COUNT, frame, { ox: 27, oy: 35, rim: 0.5, outline: 0.42, shade: 0.28 });
      Paint.sheet(s, 'ball', 14, 12, 8, (c, i) => i > 1 ? ballFace(c, i) : ball(c, i), { ox: 7, oy: 6, outline: 0.35, hd: 8 });
      // where the ball hit: a flat smack and flying ticks, then just the ticks, facing +x
      Paint.sheet(s, 'impact', 22, 26, 2, (c, i) => { if (!i) soft(c, [[-1.2, -8], [0.6, -4], [1.1, 0], [0.6, 4], [-1.2, 8], [-0.4, 0]], '#ffffff'); [-1.15, -0.62, 0.62, 1.15].forEach(a => { const r0 = i ? 7.5 : 5, r1 = i ? 10.5 : 9.5; line(c, [[cos(a) * r0 * 0.7, sin(a) * r0 * 1.15], [cos(a) * r1 * 0.7, sin(a) * r1 * 1.15]], i ? 0.6 : 1.1, '#ffffff'); }); }, { ox: 9, oy: 13, hd: 6 });
      SEEN.forEach(k => edge(s, k));
    } };
})();
