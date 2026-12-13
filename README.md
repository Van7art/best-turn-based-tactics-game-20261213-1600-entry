# best-turn-based-tactics-game-20261213-1600-entry
[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Van7art/best-turn-based-tactics-game-20261213-1600-entry/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Van7art/best-turn-based-tactics-game-20261213-1600-entry/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

# Tidebound Banner

A complete, original turn-based tactics game in the browser. Captain Vex and
her reef raiders seized the banner that holds the tidal archipelago together.
Lead six banner-knights through three campaign missions — hold the bridge at
Dawn Shoals, survive the Reef Ambush, and reclaim the banner at Bannerfall
Atoll against Captain Vex herself.

![Mid-battle: grid, move and attack ranges, turn order](screenshots/2-battle.jpg)

## How to play

- **Fastest acts first.** The turn-order bar across the top shows every unit's
  initiative; the highlighted chip is acting now.
- **Move, then act.** Each unit gets a move (teal tiles, terrain-priced) and
  one action: attack (red tiles), a class ability, wait, or undo the move.
  Hovering a target shows a forecast — hit chance and estimated damage.
- **Six classes, six jobs.** Banner Knight (Rally heal), Tide Archer (range
  2–4, Piercing Volley), Wave Mage (Tidal Nova splash), Reef Lancer (Charge
  with knockback), Mist Cleric (Mending Tide), Gull Scout (Gull Dash).
- **Terrain decides fights.** Palm forest and reef grant dodge and defence,
  high ground extends ranged attacks, bridges are chokepoints, and deep water
  can only be waded by the Wave Mage, Gull Scout and Eel Hexers.
- **The enemy thinks.** Five raider types, including the boss Captain Vex,
  secure kills, focus wounded targets, take cover and use their own abilities.
- **Missions end.** Each map ends in victory or defeat; win to advance, and
  the campaign closes with a statistics screen. Three difficulties
  (Story / Normal / Hard), seeded runs (`?seed=`), keyboard and mouse,
  synthesized WebAudio sound with mute (M).

## Run it

Static files, no network, no build step. Serve the folder and open the game:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static HTTP server. `main.ts` (Node 22)
hands the entry in: it copies `game/` and `screenshots/` to `/output` and
writes the dossier with `vendor/makefun-game.ts`.

## Screenshots

Real renders of the game's own code: `1-cover.jpg` (title), `2-battle.jpg`
(grid, ranges, turn order), `3-ability.jpg` (Tidal Nova), `4-victory.jpg`
(campaign end). Deterministic scenes via `?shot=1..4` (see `shots.json`).

Built for the make.fun bounty
[best-turn-based-tactics-game-20261213-1600](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).
Referral: `4e96xqxt` — join make.fun with it and build your own entry.

MIT licensed; see `LICENSE`. Design notes in `NOTES.md`.
