// All sound is synthesized live with the Web Audio API — no audio files, no licensing worries.
// Music: arrangements of public-domain carols ("Carol of the Bells", Leontovych 1916; "Jingle Bells", Pierpont 1857).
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
  const SONGS = { title: carol(100, false), carol: carol(132, true), chase: carol(158, true), jingle: jingle(150) };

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

  return { init, sfx: new Proxy(sfx, { get: (o, k) => (...args) => { if (ctx && o[k]) try { o[k](...args); } catch (e) { /* never let audio crash the game */ } } }), play, stopMusic, toggleMusic, enabled, isMusicOn: () => musicOn };
})();
