// All sound is synthesized live with the Web Audio API — no audio files, no licensing worries.
// Music: arrangements of public-domain carols ("Carol of the Bells", Leontovych 1916; "Jingle Bells", Pierpont 1857), and six older ones hidden in music boxes.
window.Sound = (() => {
  let ctx = null, master, musicBus, sfxBus, noiseBuf;
  let musicOn = true, current = null, seq = null;
  const enabled = () => !!ctx;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8;
    // gentle compressor so stacked hits don't clip
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.42; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.75; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // ---------- primitives ----------
  function dest(pan, bus) {
    bus = bus || sfxBus;
    if (!pan || !ctx.createStereoPanner) return bus;
    const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(bus); return p;
  }
  function tone({ type = 'square', f = 440, f2 = null, at = null, t = 0, a = 0.004, d = 0.15, v = 0.3, pan = 0, bus = null }) {
    if (!ctx) return;
    const t0 = at != null ? at : ctx.currentTime + t;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t0 + a + d);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    o.connect(g); g.connect(dest(pan, bus)); o.start(t0); o.stop(t0 + a + d + 0.05);
  }
  function noise({ at = null, t = 0, a = 0.004, d = 0.2, v = 0.3, type = 'bandpass', f = 1000, f2 = null, q = 1, pan = 0, bus = null }) {
    if (!ctx) return;
    const t0 = at != null ? at : ctx.currentTime + t;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t0);
    if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + a + d);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    s.connect(fl); fl.connect(g); g.connect(dest(pan, bus));
    s.start(t0, Math.random() * 0.5); s.stop(t0 + a + d + 0.05);
  }
  function bell(f, at, d, v, bus, pan) {
    [[1, 1], [2, 0.45], [3.01, 0.22], [4.2, 0.1]].forEach(([m, k]) => tone({ type: 'sine', f: f * m, at, a: 0.002, d: d / Math.sqrt(m), v: v * k, bus, pan }));
  }
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function freq(n) {
    const m = /^([A-G])(#|b)?(\d)$/.exec(n); if (!m) return 440;
    const semi = NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12;
    return 440 * Math.pow(2, (semi - 69) / 12);
  }

  // ---------- sound effects ----------
  const sfx = {
    jump() { tone({ f: 280, f2: 620, d: 0.1, v: 0.1 }); },
    dbl() { tone({ f: 520, f2: 1100, d: 0.12, v: 0.08 }); tone({ type: 'triangle', f: 900, f2: 1700, t: 0.03, d: 0.1, v: 0.08 }); noise({ type: 'highpass', f: 2500, d: 0.14, v: 0.06 }); },
    land() { noise({ type: 'lowpass', f: 500, d: 0.06, v: 0.12 }); },
    fire() { noise({ f: 700, f2: 2600, q: 1.2, d: 0.18, v: 0.22 }); tone({ type: 'sawtooth', f: 220, f2: 90, d: 0.14, v: 0.06 }); },
    block(pan) { tone({ f: 1400, f2: 300, d: 0.12, v: 0.12, pan }); noise({ type: 'highpass', f: 2200, d: 0.12, v: 0.18, pan }); tone({ type: 'triangle', f: 2000, t: 0.02, d: 0.08, v: 0.06, pan }); },
    clank(pan) { tone({ f: 920, d: 0.08, v: 0.09, pan }); tone({ f: 1390, d: 0.12, v: 0.07, pan }); tone({ type: 'triangle', f: 2470, d: 0.25, v: 0.05, pan }); noise({ type: 'highpass', f: 4000, d: 0.05, v: 0.12, pan }); },
    pow(pan) {
      tone({ type: 'sine', f: 190, f2: 48, d: 0.13, v: 0.55, pan });
      noise({ type: 'lowpass', f: 2200, f2: 400, d: 0.09, v: 0.35, pan });
      tone({ f: 980 + Math.random() * 300, f2: 520, d: 0.05, v: 0.07, pan });
    },
    enemyHit(pan) { noise({ f: 1300, d: 0.1, v: 0.2, pan }); tone({ f: 420, f2: 200, d: 0.08, v: 0.08, pan }); },
    enemyDie(pan) { tone({ f: 620, f2: 70, d: 0.32, v: 0.1, pan }); noise({ type: 'lowpass', f: 1400, f2: 200, d: 0.3, v: 0.22, pan }); },
    hurt() { tone({ type: 'sawtooth', f: 420, f2: 110, d: 0.25, v: 0.16 }); noise({ type: 'lowpass', f: 1200, d: 0.15, v: 0.18 }); },
    fog() { noise({ type: 'lowpass', f: 250, f2: 1800, a: 0.12, d: 0.6, v: 0.22 }); tone({ type: 'sine', f: 300, f2: 520, a: 0.08, d: 0.45, v: 0.05 }); },
    fogReady() { tone({ type: 'triangle', f: 660, d: 0.08, v: 0.06 }); tone({ type: 'triangle', f: 990, t: 0.08, d: 0.12, v: 0.06 }); },
    throwWhoosh(pan, vol = 1) { noise({ f: 350, f2: 1300, q: 2.2, a: 0.07, d: 0.24, v: 0.16 * vol, pan }); },
    nearWhoosh(pan) { noise({ f: 1800, f2: 420, q: 1.6, a: 0.04, d: 0.24, v: 0.3, pan }); },
    spell(pan, vol = 1) { tone({ type: 'sine', f: 480, f2: 980, d: 0.35, v: 0.1 * vol, pan }); tone({ type: 'sine', f: 720, f2: 1460, t: 0.04, d: 0.3, v: 0.06 * vol, pan }); },
    lob(pan, vol = 1) { noise({ f: 900, q: 2, d: 0.14, v: 0.12 * vol, pan }); tone({ type: 'triangle', f: 320, f2: 180, d: 0.12, v: 0.07 * vol, pan }); },
    screech(pan) { tone({ f: 1900, f2: 2600, d: 0.07, v: 0.04, pan }); tone({ f: 2100, f2: 2900, t: 0.08, d: 0.07, v: 0.035, pan }); },
    cane() { tone({ f: 1320, d: 0.06, v: 0.07 }); tone({ f: 1760, t: 0.07, d: 0.12, v: 0.07 }); },
    cookie() { [0, 0.06, 0.12].forEach(t => noise({ f: 2400, q: 3, t, d: 0.04, v: 0.14 })); tone({ type: 'triangle', f: 660, f2: 990, t: 0.1, d: 0.16, v: 0.1 }); },
    checkpoint() { const t = ctx.currentTime; ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => bell(freq(n), t + i * 0.08, 0.8, 0.12, sfxBus)); },
    candle() { const t = ctx.currentTime; noise({ type: 'lowpass', f: 300, f2: 2500, a: 0.05, d: 0.4, v: 0.2 }); ['G5', 'B5', 'D6', 'G6', 'B6'].forEach((n, i) => bell(freq(n), t + 0.15 + i * 0.12, 1.6, 0.14, sfxBus)); },
    star() { const t = ctx.currentTime; ['C6', 'E6', 'G6', 'C7', 'E7', 'G7', 'C8'].forEach((n, i) => bell(freq(n), t + i * 0.09, 2.2, 0.12, sfxBus)); noise({ type: 'highpass', f: 6000, a: 0.3, d: 1.4, v: 0.08 }); },
    slime(pan) { tone({ type: 'sine', f: 95, f2: 45, d: 0.35, v: 0.14, pan }); noise({ type: 'lowpass', f: 320, d: 0.3, v: 0.1, pan }); },
    ignite(pan) { noise({ type: 'lowpass', f: 400, f2: 3000, a: 0.03, d: 0.35, v: 0.22, pan }); tone({ type: 'triangle', f: 520, f2: 880, t: 0.05, d: 0.2, v: 0.06, pan }); },
    reveal(pan) { const t = ctx.currentTime; ['E6', 'G#6', 'B6'].forEach((n, i) => bell(freq(n), t + i * 0.06, 0.5, 0.07, sfxBus, pan)); },
    growl(pan) { tone({ type: 'sawtooth', f: 210, f2: 150, a: 0.02, d: 0.28, v: 0.08, pan }); tone({ type: 'square', f: 330, f2: 260, t: 0.05, d: 0.16, v: 0.04, pan }); noise({ type: 'lowpass', f: 600, d: 0.25, v: 0.08, pan }); },
    chomp(pan) { tone({ type: 'square', f: 260, f2: 120, d: 0.07, v: 0.1, pan }); noise({ f: 1800, q: 2, t: 0.04, d: 0.05, v: 0.14, pan }); },
    chitter(pan) { [0, 0.05, 0.1].forEach(t => tone({ type: 'square', f: 1500 + Math.random() * 500, t, d: 0.03, v: 0.04, pan })); },
    frost(pan) { noise({ type: 'highpass', f: 3000, f2: 7000, d: 0.3, v: 0.12, pan }); tone({ type: 'sine', f: 1300, f2: 1900, d: 0.25, v: 0.05, pan }); },
    moo() { tone({ type: 'sawtooth', f: 155, f2: 118, a: 0.08, d: 0.65, v: 0.07 }); tone({ type: 'triangle', f: 310, f2: 236, a: 0.08, d: 0.6, v: 0.05 }); },
    shadowHiss(pan) { noise({ type: 'bandpass', f: 900, f2: 300, q: 0.8, a: 0.02, d: 0.35, v: 0.045, pan }); },
    creak(pan) { noise({ f: 500, f2: 260, q: 6, a: 0.02, d: 0.3, v: 0.22, pan }); tone({ type: 'sawtooth', f: 120, f2: 90, d: 0.25, v: 0.03, pan }); },
    crumble(pan) { noise({ type: 'lowpass', f: 900, f2: 180, d: 0.4, v: 0.28, pan }); tone({ type: 'triangle', f: 150, f2: 60, d: 0.2, v: 0.12, pan }); },
    swing(pan) { noise({ f: 300, f2: 900, q: 2.5, a: 0.12, d: 0.34, v: 0.13, pan }); },
    hiss(pan) { noise({ type: 'highpass', f: 2200, f2: 4200, a: 0.02, d: 0.22, v: 0.13, pan }); tone({ type: 'sawtooth', f: 95, f2: 190, d: 0.2, v: 0.07, pan }); },
    snap(pan) { noise({ type: 'lowpass', f: 1600, f2: 200, d: 0.12, v: 0.4, pan }); tone({ type: 'square', f: 170, f2: 48, d: 0.16, v: 0.13, pan }); },
    munch(pan) { noise({ type: 'lowpass', f: 700, f2: 260, d: 0.1, v: 0.3, pan }); tone({ type: 'triangle', f: 110, f2: 62, d: 0.13, v: 0.16, pan }); },
    spit(pan) { noise({ f: 420, f2: 1500, q: 1.6, d: 0.2, v: 0.28, pan }); tone({ type: 'sawtooth', f: 70, f2: 210, d: 0.24, v: 0.1, pan }); },
    wild(kind, pan) {
      if (kind === 'firework') tone({ type: 'sine', f: 900, f2: 2400, a: 0.02, d: 0.4, v: 0.09, pan });
      if (kind === 'confetti') sfx.confetti(pan);
      if (kind === 'duck') { tone({ type: 'sawtooth', f: 520, f2: 760, d: 0.07, v: 0.09, pan }); tone({ type: 'sawtooth', f: 700, f2: 430, t: 0.08, d: 0.13, v: 0.09, pan }); }
      if (kind === 'white') { tone({ type: 'sine', f: 980, f2: 1900, d: 0.16, v: 0.13, pan }); tone({ type: 'triangle', f: 1480, f2: 2600, t: 0.03, d: 0.14, v: 0.07, pan }); noise({ f: 1400, f2: 4200, q: 1.5, d: 0.16, v: 0.12, pan }); }
      if (kind === 'fire') sfx.fire(); if (kind === 'ice') { tone({ type: 'sine', f: 2100, f2: 1300, d: 0.2, v: 0.1, pan }); noise({ type: 'highpass', f: 4200, d: 0.2, v: 0.12, pan }); }
      if (kind === 'pie') { tone({ type: 'sine', f: 300, f2: 760, d: 0.24, v: 0.2, pan }); } if (kind === 'spritz') noise({ type: 'highpass', f: 2600, f2: 1500, d: 0.22, v: 0.2, pan });
      if (kind === 'cloud') { noise({ type: 'lowpass', f: 900, f2: 200, d: 0.35, v: 0.3, pan }); tone({ type: 'sawtooth', f: 190, f2: 92, a: 0.03, d: 0.4, v: 0.09, pan }); } if (kind === 'butterfly') [0, 0.08, 0.16, 0.26].forEach((t, i) => tone({ type: 'sine', f: [1320, 1760, 1560, 2100][i], t, d: 0.1, v: 0.07, pan }));
    },
    snap(pan) { noise({ type: 'bandpass', f: 2200, q: 2, d: 0.03, v: 0.4, pan }); },
    gasp(pan) { [[620, 980, 0], [980, 1400, 0.1]].forEach(([f, f2, t]) => tone({ type: 'triangle', f, f2, t, d: 0.08, v: 0.09, pan })); },
    rustle(pan) { [0, 0.06, 0.13].forEach(t => noise({ type: 'highpass', f: 2600 + Math.random() * 1800, t, d: 0.07, v: 0.16, pan })); },
    peep(pan, v = 1) { [0, 0.09].forEach(t => tone({ type: 'sine', f: 1900, f2: 2500, t, d: 0.05, v: 0.035 * v, pan })); },
    cheep(pan) { [0, 0.08, 0.16].forEach((t, i) => tone({ type: 'triangle', f: 1300 + i * 220, f2: 1900 - i * 120, t, d: 0.06, v: 0.12, pan })); },
    boing(pan) { tone({ type: 'sine', f: 150, f2: 560, a: 0.01, d: 0.22, v: 0.34, pan }); tone({ type: 'triangle', f: 300, f2: 1120, a: 0.01, d: 0.2, v: 0.1, pan }); },
    carrot(pan) { noise({ type: 'lowpass', f: 900, d: 0.1, v: 0.3, pan }); tone({ type: 'triangle', f: 240, f2: 720, d: 0.08, v: 0.14, pan }); },
    eggcrack(pan) { [0, 0.03, 0.05].forEach(t => noise({ type: 'bandpass', f: 2400 + Math.random() * 1800, q: 3, t, d: 0.04, v: 0.4, pan })); },
    shellcrack(pan) { [0, 0.07, 0.12, 0.2, 0.26].forEach(t => noise({ type: 'bandpass', f: 900 + Math.random() * 1800, q: 2, t, d: 0.07, v: 0.6, pan })); tone({ type: 'sine', f: 120, f2: 40, d: 0.5, v: 0.4, pan }); },
    swish(pan) { noise({ f: 900, f2: 2600, q: 1.6, d: 0.16, v: 0.13, pan }); },
    razz(pan) { for (let i = 0; i < 9; i++) tone({ type: 'sawtooth', f: 118 - i * 4, t: i * 0.045, d: 0.03, v: 0.15, pan }); },
    slurp(pan) { for (let i = 0; i < 12; i++) noise({ type: 'bandpass', f: 500 + i * 110 + Math.random() * 300, q: 6, t: i * 0.055, d: 0.04, v: 0.34, pan }); },
    burp(pan) { for (let i = 0; i < 9; i++) tone({ type: 'sawtooth', f: 92 + Math.sin(i) * 14, t: i * 0.04, d: 0.05, v: 0.16, pan }); tone({ type: 'sine', f: 300, f2: 760, t: 0.34, d: 0.22, v: 0.12, pan }); },
    bubblepop(pan) { tone({ type: 'sine', f: 900, f2: 260, d: 0.07, v: 0.24, pan }); noise({ type: 'highpass', f: 3000, d: 0.05, v: 0.14, pan }); },
    thud(pan) { tone({ type: 'sine', f: 120, f2: 34, d: 0.34, v: 0.75, pan }); noise({ type: 'lowpass', f: 700, f2: 120, d: 0.3, v: 0.5, pan }); },
    zap(pan) { tone({ type: 'sawtooth', f: 760, f2: 190, d: 0.55, v: 0.12, pan }); tone({ type: 'sawtooth', f: 768, f2: 200, d: 0.55, v: 0.1, pan }); noise({ type: 'highpass', f: 3200, d: 0.5, v: 0.1, pan }); },
    blab(pan) { for (let i = 0; i < 7; i++) tone({ type: 'square', f: 130 + Math.random() * 90, f2: 110 + Math.random() * 120, t: i * 0.085, d: 0.055, v: 0.07, pan }); },
    pop(pan) { noise({ type: 'lowpass', f: 1400, f2: 120, d: 0.35, v: 0.5, pan }); tone({ type: 'sine', f: 150, f2: 45, d: 0.25, v: 0.3, pan }); for (let i = 0; i < 12; i++) noise({ type: 'highpass', f: 3000 + Math.random() * 4000, t: 0.25 + Math.random() * 0.8, d: 0.03, v: 0.07, pan }); },
    confetti(pan) { noise({ type: 'lowpass', f: 1800, f2: 300, d: 0.1, v: 0.4, pan }); [0, 0.03, 0.07, 0.12, 0.17].forEach(t => noise({ type: 'highpass', f: 3500 + Math.random() * 2500, t: 0.05 + t, d: 0.05, v: 0.1, pan })); tone({ type: 'sawtooth', f: 440, f2: 620, t: 0.08, a: 0.02, d: 0.28, v: 0.07, pan }); tone({ type: 'sawtooth', f: 447, f2: 628, t: 0.08, a: 0.02, d: 0.28, v: 0.05, pan }); },
    // "ow", from a small old man
    yelp(pan) { tone({ type: 'sawtooth', f: 330, f2: 430, d: 0.07, v: 0.1, pan }); tone({ type: 'sawtooth', f: 430, f2: 190, t: 0.07, d: 0.2, v: 0.11, pan }); tone({ type: 'triangle', f: 860, f2: 380, t: 0.07, d: 0.18, v: 0.1, pan }); },
    splat(pan) { noise({ type: 'lowpass', f: 1500, f2: 240, d: 0.18, v: 0.45, pan }); tone({ type: 'sine', f: 210, f2: 80, d: 0.16, v: 0.25, pan }); noise({ f: 700, q: 3, t: 0.12, d: 0.1, v: 0.12, pan }); },
    blink(pan) { tone({ type: 'sine', f: 260, f2: 1500, d: 0.11, v: 0.2, pan }); noise({ type: 'highpass', f: 2200, t: 0.06, d: 0.16, v: 0.14, pan }); tone({ type: 'triangle', f: 1900, t: 0.1, d: 0.12, v: 0.08, pan }); },
    fizz(pan) { [0, 0.11, 0.2, 0.34].forEach(t => { noise({ type: 'highpass', f: 3000, t, d: 0.06, v: 0.12, pan }); tone({ type: 'square', f: 180 + t * 300, t, d: 0.04, v: 0.04, pan }); }); },
    squeak(pan, v = 1) { const f = 640 + Math.random() * 260; tone({ type: 'triangle', f, f2: f * 1.5, d: 0.09, v: 0.1 * v, pan }); tone({ type: 'triangle', f: f * 1.3, f2: f * 0.9, t: 0.1, d: 0.08, v: 0.08 * v, pan }); },
    cork(pan) { tone({ type: 'sine', f: 320, f2: 1250, d: 0.07, v: 0.35, pan }); noise({ f: 1800, q: 2, t: 0.03, d: 0.05, v: 0.22, pan }); },
    // a steam organ with a loose belt
    carnival(pan) { const N = [12, 11, 10, 11, 10, 9, 8, 7, 12, 11, 10, 11, 7, 9, 11, 12, 16, 15, 14, 15, 14, 13, 12, 11, 12, 14, 16, 12, 7, 11, 12], hz = n => 392 * Math.pow(2, n / 12); N.forEach((n, i) => { const t = 0.1 + i * 0.145; tone({ type: 'square', f: hz(n), t, d: 0.12, v: 0.05, pan }); tone({ type: 'triangle', f: hz(n + 12) * 1.006, t, d: 0.11, v: 0.05, pan }); if (i % 2 === 0) tone({ type: 'triangle', f: hz(i % 4 ? -5 : -12) / 2, t, d: 0.14, v: 0.14, pan }); }); noise({ f: 300, f2: 900, q: 0.8, a: 0.4, d: 4.3, v: 0.14, pan }); },
    rip(i, pan) { const k = 1 + Math.min(i, 14) * 0.045; noise({ type: 'highpass', f: 1500 * k, f2: 5200 * k, a: 0.002, d: 0.09 + Math.random() * 0.05, v: 0.2, pan }); noise({ f: 900 * k, q: 3, t: 0.015, d: 0.05, v: 0.14, pan }); if (i && i % 5 === 0) tone({ type: 'triangle', f: 520 * k, f2: 780 * k, d: 0.07, v: 0.07, pan }); },
    countdown(go) { bell(freq(go ? 'C6' : 'C5'), ctx.currentTime, go ? 1.2 : 0.5, go ? 0.3 : 0.24, sfxBus); if (go) bell(freq('G6'), ctx.currentTime + 0.05, 1.2, 0.2, sfxBus); },
    joy(i, pan) { const t = ctx.currentTime, s = ['C5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6', 'C7']; bell(freq(s[Math.min(i, 9)]), t, 0.5, 0.2, sfxBus, pan); tone({ type: 'sine', f: 300 + i * 40, f2: 620 + i * 60, d: 0.13, v: 0.2, pan }); },
    // a little voice: two gliding tones with a wobble, up and over
    whee(pan, k = 1, d = 0.75, v = 1) {
      const t0 = ctx.currentTime, out = ctx.createGain(), lfo = ctx.createOscillator(), dep = ctx.createGain(), form = ctx.createBiquadFilter(); form.type = 'bandpass'; form.frequency.value = 2300; form.Q.value = 0.9; form.connect(out); out.connect(dest(pan, sfxBus)); lfo.frequency.value = 9; dep.gain.value = 26 * k; lfo.connect(dep); lfo.start(t0); lfo.stop(t0 + d);
      [['triangle', 1, 0.3], ['sawtooth', 1.005, 0.13]].forEach(([type, m, g]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(620 * k * m, t0); o.frequency.exponentialRampToValueAtTime(1480 * k * m, t0 + d * 0.38); o.frequency.exponentialRampToValueAtTime(980 * k * m, t0 + d); dep.connect(o.frequency); a.gain.setValueAtTime(0.0001, t0); a.gain.exponentialRampToValueAtTime(g * v, t0 + 0.05); a.gain.setValueAtTime(g * v, t0 + d * 0.55); a.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(a); a.connect(form); o.start(t0); o.stop(t0 + d + 0.03); });
    },
    zoom(i, pan) { noise({ f: 500, f2: 2600, q: 1.3, a: 0.05, d: 0.26, v: 0.26, pan }); if (i) sfx.whee(pan, 1 + Math.min(i, 8) * 0.07, 0.3, 0.55); },
    // a very small voice under each bounce, easily missed: the first is nearly a "whee", the last is plainly an "ow"
    ow(i, pan) {
      const t0 = ctx.currentTime + 0.02, k = Math.min(1, (i - 1) / 5), d = 0.15 + k * 0.09, mix = (a, b) => a + (b - a) * k, base = 560 + Math.random() * 50, o = ctx.createOscillator(), o2 = ctx.createOscillator(), form = ctx.createBiquadFilter(), g = ctx.createGain(), pn = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.type = 'sawtooth'; o2.type = 'triangle'; for (const q of [o, o2]) { q.frequency.setValueAtTime(base * mix(1.1, 1.25), t0); q.frequency.linearRampToValueAtTime(base * mix(1.75, 1.35), t0 + d * 0.35); q.frequency.exponentialRampToValueAtTime(base * mix(1.55, 0.62), t0 + d); q.connect(form); }
      form.type = 'bandpass'; form.Q.value = 1.6; form.frequency.setValueAtTime(mix(2500, 1250), t0); form.frequency.exponentialRampToValueAtTime(mix(2700, 480), t0 + d);          // "ee" stays bright; "ow" closes its mouth
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.085, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t0 + d); form.connect(g); if (pn) { pn.pan.value = pan || 0; g.connect(pn); pn.connect(sfxBus); } else g.connect(sfxBus);
      for (const q of [o, o2]) { q.start(t0); q.stop(t0 + d + 0.03); }
    },
    // stops dead; blinks (a tiny wooden tick each), looks about, and then the long sinking "ohhh"
    oh(pan) { tone({ type: 'sine', f: 700, f2: 880, d: 0.09, v: 0.12, pan }); [0.52, 0.98, 1.17].forEach(t => { tone({ type: 'triangle', f: 1150, f2: 760, t, d: 0.045, v: 0.13, pan }); tone({ type: 'triangle', f: 760, f2: 1000, t: t + 0.1, d: 0.035, v: 0.06, pan }); }); [1.28, 1.51].forEach((t, i) => tone({ type: 'sine', f: 420 + i * 60, f2: 520 + i * 60, t, d: 0.07, v: 0.07, pan })); tone({ type: 'sine', f: 540, f2: 120, t: 1.74, a: 0.04, d: 0.75, v: 0.2, pan }); },
    // bounce. bounce. bounce. Each a little sadder than the last
    mope(i, pan) { const f = i ? 250 * Math.pow(0.93, Math.min(i, 7)) : 170; tone({ type: 'sine', f, f2: f * 0.55, d: i ? 0.17 : 0.3, v: i ? 0.26 : 0.4, pan }); tone({ type: 'triangle', f: f * 2, f2: f * 1.3, t: 0.02, d: 0.1, v: 0.07, pan }); },
    click() { noise({ type: 'highpass', f: 3000, d: 0.03, v: 0.16 }); tone({ type: 'triangle', f: 700, f2: 1100, t: 0.03, d: 0.06, v: 0.1 }); },
    plink(pan, near = 1) { const t = ctx.currentTime; [['E6', 0], ['C6', 0.16]].forEach(([n, o]) => bell(freq(n), t + o, 0.7, 0.045 * near, sfxBus, pan)); },
    sock(pan) { noise({ type: 'lowpass', f: 1100, f2: 400, d: 0.08, v: 0.16, pan }); tone({ type: 'triangle', f: 2100, d: 0.05, v: 0.03, pan }); },
    giggle(pan) { [0, 0.07, 0.14, 0.22, 0.29].forEach((t, i) => tone({ type: 'triangle', f: 1150 + (i % 2) * 260 - i * 40, f2: 1500 + (i % 2) * 200 - i * 60, t, d: 0.055, v: 0.09, pan })); },
    kick() { tone({ type: 'sine', f: 170, f2: 62, d: 0.12, v: 0.5 }); noise({ type: 'lowpass', f: 1500, f2: 300, d: 0.07, v: 0.3 }); },
    bounce(pan) { tone({ type: 'sine', f: 240, f2: 120, d: 0.1, v: 0.3, pan }); tone({ type: 'triangle', f: 480, f2: 300, d: 0.06, v: 0.08, pan }); },
    catchBall() { noise({ type: 'lowpass', f: 900, f2: 300, d: 0.06, v: 0.22 }); tone({ type: 'sine', f: 150, f2: 110, d: 0.07, v: 0.2 }); },
    dash() { noise({ f: 600, f2: 2400, q: 1.4, d: 0.2, v: 0.24 }); tone({ type: 'sine', f: 210, f2: 90, d: 0.12, v: 0.14 }); },
    wallRun() { [0, 0.07, 0.14].forEach(t => noise({ type: 'lowpass', f: 900, f2: 400, t, d: 0.05, v: 0.2 })); },
    grab() { noise({ type: 'lowpass', f: 1300, f2: 500, d: 0.05, v: 0.24 }); tone({ type: 'triangle', f: 260, f2: 340, t: 0.1, d: 0.12, v: 0.06 }); },
    batDraw() { noise({ f: 1400, f2: 2600, q: 2, d: 0.12, v: 0.14 }); tone({ type: 'triangle', f: 300, f2: 420, d: 0.07, v: 0.07 }); },
    batBlock(pan) { tone({ type: 'triangle', f: 330, f2: 210, d: 0.1, v: 0.26, pan }); noise({ type: 'lowpass', f: 2400, f2: 600, d: 0.07, v: 0.3, pan }); },
    swap() { tone({ type: 'triangle', f: 440, f2: 660, d: 0.07, v: 0.08 }); tone({ type: 'triangle', f: 660, f2: 880, t: 0.07, d: 0.09, v: 0.08 }); noise({ f: 800, f2: 2000, q: 1.5, d: 0.14, v: 0.1 }); },
    shatter(pan) { noise({ type: 'highpass', f: 3500, d: 0.2, v: 0.2, pan }); [2300, 3100, 2700].forEach((f, i) => tone({ type: 'triangle', f, t: i * 0.03, d: 0.1, v: 0.05, pan })); },
    chime(i = 0, pan = 0) { bell(freq(['D5', 'F5', 'A5', 'C6', 'E6'][i % 5]), ctx.currentTime, 0.9, 0.16, sfxBus, pan); },
    wrong(pan) { tone({ type: 'sawtooth', f: 150, f2: 92, d: 0.34, v: 0.1, pan }); tone({ type: 'sawtooth', f: 159, f2: 97, d: 0.34, v: 0.08, pan }); },
    solve() { const t = ctx.currentTime; ['D5', 'A5', 'D6', 'F#6', 'A6'].forEach((n, i) => bell(freq(n), t + i * 0.1, 1.6, 0.14, sfxBus)); },
    mimicSting(pan) { [311, 466, 659, 932].forEach(f => tone({ type: 'sawtooth', f: f * 1.02, f2: f, a: 0.003, d: 0.5, v: 0.075, pan })); tone({ type: 'sine', f: 90, f2: 38, d: 0.5, v: 0.5, pan }); noise({ type: 'highpass', f: 2400, d: 0.18, v: 0.25, pan }); },
    tick() { tone({ type: 'triangle', f: 900, d: 0.04, v: 0.05 }); },
  };

  // ---------- music ----------
  const rep = (arr, n) => Array.from({ length: n }, () => arr).flat();
  function carol(bpm, full) {
    const ost = [['Bb4', 1], ['A4', 0.5], ['Bb4', 0.5], ['G4', 1]];
    const bassCycle = [['G2', 3], ['F2', 3], ['Eb2', 3], ['D2', 3]];
    const tracks = [
      { inst: 'bell', vol: full ? 0.13 : 0.16, notes: rep(ost, 32) },
      { inst: 'bass', vol: 0.2, notes: full ? [['r', 12], ...rep(bassCycle, 7)] : rep(bassCycle, 8) },
    ];
    if (full) {
      const B = [...rep([['D5', 1], ['C5', 0.5], ['D5', 0.5], ['Bb4', 1]], 4),
        ['G5', 1], ['G5', 0.5], ['G5', 0.5], ['F5', 0.5], ['Eb5', 0.5],
        ['D5', 1], ['D5', 0.5], ['D5', 0.5], ['C5', 0.5], ['Bb4', 0.5],
        ['C5', 1], ['C5', 0.5], ['C5', 0.5], ['D5', 0.5], ['C5', 0.5], ['G4', 3]];
      const C = [['G5', 1.5], ['F5', 1.5], ['Eb5', 1.5], ['D5', 1.5], ['C5', 1.5], ['Bb4', 1.5], ['A4', 3],
        ['G5', 1.5], ['F5', 1.5], ['Eb5', 1.5], ['D5', 1.5], ['C5', 1.5], ['Bb4', 1.5], ['A4', 1.5], ['F#4', 1.5]];
      const D = [...rep([['Bb5', 1], ['A5', 0.5], ['Bb5', 0.5], ['G5', 1]], 4),
        ...rep([['D6', 1], ['C6', 0.5], ['D6', 0.5], ['Bb5', 1]], 2), ['G5', 3], ['r', 3]];
      tracks.push({ inst: 'lead', vol: 0.07, notes: [['r', 24], ...B, ...C, ...D] });
      tracks.push({ inst: 'drum', vol: 0.12, notes: [['r', 24], ...rep([['K', 1], ['H', 0.5], ['H', 0.5], ['H', 1]], 24)] });
    }
    return { bpm, tracks };
  }
  function jingle(bpm) {
    const m = [['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', 0.5], ['E5', 4],
      ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', 0.5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', 0.5], ['E5', 0.5]];
    const lead = [...m, ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2], ...m, ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4]];
    const ch = { C: [['C3', 2], ['G2', 2]], F: [['F2', 2], ['C3', 2]], D: [['D3', 2], ['A2', 2]], G: [['G2', 2], ['D3', 2]] };
    const bass = ['C', 'C', 'C', 'C', 'F', 'C', 'D', 'G', 'C', 'C', 'C', 'C', 'F', 'C', 'G', 'C'].flatMap(k => ch[k]);
    return { bpm, tracks: [
      { inst: 'bellLead', vol: 0.12, notes: lead },
      { inst: 'bass', vol: 0.2, notes: bass },
      { inst: 'drum', vol: 0.1, notes: rep([['J', 1]], 64) },
    ] };
  }
  // a carol as a music box would play it. tune: "note beats note beats ..."; roots: one chord a bar; up: pickup beats before the first bar
  function box(bpm, bar, up, tune, roots, drums) {
    const w = tune.trim().split(/\s+/), lead = []; for (let i = 0; i < w.length; i += 2) lead.push([w[i], +w[i + 1]]);
    const low = { C: ['C3', 'G3'], D: ['D3', 'A3'], E: ['E3', 'B3'], F: ['F2', 'C3'], G: ['G2', 'D3'], A: ['A2', 'E3'] }, rs = roots.replace(/\s/g, '').split('');
    const bass = rs.flatMap((k, i) => { const len = bar - (i === rs.length - 1 ? up : 0), [a, b] = low[k]; return bar === 3 ? [[a, 1], [b, len - 1]] : [[a, 2], [b, len - 2]]; }); if (up) bass.unshift(['r', up]);
    const beats = lead.reduce((t, n) => t + n[1], 0), tracks = [{ inst: 'bellLead', vol: 0.12, notes: lead }, { inst: 'bass', vol: 0.18, notes: bass }]; if (drums) tracks.push({ inst: 'drum', vol: 0.08, notes: rep([['J', 1]], beats) });
    return { bpm, tracks };
  }
  const three = 'E5 2 D5 1 C5 2 A4 1 B4 1 C5 1 B4 1 A4 3 ', star = 'C5 2 C5 1 C5 2 G4 1 C5 2 A4 1 C5 3 ', king = 'C5 1 C5 1 C5 1 D5 1 C5 1 C5 1 G4 2 A4 1 G4 1 A4 1 B4 1 C5 2 C5 2 ', deck = 'G5 1.5 F5 .5 E5 1 D5 1 C5 1 D5 1 E5 1 C5 1 D5 .5 E5 .5 F5 .5 D5 .5 E5 1.5 D5 .5 C5 1 B4 1 C5 2 ', rest = 'A4 1 A4 1 E5 1 E5 1 D5 1 C5 1 B4 1 A4 1 G4 1 A4 1 B4 1 C5 1 D5 1 E5 3 ';
  const CAROLS = {
    deck: box(150, 4, 0, deck + deck + 'D5 1.5 E5 .5 F5 1 D5 1 E5 1.5 F5 .5 G5 1 D5 1 E5 .5 F#5 .5 G5 1 A5 .5 B5 .5 C6 1 B5 1 A5 1 G5 2 G5 1.5 F5 .5 E5 1 D5 1 C5 1 D5 1 E5 1 C5 1 A5 .5 A5 .5 A5 .5 A5 .5 G5 1.5 F5 .5 E5 1 D5 1 C5 2', 'CCGC CCGC GCGG CCFC', true),
    king: box(138, 4, 0, king + king + 'G5 1 F5 1 E5 1 D5 1 E5 1 D5 1 C5 2 A4 1 G4 1 A4 1 B4 1 C5 2 C5 2 G4 1 G4 1 A4 1 B4 1 C5 1 C5 1 D5 2 G5 1 F5 1 E5 1 D5 1 C5 2 F5 2 C5 4', 'CCFC CCFC GCFC CGGFC', true),
    wish: box(190, 3, 1, 'G4 1 C5 1 C5 .5 D5 .5 C5 .5 B4 .5 A4 1 A4 1 A4 1 D5 1 D5 .5 E5 .5 D5 .5 C5 .5 B4 1 G4 1 G4 1 E5 1 E5 .5 F5 .5 E5 .5 D5 .5 C5 1 A4 1 G4 .5 G4 .5 A4 1 D5 1 B4 1 C5 2 G4 1 C5 1 C5 1 C5 1 B4 2 B4 1 C5 1 B4 1 A4 1 G4 2 D5 1 E5 1 D5 1 C5 1 G5 1 G4 1 G4 .5 G4 .5 A4 1 D5 1 B4 1 C5 2', 'CFDGEAGC CGDGCGGC', true),
    three: box(150, 3, 0, three + three + 'C5 2 C5 1 D5 2 D5 1 E5 2 E5 1 G5 1 F5 1 E5 1 D5 1 E5 1 D5 1 C5 2 B4 1 A4 3 B4 3 ' + star + star + 'C5 2 C5 1 D5 2 E5 1 F5 2 E5 1 D5 2 E5 1 ' + star, 'AAEA AAEA CGCCGEAG CCFC CCFC CGFG CCFC', false),
    rest: box(152, 4, 1, rest + rest + 'E5 1 F5 1 D5 1 E5 1 F5 1 G5 1 A5 1 E5 1 D5 1 C5 1 A4 1 B4 1 C5 1 D5 2 C5 1 D5 1 E5 2 F5 1 E5 1 E5 1 D5 1 C5 1 B4 1 A4 2 C5 .5 B4 .5 A4 1 D5 2 C5 1 D5 1 E5 1 F5 1 G5 1 A5 1 E5 1 D5 1 C5 1 B4 1 A4 3', 'AAFE AAFE DCAG CEAG CEA', true),
    silent: box(96, 3, 0, 'G4 1.5 A4 .5 G4 1 E4 3 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 B4 3 C5 2 C5 1 G4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 A4 2 A4 1 C5 1.5 B4 .5 A4 1 G4 1.5 A4 .5 G4 1 E4 3 D5 2 D5 1 F5 1.5 D5 .5 B4 1 C5 3 E5 3 C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1 C4 3 C4 3', 'CCCC GGCC FFCC FFCC GGCC CGCC', false),
  };
  // "Spring" (Vivaldi, 1725) for the daylight, "In the Hall of the Mountain King" (Grieg, 1875) for whoever is at the end of it
  const sp = 'E5 .5 E5 .5 E5 .5 D5 .25 C5 .25 G5 1.5 G5 .25 F5 .25 ', sq = 'E5 .5 F5 .25 G5 .25 F5 .5 E5 .5 D5 .5 B4 .5 G4 .5 C5 .5 ', sr = 'E5 .5 F5 .25 G5 .25 F5 .5 G5 .5 A5 .5 G5 1 C5 .5 ';
  const spring = box(104, 4, 0.5, 'C5 .5 ' + sp + sp + sq + sp + sp + sq + sr + sr + 'A5 .5 G5 .5 F5 .5 E5 .25 D5 .25 C5 .5 D5 .5 C5 1 ' + 'G4 .5 C5 .5 D5 .5 E5 .5 C5 .5 F5 .5 E5 .5 D5 .5 ' .repeat(2) + 'E5 .5 D5 .25 C5 .25 D5 .5 E5 .5 C5 1.5', 'CCGCCGCCCCGC', true);
  const mk = 'A4 .5 B4 .5 C5 .5 D5 .5 E5 .5 C5 .5 E5 1 D#5 .5 B4 .5 D#5 1 D5 .5 A#4 .5 D5 1 A4 .5 B4 .5 C5 .5 D5 .5 E5 .5 C5 .5 E5 .5 A5 .5 G5 .5 E5 .5 C5 .5 E5 .5 G5 2 ', ml = 'E5 .5 F#5 .5 G5 .5 A5 .5 B5 .5 G5 .5 B5 1 A#5 .5 F#5 .5 A#5 1 A5 .5 F5 .5 A5 1 E5 .5 F#5 .5 G5 .5 A5 .5 B5 .5 G5 .5 B5 .5 E6 .5 D6 .5 B5 .5 G5 .5 B5 .5 D6 2 ';
  const mountain = box(172, 4, 0, mk + mk + ml + ml, 'AEAC AEAC EEEG EEEG', true);
  const SONGS = { ...CAROLS, spring, mountain, frenzy: jingle(212), title: carol(100, false), carol: carol(132, true), chase: carol(158, true), jingle: jingle(150) };

  const INST = {
    bell: (n, at, dur, v) => bell(freq(n), at, 1.1, v, musicBus),
    bellLead: (n, at, dur, v) => { bell(freq(n), at, 0.9, v, musicBus); tone({ type: 'triangle', f: freq(n), at, a: 0.01, d: dur * 0.9, v: v * 0.6, bus: musicBus }); },
    lead: (n, at, dur, v) => { tone({ type: 'square', f: freq(n), at, a: 0.01, d: dur * 0.95, v, bus: musicBus }); tone({ type: 'triangle', f: freq(n) * 2, at, a: 0.01, d: dur * 0.6, v: v * 0.5, bus: musicBus }); },
    bass: (n, at, dur, v) => tone({ type: 'triangle', f: freq(n), at, a: 0.01, d: dur * 0.95, v, bus: musicBus }),
    drum: (n, at, dur, v) => {
      if (n === 'K') tone({ type: 'sine', f: 130, f2: 42, at, d: 0.16, v: v * 2.2, bus: musicBus });
      if (n === 'H') noise({ type: 'highpass', f: 7000, at, d: 0.035, v: v * 0.6, bus: musicBus });
      if (n === 'J') [0, 0.03, 0.07].forEach(o => noise({ f: 8500, q: 4, at: at + o, d: 0.05, v: v * 0.9, bus: musicBus }));
    },
  };

  function tick() {
    if (!seq) return;
    const now = ctx.currentTime;
    for (const tr of seq.tracks) {
      let guard = 0;
      while (tr.next < now + 0.2 && guard++ < 64) {
        const [n, beats] = tr.notes[tr.i];
        const dur = beats * seq.spb;
        if (n !== 'r' && tr.next > now - 0.05) INST[tr.inst](n, Math.max(tr.next, now), dur, tr.vol);
        tr.next += dur; tr.i = (tr.i + 1) % tr.notes.length;
      }
    }
  }
  function play(name) {
    if (!ctx) return;
    if (current === name && seq) return;
    stopMusic(); current = name;
    if (!musicOn) return;
    const song = SONGS[name]; if (!song) return;
    const start = ctx.currentTime + 0.12;
    musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setValueAtTime(0.42, ctx.currentTime);
    seq = { spb: 60 / song.bpm, tracks: song.tracks.map(t => ({ ...t, i: 0, next: start })), timer: setInterval(tick, 30) };
    tick();
  }
  function stopMusic() { if (seq) { clearInterval(seq.timer); seq = null; } }
  function toggleMusic() {
    musicOn = !musicOn;
    if (!musicOn) stopMusic(); else if (current) { const c = current; current = null; play(c); }
    return musicOn;
  }

  return { init, sfx: new Proxy(sfx, { get: (o, k) => (...args) => { if (ctx && o[k]) try { o[k](...args); } catch (e) { /* never let audio crash the game */ } } }), play, stopMusic, toggleMusic, enabled, songs: SONGS, playing: () => current, isMusicOn: () => musicOn };
})();
