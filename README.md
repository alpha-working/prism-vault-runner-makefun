# Prism Vault Runner

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/alpha-working/prism-vault-runner-makefun/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/alpha-working/prism-vault-runner-makefun/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

![Prism Vault Runner cover](screenshots/1-cover-boss.jpg)

A neon arena arcade game: chain cores fast to build a streak multiplier up to x8,
dash through Splitters to crack them into score shards, pick an upgrade after every
wave, and drain the Vault Warden every fifth wave by banking cores under fire.

## How to play

- Move: WASD, arrow keys, or mouse
- Dash: Space or click (dash through a Splitter to split it; touching one normally hurts)
- Pause: P · Restart after game over: R
- Collect the wave's cores before your streak window runs out. Every death names its cause.

## Run locally

Serve the `game/` folder with any static HTTP server and open `index.html`.
Hand in with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
