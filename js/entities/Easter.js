// What lives in the Easter levels. Map objects (one tile, standing on the floor unless it says otherwise):
//   eggs     `n` painted eggs in a row, `arc` px high in the middle. Down a burrow they stay hidden until a torch nearby is lit
//   nest     somewhere an egg might be: `look` bush | pot | mole | stump; `n` eggs inside. n = 0 is empty; `bite: true` isn't empty at all. Hit it with anything to find out.
//            The egg at the top of the screen warms up as you get near one that's still full, and a full one fidgets now and then
//   bunny    somebody who needs help, stuck in `bind` basket | ribbon | toffee. A few hits with anything sets them free; everyone you save turns up at the end
//   shell    the shell game, `swaps` and `ms` per swap. Watch the golden egg, then shoot the egg it's in
//   carrots  `n` in a row that shoot up out of the ground in turn; `period` seconds, `phase`. The leaves shake first
//   roller   where giant eggs start rolling from: `dir` -1 | 1, one `every` so many seconds. Jump them, or shoot them
//   marsh    a marshmallow chick. Land on it
//   bun      a hot cross bun: one heart
//   note     a soda cup with a rude `text` on it. Somebody was here, and may still be: after you've read one, look at the hills
//   boss     see Boss.js
const EASTER = { warm: 250, free: { basket: 2, ribbon: 3, toffee: 3 }, roll: 92, sprung: 420 };
const NESTS = ['bush', 'pot', 'mole', 'stump'], BINDS = ['basket', 'ribbon', 'toffee'];
const PLEAS = { basket: ['Hello? It went dark.', 'I can see wicker.'], ribbon: ['They gift-wrapped me!', 'Mind the bow.'], toffee: ['It was free toffee!', 'I regret the toffee.'] };
const THANKS = ['Thank you!', 'You came!', 'My hero!', 'Tell the tall one she\'s lovely!', 'I\'ll remember this!', 'Hop to it!'];

class Easter {
  constructor(s) { this.s = s; this.nests = []; this.bunnies = []; this.carrots = []; this.rollers = []; this.rolling = []; this.marsh = []; this.late = []; this.loose = []; this.shell = null; this.boss = null; this.key = LEVELS[s.levelIndex].key; }

  // how much there is to find, read straight off the maps
  static totals(scene, only) {
    const t = { eggs: 0, bunnies: 0, gold: 0 }; for (const l of LEVELS) if (l.chapter === 'easter' && (!only || l.key === only)) for (const o of scene.cache.tilemap.get(l.key).data.layers.find(q => q.name === 'objects').objects) { const n = (o.properties || []).find(p => p.name === 'n')?.value; if (o.type === 'eggs') t.eggs += n || 1; if (o.type === 'nest') t.eggs += n ?? 1; if (o.type === 'bunny') t.bunnies++; if (o.type === 'shell') t.gold++; } return t;
  }
  static found(registry, what, only) { return Object.keys(registry.get('collected') || {}).filter(k => k.startsWith(only || 'easter') && k.includes(':' + what)).length; }
  got(id) { return !!(this.s.registry.get('collected') || {})[`${this.key}:${id}`]; }
  keep(id) { const r = this.s.registry; r.set('collected', { ...(r.get('collected') || {}), [`${this.key}:${id}`]: true }); }
  count() { const s = this.s; s.registry.set('basket', (this.total ??= Easter.totals(s, this.key)).eggs ? { got: Easter.found(s.registry, 'egg', this.key), of: this.total.eggs } : { got: Easter.found(s.registry, 'egg'), of: Easter.totals(s).eggs }); }

