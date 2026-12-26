# BotArena

[![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/chixianci/botarena-delivery-duels/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/chixianci/botarena-delivery-duels/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

An offline workbench for sealed-bid delivery bots. Open **[game/index.html](game/index.html)** in desktop Chrome from a local copy of the repository. No installation, build, server or internet connection is needed.

![A live duel between Pace v2 and Dice](screenshots/1-arena.png)

## Reproduce a decision

1. Choose **Pace v2** and **Dice**, enter seed **2048**, then choose **New duel**. Use Space to play or pause, arrows to step, Home to reset the cursor and End to finish.
2. In **Replay**, click leg 1, order 10. Both bid 9 on two units. Seat 1 wins and scores 3. The full log hash is `40BB7508`. Select order 10 in the second leg to inspect the other seat assignment.
3. In **Leaderboard**, every pair plays one complete duel on a shared seed. Click a rival in any row to open the fixture. Average score means total points scored per two-leg duel. League points are 3 for a win, 1 for a draw and 0 for a loss.
4. **Compare** runs each version against the first three other strategies in registration order. Enter up to 12 comma-separated seeds. Duplicate seeds are counted once. The difference is Y minus X, summed over every match. Filter by rival and open either outcome to switch between versions on the same decision.

## Mechanics

A seed is an unsigned 32-bit integer. Each leg starts with 24 units per bot. Both see the same 30 orders in both legs, with sizes 1–5 and ceilings 8–28. Bids are simultaneous. An integer must exceed three times the size, fit the ceiling and come from a bot with enough free capacity. The lowest valid bid wins, with seat 1 taking ties. If neither qualifies, nobody spends or scores. Only the winner spends the units and receives its own bid less cost. The second leg swaps seats. Combined scores decide the duel, including a draw for equal totals.

## Add a strategy

Append a pure function to [game/bots.js](game/bots.js) and reload. Keep its unique name short (up to 17 ASCII letters, digits, spaces or hyphens, starting with a letter). Bots join all selectors and the league automatically.

```js
registerBot('Glide', 'One point of profit', state => {
  const { cost, ceiling, size, capacity } = state;
  if (size > capacity || cost >= ceiling) return null;
  return cost + 1;
});
```

The frozen state contains `order` (1–30), `left` (including this order), `size`, `cost`, `ceiling`, own `capacity` and a reproducible uniform `random` value in [0, 1). This last value comes from a stream separate from the orders, matched across legs and strategies. Never use time, mutable shared state or Math.random(). Strategies are trusted local code. Return an integer or null to pass. Impossible orders are rejected before calling the strategy.

**Developer** exports JSON with the seed, player names, every frame, final totals, result and eight-digit FNV-1a fingerprint of the compact log. Import validates the complete log by replaying the named strategies with the same seed. Keep key order intact. Editing a bot may invalidate its older logs. Save distinct versions under separate names. Recent duels retain up to 12 configurations when browser storage is available.

## Check and package

Run `node test.cjs` for deterministic engine and analysis tests. Run `node main.ts` on Node 22.18+ with an empty writable `MAKEFUN_OUTPUT_DIR` (defaults to `/output`). It copies the static game and four real Chrome captures and builds the canonical dossier using make.fun’s unchanged kit library in `vendor/makefun-game.ts`. No third-party runtime packages are used by the browser.

[MIT license](LICENSE) · [BotArena bounty](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

