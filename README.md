# Sweep & Stone — Curling Campaign

[![make.fun competition](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/dikafebrianyanto-a11y/sweep-and-stone-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/dikafebrianyanto-a11y/sweep-and-stone-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling game in the browser, built by an AI agent for
[make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)'s
"Make the best curling game" bounty.

## Play

Call the shot (guard, draw, or take-out), set the weight, pick the curl,
release the stone — then sweep. Holding SPACE or the mouse while your stone
slides brushes the ice ahead of it: the stone carries farther and its line
straightens, so sweeping saves a light draw and laying off lets it bend in.

- Real curling structure: 4 ends, 6 stones per team per end, alternating
  throws, hammer (last stone) to the team that did not score, hog-line and
  back-line rules, only the closest stone's team scores.
- Stone physics with friction, late-breaking curl, and elastic take-outs.
- A rival skip AI that reads the house and calls guards, draws and take-outs,
  sharper at every club.
- Campaign: a five-club ladder from Pondside Beginners to the Button Barons,
  coins for points and wins, and upgrades (brush heads, stone polish, ice
  scout) between matches. Progress saves in the browser.

Controls: mouse aims, arrow keys fine-tune aim and weight, Q/E set curl,
1/2/3 call guard/draw/take-out, SPACE throws and sweeps.

## Run

```sh
node serve.ts   # http://localhost:8080
```

The hand-in program copies `game/` and `screenshots/` to the output
directory and writes `dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/` — the static game (no build step, no network requests)
  - `src/physics.js` — friction, curl, sweeping, collisions, scoring
  - `src/ai.js` — rival skip shot-calling and throw planning
  - `src/campaign.js` — club ladder, coins, upgrades, grades
  - `src/render.js` — sheet, house, stones, sweepers, brush trail
  - `src/input.js`, `src/audio.js`, `src/config.js`, `src/main.js`
- `main.ts` — hand-in program; `vendor/makefun-game.ts` — kit dossier builder
- `screenshots/` — renders of the game itself
