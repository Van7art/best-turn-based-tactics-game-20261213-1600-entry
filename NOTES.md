# Tidebound Banner — variant A

A complete, original, fully offline turn-based tactics game for the browser.
Banner-knights of a tidal archipelago fight reef raiders across three campaign
missions to reclaim the stolen Tidebound Banner. All art is drawn in code
(canvas + CSS, teal & gold), all sound is synthesized with WebAudio — no
external assets, no network requests.

## How to run

Open `game/index.html` in a browser (or serve the `game/` folder statically).
Optional URL parameters:

- `?seed=anything` — deterministic battle seed (same seed + same choices =
  same rolls). Default `tidebound-banner-1`.
- `?shot=1..4` — deterministic staged scenes for screenshots:
  1. Title / cover art with difficulty select
  2. Mid-battle on Mission 1: move + attack range highlighting, turn-order bar
  3. Mission 2 ability moment: Wave Mage's Tidal Nova on clustered raiders
  4. Campaign victory: banner reclaimed end screen

## Features

- **Grid tactics** on 12×9 maps with terrain that matters: palm forest
  (+20% dodge), reef (+10% dodge, +2 defence), high ground (+1 defence,
  +1 range / +2 damage for ranged), sand, bridges, and deep water that only
  waders (Wave Mage, Gull Scout, Eel Hexer) can cross.
- **6 player classes**, each with distinct move/range/ability:
  Banner Knight (Banner Rally heal), Tide Archer (Piercing Volley),
  Wave Mage (Tidal Nova splash), Reef Lancer (Reef Charge + knockback),
  Mist Cleric (Mending Tide heal), Gull Scout (Gull Dash extra move).
- **5 enemy types** (Raider, Harpooner, Coral Brute, Eel Hexer, Captain Vex)
  driven by a scoring AI: secure kills, focus the wounded, prefer cover and
  high ground, advance otherwise. Enemies use their own abilities.
- **Visible turn-order initiative bar** (fastest acts first), HP/AP pills
  (move + action per activation), ability cooldowns with ★ ready pips.
- **Move + attack range highlighting** simultaneously (teal/red), ability
  targeting in gold, hover combat forecast (hit % and expected damage),
  terrain inspector panel.
- **3 campaign missions** on different maps (Dawn Shoals bridge fight,
  Reef Ambush, Bannerfall Atoll boss fight) with intro/objective text,
  victory/defeat screens, next-mission flow and a campaign-end screen
  with stats (rounds, kills, damage, survivors).
- **Title screen** with painted cover art and **difficulty select**
  (Story / Normal / Hard — scales enemy HP and attack).
- **Combat log**, floating damage numbers (crits called out), hit flashes,
  particles, smooth unit movement, animated water.
- **WebAudio sound effects** (select/move/attack/hit/crit/miss/heal/ability/
  victory/defeat) with mute toggle.
- **Keyboard + mouse**: click to move/attack, arrows/WASD cursor, Enter
  confirm, 1 attack, 2 ability, U undo move, Space end turn, Esc cancel,
  Tab inspect next unit, M mute, H help. Right-click cancels targeting.
- **Undo move** (before acting), Wait, Restart, how-to-play panel.
- **Deterministic seeded RNG** (mulberry32) for all combat rolls.

## Structure

```
game/index.html      page, CSS, UI panels, overlay screens
game/src/rng.js      seeded RNG
game/src/data.js     unit classes, abilities, difficulties
game/src/terrain.js  terrain rules + 3 mission maps
game/src/combat.js   hit/damage/range maths
game/src/ai.js       enemy decision scoring
game/src/audio.js    WebAudio synth SFX
game/src/render.js   canvas art: terrain, units, cover painting
game/src/input.js    mouse/keyboard → tiles & actions
game/src/main.js     game state, turn flow, abilities, campaign, ?shot staging
```

## Design notes

- Individual initiative (not side phases) makes speed a real stat: the Gull
  Scout (12) and Captain Vex (11) act before the Coral Brute (4), so killing
  or healing *before* a dangerous activation is a core decision.
- Archer minimum range 2 and high-ground range bonus reward positioning;
  the Mission 1 bridge is a deliberate chokepoint the Knight can hold while
  the Archer/Mage fire across the channel.
- Enemy AI is deterministic given the board (no RNG in target choice), which
  keeps seeded runs reproducible and losses feel fair.
