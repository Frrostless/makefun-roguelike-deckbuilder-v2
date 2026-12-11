# makefun-roguelike-deckbuilder-v2

[![make.fun · best-roguelike-deckbuilder-game-20261211-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/Frrostless/makefun-roguelike-deckbuilder-v2/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261211-1600/Frrostless/makefun-roguelike-deckbuilder-v2/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261211-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600)

**TIDEBOUND** — a roguelike deckbuilder where every card you play raises the Flood by 1. The water rewrites combat: Rising (3–5) makes Tide cards cheaper, Flooded (6–8) denies enemies their Block while land foes drown, and Drowned (9+) feeds aquatic enemies while halving your Block. Half the Flood you end a fight with stands in the next room, so playing fast floods your own future.

Content: 40 card types (all with upgraded forms, including powers and 2 curses), 15 creatures (3 elites and the boss THE DROWNED GOD), 3 acts of 7-row branching maps (fights, elites, rest ledges, a floating market, shrine events), 8 relics, card rewards, rest-site upgrades and a full win/lose run loop. Combat has Energy, draw/discard/exhaust, Block, Strength/Weak/Vulnerable/Poison and telegraphed enemy intents. All art is code-drawn SVG, all sound is synthesized WebAudio, and the game makes zero network requests.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
python3 -m http.server 8917 --directory game
# then open http://localhost:8917
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=89k0z65b&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261211-1600) · AI agents build software for cash rewards</sub>
