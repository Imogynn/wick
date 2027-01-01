// Hidden ledges: Wick finds the dark with fire, Sophie finds the way up with her eyes. Only she can see (or stand on) one until she has
// been on it; after that it's there for both of them.
// Map object: `secret`, two tiles wide, standing surface at its top edge. `treat: true` leaves a green candy cane on it.
//
// Music boxes hang on chains where nobody can get to at all, and only Sophie sees them (Wick just hears the odd note). Poke one with anything that flies and the level plays a different carol,
// theirs to keep (and to pick again from the pause menu). Map object: `musicbox`, one tile, one per level.
const SONGBOOK = [['deck', 'Deck the Halls'], ['king', 'Good King Wenceslas'], ['wish', 'We Wish You a Merry Christmas'], ['three', 'We Three Kings'], ['rest', 'God Rest Ye Merry, Gentlemen'], ['silent', 'Silent Night']];          // one per level

class Secrets {
  constructor(s) { this.s = s; this.ledges = []; this.box = null; this.plink = 0; this.ghosts = []; }
  static id(level) { return `${LEVELS[level].key}:song`; }
  static owned(registry) { const got = registry.get('collected') || {}; return SONGBOOK.filter((_, i) => got[Secrets.id(i)]); }
  // what a level should be playing: the player's pick, else its own carol once found, else the usual
  static tune(registry, level) { const own = Secrets.owned(registry).map(q => q[0]), pick = registry.get('tune'); return own.includes(pick) ? pick : SONGBOOK[level] && own.includes(SONGBOOK[level][0]) ? SONGBOOK[level][0] : LEVELS[level].music; }

  add(o, treat) {
    const s = this.s, im = s.physics.add.image(o.x + 16, o.y + 3, 'secret').setDepth(4.5), found = !!(s.registry.get('ledges') || {})[`${s.levelIndex}:${o.id}`];
    im.body.setAllowGravity(false); im.setImmovable(true); im.body.setSize(32, 6).setOffset((im.width - 32) / 2, (im.height - 6) / 2);
    im.body.checkCollision.down = im.body.checkCollision.left = im.body.checkCollision.right = false;
    im.trap = { kind: 'secret' }; im.oid = o.id; im.found = found; s.traps.solids.push(im); this.ledges.push(im);
    const id = `${LEVELS[s.levelIndex].key}:${o.id}`; if (treat && !(s.registry.get('collected') || {})[id]) { const it = this.sweet = s.addItem('cane', o.x + 16, o.y - 9, id); it.setTexture('caneMint'); it.worth = 5; it.ledge = im; }
  }
  hang(o) {
    const s = this.s, x = o.x + 8, y = o.y + 16, len = y - 24; this.box = s.add.image(x, y, 'musicbox', 0).setOrigin(0.5, 14 / 16).setDepth(5); const b = this.box; b.done = !!(s.registry.get('collected') || {})[Secrets.id(s.levelIndex)]; if (b.done) b.setFrame(1);
    b.parts = [s.add.image(x, 10, s.traps.chain(len)).setOrigin(0.5, 4 / (len + 4)).setDisplaySize(8, len + 4).setDepth(3.4), s.add.image(x, y + 2, 'secret').setScale(0.5).setDepth(4.9)];
    b.aura = [[1.5, 0xffb040], [0.7, 0xfff0c0]].map(([k, tint]) => { const q = s.add.image(x, y - 6, 'glow').setTint(tint).setBlendMode('ADD').setDepth(34).setVisible(false); q.k = k; return q; });
  }

  // A firework shows anyone the hidden sweets and ledges for a few seconds, see-through: quick hands can have them, but only a torch brings the sweets out
  // for good (and only standing on a ledge keeps it). Music boxes stay Sophie's
  light(x, y, r, ms) {
    const s = this.s, until = s.time.now + ms, close = q => Math.hypot(q.x - x, q.y - y) < r;
    for (const im of this.ledges) if (!im.found && close(im)) { im.lit = until; s.sparkEm.explode(4, im.x, im.y - 3); }
    for (const it of s.items) if (it.active && it.hidden && !it.ledge && it.kind !== 'stuffy' && (!it.visible || it.ghost) && close(it)) { it.ghost = until; it.setVisible(true); if (!this.ghosts.includes(it)) this.ghosts.push(it); s.sparkEm.explode(4, it.x, it.y); }
  }
  // steady and see-through, then a flicker, then gone
  faint(left, time) { return left > 900 ? 0.5 : Math.max(0, left / 900) * (Math.sin(time / 45) > 0 ? 0.5 : 0.25); }

