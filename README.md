# paper-lantern-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/wdjanef/paper-lantern-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/wdjanef/paper-lantern-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Paper Lantern Night Fishing 纸灯笼·夜钓** — a lantern-lit fishing game under the Ninth Tower. Three days to earn the tower festival fee: charge your cast, read the bobber's nibbles, strike on the bite, then fight the fish's run-and-rest rhythm — hold to reel, ease off while it runs, keep the tension in the green. The ledger panel never leaves the screen: catch count, creel value and today's log are always visible, so the day's worth is priced in every frame.

- **Three spots** — Reed Bay (fast bites), Deep Pool (night rarities), Bridge Arch (ambush fish), each with its own scenery and species table
- **Day cycle** — dawn → noon → dusk → night changes what swims; rain, fog and breeze change the odds
- **14 species** from Silver Minnow to the legendary Dragon Koi of the Ninth Tower, plus Old Grandpa Turtle, who must be released for luck
- **Fight system** — tension meter with green zone, line-snap and slack-escape rules, fish stamina, distance, leaping shakes, perfect-hook bonus, streak multiplier
- **Shop & journal** — sell the creel, upgrade rod / line / creel / lantern, buy scent dough and glow lures, complete the fish journal
- **Fully offline** — procedural canvas art and synthesised WebAudio (water ambience, splashes, reel clicks), no assets, no network

Controls: hold **SPACE / mouse** to charge, release to cast, press on the red **!** to hook, hold to reel. **1/2/3** spots, **Q** bait, **B** shop, **J** journal, **H** help.

## Run it

```sh
# any static server works; the game is plain files under game/
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Build the judging dossier with `MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22+).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
