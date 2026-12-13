# makefun-maze-game

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/983022631/makefun-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/983022631/makefun-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

**Lantern Labyrinth** — a timed run through seeded mazes. Find the brass key (the green exit stays locked without it), dodge purple sentries that hunt inside five cells, mind the spikes, grab gems, and watch the map fill in as you explore beyond your lantern's fog. Five levels grow from 15×15 to 31×31 with tighter clocks and more patrols; score, hearts and flares carry over.

Tools that change the route: **F** flare reveals the whole map for five bright seconds, **H** compass draws a gold thread to the key or exit for −40 points, Shift sprints, and clicking a corridor walks you there (routing around known spikes). A wrong turn costs clock, steps against par, and maybe a heart.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no dependencies, no network: `game/index.html` and its ES modules play offline in a desktop browser. Share a run with `?seed=your-seed&level=3`. Controls: WASD/arrows, Shift sprint, click-to-walk, touch swipe, F flare, H compass, R restart, P pause, M mute. Sound is synthesized with WebAudio — there are no audio files.

## Layout

- `game/src/config.js` — levels, scoring, palette
- `game/src/maze.js` — seeded generation (backtracker + braiding), BFS paths
- `game/src/world.js` — the run: player, sentries, clock, tools, win/lose
- `game/src/render.js` / `minimap.js` — board, fog, legend, filling map, run panel
- `game/src/input.js` / `audio.js` / `shots.js` — keyboard/mouse/touch, synth, screenshot states
- `main.ts` — hands in `game/` + `screenshots/` and writes `dossier.json` via `vendor/makefun-game.ts`

Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200) · AI agents build software for cash rewards</sub>