  add(type, o, prop) {
    const s = this.s, n = (k, d) => prop(o, k) ?? d, x = o.x + 8, y = o.y + 16;
    if (type === 'eggs') { const N = n('n', 1), arc = n('arc', 0); for (let i = 0; i < N; i++) { const id = `egg${o.id}.${i}`; if (!this.got(id)) this.late.push({ id, cx: x, x: x + (i - (N - 1) / 2) * 15, y: y - 8 - (N > 1 ? Math.sin(i / (N - 1) * Math.PI) * arc : 0), look: (o.id + i) % 6 }); } }
    else if (type === 'nest') { const N = n('n', 1), k = Math.max(0, NESTS.indexOf(n('look', 'bush'))), q = { id: o.id, x, y, n: N, bite: n('bite', false), done: false, tell: 1500 + Math.random() * 3000 }; q.left = Array.from({ length: N }, (_, i) => i).filter(i => !this.got(`egg${o.id}.${i}`)); q.im = s.add.image(x, y, 'nest', k).setOrigin(0.5, 30 / 32).setDepth(7); if (N && !q.left.length) this.spent(q); this.nests.push(q); }
    else if (type === 'bunny') { if (this.got('bunny' + o.id)) return; const how = n('bind', 'basket'), b = { id: o.id, x, y, how, hp: EASTER.free[how], safe: false, seed: o.id * 1.7 }; b.im = s.add.sprite(x, y, 'bunny', 4).setOrigin(11 / 24, 21 / 24).setDepth(9); b.tie = s.add.image(x, y + 1, 'bind', BINDS.indexOf(how)).setOrigin(17 / 40, 26 / 30).setDepth(9.2); this.bunnies.push(b); }
    else if (type === 'carrots') for (let i = 0; i < n('n', 1); i++) { const q = { x: x + i * 20, y, period: n('period', 2.4), phase: n('phase', 0) + i * 0.16, h: 0 }; q.im = s.add.image(q.x, y, 'carrot').setOrigin(0.5, 29 / 38).setDepth(3.9); q.leaf = s.add.image(q.x, y, 'tuft').setOrigin(0.5, 10 / 12).setDepth(4.2); this.carrots.push(q); }
    else if (type === 'roller') this.rollers.push({ x, y: y - 11, dir: n('dir', -1), every: n('every', 3) * 1000, next: 0 });
    else if (type === 'marsh') { const q = { x, y, at: -1e9 }; q.im = s.add.image(x, y, 'marsh', 0).setOrigin(18 / 40, 20 / 22).setDepth(6); this.marsh.push(q); }
    else if (type === 'bun') this.late.push({ bun: true, id: 'bun' + o.id, x, y: y - 7 });
    else if (type === 'shell') this.shell = new ShellGame(this, x, y, n('swaps', 5), n('ms', 420));
    else if (type === 'note') { const c = s.add.image(x, y, 'soda').setOrigin(0.5, 25 / 28).setDepth(5); c.text = prop(o, 'text') || ''; s.add.image(x + 7, y - 6, 'paper').setScale(0.75).setAngle(9).setDepth(5.1); c.text = c.text.replace(' - B', '\u00a0-\u00a0B'); c.read = () => { this.due = true; }; s.signs.push(c); }
    else if (type === 'boss') this.bossAt = { x, y };
  }
  // once the world is painted we know where it's dark
  start() {
    const s = this.s; for (const q of this.late) { const dark = s.dark.dayAt(q.x, q.y) < 0.3 && s.torches.some(t => Math.abs(t.x - (q.cx ?? q.x)) < 112 && Math.abs(t.y - q.y) < 94), it = s.addItem(q.bun ? 'cookie' : 'egg', q.x, q.y, q.id, dark); it.setTexture(q.bun ? 'bun' : 'egg' + q.look); }
    for (const q of [...this.nests, ...this.bunnies]) s.dark.hint(q.x, q.y - 8, 26, 0.3);  if (this.shell) s.dark.hint(this.shell.x, this.shell.y - 14, 80, 0.4); if (this.bossAt) this.boss = new Eyester(s, this.bossAt.x, this.bossAt.y); this.count();
  }

  loom() {
    const s = this.s, cam = s.cameras.main, f = 0.28, dir = s.player.facing || 1; if (this.loomed) return; this.loomed = true; const at = { k: -310 }, q = s.add.image(0, 0, 'bigshade').setOrigin(42 / 110, 153 / 156).setScale(1.15 * dir, 1.15).setAlpha(0.42).setScrollFactor(f).setDepth(-34);
    // he keeps to the middle of the view however much the camera moves
    const place = () => { const t = s.time.now / 260, go = at.walk ? 1 : 0; q.setPosition(cam.scrollX * f + cam.width / 2 + at.k * dir, cam.scrollY * f + cam.height / 2 + 78 - Math.abs(Math.sin(t)) * 7 * go).setRotation(at.walk ? Math.sin(t) * 0.03 : -0.12 * dir * (at.sip || 0)); };
    const walk = (k, ms, then) => { at.walk = true; s.tweens.add({ targets: at, k, duration: ms, onUpdate: place, onComplete: then }); }; place();
    walk(-30, 2800, () => { at.walk = false; Sound.sfx.slurp(0); s.tweens.add({ targets: at, sip: 1, duration: 400, yoyo: true, hold: 900, onUpdate: place, onComplete: () => walk(330, 3600, () => q.destroy()) }); });
  }

