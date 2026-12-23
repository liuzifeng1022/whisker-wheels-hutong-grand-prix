[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/liuzifeng1022/whisker-wheels-hutong-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/liuzifeng1022/whisker-wheels-hutong-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

# Whisker Wheels — Hutong Grand Prix

An original kart racer that runs offline in a desktop browser. Eight cats,
three laps, one very smug winner.

Pick your driver and your circuit on long sliding flip-card strips (drag,
scroll, or use the arrow keys — the cards flip in 3D and snap to the centre),
then race a full 8-kart grid around lantern-lit hutong lanes, a moonlit
canal, or sunset market rooftops. Run over the glowing paw boxes to pick up
items: Turbo Chili and Moon Catnip boosts, a Bubble Shield, and a Yarn Snare
to drop behind you. Drift through bends to charge a boost, watch the live
standings and minimap, and cross the chequered finish line first.

## Play

Open `game/index.html` in a desktop browser — it runs fully offline with no
network requests. Or serve it locally:

```sh
node serve.ts        # then open http://localhost:8080
```

Controls: **WASD / arrow keys** drive, **SPACE** uses an item, **SHIFT**
drifts, **R** puts you back on the track, **P** pauses, **M** mutes.

## Structure

- `game/index.html` + `game/style.css` — page shell, HUD, flip-card strips
- `game/src/data.js` — drivers, tracks and items (all original)
- `game/src/track.js` — closed-spline circuit geometry and progress maths
- `game/src/world.js` — pre-rendered scenery/track layer and live rendering
- `game/src/kart.js` — every kart, cat and item icon drawn with canvas paths
- `game/src/audio.js` — synthesised sound effects (no audio files)
- `game/src/main.js` — selection strips, physics, AI rivals, items, laps,
  standings, results, and staged screenshot states (`?shot=select|grid|race|finish`)
- `main.ts` + `vendor/makefun-game.ts` — make.fun entry hand-in
- `screenshots/` — real renders of the game

Built for the [make.fun best kart racer game bounty](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
Original idea, art, sounds and names; all drawing is code, all sound is
synthesised. MIT licensed.
