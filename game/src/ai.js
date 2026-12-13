// Enemy AI: pick a destination tile and a target for one activation.
// Scoring favours: being able to attack, finishing weak targets, good
// terrain (reef/forest/high ground), and closing distance otherwise.

import { terrainAt } from './terrain.js';
import { manhattan, inRange, forecast } from './combat.js';

export function chooseAiAction(grid, unit, units, reachable) {
  const foes = units.filter((u) => u.alive && u.side !== unit.side);
  if (!foes.length) return { moveTo: null, target: null, useAbility: false };

  const abilityReady = unit.cooldown <= 0 && unit.cls.ability.kind === 'enemy';
  const abilityRange = unit.cls.ability.range || unit.cls.range;

  // Candidate standing tiles: current tile + every reachable tile.
  const spots = [{ x: unit.x, y: unit.y, cost: 0 }];
  for (const [key, cost] of reachable) {
    const [x, y] = key.split(',').map(Number);
    if (x !== unit.x || y !== unit.y) spots.push({ x, y, cost });
  }

  let best = null;
  for (const spot of spots) {
    const ghost = { ...unit, x: spot.x, y: spot.y };
    const t = terrainAt(grid, spot.x, spot.y);
    const terrainScore = t ? t.cover * 0.15 + t.defBonus * 2 + (t.high ? 3 : 0) : 0;

    for (const foe of foes) {
      const canHit = inRange(grid, ghost, foe);
      const canAbility = abilityReady && manhattan(ghost, foe) <= abilityRange;
      if (!canHit && !canAbility) continue;
      const f = forecast(grid, ghost, foe, canAbility && !canHit ? { bonus: 5 } : {});
      let score = 100 + f.dmg * 3 + f.chance * 0.2 + terrainScore - spot.cost;
      if (f.dmg >= foe.hp) score += 80;                 // secure the kill
      score += (1 - foe.hp / foe.maxHp) * 25;            // focus the wounded
      if (foe.cls.key === 'cleric' || foe.cls.key === 'mage') score += 10;
      if (!best || score > best.score) {
        best = { score, moveTo: spot, target: foe, useAbility: canAbility && (f.dmg >= foe.hp || !canHit) };
      }
    }

    // No attack from here: score by closing on the nearest foe.
    const nearest = Math.min(...foes.map((f) => manhattan(spot, f)));
    const advanceScore = 40 - nearest * 6 + terrainScore - spot.cost * 0.5;
    if (!best || advanceScore > best.score) {
      // Only keep an advance plan if it beats every attack plan found so far
      // (attack plans start at 100+, so this rarely overrides one).
      if (!best || best.score < 100) {
        best = { score: advanceScore, moveTo: spot, target: null, useAbility: false };
      }
    }
  }

  if (!best) return { moveTo: null, target: null, useAbility: false };
  const moveTo = best.moveTo && (best.moveTo.x !== unit.x || best.moveTo.y !== unit.y)
    ? { x: best.moveTo.x, y: best.moveTo.y } : null;
  return { moveTo, target: best.target, useAbility: best.useAbility };
}
