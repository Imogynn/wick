# Wick and friends save the holidays!

A short, dark sidescroller set in a D&D dungeon. First holiday: Christmas. Wick, a hooded halfling rogue, and Sophie, an elf who loves her rugby ball, fight through six dark levels lighting candles. At the end they put the star on top of the tree.

Made with [Phaser 3](https://phaser.io/). There's no build step: it's plain HTML and JS, so it runs straight from GitHub Pages.

## Controls

| Input | Action |
|---|---|
| **A / D** | Move |
| **Space** | Jump (press again in the air to double jump) |
| **S** | Duck (and drop through wooden planks) |
| **Left click** | Firebolt at the cursor. Burns foes, knocks projectiles out of the air, lights torches |
| **Right click** | Fog at the cursor. Foes can't see you through it (refills slowly) |
| *get close* | Wick's daggers strike on their own |
| **X** | Swap between Wick and Sophie (they share hearts) |
| **Esc / P** | Pause (R restart level, N new run, T title) |
| **M** | Music on/off |

### Sophie

| Input | Action |
|---|---|
| **Left click** | Kick the ball to the cursor. Click again while it's moving to bounce it on, up to six in a row. Off a lit torch it catches fire and lights others |
| **Right click** | Pure joy: the ball bounces off every monster on the screen once, straight through walls, showing hidden sweets on the way. Then it remembers it's a ball. Refills slowly |
| **Space** in the air, **Shift**, or double tap a direction | Dash, twice |
| **S** in the air | Throw the bat out for a ledge as she falls. If one is close enough she swings up onto it |
| **S** | Draw the bat and block. Spears and spells go back where they came from |
| *run at a wall* | Runs straight up a small one; runs, pushes off and climbs a big one (Space kicks away from it) |
| *just miss a plank* | She grabs the edge and flips onto it |
| *get close* | Draws her toothed cricket bat and swings: slower than Wick, hits harder |

She sees in the dark: past the light, foes, torches, signs and sweets show as dull blue outlines, as far as Wick's firebolt flies. Gaps don't. She can also see hidden ledges that Wick can't, with something sweet at the top.

Each level also has a music box hanging out of reach, which only Sophie can see. Hit it with a shot to hear a new carol and keep it. Play the ones you've found from the pause menu.

## The party

**X** goes round the party and **1**, **2**, **3** pick someone directly. The panel on the right shows everyone's big move; they all recharge at once, whoever is on the field.

The other two tag along behind, following your footsteps. They don't fight and can't be hurt. If you climb or teleport somewhere they can't, they slip away and turn up a few seconds later, a little embarrassed. See `js/entities/Friends.js`.

- **Wick**: firebolts, daggers, double jump, and a fog cloud on right click.
- **Sophie**: kicks a ball through up to six clicks, runs up walls, climbs, dashes, and has a cricket bat with teeth. Right click is pure joy.
- **The Wizard**: wild magic that might be a bolt, fire, ice, a pie, a stuffed animal, a faceful of confetti (baffles monsters) or a firework (shows hidden sweets and ledges for a few seconds). Right click teleports, mostly. Both buttons at once call a whirlwind full of fairground. Tune him at the top of `js/entities/Wizard.js`. His spare hand fetches sweets and lights torches close by, and points towards hidden things nobody can see.

The wizard's mage hand stays out while he's following along. It only fetches sweets and lights torches when you're playing him, but it still points at things and fidgets. Stand still for a few seconds and it plays rock-paper-scissors with Sophie. It sometimes cheats.

## The Unwrapping

After the star goes on the tree there's a thirty-second mini game: a bright hall with hundreds of presents. Touch or hit as many as you can. Add `?party` to the address to go straight to it. Tune it at the top of `js/entities/Presents.js`.

Tips: light torches to find candy canes and gingerbread cookies. Real wreaths don't blink.

## Easter

The first postcard. It arrives on the Christmas ending (press E or click it). For now the title screen has shortcuts too: **E** goes straight to Easter, **K** skips to the end of Christmas.

Three daylight levels with dark rabbit holes under them, then a boss. Painted eggs hide in bushes, pots, molehills and stumps: the egg at the top right warms up as you get close, and any shot turns a hiding place out (some are empty, some are occupied). Down a burrow, eggs stay hidden until a torch is lit. Free the bunnies from baskets, ribbons and toffee, and they come and help at the end. Each level has a shell game: watch the golden egg, then shoot the one it's in.

The boss is the Eyester Egg (`js/entities/Boss.js`). Nothing gets through his bubble, so dodge until it pops, then hit him while he's dizzy. Between rounds he has a soda and sends his staff. He works for a Mr. Big.

He also leaves soda cups with rude notes on them (`note` objects with a `text` property). Read one, step away, and watch the hills.

Stuffies, bunnies and golden eggs you've found move in on the title screen. They're remembered in the browser (`Keepsakes` in `js/config.js`).

Jumps forgive a little everywhere: a later jump off an edge, a short float at the top, a nudge round a corner you bump, a hand up when you just miss a ledge. See `TUNE` in `js/config.js`.

## Run locally

```
node serve.js
```

Then open http://localhost:8080. Any static file server works.

## Publish on GitHub Pages

Push to GitHub, then go to **Settings → Pages**, choose **Deploy from a branch**, and select `main` / root. The game will be at `https://<user>.github.io/<repo>/`.

## Editing

- **Levels** are [Tiled](https://www.mapeditor.org/) maps in `maps/*.tmj`. Open them in Tiled to edit tiles, or to move enemies and items on the `objects` layer.
  - Object types: `player`, `goblin`, `hobgoblin`, `kobold`, `skeleton`, `bat`, `mimic`, `mephit`, `blight`, `torch`, `cane`, `cookie`, `sign` (with a `text` property), `wreath` (checkpoint), `candle`, `tree`, `slime` (with a `speed` property; the ooze also hunts every level from 3 on by itself).
  - Traps: `crumble`, `mover` (`dx`, `period`), `blade` (`len`, `amp`, `period`, `phase`), `icicle`, `thorns` (`len`; a bed with a plant that swallows you, a firebolt shuts it up). See `js/entities/Traps.js`.
  - `secret`: a hidden ledge two tiles wide that only Sophie can see until she's stood on it. `treat: true` leaves a green candy cane on it. See `js/entities/Secrets.js`
  - `musicbox`: a box on a chain, somewhere nobody can reach. Hitting it with any shot plays and collects that level's carol
  - `simon`: three Christmas lights that blink a pattern to shoot back, on the floor under the middle one. See `js/entities/Simon.js`. Solving it drops that level's stuffed animal. It can always be skipped.
  - `tools/build-maps.js` generated the first versions. It skips maps that already exist unless you pass `--force`.
- **Art** is vector-painted on canvas at boot, at full resolution. There are no image files to load.
  - `js/art/characters.js`: Wick and the monsters, as posable rigs. `js/art/props.js`: items, projectiles, decorations.
  - `js/art/world.js`: turns a Tiled map into terrain, walls, windows and parallax. Each level's palette is in `THEMES` at the top.
  - `js/fx/shaders.js`: normal-mapped lighting, bloom and colour grade. `js/fx/Darkness.js`: the light map that hides whatever no light reaches (`DARK.ambient` sets how black), and the eyes in it. `js/fx/Cloak.js`: cloak physics.
  - Physics still runs in the original 16px-tile units, so art changes don't affect gameplay.
  - The old pixel PNGs in `assets/` (from `node tools/art.js`) are no longer drawn. `tiles.png` is still needed: Tiled and the collision layers use it.
- **Easter maps**: `tools/build-easter.js` writes `maps/easter*.tmj` and checks that every egg and bunny can be reached on foot (`--force` overwrites them). The object types are listed at the top of `js/entities/Easter.js`.
- **URL switches**: `?res=1` renders at 960x540 (default `2` = 1080p, `4` = 4K), `?lowfx` turns off bloom and grading, `?level=3` starts at a level (7 to 10 are Easter).
- **Tuning** (speeds, HP, cooldowns) is in `js/config.js`.
- **Audio** is synthesized live with the Web Audio API in `js/audio.js`. The music is public-domain carols.
