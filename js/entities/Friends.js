// The two who aren't on the field tag along. They walk the path the player has just walked, so they never need to think about where the floor is,
// and it costs next to nothing. What they can't copy they don't (only Sophie climbs, she has no double jump, and nobody follows a teleport): they slip off and turn up a little later, blushing.
// Nobody can hurt them, and they don't fight. X takes one over where they stand.
const FRIENDS = { lag: [40, 78], top: 205, lost: 300, away: [3500, 7000], keep: 520, hop: 54 };          // how far behind each walks; their best speed; when they give up; how long they're gone (ms); how high one jump gets you
const OOPS = {
  wick: ['...Nobody saw that.', 'I took the other way.', 'Scouting. I was scouting.', 'That door was locked. Now it is not.'],
  sophie: ['Oops. Wrong tunnel.', 'Sorry! Sorry. Shoelace.', 'I was chasing the ball!', "Don't tell coach."],
  wizard: ['Took a small detour. Through a pantry.', 'Ahem. Where were we?', 'I meant to do that.', 'These boots, honestly.'],
};
class Friends {
  constructor(s) {
    this.s = s; const p = s.player; this.path = []; this.len = 0; this.wasHero = p.hero;
    const ok = x => { const f = s.floorBelow(x, p.y); return !s.groundLayer.getTileAtWorldXY(x, p.y)?.collides && f != null && Math.abs(f - p.y - 10) < 12; }; let back = 0; while (back < 80 && ok(p.x - back - 6)) back += 2;
    for (let d = back; d >= 0; d -= 2) this.drop(p.x - d, (s.floorBelow(p.x - d, p.y) ?? p.y + 10) - 10, true, null, true);
    this.mates = PARTY_ORDER.filter(h => h !== p.hero).map((hero, i) => this.make(hero, i));
  }
  // heights are all measured ten above the feet: the three of them aren't the same size
  get y() { return this.s.player.body.bottom - 10; }
  make(hero, i) {
    const s = this.s, [tex, oy] = { wick: ['wick', 19 / 32], sophie: ['sophie', 25 / 40], wizard: ['wiz', 19 / 32] }[hero], m = { hero, tex, at: Math.max(0, this.len - FRIENDS.lag[i]), face: 1, gone: false, blushTo: 0 };
    m.im = s.add.sprite(0, 0, tex, 16).setOrigin(0.5, oy).setDepth(hero === 'wick' ? 19.7 : 19.3 - i * 0.1); m.blush = s.add.image(0, 0, 'blush').setDepth(19.8).setVisible(false); const q = this.spot(m.at); m.x = q.x; m.y = q.y; m.im.setPosition(m.x, m.y); return m;
  }
  // the path: where, how far along, standing on something that stays put?, and who alone could have got here
  drop(x, y, ground, only, quiet) { const l = this.path[this.path.length - 1], d = l ? Math.hypot(x - l.x, y - l.y) : 0; if (l && d < 1.5) { if (ground) l.ground = true; return; } this.len += d; this.path.push({ x, y, at: this.len, ground, only, jump: !quiet && d > 34 }); while (this.path.length > 2 && this.path[1].at < this.len - FRIENDS.keep) this.path.shift(); }
  index(at) { let a = 0, b = this.path.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (this.path[m].at <= at) a = m; else b = m - 1; } return a; }
  spot(at) { const i = this.index(at), a = this.path[i], b = this.path[i + 1]; if (!b) return { x: a.x, y: a.y, i, ground: a.ground, next: null }; const t = Phaser.Math.Clamp((at - a.at) / (b.at - a.at || 1), 0, 1); return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, i, ground: a.ground && b.ground, next: b }; }

  // can this one go where that bit of path goes?
  able(m, q) { return !q.jump && (!q.only || (q.only === 'climb' ? m.hero === 'sophie' : m.hero !== 'sophie')); }

  // when everyone pulls up in the same spot, each finds a place of their own: full distance if there's floor for it, closer in if there isn't
  room(m, q, i, lag, dt) {
    const s = this.s, p = s.player, wall = x => s.groundLayer.getTileAtWorldXY(x, q.y)?.collides, flat = x => { const f = s.floorBelow(x, q.y); return f != null && Math.abs(f - q.y - 10) < 3 && !wall(x); };
    if (q.ground && p.onGround) {
      m.want = null; const others = this.mates.filter(o => o !== m && !o.gone && this.mates.indexOf(o) < i);
      if (Math.abs(this.y - q.y) < 8 && Math.abs(q.x - p.x) < lag * 0.7) { const side = m.side || -p.facing; find: for (const k of [1, 0.75, 0.5, 0.35]) for (const d of [side, -side]) { const x = p.x + d * Math.max(17, lag * k); if (flat(x) && flat((x + p.x) / 2) && others.every(o => Math.abs((o.want ?? o.x) - x) > 16)) { m.want = x; m.side = d; break find; } } }
      else m.side = 0;
    }
    // hopping on the spot doesn't call anyone closer
    let want = m.want != null && Math.abs(m.want - p.x) < lag * 1.4 ? m.want - q.x : 0; if (want && wall(q.x + want)) want = 0;
    const gap = want - (m.off || 0); return m.off = (m.off || 0) + Math.sign(gap) * Math.min(Math.abs(gap), 110 * dt);
  }

  slip(m, time) { m.off = 0; m.want = null; m.gone = true; m.back = time + Phaser.Math.Between(...FRIENDS.away); m.im.setVisible(false); m.blush.setVisible(false); this.s.poofEm.explode(4, m.x, m.y + 2); }
  // back again, as if nothing had happened
  turnUp(m, time, lag) {
    const at = this.len - lag, q = this.spot(at); if (at < this.path[0].at || !q.ground || !this.s.player.onGround) return; for (let i = q.i + 1; i < this.path.length; i++) if (!this.able(m, this.path[i])) return;
    m.gone = false; m.at = at; m.x = q.x; m.y = q.y; m.im.setVisible(true); m.blushTo = time + 2600; this.s.poofEm.explode(5, m.x, m.y + 2); Sound.sfx.squeak(this.s.panOf(m.x), 0.5);
    const b = this.s.banter; if (time > (this.saidAt || 0) && !b.text.visible) { this.saidAt = time + 15000; b.say(m.hero, null, Phaser.Utils.Array.GetRandom(OOPS[m.hero]), m); }
  }

  update(time, dt) {
    const s = this.s, p = s.player, soph = p.sophie ? p.soph.mode : 'free', still = p.onGround && !(p.body.touching.down && !p.body.blocked.down);          // a moving ledge won't be there when they arrive
    if (p.dead) return; this.drop(p.x, this.y, still, soph === 'free' || soph === 'dash' ? null : 'climb');
    // landed somewhere one jump couldn't reach: that took a double
    if (p.onGround) { if (this.up && !p.sophie && this.up.y - this.y > FRIENDS.hop) for (let i = this.path.length - 1; i > 0 && this.path[i].at > this.up.at; i--) this.path[i].only ??= 'double'; this.up = { y: this.y, at: this.len }; }
    this.mates.forEach((m, i) => {
      const lag = FRIENDS.lag[i], want = this.len - lag; if (m.gone) { if (time > m.back) this.turnUp(m, time, lag); return; }
      // walked back past each other: no need to go the long way round
      if (still && m.ground && this.len - m.at > lag * 1.3 && Math.abs(p.x - m.x) < 9 && Math.abs(this.y - m.y) < 5) m.at = this.len;
      const gap = want - m.at, hurry = m.ground === false ? 130 : 0, step = gap > 0.5 || hurry ? Math.max(hurry, Math.min(FRIENDS.top, 50 + gap * 5)) * dt : 0; m.at = Math.min(this.len, Math.max(this.path[0].at, m.at + step));
      const q = this.spot(m.at); q.x += this.room(m, q, i, lag, dt); const dx = q.x - m.x, dy = q.y - m.y; if (gap > FRIENDS.lost || (q.next && !this.able(m, q.next))) return this.slip(m, time);
      m.ground = q.ground; m.x = q.x; m.y = q.y; if (Math.abs(dx) > 0.15) m.face = Math.sign(dx); else if (!step) m.face = p.x > m.x ? 1 : -1; m.walk = Math.abs(dx) > 0.15 ? time : m.walk || 0;
      const im = m.im; if (!q.ground && Math.abs(dy) > 0.05) { im.anims.stop(); im.setFrame(dy < 0 ? 6 : 7); } else im.anims.play(m.tex + (time - m.walk < 70 ? '-run' : '-idle'), true);
      im.setPosition(m.x, m.y).setFlipX(m.face < 0).setTint(s.lightTint(m.x, m.y));
      const red = m.blushTo - time; m.blush.setVisible(red > 0); if (red > 0) { const [hx, hy] = { wick: [1.8, -5], sophie: [2, -9], wizard: [1.5, -1] }[m.hero]; m.blush.setPosition(m.x + hx * m.face, m.y + hy).setAlpha(Math.min(1, red / 500)); }
    });
    const w = this.mates.find(m => m.hero === 'wick'); if (w) { const on = !w.gone; p.cloak.g.setVisible(on).setDepth(19.5); if (on) p.cloak.update(w.x - w.face * 1.6, w.y - 2.4, w.face, dt, 1, w.ground ? w.y + 10 : 1e9); }
  }

  // X: if they're both on their feet and close by, you simply become the other one. Otherwise they change places on the spot, as before
  take(to) {
    const s = this.s, p = s.player, m = this.mates.find(q => q.hero === to), was = p.hero, i = this.mates.indexOf(m); if (!m) return false;
    const over = !m.gone && m.ground && p.onGround && !p.ducking && Math.hypot(m.x - p.x, m.y - this.y) < 125 && !(s.slime && m.x < s.slime.x + 60) && !s.groundLayer.getTileAtWorldXY(m.x, m.y - 2)?.collides, from = { x: p.x, y: this.y, face: p.facing }, to0 = { x: m.x, y: m.y, face: m.face, at: m.at };
    p.swap(to); m.im.destroy(); m.blush.destroy(); const n = this.mates[i] = this.make(was, i);
    if (over) { const a = this.index(to0.at), back = this.path.slice(a + 1).reverse(); n.at = this.len; n.x = from.x; n.y = from.y; n.face = from.face; for (const q of back) this.drop(q.x, q.y, q.ground, q.only, true); this.drop(to0.x, to0.y, true, null, true); p.body.reset(to0.x, to0.y + p.y - this.y - 0.5); p.facing = to0.face; }
    n.ground = over || undefined; if (m.gone && !over) { n.at = Math.max(this.path[0].at, this.len - FRIENDS.lag[i]); } return over;
  }
}