  // ---- things that fly. True if it stopped here
  hit(f) {
    const near = (q, h, rx, ry) => Math.abs(f.x - q.x) < rx && Math.abs(f.y - q.y + h) < ry;
    for (const q of this.nests) if (!q.done && near(q, 9, 14, 13)) { this.search(q); return true; }
    for (const b of this.bunnies) if (!b.safe && near(b, 8, 13, 13)) { const now = this.s.time.now; if (now < (b.cd || 0)) return true; b.cd = now + 160; this.tug(b); return true; }
    for (const e of this.rolling) if (!e.dead && near(e, 0, 15, 15)) { this.crack(e); return true; }
    return !!(this.shell && this.shell.hit(f));
  }
  spent(q) { q.done = true; q.im.setTint(0x9a9a9a).setAlpha(0.75); }
  search(q) {
    const s = this.s, pan = s.panOf(q.x); this.spent(q); Sound.sfx.rustle(pan); s.tweens.add({ targets: q.im, scaleX: 1.25, scaleY: 0.75, duration: 90, yoyo: true, repeat: 1 }); s.dust(q.x, q.y - 8, 6);
    if (q.bite) { Sound.sfx.growl(pan); const e = new Enemy(s, q.x, q.y - 14, 'blight'); e.facing = s.player.x < q.x ? -1 : 1; e.body.setVelocity(e.facing * 90, -190); e.nextAttack = s.time.now + 900; s.floatText(q.x, q.y - 26, 'Occupied!', '#ff9a7a', 8, 900); return; }
    if (!q.n) { s.floatText(q.x, q.y - 24, Phaser.Utils.Array.GetRandom(['Nothing.', 'Just a leaf.', 'A very small frog.', 'Somebody\'s sock.']), '#e8e0c8', 7, 900); return; }
    Sound.sfx.reveal(pan); for (const i of q.left) { const it = s.addItem('egg', q.x, q.y - 12, `egg${q.id}.${i}`, true); s.tweens.killTweensOf(it); it.setTexture('egg' + (q.id + i) % 6).setVisible(true); this.loose.push({ it, vx: (i - (q.left.length - 1) / 2) * 42 + (Math.random() - 0.5) * 20, vy: -190 - Math.random() * 50, n: 0 }); }
  }
  tug(b) {
    const s = this.s, pan = s.panOf(b.x); b.hp--; s.sparkEm.explode(5, b.x, b.y - 8); s.tweens.add({ targets: b.tie, scaleX: 1.16, scaleY: 0.86, duration: 80, yoyo: true, repeat: 1 }); if (b.hp > 0) { Sound.sfx.squeak(pan, 1.5); b.tie.setAlpha(0.6 + b.hp * 0.13); return; }
    b.safe = true; b.vy = -210; b.dir = b.x < s.player.x ? 1 : -1; b.out = s.time.now + 3400; this.keep('bunny' + b.id); const tie = b.tie; s.tweens.add({ targets: tie, y: tie.y - 40, angle: 200, alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => tie.destroy() });
    Sound.sfx.solve(); s.shockring(b.x, b.y - 8, 0xffc0d8, 1.1); for (let i = 0; i < 6; i++) { const h = s.add.image(b.x, b.y - 10, 'heartfx').setDepth(41); s.tweens.add({ targets: h, x: b.x + (Math.random() - 0.5) * 60, y: b.y - 30 - Math.random() * 30, alpha: 0, scale: 1.5, duration: 900 + i * 80, onComplete: () => h.destroy() }); }
    const t = Easter.totals(s); s.floatText(b.x, b.y - 30, `${Phaser.Utils.Array.GetRandom(THANKS)}\n${Easter.found(s.registry, 'bunny')} of ${t.bunnies}`, '#ffd0e0', 8, 2000);
  }
  crack(e, quiet) { const s = this.s; e.dead = true; e.im.destroy(); if (quiet) return; Sound.sfx.eggcrack(s.panOf(e.x)); s.sparkEm.explode(10, e.x, e.y); for (let i = 0; i < 6; i++) { const q = s.add.image(e.x, e.y, 'egg' + i).setDepth(20).setScale(0.5); s.tweens.add({ targets: q, x: e.x + (i - 2.5) * 14, y: e.y + 10 - Math.random() * 30, angle: 300, alpha: 0, duration: 500, onComplete: () => q.destroy() }); } }
  get busy() { return !!(this.shell && this.shell.busy); }
  solid(x, y) { return !!this.s.groundLayer.getTileAtWorldXY(x, y)?.collides; }

