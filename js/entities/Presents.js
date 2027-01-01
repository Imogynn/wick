// The Unwrapping: a mini game between the star and the credits. A bright, easy hall, hundreds of presents, thirty seconds.
// Touch one, or hit it with anything at all, and it's ripped paper. The big ones are boxes in boxes: every layer counts.
const PARTY = { key: 'party', file: 'maps/party.tmj', music: 'frenzy', seconds: 30, gifts: 460, big: 16, gap: 110 };          // gap: ms before the next layer of a big box gives

class Presents {
  constructor(s) {
    this.s = s; this.count = 0; this.list = []; this.state = 'count'; this.streak = 0; this.lastRip = 0; this.soundAt = 0;
    this.em = s.add.particles(0, 0, 'shred', { emitting: false, speed: { min: 50, max: 190 }, angle: { min: 190, max: 350 }, gravityY: 330, rotate: { start: 0, end: 540 }, lifespan: { min: 450, max: 950 }, scale: { min: 0.6, max: 1.3 }, alpha: { start: 1, end: 0, ease: 'Quad.in' }, maxAliveParticles: 420 }).setDepth(38);
    const W = s.mapW, drop = (x, big) => {
      const f = big ? Phaser.Math.Between(0, 7) : Phaser.Math.Between(0, SIZES.length * SHADES - 1), [w, h] = big ? [34, 32] : SIZES[f % SIZES.length], q = { x, w, h, big, hp: big ? 4 : 1, next: 0, vy: 0, falling: false, f };
      let top = s.floorBelow(x, big || Math.random() < 0.6 ? 150 : 16) ?? s.mapH; for (const o of this.list) if (Math.abs(o.x - x) < (o.w + w) / 2 - 2 && o.y - o.h < top && o.y <= top + 1) top = Math.min(top, o.y - o.h);
      if (top < 84) return; q.y = top; q.im = s.add.image(x, top, big ? 'giftBig' : 'gift', f).setOrigin(0.5, 1).setDepth(big ? 7.5 : 8 + Math.random() * 0.4).setFlipX(Math.random() < 0.5).setAngle(big ? 0 : Phaser.Math.Between(-4, 4)); this.list.push(q);
    };
    for (let i = 0; i < PARTY.big; i++) drop(190 + (W - 260) * (i + Math.random() * 0.6) / PARTY.big, true);
    // drifts of them, deeper in some places than others
    for (let i = 0; i < PARTY.gifts * 3 && this.list.length < PARTY.gifts; i++) { const x = Phaser.Math.Between(120, W - 34); if (Math.random() < 0.35 + 0.65 * Math.abs(Math.sin(x / 210))) drop(x); }
    this.total = this.list.reduce((n, q) => n + q.hp, 0);
  }

  hud(text, extra = {}) { this.s.registry.set('party', { text, left: this.left ?? PARTY.seconds, count: this.count, ...extra, k: (this.k = (this.k || 0) + 1) }); }
  start() {
    const s = this.s, p = s.player; p.frozen = true;
    ['3', '2', '1'].forEach((n, i) => s.time.delayedCall(900 + i * 750, () => { this.hud(n); Sound.sfx.countdown(false); }));
    s.time.delayedCall(900 + 2250, () => { this.hud('UNWRAP!'); Sound.sfx.countdown(true); Sound.play(PARTY.music); p.frozen = false; this.state = 'go'; this.endAt = s.time.now + PARTY.seconds * 1000; }); this.hud('');
  }

  rip(q, dir = 0) {
    const s = this.s, now = s.time.now; if (this.state !== 'go' || now < q.next || !q.hp) return false; q.next = now + PARTY.gap;
    q.hp--; this.count++; this.streak = now - this.lastRip < 400 ? this.streak + 1 : 0; this.lastRip = now;
    const y = q.y - q.h / 2, tints = q.big ? BIGPAPER[q.f % 8] : PAPER[Math.floor(q.f / SIZES.length) % PAPER.length]; this.em.setParticleTint(Phaser.Display.Color.HexStringToColor(tints[this.count % 2]).color); this.em.explode(q.big ? 16 : 8, q.x, y);
    if (now > this.soundAt) { this.soundAt = now + 38; Sound.sfx.rip(this.streak, s.panOf(q.x)); }
    if (q.hp) { q.f = (q.f + 3) % 8; q.w *= 0.84; q.h *= 0.84; q.im.setFrame(q.f).setDisplaySize(q.w * 38 / 34, q.h * 40 / 32); s.tweens.add({ targets: q.im, angle: { from: dir >= 0 ? 7 : -7, to: 0 }, duration: 160 }); s.shockring(q.x, y, 0xffffff, 0.5); return true; }
    q.im.destroy(); this.list.splice(this.list.indexOf(q), 1); if (Math.random() < 0.06) s.shockring(q.x, y, 0xffe08a, 0.8);
    this.loosen(q); return true;
  }
  // whatever was stacked on it comes down
  loosen(q) { for (const o of this.list) if (!o.falling && o.y <= q.y - q.h + 3 && o.y > q.y - q.h - 4 && Math.abs(o.x - q.x) < (o.w + q.w) / 2) { o.falling = true; this.loosen(o); } }
  // everything within r of a point; returns how many gave
  burst(x, y, r) { let n = 0; for (const q of this.list.slice()) if (Math.abs(q.x - x) < q.w / 2 + r && Math.abs(q.y - q.h / 2 - y) < q.h / 2 + r && this.rip(q, q.x - x)) n++; return n; }
  // somewhere for a very happy ball to go
  stops() { const v = this.s.cameras.main.worldView; return Phaser.Utils.Array.Shuffle(this.list.filter(q => v.contains(q.x, q.y))).slice(0, 12).map(q => ({ x: q.x, y: q.y - q.h / 2 })); }

