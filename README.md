# Pebble & Hammer — sweep-to-steer curling: 4 rinks, 12 rival skips, 8-end matches, ladder career

[![make.fun bounty](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Rank](https://make.fun/badge/best-curling-game-20261228-2125/TanZhiYu98/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![Reward](https://make.fun/badge/best-curling-game-20261228-2125/TanZhiYu98/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Lead Ember against Glacier. Curl a draw around a guard, freeze against a rival stone, raise your own stone into the rings or drive a takeout through the pack.

![Ember sweeping a draw in the seventh end](screenshots/1-cover.jpg)

## Play

Run `node serve.ts` with Node 22.18 or newer and open [the rink](http://127.0.0.1:8080/) in desktop Chrome. Any static HTTP server rooted at `game/` works. No build, dependencies or external requests. Art and sound are drawn and synthesized locally.

Choose a 4, 6 or 8-end match. In ladder career, beat each of the 12 skips in order to unlock the next. Your browser saves completed rungs on this origin.

| Rink | Ice | Ladder rivals |
| --- | --- | --- |
| Harbourside Club | Keen, with a big late curl | Kit Bell, Vera Holt, Bo Crane |
| Old Mill Pond Hall | Slow with less curl | Tess Vale, Jiro Snow, Mae North |
| Aurora Arena | Fast with moderate curl | Lev Pine, Nia Strand, Otto Glen |
| Glacier Cup Final | Fast with heavy wear | Luz Park, Finn Reed, Ada Frost |

The dashed line previews the unswept run to first contact or rest. Gold marks a stone in the path. During travel, the distance readout estimates how far past or short of the tee the stone would run if you stopped sweeping. Let go early. Used lanes get faster through the match.

| Action | Controls |
| --- | --- |
| Choose | Click, or cycle with arrows and confirm with Enter |
| Aim | Move vertically on the ice or use A and D |
| Turn | Right-click to reverse, Q to curl up or E to curl down |
| Weight | Hold the left button to charge and release to deliver. W and S adjust distance |
| Deliver at current weight | Quick click or Enter |
| Sweep | Hold Space or left button during travel. Hold Shift for a stronger sweep until the gold bar runs out |
| Review | Tab toggles the linescore. R replays the previous delivery between shots |
| Other | H for help, Esc to pause, M for mute, F for fullscreen |

## Scoring

Each team throws eight stones per end. Glacier starts with the hammer, the right to throw last. The team closest to the button scores one point for each stone touching the house that beats the nearest rival. A tied measure for first or an empty house is a blank. The scoring side gives up the hammer. A blank preserves it. Play extra ends to break a match tie.

For the first four deliveries, removing an opposing guard outside the house between the hog and tee lines costs the shot and restores the previous position. This is a simplified free guard rule.

## Checks

Run `node tests/run.mjs` for the simulation tests. The queries in `shots.json` open frozen, seeded scenes. Serve without a shot query for interactive play. Run `MAKEFUN_OUTPUT_DIR=out node main.ts` to copy the static game and captures and produce the dossier.

MIT license
