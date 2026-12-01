# token-radar-makefun

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/kazeokhairan-cyber/token-radar-makefun/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/kazeokhairan-cyber/token-radar-makefun/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

Launch Radar: a token launch radar that reads a sealed DefiLlama snapshot of 758 protocols, ranks the 198 that record no token and are not a wrapped, staked, bridged or exchange product of one that trades, and shows how to farm each one. Every protocol is priced by one stated model — implied value = TVL × category peer multiple (the median market-cap/TVL of live protocols in the same category) × a seven-day growth multiplier × a maturity multiplier for years run with no token — with no name special-cased. The static dashboard (no network, no framework) is sortable and filterable by tier, category, chain and growth, opens a detail view per protocol with the full model breakdown and a seven-step farm plan with costs and times, and keeps protocols whose token already trades in a separate Already trading view at the market's own values. The board covers all 40 watchlist protocols plus 158 early finds below the $50M floor.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input /input/snapshot.json
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=zp9afeqs&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