  update(time, dt) {
    const s = this.s, p = s.player, b = p.body;
    for (const q of this.list) if (q.falling) {
      q.vy += 800 * dt; let y = q.y + q.vy * dt, rest = s.floorBelow(q.x, q.y - 2) ?? s.mapH; for (const o of this.list) if (o !== q && !o.falling && Math.abs(o.x - q.x) < (o.w + q.w) / 2 - 2 && o.y - o.h >= q.y - 3) rest = Math.min(rest, o.y - o.h);
      if (y >= rest) { y = rest; q.falling = false; q.vy = 0; } q.y = y; q.im.y = y;
    }
    if (this.state !== 'go') return;
    const left = Math.max(0, Math.ceil((this.endAt - time) / 1000)); if (left !== this.left) { this.left = left; if (left <= 5 && left) Sound.sfx.countdown(false); }
    if (time >= this.endAt || !this.list.length) return this.finish();
    // shoulders first
    let hit = 0; for (const q of this.list.slice()) if (q.x + q.w / 2 > b.left - 3 && q.x - q.w / 2 < b.right + 3 && q.y > b.top - 3 && q.y - q.h < b.bottom + 2 && this.rip(q, b.velocity.x)) { hit++; if (q.hp && Math.abs(b.velocity.x) > 60 && !(p.sophie && p.soph.mode === 'dash')) b.setVelocityX(-b.velocity.x * 0.3); }          // big ones push back; a dash goes straight through
    if (hit && p.onGround && time > p.actionUntil && !(p.sophie && p.soph.mode !== 'free')) { p.combo = (p.combo + 1) % 3; p.action([9, 10, 11][p.combo], 130); this.burst(p.x + p.facing * (p.sophie ? 22 : 15), b.center.y - 3, p.sophie ? 9 : 5); }
    for (const f of s.fireballs.getChildren()) this.burst(f.x, f.y, 5);
    if (p.sophie && p.soph.state !== 'held') this.burst(p.soph.ball.x, p.soph.ball.y, p.soph.state === 'joy' ? 13 : 7);
    for (const f of s.fogs) if (time < f.until && !f.fading) this.burst(f.x, f.y, f.r * 0.8);
    if (p.wiz && p.wiz.whirl) this.burst(p.wiz.whirl.x, p.wiz.whirl.y, p.wiz.whirl.r);
    // everything comes back faster at a party
    if (s.fogCharge < 1) s.fogCharge = Math.min(1, s.fogCharge + dt * 0.15); if (p.soph) p.soph.joyAt -= dt * 1500; if (p.wiz) { p.wiz.whirlAt -= dt * 2500; p.wiz.blinkAt -= dt * 1500; }
    if (this.count !== this.shown || left !== this.shownLeft) { this.shown = this.count; this.shownLeft = left; this.hud(null); }
  }

  finish() {
    const s = this.s, p = s.player; this.state = 'done'; s.finishing = true; p.frozen = true; p.settle(); this.left = 0; s.registry.set('gifts', this.count); Sound.stopMusic(); Sound.sfx.star(); this.hud("TIME'S UP!");
    const n = this.count, k = n / this.total, say = k >= 1 ? 'Every. Single. One.' : k > 0.7 ? 'There was a name on some of those, you know.' : k > 0.45 ? 'Somebody has to sweep this up.' : k > 0.2 ? 'A respectable mess.' : 'Very tidy. Were you saving the paper?';
    s.time.delayedCall(1300, () => this.hud(null, { tally: n, of: this.total, say })); s.time.delayedCall(1300 + 4600, () => { s.registry.set('party', null); s.nextLevel(); });
  }
}
