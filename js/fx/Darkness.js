// The dark itself. A small light map is rebuilt every frame from the scene's lights and multiplied over the world:
// whatever no light reaches is all but black. Anything at depth > 33 (eyes, sparks, warnings) shines through it.
const DARK = { ambient: 0x12141d, pad: 24, depth: 33 };

// glints in the dark: [colour, [x, y] of each eye from the feet (flyers: from the centre), facing right]
const EYES = {
  mimic: [0xa8ff5a, [-2.6, -12], [2.6, -12]],
  goblin: [0xffc23a, [1.3, -11.7], [3.4, -11.7]], hobgoblin: [0xff8a30, [2, -16.4], [3.7, -16.4]], kobold: [0x6ff0dc, [2.3, -12.4]],
  skeleton: [0xff4a2a, [1.8, -15.5], [3.9, -15.5]], bat: [0xff3a2a, [-1.05, -0.7], [1.05, -0.7]], mephit: [0x9fe4ff, [-0.5, -3.6], [2, -3.6]], blight: [0xff6a20, [0.1, -6.3], [2, -6.3]],
};

class Darkness {
  constructor(scene) {
    const p = DARK.pad; this.s = scene; this.fixed = [];
    this.rt = scene.add.renderTexture(SCROLL_OX - p, SCROLL_OY - p, 480 + p * 2, 270 + p * 2).setOrigin(0).setScrollFactor(0).setDepth(DARK.depth).setBlendMode('MULTIPLY');
    // Phaser's own ADD is (ONE, DST_ALPHA), which eats into light already there; lights have to truly add up
    const r = scene.game.renderer; if (!r.trueAdd) r.trueAdd = r.addBlendMode([r.gl.ONE, r.gl.ONE], r.gl.FUNC_ADD);
    this.stamp = scene.make.image({ key: 'lmask', add: false }); this.stamp._blendMode = r.trueAdd;
  }
  // faint, constant light that isn't worth a real one: windows, things you need to be able to find
  hint(x, y, r, a, tint = 0xffffff, owner = null) { this.fixed.push({ x, y, r, a, tint, owner }); }

  // Daylight: a tiny picture with one pixel per tile, white in the open and as dark as Christmas down a burrow, stretched over the world. Smoothing does the rest
  daylight(map, W, H) {
    const s = this.s, b = 3, cv = Paint.canvas(W + b * 2, H + b * 2), c = cv.getContext('2d'), key = 'daymask', A = Paint.rgb(DARK.ambient);
    for (let y = -b; y < H + b; y++) for (let x = -b; x < W + b; x++) { const v = map[Phaser.Math.Clamp(y, 0, H - 1) * W + Phaser.Math.Clamp(x, 0, W - 1)]; c.fillStyle = `rgb(${[255, 253, 246].map((q, i) => Math.round(A[i] + (q - A[i]) * v)).join()})`; c.fillRect(x + b, y + b, 1, 1); }
    if (s.textures.exists(key)) s.textures.remove(key); s.textures.addCanvas(key, cv); this.sun = s.make.image({ key, add: false }).setOrigin(0).setScale(16); this.day = { map, W, H, b };
  }
  dayAt(x, y) { const d = this.day; if (!d) return 0; return d.map[Phaser.Math.Clamp(Math.floor(y / 16), 0, d.H - 1) * d.W + Phaser.Math.Clamp(Math.floor(x / 16), 0, d.W - 1)]; }

  // 0 = lost in the dark, 1 = plainly visible
  level(x, y) {
    if (this.lift) return 1; let v = this.dayAt(x, y);
    for (const l of this.s.lights.lights) { const d = Math.hypot(l.x - x, l.y - y) / (l.radius * 1.15); if (d < 1) v += Math.min(1, l.intensity * 0.8) * (1 - d) * (1 - d * 0.3); }
    return Math.min(1, v);
  }

  update() {
    const v = this.s.cameras.main.worldView, p = DARK.pad, ox = v.x - p, oy = v.y - p, rt = this.rt, st = this.stamp;
    rt.setVisible(!this.lift); if (this.lift) return;
    rt.fill(DARK.ambient, 1); rt.beginDraw(); if (this.day) rt.batchDraw(this.sun, -this.day.b * 16 - ox, -this.day.b * 16 - oy);
    const put = (x, y, r, a, tint) => { if (a <= 0.01 || x + r < ox || x - r > v.right + p || y + r < oy || y - r > v.bottom + p) return; st.setScale(r / 32).setTint(tint).setAlpha(Math.min(1, a)); rt.batchDraw(st, x - ox, y - oy); };
    for (const l of this.s.lights.lights) {
      const k = c => Math.round(255 * (0.55 + 0.45 * Math.min(1, c)));                 // mostly reveals, slightly colours
      put(l.x, l.y, l.radius * 1.15, l.intensity * 0.8, k(l.color.r) << 16 | k(l.color.g) << 8 | k(l.color.b));
    }
    for (const f of this.fixed) if (!f.owner || f.owner.active) put(f.x, f.y, f.r, f.a, f.tint);
    rt.endDraw();
  }
}

// Things that only watch. Pale, drifting, gone when you get close or bring a light: not every pair of eyes is a monster.
class Lurkers {
  constructor(scene) { this.s = scene; this.list = []; this.next = scene.time.now + 2500; }
  update(time) {
    const s = this.s, p = s.player, v = s.cameras.main.worldView;
    if (time > this.next) {
      this.next = time + Phaser.Math.Between(1800, 5200);
      const x = v.x + Phaser.Math.Between(20, 460), y = v.y + Phaser.Math.Between(70, 205), solid = s.groundLayer.getTileAtWorldXY(x, y);
      if (this.list.length < 3 && !solid && Math.hypot(x - p.x, y - p.y) > 105 && s.dark.level(x, y) < 0.06) {
        const k = 0.6 + Math.random() * 0.5, gap = (1.5 + Math.random() * 1.2) * k, tint = Phaser.Utils.Array.GetRandom([0x9fb4e0, 0xc8d4ff, 0xd88a7a]);
        this.list.push({ x, y, gap, born: time, end: time + Phaser.Math.Between(2200, 5200), seed: Math.random() * 9, vx: (Math.random() - 0.5) * 9, e: [0, 1].map(() => s.add.image(x, y, 'eye').setScale(k).setTint(tint).setBlendMode('ADD').setDepth(33.8).setAlpha(0)) });
      }
    }
    for (const l of this.list) {
      const t = (time - l.born) / 1000, x = l.x + l.vx * t, y = l.y + Math.sin(t * 1.3 + l.seed) * 3; if (time < l.end && (Math.hypot(x - p.x, y - p.y) < 72 || s.dark.level(x, y) > 0.2)) l.end = Math.min(l.end, time + 160);
      const a = Math.min(1, t * 2) * Phaser.Math.Clamp((l.end - time) / 300, 0, 1) * ((t + l.seed) % 2.3 < 0.12 ? 0 : 0.5);
      l.e.forEach((e, i) => e.setPosition(x + (i ? l.gap : -l.gap), y).setAlpha(a)); if (time > l.end) { l.e.forEach(e => e.destroy()); l.dead = true; }
    }
    this.list = this.list.filter(l => !l.dead);
  }
}
