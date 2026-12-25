# Wick: A Candlelit Christmas

A short Christmas sidescroller set in a D&D dungeon. Wick, a halfling monk, fights through six dark levels lighting candles. At the end he puts the star on top of the tree.

Made with [Phaser 3](https://phaser.io/). There's no build step: it's plain HTML and JS, so it runs straight from GitHub Pages.

## Controls

| Input | Action |
|---|---|
| **A / D** | Move |
| **Space** | Jump (press again in the air to double jump) |
| **S** | Duck (and drop through wooden planks) |
| **Left click** | Firebolt at the cursor. Burns foes, knocks projectiles out of the air, lights torches |
| **Right click** | Fog at the cursor. Foes can't see you through it (refills slowly) |
| *get close* | Wick's fists fly on their own. POW! |
| **Esc / P** | Pause (R restart level, N new run, T title) |
| **M** | Music on/off |

Tips: light torches to find candy canes and gingerbread cookies. Real wreaths don't blink.

## Run locally

```
node serve.js
```

Then open http://localhost:8080. Any static file server works.

## Publish on GitHub Pages

Push to GitHub, then go to **Settings → Pages**, choose **Deploy from a branch**, and select `main` / root. The game will be at `https://<user>.github.io/<repo>/`.

## Editing

- **Levels** are [Tiled](https://www.mapeditor.org/) maps in `maps/*.tmj`. Open them in Tiled to edit tiles, or to move enemies and items on the `objects` layer.
  - Object types: `player`, `goblin`, `hobgoblin`, `kobold`, `skeleton`, `bat`, `mimic`, `mephit`, `blight`, `torch`, `cane`, `cookie`, `sign` (with a `text` property), `wreath` (checkpoint), `candle`, `tree`, `slime` (with a `speed` property).
  - `tools/build-maps.js` generated the first versions. It skips maps that already exist unless you pass `--force`.
- **Art** is generated procedurally: `node tools/art.js` rewrites the PNGs in `assets/`.
- **Tuning** (speeds, HP, cooldowns) is in `js/config.js`.
- **Audio** is synthesized live with the Web Audio API in `js/audio.js`. The music is public-domain carols.