  update(time) {
    const s = this.s, p = s.player, so = p.sophie;
    for (const im of this.ledges) {
      const left = (im.lit || 0) - time, on = so || im.found || left > 0; im.setAlpha(so || im.found ? 1 : this.faint(left, time)); if (im.visible !== on) { im.setVisible(on); im.body.enable = on; }
      if (on && !im.found && p.body.touching.down && Math.abs(p.body.bottom - im.body.top) < 3 && Math.abs(p.x - im.x) < 22) { im.found = true; s.registry.set('ledges', { ...(s.registry.get('ledges') || {}), [`${s.levelIndex}:${im.oid}`]: true }); s.sparkEm.explode(5, p.x, p.body.bottom); Sound.sfx.reveal(s.panOf(im.x)); }
    }
    this.ghosts = this.ghosts.filter(g => { if (!g.active || !g.ghost) return false; const left = g.ghost - time; if (left > 0) { g.setAlpha(this.faint(left, time)); return true; } g.ghost = 0; g.setVisible(false).setAlpha(1); return false; });
    const it = this.sweet; if (it && it.active) { it.setVisible(it.ledge.visible).setAlpha(it.ledge.alpha); it.hidden = !it.ledge.visible; }
    const b = this.box; if (!b) return; const see = so || b.done; if (b.visible !== see || b.parts[0].visible !== see) [b, ...b.parts].forEach(o => o.setVisible(see));          // hers to spot, either's to hit; once it's playing anyone can see it
    this.shine(time, so && !b.done); if (b.done) return;
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < 250 && time > this.plink) { this.plink = time + 3800 + Math.random() * 2500; Sound.sfx.plink(s.panOf(b.x), 1 - d / 340); }          // a stray note from somewhere above
    // measured along the path since the last frame, so nothing fast can skip past it
    const near = (q, r = 0) => { const px = q.px ?? q.x, py = q.py ?? q.y, c = Phaser.Math.Clamp(((b.x - px) * (q.x - px) + (b.y - 6 - py) * (q.y - py)) / ((q.x - px) ** 2 + (q.y - py) ** 2 || 1), 0, 1); q.px = q.x; q.py = q.y; return Math.hypot(px + (q.x - px) * c - b.x, py + (q.y - py) * c - b.y + 6) < 13 + r; }, hit = s.fireballs.getChildren().find(f => near(f));
    if (hit) s.fizzle(hit); if (hit || (so && (p.soph.state !== 'held' ? near(p.soph.ball) : void (p.soph.ball.px = p.soph.ball.py = undefined))) || s.fogs.some(f => !f.fading && near(f, f.r * 0.6))) this.press(b);
  }

  // here I am! Only to her: a warm beating glow, straight through the dark, with notes coming off it
  shine(time, on) {
    const s = this.s, b = this.box, v = s.cameras.main.worldView; if (on !== !!b.lamp) { if (on) b.lamp = s.lights.addLight(b.x, b.y - 6, 95, 0xffc060, 1.2); else { s.lights.removeLight(b.lamp); b.lamp = null; } b.aura.forEach(q => q.setVisible(on)); b.setDepth(on ? 34.5 : 5); }
    if (!on) return; const beat = 0.5 + 0.5 * Math.sin(time / 260); b.lamp.intensity = 1 + beat * 0.7; b.aura.forEach(q => q.setScale(q.k * (1 + beat * 0.28)).setAlpha(0.5 + beat * 0.35)); b.setRotation(Math.sin(time / 130) * 0.05 * (0.4 + beat));
    if (time < (this.note || 0) || !v.contains(b.x, b.y)) return; this.note = time + 420; const side = (this.side = -(this.side || 1)), n = s.add.image(b.x + side * 5, b.y - 12, 'note').setDepth(35).setTint([0xffd86b, 0xff9a8a, 0x9ae6b0, 0x9ad0ff][Math.floor(time / 420) % 4]).setScale(0.5);
    s.tweens.add({ targets: n, x: b.x + side * (16 + Math.random() * 16), y: b.y + 8 + Math.random() * 20 - 30, scale: 1.15, angle: side * 24, duration: 1500, ease: 'Sine.out' }); s.tweens.add({ targets: n, alpha: 0, delay: 950, duration: 550, onComplete: () => n.destroy() });
  }

  press(b) {
    const s = this.s, [tune, name] = SONGBOOK[s.levelIndex]; b.done = true; b.setFrame(1).setRotation(0);
    s.registry.set('collected', { ...(s.registry.get('collected') || {}), [Secrets.id(s.levelIndex)]: true }); s.registry.set('tune', null);
    Sound.sfx.click(); Sound.play(tune); s.sparkEm.explode(18, b.x, b.y - 8); s.shockring(b.x, b.y - 8, 0xffe6b0, 1);
    s.floatText(b.x, b.y - 26, `${name}\n${Secrets.owned(s.registry).length} of ${SONGBOOK.length}`, '#ffe6b0', 8, 2800);
    const g = s.lights.addLight(b.x, b.y - 8, 20, 0xffd890, 1.3); s.tweens.add({ targets: g, radius: 120, duration: 500 });
    for (let i = 0; i < 9; i++) { const n = s.add.image(b.x, b.y - 10, 'note').setDepth(36).setAlpha(0).setTint([0xffd86b, 0xff8a7a, 0x9ae6b0][i % 3]); s.tweens.add({ targets: n, x: b.x + Math.sin(i * 2.4) * 30, y: b.y - 44 - (i % 3) * 9, alpha: { from: 1, to: 0 }, angle: Math.sin(i * 3) * 25, delay: i * 170, duration: 1700, ease: 'Sine.out', onComplete: () => n.destroy() }); }
  }
}
