// Simon: three balls of fir and tinsel on a wire near the end of every level, their little lights twinkling a pattern over and over.
// Shoot one and the pattern stops to listen. Shoot them in the order you saw and a stuffed animal pops out, a different one each level.
// Map object: `simon`, placed on the floor under the middle bulb. Walking past costs nothing.
const SIMON = { tint: [0xff3b30, 0x35e05a, 0xffd23a], gap: 46, rise: 58, beat: 310, on: 250, blaze: 620, rest: 850, patience: 4000 };
const STUFFIES = ['A bunny', 'A bear', 'A duck', 'A grey bunny', 'A honey bear', 'A snow bear'];          // one per level; drawn in art/props.js

class Simon {
  constructor(s, o) {
    this.s = s; this.x = o.x + 8; this.floor = o.y + 16; this.phase = 'wait'; this.next = 0;
    const got = s.registry.get('collected') || {}, key = LEVELS[s.levelIndex].key, y = this.floor - SIMON.rise, w = SIMON.gap + 34;
    const wire = s.add.graphics().setDepth(2.4).lineStyle(1.1, 0x35503f, 1).beginPath(), sag = d => y - 22 + 12 * (1 - (d / w) ** 2);
    for (let d = -w; d <= w; d += 4) d === -w ? wire.moveTo(this.x + d, sag(d)) : wire.lineTo(this.x + d, sag(d)); wire.strokePath();
    wire.fillStyle(0x6a7692, 1).fillCircle(this.x - w, sag(w), 1.8).fillCircle(this.x + w, sag(w), 1.8);
    this.bulbs = SIMON.tint.map((tint, i) => {
      const d = (i - 1) * SIMON.gap, b = { i, tint, x: this.x + d, y: sag(d) + 11, v: 0 };
      b.glass = s.add.image(b.x, b.y, 'sprig').setDepth(3); s.dark.hint(b.x, b.y, 20, 0.34, 0xc8d0e8);
      b.glow = s.add.image(b.x, b.y, 'glow').setTint(tint).setBlendMode('ADD').setDepth(33.6).setAlpha(0);
      b.fairies = PropArt.SPRIG.map(([x, y]) => { s.add.image(b.x + x, b.y + y, 'fairy').setDepth(3.1).setTint(tint); const at = (k, z) => s.add.image(b.x + x, b.y + y, k).setDepth(z).setTint(tint).setAlpha(0); return { halo: at('glow', 33.7).setBlendMode('ADD'), lit: at('fairy', 34) }; });
      return b;
    });
    this.seq = Phaser.Utils.Array.Shuffle([0, 1, 2]);
    this.id = `${key}:stuffy`; if (got[this.id]) { this.phase = 'done'; this.bulbs.forEach(b => this.set(b, 2)); }
  }

  // v: 0 dark, 1 twinkling (showing the pattern), 2 blazing (shot, or solved)
  set(b, v) {
    if (b.v === v) return; const s = this.s; b.v = v; if (b.light) { s.lights.removeLight(b.light); b.light = null; }
    if (v) b.light = s.lights.addLight(b.x, b.y, v > 1 ? 150 : 50, b.tint, v > 1 ? 1.9 : 0.7); this.twinkle(b, s.time.now);
  }
  twinkle(b, time) {
    b.fairies.forEach((q, k) => { const a = b.v > 1 ? 0.9 + Math.sin(time / 130 + k * 2) * 0.1 : b.v ? 0.3 + 0.7 * Math.max(0, Math.sin(time / 38 + k * 2.1)) : 0; q.lit.setAlpha(a); q.halo.setAlpha(a * (b.v > 1 ? 0.95 : 0.6)).setScale(b.v > 1 ? 0.62 : 0.3); });
    b.glow.setAlpha(b.v > 1 ? 0.7 : b.v ? 0.14 : 0).setScale(b.v > 1 ? 1.9 : 0.9);
  }
  blink(b, now, v) { this.bulbs.forEach(q => this.set(q, 0)); this.set(b, v); b.off = now + (v > 1 ? SIMON.blaze : SIMON.on); Sound.sfx.chime([0, 2, 4][b.i], this.s.panOf(b.x)); }
  get busy() { return this.phase !== 'wait' && this.phase !== 'done'; }          // the camera holds still for aiming
  replay(at) { this.phase = 'play'; this.step = 0; this.next = 0; this.at = at; }

  hit(f) {
    if (this.phase === 'done') return false;
    const b = this.bulbs.find(q => Math.abs(f.x - q.x) < 14 && Math.abs(f.y - q.y) < 14); if (!b) return false;
    const now = this.s.time.now; if (this.phase === 'sulk') return true;
    if (this.phase !== 'listen') { this.phase = 'listen'; this.next = 0; }
    this.blink(b, now, 2); this.at = now + SIMON.patience;
    if (b.i !== this.seq[this.next]) { Sound.sfx.wrong(this.s.panOf(this.x)); this.phase = 'sulk'; this.at = now + 1000; }
    else if (++this.next === this.seq.length) { this.phase = 'done'; this.s.time.delayedCall(380, () => this.solve()); }
    return true;
  }

  update(time) {
    for (const b of this.bulbs) if (b.v) this.twinkle(b, time);
    if (this.phase === 'done') return;
    for (const b of this.bulbs) if (b.light && time > b.off) this.set(b, 0);
    if (Math.abs(this.s.player.x - this.x) > 230) { if (this.phase !== 'wait') { this.phase = 'wait'; this.bulbs.forEach(b => this.set(b, 0)); } return; }
    if (this.phase === 'wait') this.replay(time + 400);
    else if ((this.phase === 'listen' || this.phase === 'sulk') && time > this.at) this.replay(time + 300);
    else if (this.phase === 'play' && time > this.at) {
      this.blink(this.bulbs[this.seq[this.step]], time, 1); this.at = time + SIMON.beat;
      if (++this.step === this.seq.length) { this.step = 0; this.at = time + SIMON.rest; }          // the long pause marks where it starts
    }
  }

  solve() {
    const s = this.s; Sound.sfx.solve(); s.shockring(this.x, this.bulbs[1].y, 0xffe6b0, 1.4);
    for (const b of this.bulbs) { this.set(b, 2); s.sparkEm.explode(10, b.x, b.y); }
    const b = this.bulbs[1], it = s.addItem('stuffy' + s.levelIndex, b.x, b.y, this.id, true); it.kind = 'stuffy'; s.tweens.killTweensOf(it); it.setVisible(true).setScale(0.3);
    s.tweens.add({ targets: it, scale: 1, duration: 260, ease: 'Back.out' }); s.tweens.add({ targets: it, angle: 360, duration: 620 });
    s.tweens.add({ targets: it, y: b.y - 24, duration: 260, ease: 'Quad.out', onComplete: () => it.active && s.tweens.add({ targets: it, y: this.floor - 10, duration: 760, ease: 'Bounce.out', onComplete: () => { if (it.active) { it.hidden = false; s.dark.hint(it.x, it.y, 36, 0.8, 0xffe6c0, it); } } }) });
  }
}
