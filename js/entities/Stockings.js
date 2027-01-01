// The stockings up by the ceiling. Most are just stockings. Now and then, if a stray shot knocks one, something falls out.
// Nothing points at them on purpose: about one surprise a level for someone who shoots a lot.
const STOCKING = { odds: 0.45, again: 0.08, giggle: 420, run: 150 };          // odds: first surprise of a level, then any after it

class Stockings {
  constructor(s, hung) { this.s = s; this.list = hung.map((im, i) => ({ im, i, x: im.x + 1, y: im.y + 9, fresh: true, next: 0 })); this.elves = []; }

  hit(x, y) { const now = this.s.time.now; for (const q of this.list) if (now > q.next && Math.abs(x - q.x) < 9 && Math.abs(y - q.y) < 11) { q.next = now + 700; this.knock(q); } }

  knock(q) {
    const s = this.s; s.tweens.add({ targets: q.im, scaleX: 1.25, scaleY: 0.85, duration: 90, yoyo: true, repeat: 1 }); s.dust(q.x, q.y + 6, 3); Sound.sfx.sock(s.panOf(q.x));
    if (!q.fresh) return; q.fresh = false;
    const had = s.registry.get('eggs') || {}, key = LEVELS[s.levelIndex].key; if (Math.random() > (had[key] ? STOCKING.again : STOCKING.odds)) return;
    const at = [0, -16, 16, -32, 32, -48, 48].map(d => q.x + d).find(x => s.floorBelow(x, q.y) != null); if (at == null) return;
    s.registry.set('eggs', { ...had, [key]: true }); if (!Stockings.bag.length) Stockings.bag = Phaser.Utils.Array.Shuffle(['elf', 'elf', 'cane', 'cookie']);
    const what = Stockings.bag.pop(); s.time.delayedCall(140, () => what === 'elf' ? this.elf(q) : this.treat(q, what, at));
  }

  treat(q, kind, x) {
    const s = this.s, floor = s.floorBelow(x, q.y) - 9, it = s.addItem(kind, q.x, q.y + 6, `${LEVELS[s.levelIndex].key}:sock${q.i}`, true);
    s.tweens.killTweensOf(it); it.setTexture(kind === 'cane' ? 'caneMint' : 'cookiePink').setVisible(true).setScale(0.4); it.worth = kind === 'cane' ? 5 : 1; Sound.sfx.reveal(s.panOf(q.x)); s.sparkEm.explode(8, q.x, q.y + 6); s.dark.hint(it.x, it.y, 30, 0.8, 0xffe6c0, it);
    s.tweens.add({ targets: it, scale: 1.15, duration: 250 }); s.tweens.add({ targets: it, x, angle: 360, duration: 800 });
    s.tweens.add({ targets: it, y: floor, duration: 900, ease: 'Bounce.out', onComplete: () => { if (it.active) { it.hidden = false; s.tweens.add({ targets: it, y: floor - 2, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' }); } } });
  }

  // he was asleep in there
  elf(q) {
    const s = this.s; Sound.sfx.giggle(s.panOf(q.x)); this.elves.push({ im: s.add.sprite(q.x, q.y + 8, 'elf', 4).setOrigin(0.5, 14 / 16).setDepth(21), light: s.lights.addLight(q.x, q.y, 74, 0xffe0a0, 0.9), vy: -60, dir: q.x < s.player.x ? -1 : 1, state: 'fall', until: 0, steps: 0 });
  }
  update(time, dt) {
    const s = this.s, solid = (x, y) => !!s.groundLayer.getTileAtWorldXY(x, y)?.collides;
    for (const e of this.elves) {
      const im = e.im, floor = s.floorBelow(im.x, im.y - 6), run = e.state === 'run';
      e.vy += 800 * dt; const ny = im.y + e.vy * dt, landed = floor != null && e.vy >= 0 && ny >= floor; im.y = landed ? floor : ny; if (landed) e.vy = 0;
      if (landed && e.state === 'fall') { e.state = 'caught'; e.until = time + STOCKING.giggle; s.dust(im.x, im.y, 4); im.setFlipX(s.player.x < im.x); }
      if (e.state === 'caught' && time > e.until) { e.state = 'run'; e.until = time + 2600; Sound.sfx.giggle(s.panOf(im.x)); }
      if (run) {
        im.setFlipX(e.dir < 0); if (solid(im.x + e.dir * 7, im.y - 4)) { if (landed) { if (e.steps++ > 2) e.dir *= -1; e.vy = -350; } } else im.x += e.dir * STOCKING.run * dt;
        if (landed && s.floorBelow(im.x + e.dir * 10, im.y - 4) == null) e.vy = -270;          // gaps are nothing to an elf
      }
      im.setFrame(e.state === 'caught' ? 5 : landed && run ? Math.floor(time / 55) % 4 : 4); e.light.setPosition(im.x, im.y - 6);
      if ((run && time > e.until) || im.y > s.mapH) { s.poof(im.x, im.y - 6); s.lights.removeLight(e.light); im.destroy(); e.gone = true; }
    }
    this.elves = this.elves.filter(e => !e.gone);
  }
}
Stockings.bag = [];