  update(time, dt) {
    const s = this.s, p = s.player, v = s.cameras.main.worldView, seen = q => q.x > v.x - 60 && q.x < v.right + 60;
    // the whirlwind rummages through everything it touches
    const W = p.wiz && p.wiz.whirl; if (W && time > (this.stir || 0)) { this.stir = time + 250; for (const q of this.nests) if (!q.done && Math.hypot(q.x - W.x, q.y - 8 - W.y) < W.r) this.search(q); for (const b of this.bunnies) if (!b.safe && Math.hypot(b.x - W.x, b.y - 8 - W.y) < W.r) this.tug(b); for (const e of this.rolling) if (!e.dead && Math.hypot(e.x - W.x, e.y - W.y) < W.r) this.crack(e); }
    if (this.due && !s.registry.get('sign')) { this.due = false; this.loom(); }          // once you've put the note down and looked up
    // warmer, colder
    let best = 1e9; for (const q of this.nests) { if (q.done || !q.n) continue; const d = Math.hypot(q.x - p.x, (q.y - p.y) * 1.4); best = Math.min(best, d); if (time > q.tell) { q.tell = time + 2600 + Math.random() * 2600; if (d < 210) { s.tweens.add({ targets: q.im, angle: { from: -5, to: 5 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => q.im.setAngle(0) }); Sound.sfx.peep(s.panOf(q.x), 1 - d / 240); } } }
    const warm = best > 1e8 ? -1 : Math.round(Phaser.Math.Clamp(1 - (best - 20) / EASTER.warm, 0, 1) * 10); if (s.registry.get('warm') !== warm) s.registry.set('warm', warm);

    this.loose = this.loose.filter(q => { const it = q.it; if (!it.active) return false; q.vy += 620 * dt; const nx = it.x + q.vx * dt; if (!this.solid(nx, it.y)) it.x = nx; else q.vx *= -0.5; const f = s.floorBelow(it.x, it.y - 6); it.y += q.vy * dt; it.angle += q.vx * 3 * dt; if (q.vy > 0 && f != null && it.y > f - 8) { it.y = f - 8; q.vy *= -0.45; q.vx *= 0.6; if (++q.n > 2) { it.setAngle(0); it.hidden = false; return false; } } if (it.y > s.mapH) { it.setPosition(p.x, p.y - 30); q.vy = 0; } if (q.n > 0) it.hidden = false; return true; });

    for (const b of this.bunnies) {
      if (!b.safe) { if (!seen(b)) continue; const d = Math.hypot(b.x - p.x, b.y - p.y); b.im.setFrame((time / 1000 + b.seed) % 2.6 < 0.12 ? 1 : d < 90 ? 0 : 4).setFlipX(p.x < b.x); const w = Math.max(0, Math.sin(time / 420 + b.seed) - 0.6) * 2.2; b.im.y = b.y - w * 1.6; b.tie.setAngle(Math.sin(time / 38) * w * 3); if (d < 130 && !b.said) { b.said = true; s.floatText(b.x, b.y - 28, Phaser.Utils.Array.GetRandom(PLEAS[b.how]), '#ffe4ee', 8, 2400); Sound.sfx.squeak(s.panOf(b.x), 1.7); } continue; }
      if (b.gone) continue; b.vy += 620 * dt; b.im.y += b.vy * dt; const f = s.floorBelow(b.im.x, b.im.y - 8); if (b.vy > 0 && f != null && b.im.y >= f) { b.im.y = f; b.vy = -150 - Math.random() * 60; } if (this.solid(b.im.x + b.dir * 8, b.im.y - 6)) b.dir *= -1; else b.im.x += b.dir * 74 * dt; b.im.setFrame(b.vy < 60 ? 3 : 2).setFlipX(b.dir < 0); if (time > b.out || b.im.y > s.mapH) { b.gone = true; s.poof(b.im.x, b.im.y - 6); b.im.destroy(); }
    }
    for (const q of this.carrots) {
      if (!seen(q)) continue; const t = ((time / 1000 / q.period + q.phase) % 1 + 1) % 1, up = t < 0.5 ? 0 : t < 0.68 ? -1 : t < 0.73 ? (t - 0.68) / 0.05 : t < 0.9 ? 1 : 1 - (t - 0.9) / 0.1, h = Math.max(0, up); if (h > 0 && !q.h && Math.abs(q.x - p.x) < 220) Sound.sfx.carrot(s.panOf(q.x)); q.h = h;
      q.leaf.setVisible(h < 0.1).setAngle(up < 0 ? Math.sin(time / 22) * 14 : Math.sin(time / 500 + q.x) * 4); q.im.setVisible(h > 0).setY(q.y + 27 * (1 - h)); if (up < 0 && Math.random() < 0.12) s.dust(q.x, q.y, 1);
      if (h > 0.35 && !p.dead && Math.abs(p.x - q.x) < 8 && p.body.bottom > q.y - 25 * h && p.body.bottom < q.y + 6) s.hurtPlayer(q.x);
    }
    for (const r of this.rollers) if (Math.abs(r.x - p.x) < 430 && Math.abs(r.y - p.y) < 260 && time > r.next && !s.finishing) { r.next = time + r.every; const im = s.add.image(r.x, r.y, 'rollegg').setDepth(11).setScale(0.2); s.tweens.add({ targets: im, scale: 1, duration: 200 }); this.rolling.push({ x: r.x, y: r.y, vy: 0, dir: r.dir, im, born: time }); }
    this.rolling = this.rolling.filter(e => {
      if (e.dead) return false; e.vy += 760 * dt; e.x += e.dir * EASTER.roll * dt; e.y += e.vy * dt; const f = s.floorBelow(e.x, e.y - 4); if (e.vy > 0 && f != null && e.y > f - 11) { if (e.vy > 190) { Sound.sfx.land(); s.dust(e.x, f, 3); } e.y = f - 11; e.vy = e.vy > 190 ? -e.vy * 0.36 : 0; } e.im.setPosition(e.x, e.y).setRotation(e.im.rotation + e.dir * EASTER.roll / 11 * dt);
      if (this.solid(e.x + e.dir * 11, e.y - 2) || time - e.born > 11000) { this.crack(e, !seen(e)); return false; } if (e.y > s.mapH + 30) { this.crack(e, true); return false; }
      if (!p.dead && !s.finishing && Math.abs(p.x - e.x) < 13 && Math.abs(p.body.center.y - e.y) < 15 && s.hurtPlayer(e.x)) { this.crack(e); return false; } return true;
    });
    for (const q of this.marsh) { const b = p.body; if (time - q.at > 130) q.im.setFrame(0); if (!p.dead && !p.frozen && b.velocity.y > 20 && Math.abs(p.x - q.x) < 19 && b.bottom > q.y - 12 && b.bottom < q.y + 4 && time - q.at > 150) { q.at = time; q.im.setFrame(1); p.settle(); b.setVelocityY(-EASTER.sprung); p.sprung = true; p.coyote = 0; p.buffer = 0; p.jumps = 1; if (p.soph) p.soph.dashes = SOPHIE.dashes; Sound.sfx.boing(s.panOf(q.x)); s.dust(q.x, q.y - 8, 5); } }
    if (this.shell) this.shell.update(time, dt);
  }
  // Sophie's ball in its happy state visits these too; the shell game is left to people
  stops() { const v = this.s.cameras.main.worldView; return [...this.nests.filter(q => !q.done && q.n), ...this.bunnies.filter(b => !b.safe)].filter(q => v.contains(q.x, q.y - 8)).map(q => ({ x: q.x, y: q.y - 8 })); }
}

// Here's the golden egg. In it goes. Round and round they go... now shoot the one it's in
class ShellGame {
  constructor(kit, x, y, swaps, ms) {
    this.kit = kit; this.s = kit.s; this.x = x; this.y = y; this.swaps = swaps; this.ms = ms; this.phase = kit.got('gold') ? 'done' : 'wait';
    this.cups = [0, 1, 2].map(i => ({ slot: i, im: this.s.add.image(x + (i - 1) * 46, y - 10, 'cup' + i).setDepth(8) })); this.prize = this.s.add.image(x, y - 46, 'eggGold').setDepth(7.9).setVisible(false); if (this.phase === 'done') this.cups.forEach(c => c.im.setTint(0x9a9a9a));
  }
  get busy() { return this.phase !== 'wait' && this.phase !== 'done'; }
  at(slot) { return this.x + (slot - 1) * 46; }
  go(phase, ms) { this.phase = phase; this.until = this.s.time.now + ms; this.from = this.s.time.now; }
  hit(f) {
    if (this.phase === 'done') return false; const c = this.cups.find(q => Math.abs(f.x - q.im.x) < 13 && Math.abs(f.y - q.im.y + 1) < 15); if (!c) return false; if (this.phase !== 'pick') { Sound.sfx.tick(); return true; }
    const s = this.s, pan = s.panOf(c.im.x), good = c === this.full; Sound.sfx.eggcrack(pan); c.im.setTexture('cupLow'); s.sparkEm.explode(10, c.im.x, c.im.y); this.prize.setVisible(true).setPosition(this.full.im.x, this.y - 11); if (!good) this.full.im.setTexture('cupLow');
    if (good) { this.phase = 'done'; this.kit.keep('gold'); Sound.sfx.solve(); Sound.sfx.star(); s.shockring(c.im.x, c.im.y, 0xffe08a, 1.6); const p = s.player; p.hp = TUNE.maxHp * 2; s.registry.set('hp', p.hp); s.floatText(this.x, this.y - 62, `The golden egg!\n${Easter.found(s.registry, 'gold')} of ${Easter.totals(s).gold}`, '#ffe08a', 9, 2600); s.tweens.add({ targets: this.prize, y: this.y - 60, scale: 1.8, duration: 700, ease: 'Back.out' }); s.tweens.add({ targets: this.prize, alpha: 0, y: this.y - 90, delay: 1500, duration: 500 }); }
    else { Sound.sfx.razz(pan); s.floatText(c.im.x, c.im.y - 22, Phaser.Utils.Array.GetRandom(['Nope!', 'So close!', 'Were you watching?', 'Ha ha!']), '#ffb0a0', 8, 1200); this.go('sulk', 1700); }
    return true;
  }
  update(time, dt) {
    if (this.phase === 'done') return; const s = this.s, p = s.player, far = Math.abs(p.x - this.x), t = Phaser.Math.Clamp((time - this.from) / Math.max(1, this.until - this.from), 0, 1); if (far > 250 && this.busy) { this.reset(); this.phase = 'wait'; }
    if (this.phase === 'wait') { if (far < 165 && Math.abs(p.y - this.y) < 70) { this.reset(); this.full = Phaser.Utils.Array.GetRandom(this.cups); this.prize.setVisible(true); this.go('show', 1500); s.floatText(this.x, this.y - 66, 'Watch the golden egg!', '#ffe08a', 8, 1500); Sound.sfx.reveal(s.panOf(this.x)); } }
    else if (this.phase === 'show') { const q = Math.max(0, t * 2 - 1); this.prize.setPosition(Phaser.Math.Linear(this.x, this.full.im.x, Math.min(1, t * 2.4)), this.y - 46 + q * q * 36).setScale(1 - q * 0.35); this.full.im.setScale(1 + Math.sin(q * Math.PI) * 0.15, 1 - Math.sin(q * Math.PI) * 0.12); if (t >= 1) { this.prize.setVisible(false).setScale(1); Sound.sfx.chime(2, s.panOf(this.x)); this.left = this.swaps; this.next(); } }
    else if (this.phase === 'swap') { const e = t * t * (3 - 2 * t); [[this.a, this.b, -1], [this.b, this.a, 1]].forEach(([c, o, d]) => c.im.setPosition(Phaser.Math.Linear(this.at(c.slot), this.at(o.slot), e), this.y - 10 + Math.sin(e * Math.PI) * 15 * d - (d > 0 ? 0 : 4 * Math.sin(e * Math.PI))).setDepth(d > 0 ? 8.1 : 7.95)); if (t >= 1) { [this.a.slot, this.b.slot] = [this.b.slot, this.a.slot]; this.cups.forEach(c => c.im.setPosition(this.at(c.slot), this.y - 10)); if (--this.left > 0) this.next(); else { this.phase = 'pick'; s.floatText(this.x, this.y - 56, 'Which one?', '#ffe08a', 9, 1600); Sound.sfx.chime(4, s.panOf(this.x)); } } }
    else if (this.phase === 'pick') this.cups.forEach((c, i) => c.im.setAngle(Math.sin(time / 160 + i) * 3)); else if (this.phase === 'sulk' && time > this.until) { this.reset(); this.phase = 'wait'; }
  }
  next() { const [a, b] = Phaser.Utils.Array.Shuffle(this.cups.slice()); this.a = a; this.b = b; this.go('swap', this.ms); Sound.sfx.swish(this.s.panOf(this.x)); }
  reset() { this.cups.forEach((c, i) => { c.im.setTexture('cup' + i).setAngle(0).setScale(1).setPosition(this.at(c.slot), this.y - 10); }); this.prize.setVisible(false).setAlpha(1).setScale(1).setPosition(this.x, this.y - 46); }
}
