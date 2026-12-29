# rimebreak-curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/unuserv01-lab/rimebreak-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/unuserv01-lab/rimebreak-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**Rimebreak Curling** — a complete arcade curling game for the desktop
browser, drawn entirely on Canvas with synthesised Web Audio sound.
Foxes (red) versus Orcas (blue) over four ends, eight stones a side,
with a real shot call (draw / take-out / guard), curl preview, power
meter, interactive sweeping that straightens and lengthens the slide,
stone collisions, the free-guard zone, hammer rotation, measured
scoring and extra ends. Play versus three AI difficulties, local
two-player, or the three-leg North Circuit tournament across three
rinks whose ice genuinely plays differently.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080/ — Node 22.18+, no install, no network.
Any static server with `game/` as document root works too.

## Controls

| Action | Mouse | Keyboard |
|---|---|---|
| Mode / opponent / rink | Click options | G / D / R |
| Start, next end | Button | Enter |
| Draw / Take-out / Guard | Click shot call | 1 / 2 / 3 |
| Aim | Click or drag on the ice | ↑ ↓ fine angle |
| Power | Drag the power bar | ← → (Shift = fine) |
| Curl left / right | Curl buttons | Q / E |
| Deliver | DELIVER button | Space |
| Sweep | Hold click while sliding | Hold Space |
| Fast-forward AI | — | F |
| Mute / help / pause | Icons top-right | M / H / P |

Sweeping cuts friction and curl while your sweep energy lasts, so a
light draw can be dragged into the house and a bending stone can be
held straight. The dotted preview shows the unswept line and stops at
first contact.

## Source layout

- `game/src/config.js` — sheet geometry, teams, rinks, tuning
- `game/src/physics.js` — friction, curl, collisions, aim preview
- `game/src/rules.js` — scoring, free guard, hammer, faults
- `game/src/ai.js` — the AI skip's shot selection
- `game/src/render.js` — backdrop, ice, stones, sweepers, trails
- `game/src/hud.js` — scoreboard, control bar, menu, measure screen
- `game/src/input.js` — keyboard and mouse translation
- `game/src/audio.js` — synthesised granite, brush and ice sounds
- `game/src/main.js` — match flow and demo scenes
- `main.ts` — builds `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
