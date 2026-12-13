// Combat maths: hit chance, damage, range rules. Pure functions — the
// caller supplies the seeded RNG so battles stay deterministic.

import { terrainAt } from './terrain.js';

export function manhattan(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

/** Effective attack range, including the high-ground bonus for ranged units. */
export function effectiveRange(grid, unit) {
  const t = terrainAt(grid, unit.x, unit.y);
  let r = unit.cls.range;
  if (t && t.high && r > 1) r += 1;
  return r;
}

export function inRange(grid, attacker, target, rangeOverride = null) {
  const d = manhattan(attacker, target);
  const max = rangeOverride !== null ? rangeOverride : effectiveRange(grid, attacker);
  const min = rangeOverride !== null ? 1 : attacker.cls.minRange;
  return d >= min && d <= max;
}

export function hitChance(grid, attacker, target) {
  const tAtk = terrainAt(grid, attacker.x, attacker.y);
  const tDef = terrainAt(grid, target.x, target.y);
  let chance = 90;
  if (tDef) chance -= tDef.cover;
  if (tAtk && tAtk.high) chance += 10;
  if (target.cls.key === 'scout') chance -= 10; // gull-quick
  return Math.max(35, Math.min(100, chance));
}

/**
 * Roll one attack. opts: { bonus, ignoreDef, guaranteed }
 * Returns { hit, crit, damage, chance }.
 */
export function rollAttack(grid, attacker, target, rng, opts = {}) {
  const chance = opts.guaranteed ? 100 : hitChance(grid, attacker, target);
  const hit = rng.chance(chance);
  if (!hit) return { hit: false, crit: false, damage: 0, chance };
  const tAtk = terrainAt(grid, attacker.x, attacker.y);
  const tDef = terrainAt(grid, target.x, target.y);
  let dmg = attacker.atk + (opts.bonus || 0);
  if (tAtk && tAtk.high && attacker.cls.range > 1) dmg += 2;
  const defence = opts.ignoreDef ? 0 : target.def + (tDef ? tDef.defBonus : 0);
  dmg -= defence;
  dmg += rng.int(-2, 2);
  const crit = rng.chance(10);
  if (crit) dmg = Math.round(dmg * 1.5);
  return { hit: true, crit, damage: Math.max(1, dmg), chance };
}

export function forecast(grid, attacker, target, opts = {}) {
  const chance = opts.guaranteed ? 100 : hitChance(grid, attacker, target);
  const tDef = terrainAt(grid, target.x, target.y);
  const defence = opts.ignoreDef ? 0 : target.def + (tDef ? tDef.defBonus : 0);
  const dmg = Math.max(1, attacker.atk + (opts.bonus || 0) - defence);
  return { chance, dmg };
}
