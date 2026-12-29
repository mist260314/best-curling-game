# HOUSE CALL — championship curling

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/mist260314/best-curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/mist260314/best-curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A full curling match against **NORD**, an AI skip that reads the house —
for make.fun's **Make the best curling game**
(https://make.fun/bounty/best-curling-game-20261228-2125).

Four ends, six stones a side, hammer rules, blank ends, hog-line
removal, and real scoring: only the team holding shot rock counts.
The granite physics is the game — pebble friction that bites as the
stone dies, spin-driven curl that grows late in the slide, elastic
collisions with tangential grab, and sweeping that melts a film under
the running band so a dying draw carries farther and straighter.
NORD guards when it holds shot rock, draws behind cover, taps back,
and throws full takeout weight when you sit shot.

## Play

Open `game/index.html` in a browser — single file, no build, no network.

- Move the mouse to aim (the dotted guide integrates the real physics)
- **A / D** choose which way the stone curls
- Hold mouse / **SPACE** to charge, release to throw
  (meter marked at guard / draw / takeout weight)
- While your stone slides, hold **SPACE** to **SWEEP**

## Entry program

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Copies `game/` and `screenshots/` to the output directory and writes
`dossier.json`. Before handing in it replays the physics model:
draw weight must stop in the house, sweeping must carry farther and
straighter, curl must bend both ways, guard weight must stop in guard
position, and takeout weight must arrive at the button still hot.
