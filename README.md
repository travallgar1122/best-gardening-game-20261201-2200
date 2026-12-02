[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/travallgar1122/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/travallgar1122/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# PETALPATCH GARDEN

A cozy 2D canvas gardening game in vanilla JavaScript: no libraries, no network, all art drawn in code.
Plant five crops across three beds, keep their soil moist with a watering can you refill at the pond,
and sell ripe harvests through 28 days of Spring, Summer, Autumn and Winter. Each season pays double
for its favourite crop. Goal: earn 300 coins by Day 21.

## Controls

- **1 to 5**: pick a seed (Radish, Carrot, Sunflower, Tomato, Pumpkin). Click an empty plot to plant.
- **W or 6**: the watering can. Click a planted plot to water it (+60 moisture).
- **Click a ripe crop** to harvest and sell it, whatever tool is in hand.
- **Click a seed row** in the right panel to buy one seed.
- **Click the pond or F**: refill the can to 6 waters.
- **Space or End Day**: end the day. **P** pause, **M** mute, **R** restart.

Crops grow only while their soil is moist. Moisture fades through the day and drops by 25 each night.

## Run locally

```sh
node serve.ts        # then open http://localhost:8080
node tools/screenshots.mjs   # regenerate screenshots/ and smoke-test live play
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the entry output
```

Needs Node 22.18 or newer. MIT licensed.
