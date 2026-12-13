// Tidebound Banner — game state, turn flow, abilities, campaign, staging.
// Banner-knights of the tidal archipelago vs. the reef raiders.

import { makeRng } from './rng.js';
import { CLASSES, DIFFICULTIES } from './data.js';
import { COLS, ROWS, MISSIONS, parseMap, terrainAt, moveCost } from './terrain.js';
import { manhattan, inRange, effectiveRange, rollAttack, forecast } from './combat.js';
import { chooseAiAction } from './ai.js';
import { SoundFX } from './audio.js';
import { TILE, drawScene, drawCover } from './render.js';
import { attachInput } from './input.js';

const $ = (id) => document.getElementById(id);
const canvas = $('gameCanvas');
const ctx = canvas.getContext('2d');
const sfx = new SoundFX();
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = params.get('seed') || 'tidebound-banner-1';
$('seedLabel').textContent = SEED;

const HERO_NAMES = {
  knight: 'Ser Brine', archer: 'Wren Tidebow', mage: 'Maera Wavecall',
  lancer: 'Coral Jack', cleric: 'Sister Mist', scout: 'Pip Gullwing',
};

const state = {
  screen: 'title', // title | battle | victory | defeat | campaignEnd
  difficulty: 'normal',
  missionIdx: 0,
  grid: parseMap(MISSIONS[0].map),
  units: [],
  queue: [],
  turnIdx: 0,
  round: 1,
  mode: 'move', // move | attack | ability
  moveTiles: new Map(),
  targetTiles: new Set(),
  hover: null,
  cursor: { x: 1, y: 4 },
  inspectId: null,
  floaters: [],
  particles: [],
  log: [],
  busy: false,
  undoSnapshot: null,
  rng: makeRng(SEED),
  stats: { kills: 0, damage: 0, activations: 0 },
  token: 0,
  shot: SHOT,
};

let nextId = 1;

function makeUnit(clsKey, x, y) {
  const cls = CLASSES[clsKey];
  const diff = DIFFICULTIES[state.difficulty];
  const isEnemy = cls.side === 'enemy';
  const maxHp = Math.round(cls.hp * (isEnemy ? diff.enemyHp : 1));
  return {
    id: nextId++, cls, side: cls.side, x, y, rx: x, ry: y,
    name: HERO_NAMES[clsKey] || cls.name,
    hp: maxHp, maxHp,
    atk: cls.atk + (isEnemy ? diff.enemyAtk : 0),
    def: cls.def,
    cooldown: 0, hasMoved: false, hasActed: false, done: false,
    extraMove: 0, moveCap: null, alive: true, flashUntil: 0,
  };
}

function activeUnit() {
  return state.queue[state.turnIdx] || null;
}
function unitAt(x, y) {
  return state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
function log(text, cls = '') {
  state.log.push({ text, cls });
  if (state.log.length > 80) state.log.shift();
}
function floater(unit, text, color, size = 21, persistent = false) {
  state.floaters.push({
    x: unit.x * TILE + TILE / 2, y: unit.y * TILE + 6,
    text, color, size, life: 1300, persistent,
  });
}
function burst(x, y, color, n = 16, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const v = speed * (0.35 + Math.random() * 0.75);
    state.particles.push({
      x: x * TILE + TILE / 2, y: y * TILE + TILE / 2,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 55,
      size: 2 + Math.random() * 3.2, color,
      life: 520 + Math.random() * 380, maxLife: 900,
    });
  }
}

/* ---------------- movement ---------------- */

function reachable(unit) {
  const allowance = unit.moveCap !== null ? unit.moveCap : unit.cls.move + unit.extraMove;
  const dist = new Map([[`${unit.x},${unit.y}`, 0]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    if (cur.cost > dist.get(`${cur.x},${cur.y}`)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const step = moveCost(state.grid, nx, ny, unit.cls);
      if (!isFinite(step)) continue;
      const occupant = unitAt(nx, ny);
      if (occupant && occupant.side !== unit.side) continue; // enemies block
      const cost = cur.cost + step;
      if (cost > allowance) continue;
      const key = `${nx},${ny}`;
      if (cost < (dist.get(key) ?? Infinity)) {
        dist.set(key, cost);
        frontier.push({ x: nx, y: ny, cost });
      }
    }
  }
  // Destinations must be unoccupied (allies may be passed through).
  for (const key of [...dist.keys()]) {
    const [x, y] = key.split(',').map(Number);
    const occ = unitAt(x, y);
    if (occ && occ.id !== unit.id) dist.delete(key);
  }
  dist.delete(`${unit.x},${unit.y}`);
  return dist;
}

function attackTiles(unit) {
  const tiles = new Set();
  for (const foe of state.units) {
    if (foe.alive && foe.side !== unit.side && inRange(state.grid, unit, foe)) {
      tiles.add(`${foe.x},${foe.y}`);
    }
  }
  return tiles;
}

function abilityTiles(unit) {
  const ab = unit.cls.ability;
  const tiles = new Set();
  if (ab.kind === 'enemy') {
    for (const foe of state.units) {
      if (foe.alive && foe.side !== unit.side && manhattan(unit, foe) <= ab.range) {
        tiles.add(`${foe.x},${foe.y}`);
      }
    }
  } else if (ab.kind === 'ally') {
    for (const ally of state.units) {
      if (ally.alive && ally.side === unit.side && manhattan(unit, ally) <= ab.range) {
        tiles.add(`${ally.x},${ally.y}`);
      }
    }
  } else if (ab.kind === 'tile') {
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (manhattan(unit, { x, y }) <= ab.range) tiles.add(`${x},${y}`);
      }
    }
  }
  return tiles;
}

function refreshHighlights() {
  const unit = activeUnit();
  state.moveTiles = new Map();
  state.targetTiles = new Set();
  if (state.screen !== 'battle' || !unit || unit.side !== 'player' || state.busy) return;
  if (!unit.hasMoved) state.moveTiles = reachable(unit);
  if (unit.hasActed) return;
  state.targetTiles = state.mode === 'ability' ? abilityTiles(unit) : attackTiles(unit);
}

/* ---------------- combat actions ---------------- */

function damageUnit(target, amount, source) {
  target.hp -= amount;
  target.flashUntil = performance.now() + 220;
  if (source && source.side === 'player') state.stats.damage += amount;
  if (target.hp <= 0 && target.alive) {
    target.hp = 0;
    target.alive = false;
    burst(target.x, target.y, target.side === 'player' ? '#f2c14e' : '#ff8fa3', 26, 170);
    sfx.death();
    log(`💀 ${target.name} (${target.cls.name}) is defeated!`, target.side === 'player' ? 'bad' : 'good');
    if (target.side === 'enemy') state.stats.kills++;
  }
}

function strike(attacker, target, opts = {}) {
  const label = opts.label || 'attacks';
  const res = rollAttack(state.grid, attacker, target, state.rng, opts);
  sfx.attack();
  if (!res.hit) {
    floater(target, 'MISS', '#cfe8ff', 18);
    sfx.miss();
    log(`${attacker.name} ${label} ${target.name} — missed! (${res.chance}% to hit)`, 'bad');
    return res;
  }
  damageUnit(target, res.damage, attacker);
  floater(target, res.crit ? `-${res.damage} CRIT!` : `-${res.damage}`,
    res.crit ? '#ffd166' : '#ff5964', res.crit ? 26 : 22);
  burst(target.x, target.y, res.crit ? '#ffd166' : '#ff8fa3', res.crit ? 22 : 13);
  if (res.crit) sfx.crit(); else sfx.hit();
  log(`${attacker.name} ${label} ${target.name} for ${res.damage}${res.crit ? ' — CRITICAL!' : ''} (${Math.ceil(target.hp)}/${target.maxHp} HP left)`,
    attacker.side === 'player' ? 'good' : 'bad');
  return res;
}

function healUnit(target, amount, sourceName) {
  const healed = Math.min(amount, target.maxHp - target.hp);
  target.hp += healed;
  floater(target, `+${healed}`, '#7bf1a8', 21);
  burst(target.x, target.y, '#7bf1a8', 14, 90);
  sfx.heal();
  log(`${sourceName} restores ${healed} HP to ${target.name} (${Math.ceil(target.hp)}/${target.maxHp}).`, 'good');
}

function moveUnitTo(unit, x, y) {
  state.undoSnapshot = { unitId: unit.id, x: unit.x, y: unit.y, extraMove: unit.extraMove, moveCap: unit.moveCap };
  unit.x = x; unit.y = y;
  unit.hasMoved = true;
  unit.extraMove = 0;
  unit.moveCap = null;
  state.cursor = { x, y };
  sfx.move();
  const t = terrainAt(state.grid, x, y);
  log(`${unit.name} moves to ${t.name.toLowerCase()}.`);
}

function useAbility(unit, tile) {
  const ab = unit.cls.ability;
  unit.cooldown = ab.cooldown;
  unit.hasActed = true;
  state.mode = 'move';
  sfx.ability();
  log(`★ ${unit.name} uses ${ab.name}!`, 'gold');

  if (unit.cls.key === 'knight') { // Banner Rally
    burst(unit.x, unit.y, '#ffe8a3', 24, 150);
    for (const ally of state.units) {
      if (ally.alive && ally.side === 'player' && ally.hp < ally.maxHp && manhattan(unit, ally) <= 2) {
        healUnit(ally, 6, 'Banner Rally');
      }
    }
  } else if (unit.cls.key === 'scout') { // Gull Dash
    unit.hasMoved = false;
    unit.moveCap = 4;
    state.undoSnapshot = null;
    floater(unit, 'DASH!', '#ffe8a3', 20);
    log('Pip can move again — up to 4 extra tiles.', 'gold');
  } else if (ab.kind === 'ally') { // Mending Tide
    const target = unitAt(tile.x, tile.y);
    if (target) healUnit(target, 12, unit.name);
  } else if (ab.kind === 'tile') { // Tidal Nova / Storm Flask
    burst(tile.x, tile.y, '#7fe7dc', 34, 210);
    let hitAny = false;
    for (const foe of state.units.slice()) {
      if (foe.alive && foe.side !== unit.side && manhattan(tile, foe) <= 1) {
        hitAny = true;
        strike(unit, foe, { bonus: 4, label: `blasts with ${ab.name} —` });
      }
    }
    if (!hitAny) log('The blast churns empty water.', 'bad');
  } else if (ab.kind === 'enemy') {
    const target = unitAt(tile.x, tile.y);
    if (!target) return;
    if (unit.cls.key === 'archer') {
      strike(unit, target, { bonus: 4, ignoreDef: true, label: 'pierces' });
    } else if (unit.cls.key === 'lancer') {
      // Charge: step adjacent first, then strike with knockback.
      const spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }))
        .filter((p) => p.x >= 0 && p.y >= 0 && p.x < COLS && p.y < ROWS
          && isFinite(moveCost(state.grid, p.x, p.y, unit.cls)) && !unitAt(p.x, p.y))
        .sort((a, b) => manhattan(unit, a) - manhattan(unit, b));
      if (spots.length) { unit.x = spots[0].x; unit.y = spots[0].y; }
      const res = strike(unit, target, { bonus: 6, label: 'charges' });
      if (res.hit && target.alive) {
        const dx = Math.sign(target.x - unit.x), dy = Math.sign(target.y - unit.y);
        const nx = target.x + dx, ny = target.y + dy;
        if (nx >= 0 && ny >= 0 && nx < COLS && ny < ROWS && !unitAt(nx, ny)
          && isFinite(moveCost(state.grid, nx, ny, target.cls))) {
          target.x = nx; target.y = ny;
          log(`${target.name} is knocked back!`, 'gold');
        }
      }
    } else {
      strike(unit, target, { bonus: 5, label: `uses ${ab.name} on` });
    }
  }
  afterAction();
}

function afterAction() {
  refreshHighlights();
  updateUI();
  checkEnd();
}

/* ---------------- turn flow ---------------- */

function buildQueue() {
  state.queue = state.units
    .filter((u) => u.alive)
    .slice()
    .sort((a, b) => b.cls.speed - a.cls.speed
      || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
}

function startRound() {
  state.round++;
  for (const u of state.units) u.done = false;
  buildQueue();
  state.turnIdx = 0;
  log(`— Round ${state.round} — the tide turns.`, 'gold');
  startActivation();
}

function startActivation() {
  if (state.screen !== 'battle') return;
  // Skip the fallen.
  while (state.turnIdx < state.queue.length && !state.queue[state.turnIdx].alive) state.turnIdx++;
  if (state.turnIdx >= state.queue.length) { startRound(); return; }
  const unit = activeUnit();
  unit.hasMoved = false;
  unit.hasActed = false;
  unit.extraMove = 0;
  unit.moveCap = null;
  if (unit.cooldown > 0) unit.cooldown--;
  state.mode = 'move';
  state.undoSnapshot = null;
  state.inspectId = null;
  state.cursor = { x: unit.x, y: unit.y };
  state.stats.activations++;
  sfx.turn();
  refreshHighlights();
  updateUI();
  if (unit.side === 'enemy' && !state.shot) {
    state.busy = true;
    refreshHighlights(); updateUI();
    const token = state.token;
    setTimeout(() => { if (token === state.token) runAi(unit, token); }, 620);
  }
}

function endActivation() {
  const unit = activeUnit();
  if (unit) unit.done = true;
  state.turnIdx++;
  if (checkEnd()) return;
  startActivation();
}

function runAi(unit, token) {
  if (!unit.alive || state.screen !== 'battle') { state.busy = false; endActivation(); return; }
  const plan = chooseAiAction(state.grid, unit, state.units, reachable(unit));
  const finish = () => {
    if (token !== state.token) return;
    state.busy = false;
    endActivation();
  };
  const act = () => {
    if (token !== state.token) return;
    if (plan.target && plan.target.alive) {
      if (plan.useAbility && unit.cooldown <= 0) {
        useAbility(unit, { x: plan.target.x, y: plan.target.y });
      } else if (inRange(state.grid, unit, plan.target)) {
        unit.hasActed = true;
        strike(unit, plan.target);
        afterAction();
      }
    }
    setTimeout(finish, 520);
  };
  if (plan.moveTo) {
    unit.x = plan.moveTo.x; unit.y = plan.moveTo.y;
    unit.hasMoved = true;
    sfx.move();
    log(`${unit.name} (${unit.cls.name}) advances.`);
    updateUI();
    setTimeout(act, 560);
  } else {
    setTimeout(act, 320);
  }
}

function checkEnd() {
  if (state.screen !== 'battle') return false;
  const enemiesLeft = state.units.some((u) => u.alive && u.side === 'enemy');
  const playersLeft = state.units.some((u) => u.alive && u.side === 'player');
  if (enemiesLeft && playersLeft) return false;
  const token = state.token;
  setTimeout(() => {
    if (token !== state.token || state.screen !== 'battle') return;
    if (!enemiesLeft) showVictory();
    else showDefeat();
  }, 750);
  return true;
}

/* ---------------- missions & screens ---------------- */

function setupMission(idx) {
  state.token++;
  state.missionIdx = idx;
  const mission = MISSIONS[idx];
  state.grid = parseMap(mission.map);
  nextId = 1;
  state.units = [
    ...mission.players.map(([k, x, y]) => makeUnit(k, x, y)),
    ...mission.enemies.map(([k, x, y]) => makeUnit(k, x, y)),
  ];
  // Number duplicate enemy names for the log.
  const counts = {};
  for (const u of state.units) {
    if (u.side === 'enemy' && u.cls.key !== 'captain') {
      counts[u.cls.key] = (counts[u.cls.key] || 0) + 1;
      u.name = `${u.cls.name} ${counts[u.cls.key]}`;
    }
  }
  state.round = 0;
  state.busy = false;
  state.floaters = [];
  state.particles = [];
  state.rng = makeRng(`${SEED}:${idx}:${state.difficulty}`);
  buildQueue();
  state.turnIdx = 0;
  $('missionTitle').textContent = mission.name;
  $('objective').textContent = `🎯 ${mission.objective}`;
}

function beginBattle(idx, intro = true) {
  setupMission(idx);
  state.screen = 'battle';
  state.log = [];
  $('overlay').classList.remove('show');
  if (intro) {
    log(MISSIONS[idx].intro, 'gold');
    log(`Objective: ${MISSIONS[idx].objective}`);
  }
  startRound();
}

function showOverlay({ kicker, title, text, stats = '', btn, showDiff = false }) {
  $('overlayKicker').textContent = kicker;
  $('overlayTitle').innerHTML = title;
  $('overlayText').textContent = text;
  $('overlayStats').innerHTML = stats;
  $('overlayBtn').textContent = btn;
  $('diffRow').style.display = showDiff ? 'flex' : 'none';
  $('overlayHelpBtn').style.display = showDiff ? '' : 'none';
  $('overlay').classList.add('show');
}

function showTitle() {
  state.screen = 'title';
  setupMission(0);
  state.log = [{ text: 'The reef raiders have stolen the Tidebound Banner. Six banner-knights answer the call.', cls: 'gold' }];
  const knight = state.units.find((u) => u.cls.key === 'knight');
  state.inspectId = knight ? knight.id : null;
  showOverlay({
    kicker: 'A TURN-BASED TACTICS TALE OF THE TIDAL ARCHIPELAGO',
    title: 'Tidebound<br>Banner',
    text: 'Captain Vex and her reef raiders seized the banner that holds the archipelago together. '
      + 'Lead six banner-knights through 3 missions — hold bridges, use reef and high ground, '
      + 'and mind the turn order. Fastest acts first.',
    btn: '⚑ Begin the Campaign',
    showDiff: true,
  });
  updateUI();
}

function campaignStats() {
  const survivors = state.units.filter((u) => u.alive && u.side === 'player').length;
  return `Rounds fought: <b>${state.round}</b> · Raiders defeated: <b>${state.stats.kills}</b>`
    + ` · Damage dealt: <b>${state.stats.damage}</b> · Knights standing: <b>${survivors}/6</b>`
    + ` · Difficulty: <b>${DIFFICULTIES[state.difficulty].label}</b>`;
}

function showVictory() {
  const last = state.missionIdx >= MISSIONS.length - 1;
  state.screen = last ? 'campaignEnd' : 'victory';
  state.turnIdx = state.queue.length; // nobody is acting on the end screen
  state.moveTiles = new Map();
  state.targetTiles = new Set();
  sfx.victory();
  for (const u of state.units) {
    if (u.alive && u.side === 'player') burst(u.x, u.y, '#ffe8a3', 18, 150);
  }
  log(last ? '🏆 The Tidebound Banner flies again!' : '🏆 Mission complete!', 'gold');
  showOverlay({
    kicker: last ? 'CAMPAIGN COMPLETE' : 'MISSION COMPLETE',
    title: last ? 'Banner<br>Reclaimed!' : 'Victory!',
    text: last
      ? 'Captain Vex flees with the ebb tide. Ser Brine plants the Tidebound Banner on Bannerfall Atoll, '
        + 'and every island in the archipelago answers with bells. The tide is yours, banner-bearer.'
      : `${MISSIONS[state.missionIdx].name} is won. The squad catches its breath, mends its cloaks, `
        + 'and sails on with the turning tide.',
    stats: campaignStats(),
    btn: last ? '⟲ Play the Campaign Again' : `Sail to ${MISSIONS[state.missionIdx + 1].name.split('—')[1].trim()} ▸`,
  });
  updateUI();
}

function showDefeat() {
  state.screen = 'defeat';
  state.turnIdx = state.queue.length;
  state.moveTiles = new Map();
  state.targetTiles = new Set();
  sfx.defeat();
  log('☠ The banner falls… this time.', 'bad');
  showOverlay({
    kicker: 'MISSION FAILED',
    title: 'The Tide<br>Takes All',
    text: 'Your squad is scattered across the shoals. But tides always return — '
      + 'regroup, rethink the terrain, and try the mission again.',
    stats: campaignStats(),
    btn: '⟲ Retry This Mission',
  });
  updateUI();
}

/* ---------------- UI ---------------- */

function unitCardHTML(u) {
  if (!u) return 'No battle yet.';
  const frac = Math.max(0, (u.hp / u.maxHp) * 100);
  const isActive = activeUnit() && activeUnit().id === u.id && state.screen === 'battle';
  const ab = u.cls.ability;
  return `
    <div class="uClass">${u.side === 'player' ? '⚑ Banner-knight' : '☠ Reef raider'} · ${u.cls.name}${isActive ? ' · acting now' : ''}</div>
    <div class="uName">${u.cls.glyph} ${u.name}</div>
    <div class="hpBar"><div class="hpFill ${frac < 30 ? 'low' : ''}" style="width:${frac}%"></div></div>
    <div class="hpRow"><span>HP <b style="color:#fff">${Math.ceil(u.hp)} / ${u.maxHp}</b>
      · on ${terrainAt(state.grid, u.x, u.y).name.toLowerCase()} · ⚡ speed ${u.cls.speed}</span>
    ${isActive && u.side === 'player' ? `
      <span class="apPill ${u.hasMoved ? 'spent' : ''}">👣 Move ${u.hasMoved ? 'spent' : 'ready'}</span>
      <span class="apPill ${u.hasActed ? 'spent' : ''}">⚔ Action ${u.hasActed ? 'spent' : 'ready'}</span>` : ''}
    </div>
    <div class="statGrid">
      <div class="stat"><b>${u.atk}</b><span>Attack</span></div>
      <div class="stat"><b>${u.def}</b><span>Defence</span></div>
      <div class="stat"><b>${u.moveCap !== null ? u.moveCap : u.cls.move + u.extraMove}</b><span>Move</span></div>
      <div class="stat"><b>${u.cls.minRange}–${effectiveRange(state.grid, u)}</b><span>Range</span></div>
    </div>
    <div id="abilityDesc"><b style="color:#ffe8a3">★ ${ab.name}</b>
      (${u.cooldown > 0 ? `ready in ${u.cooldown} round${u.cooldown > 1 ? 's' : ''}` : 'ready'}, cooldown ${ab.cooldown}): ${ab.desc}</div>`;
}

function updateUI() {
  // Initiative bar.
  const order = state.queue.length ? state.queue : state.units;
  const act = activeUnit();
  $('roundNum').textContent = state.screen === 'title' ? '—' : `Round ${Math.max(1, state.round)}`;
  const CHIP_NAMES = { raider: 'Raider', harpooner: 'Harpoon', brute: 'Brute', hexer: 'Hexer', captain: 'Vex' };
  $('initiative').innerHTML = order.map((u) => {
    const cls = ['chip', u.side, u.alive ? '' : 'dead',
      act && u.id === act.id && state.screen === 'battle' ? 'active' : '',
      u.done && (!act || u.id !== act.id) ? 'done' : ''].join(' ');
    const label = CHIP_NAMES[u.cls.key] || u.name.split(' ')[0];
    return `<div class="${cls}" title="${u.name} (${u.cls.name}) — speed ${u.cls.speed}, ${Math.ceil(u.hp)}/${u.maxHp} HP">
      <span class="dot" style="background:${u.cls.color}">${u.cls.glyph}</span>
      ${label} <span class="spd">⚡${u.cls.speed}</span></div>`;
  }).join('');

  const shown = state.units.find((u) => u.id === state.inspectId) || act || state.units[0];
  $('unitBody').innerHTML = unitCardHTML(shown);

  // Buttons.
  const myTurn = state.screen === 'battle' && act && act.side === 'player' && !state.busy;
  $('btnAttack').disabled = !myTurn || act.hasActed;
  $('btnAttack').classList.toggle('armed', state.mode === 'attack');
  const abBtn = $('btnAbility');
  const labelUnit = act && act.side === 'player' ? act
    : shown && shown.side === 'player' ? shown : null;
  if (labelUnit) {
    abBtn.innerHTML = `★ ${labelUnit.cls.ability.name}<small>${labelUnit.cooldown > 0
      ? `cooldown ${labelUnit.cooldown} round${labelUnit.cooldown > 1 ? 's' : ''}` : 'ready · key 2'}</small>`;
  }
  abBtn.disabled = !myTurn || act.hasActed || act.cooldown > 0;
  abBtn.classList.toggle('armed', state.mode === 'ability');
  $('btnUndo').disabled = !myTurn || !state.undoSnapshot || act.hasActed;
  $('btnWait').disabled = !myTurn;
  $('btnEnd').disabled = !myTurn;
  $('btnMute').textContent = sfx.muted ? '🔇 Muted (M)' : '🔊 Sound (M)';

  // Log.
  const logEl = $('log');
  logEl.innerHTML = state.log.slice(-40)
    .map((e) => `<div class="${e.cls}">${e.text}</div>`).join('');
  logEl.scrollTop = logEl.scrollHeight;
  updateForecast();
}

function updateForecast() {
  const el = $('forecast');
  const unit = activeUnit();
  if (state.screen !== 'battle' || !unit || unit.side !== 'player' || !state.hover) {
    el.textContent = state.screen === 'battle' && unit && unit.side === 'player'
      ? (state.mode === 'ability'
        ? `★ ${unit.cls.ability.name}: click a gold tile.`
        : 'Teal = move · Red = attack target. Hover a foe for a forecast.')
      : '';
    return;
  }
  const target = unitAt(state.hover.x, state.hover.y);
  const targetable = target && (state.mode === 'ability'
    ? manhattan(unit, target) <= unit.cls.ability.range
    : inRange(state.grid, unit, target));
  if (target && target.side !== unit.side && !unit.hasActed && targetable) {
    const opts = state.mode === 'ability'
      ? { bonus: 4, ignoreDef: unit.cls.key === 'archer' } : {};
    const f = forecast(state.grid, unit, target, opts);
    el.textContent = `⚔ ${unit.name} → ${target.name}: ${f.chance}% hit, ~${f.dmg} damage (foe ${Math.ceil(target.hp)} HP)`;
  } else if (target && target.side === unit.side && state.mode === 'ability' && unit.cls.ability.kind === 'ally') {
    el.textContent = `✚ ${unit.cls.ability.name} → ${target.name}: restore 12 HP`;
  } else {
    el.textContent = '';
  }
}

function updateTerrainInfo(tile) {
  if (!tile) return;
  const t = terrainAt(state.grid, tile.x, tile.y);
  const occ = unitAt(tile.x, tile.y);
  $('terrainInfo').innerHTML = `<b>${t.name}</b> — ${t.desc}`
    + (occ ? `<br>Occupied by <b>${occ.name}</b> (${occ.cls.name}, ${Math.ceil(occ.hp)}/${occ.maxHp} HP).` : '');
}

/* ---------------- input handling ---------------- */

function onTile(x, y) {
  sfx.ensure();
  state.cursor = { x, y };
  if (state.screen !== 'battle' || state.busy) return;
  const unit = activeUnit();
  const clicked = unitAt(x, y);
  if (!unit || unit.side !== 'player') {
    if (clicked) { state.inspectId = clicked.id; updateUI(); }
    return;
  }
  const key = `${x},${y}`;
  if (state.mode === 'ability' && !unit.hasActed) {
    if (state.targetTiles.has(key)) { useAbility(unit, { x, y }); return; }
    state.mode = 'move';
    refreshHighlights(); updateUI();
    return;
  }
  if (clicked && clicked.side !== unit.side && !unit.hasActed && state.targetTiles.has(key)) {
    unit.hasActed = true;
    strike(unit, clicked);
    afterAction();
    return;
  }
  if (!unit.hasMoved && state.moveTiles.has(key)) {
    moveUnitTo(unit, x, y);
    state.inspectId = null;
    refreshHighlights(); updateUI();
    return;
  }
  if (clicked) {
    state.inspectId = clicked.id;
    sfx.select();
    updateUI();
    return;
  }
  sfx.error();
}

function onAction(action) {
  sfx.ensure();
  const unit = activeUnit();
  const myTurn = state.screen === 'battle' && unit && unit.side === 'player' && !state.busy;
  switch (action) {
    case 'up': state.cursor.y = Math.max(0, state.cursor.y - 1); break;
    case 'down': state.cursor.y = Math.min(ROWS - 1, state.cursor.y + 1); break;
    case 'left': state.cursor.x = Math.max(0, state.cursor.x - 1); break;
    case 'right': state.cursor.x = Math.min(COLS - 1, state.cursor.x + 1); break;
    case 'confirm': onTile(state.cursor.x, state.cursor.y); return;
    case 'endTurn': if (myTurn) endActivation(); return;
    case 'undo': doUndo(); return;
    case 'attackMode':
      if (myTurn && !unit.hasActed) {
        state.mode = state.mode === 'attack' ? 'move' : 'attack';
        sfx.select(); refreshHighlights(); updateUI();
      }
      return;
    case 'abilityMode': armAbility(); return;
    case 'mute': sfx.toggleMute(); updateUI(); return;
    case 'help': $('help').classList.toggle('show'); return;
    case 'cancel':
      state.mode = 'move'; state.inspectId = null;
      refreshHighlights(); updateUI(); return;
    case 'nextUnit': {
      const alive = state.units.filter((u) => u.alive);
      const i = alive.findIndex((u) => u.id === state.inspectId);
      const nxt = alive[(i + 1) % alive.length];
      if (nxt) { state.inspectId = nxt.id; state.cursor = { x: nxt.x, y: nxt.y }; updateUI(); }
      return;
    }
    default: return;
  }
  state.hover = { ...state.cursor };
  updateTerrainInfo(state.cursor);
  updateForecast();
}

function doUndo() {
  const unit = activeUnit();
  const snap = state.undoSnapshot;
  if (!unit || !snap || snap.unitId !== unit.id || unit.hasActed || state.busy) return;
  unit.x = snap.x; unit.y = snap.y;
  unit.hasMoved = false;
  unit.extraMove = snap.extraMove;
  unit.moveCap = snap.moveCap;
  state.undoSnapshot = null;
  state.cursor = { x: unit.x, y: unit.y };
  sfx.select();
  log(`${unit.name} retraces their steps. (undo)`);
  refreshHighlights(); updateUI();
}

function armAbility() {
  const unit = activeUnit();
  if (state.screen !== 'battle' || !unit || unit.side !== 'player' || state.busy) return;
  if (unit.hasActed || unit.cooldown > 0) { sfx.error(); return; }
  if (unit.cls.ability.kind === 'self') { useAbility(unit, { x: unit.x, y: unit.y }); return; }
  state.mode = state.mode === 'ability' ? 'move' : 'ability';
  sfx.select();
  refreshHighlights(); updateUI();
}

attachInput(canvas, {
  onTile,
  onHover(tile) {
    state.hover = tile;
    if (tile) updateTerrainInfo(tile);
    updateForecast();
  },
  onAction,
});

$('btnAttack').addEventListener('click', () => onAction('attackMode'));
$('btnAbility').addEventListener('click', armAbility);
$('btnUndo').addEventListener('click', doUndo);
$('btnWait').addEventListener('click', () => {
  const unit = activeUnit();
  if (unit && unit.side === 'player' && !state.busy) {
    log(`${unit.name} holds position.`);
    endActivation();
  }
});
$('btnEnd').addEventListener('click', () => onAction('endTurn'));
$('btnHelp').addEventListener('click', () => $('help').classList.toggle('show'));
$('btnMute').addEventListener('click', () => { sfx.toggleMute(); updateUI(); });
$('btnRestart').addEventListener('click', () => {
  sfx.ensure();
  if (state.screen === 'title') { state.stats = { kills: 0, damage: 0, activations: 0 }; beginBattle(0); }
  else beginBattle(state.missionIdx);
});
$('overlayHelpBtn').addEventListener('click', () => {
  $('help').classList.add('show');
  $('help').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});
$('overlayBtn').addEventListener('click', () => {
  sfx.ensure();
  if (state.screen === 'title' || state.screen === 'campaignEnd') {
    state.stats = { kills: 0, damage: 0, activations: 0 };
    beginBattle(0);
  } else if (state.screen === 'victory') {
    beginBattle(state.missionIdx + 1);
  } else if (state.screen === 'defeat') {
    beginBattle(state.missionIdx);
  }
});
document.querySelectorAll('.diffBtn').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.difficulty = btn.dataset.diff;
    document.querySelectorAll('.diffBtn').forEach((b) => b.classList.toggle('sel', b === btn));
    sfx.ensure(); sfx.select();
    log(`Difficulty: ${DIFFICULTIES[state.difficulty].label} — ${DIFFICULTIES[state.difficulty].desc}`, 'gold');
    if (state.screen === 'title') setupMission(0);
    updateUI();
  });
});

/* ---------------- staged screenshot scenes (?shot=1..4) ---------------- */

function place(clsKey, x, y, hpFrac = 1) {
  const u = state.units.find((un) => un.cls.key === clsKey && un.alive)
    || state.units.find((un) => un.cls.key === clsKey);
  if (!u) return null;
  u.x = x; u.y = y; u.rx = x; u.ry = y;
  u.hp = Math.max(1, Math.round(u.maxHp * hpFrac));
  u.alive = true;
  return u;
}

function stageShot(n) {
  state.shot = n;
  if (n === '1') {
    showTitle();
    return;
  }
  if (n === '2') {
    beginBattle(0, false);
    state.round = 2;
    place('knight', 4, 4, 0.82); place('archer', 3, 3, 1); place('mage', 2, 6, 0.9);
    place('lancer', 4, 5, 0.75); place('cleric', 1, 4, 1); place('scout', 3, 1, 0.85);
    const raiders = state.units.filter((u) => u.cls.key === 'raider');
    const spots = [[6, 4, 0.65], [8, 6, 0.9], [9, 3, 1]];
    raiders.forEach((r, i) => { const [x, y, f] = spots[i]; r.x = x; r.y = y; r.rx = x; r.ry = y; r.hp = Math.round(r.maxHp * f); });
    place('harpooner', 10, 2, 0.8); place('hexer', 9, 1, 1); place('brute', 10, 4, 0.95);
    buildQueue();
    // Archer is acting: mark faster units done, point the queue at her.
    const archer = state.units.find((u) => u.cls.key === 'archer');
    state.turnIdx = state.queue.findIndex((u) => u.id === archer.id);
    state.queue.forEach((u, i) => { u.done = i < state.turnIdx; });
    archer.hasMoved = false; archer.hasActed = false; archer.cooldown = 0;
    state.mode = 'attack';
    state.cursor = { x: archer.x, y: archer.y };
    state.hover = { x: 6, y: 4 };
    state.log = [
      { text: 'Mission 1 — Dawn Shoals. Retake the bridge!', cls: 'gold' },
      { text: 'Pip Gullwing darts across the reef and nicks Reef Raider 1 for 5.', cls: 'good' },
      { text: 'Coral Jack charges Reef Raider 1 for 9 — CRITICAL!', cls: 'good' },
      { text: 'Harpooner 1 hurls a harpoon at Ser Brine for 4.', cls: 'bad' },
      { text: 'Wren Tidebow takes aim from the high ground…', cls: 'gold' },
    ];
    refreshHighlights();
    updateTerrainInfo(state.hover);
    updateUI();
    return;
  }
  if (n === '3') {
    beginBattle(1, false);
    state.round = 3;
    place('knight', 4, 5, 0.7); place('archer', 2, 2, 0.85); place('mage', 5, 4, 0.9);
    place('lancer', 6, 6, 0.6); place('cleric', 3, 4, 1); place('scout', 5, 2, 0.75);
    const raiders = state.units.filter((u) => u.cls.key === 'raider');
    const spots = [[8, 4, 0.55], [8, 3, 0.8], [9, 5, 0.7]];
    raiders.forEach((r, i) => { const [x, y, f] = spots[i]; r.x = x; r.y = y; r.rx = x; r.ry = y; r.hp = Math.round(r.maxHp * f); });
    const harps = state.units.filter((u) => u.cls.key === 'harpooner');
    harps.forEach((r, i) => { const [x, y] = [[10, 7], [7, 7]][i]; r.x = x; r.y = y; r.rx = x; r.ry = y; });
    place('hexer', 9, 2, 0.85); place('brute', 8, 5, 0.8);
    buildQueue();
    const mage = state.units.find((u) => u.cls.key === 'mage');
    state.turnIdx = state.queue.findIndex((u) => u.id === mage.id);
    state.queue.forEach((u, i) => { u.done = i < state.turnIdx; });
    mage.hasMoved = true; mage.hasActed = false; mage.cooldown = 0;
    state.mode = 'ability';
    state.cursor = { x: 8, y: 4 };
    state.hover = { x: 8, y: 4 };
    // Frozen moment of the Tidal Nova landing on the clustered raiders.
    const foe = raiders[0];
    state.floaters = [
      { x: foe.x * TILE + 30, y: foe.y * TILE - 4, text: '-14 CRIT!', color: '#ffd166', size: 27, life: 9999, persistent: true },
      { x: 8 * TILE + 30, y: 3 * TILE - 2, text: '-9', color: '#ff5964', size: 22, life: 9999, persistent: true },
      { x: 8 * TILE + 34, y: 5 * TILE + 2, text: '-11', color: '#ff5964', size: 22, life: 9999, persistent: true },
      { x: mage.x * TILE + 30, y: mage.y * TILE - 8, text: '★ TIDAL NOVA', color: '#7fe7dc', size: 19, life: 9999, persistent: true },
    ];
    burst(8, 4, '#7fe7dc', 30, 200);
    burst(8, 4, '#ffe8a3', 16, 140);
    for (const p of state.particles) { p.life = 9999; p.maxLife = 9999; }
    state.log = [
      { text: 'Mission 2 — Reef Ambush. They were hiding in the coral!', cls: 'gold' },
      { text: 'Coral Brute 1 slams Coral Jack for 11.', cls: 'bad' },
      { text: 'Sister Mist restores 12 HP to Ser Brine.', cls: 'good' },
      { text: '★ Maera Wavecall uses Tidal Nova!', cls: 'gold' },
      { text: 'Maera blasts Reef Raider 1 for 14 — CRITICAL!', cls: 'good' },
    ];
    refreshHighlights();
    updateTerrainInfo({ x: 5, y: 4 });
    updateUI();
    return;
  }
  if (n === '4') {
    beginBattle(2, false);
    state.round = 7;
    state.stats = { kills: 20, damage: 286, activations: 61 };
    place('knight', 6, 4, 0.55); place('archer', 4, 2, 0.8); place('mage', 5, 6, 0.7);
    place('lancer', 7, 5, 0.65); place('cleric', 5, 4, 0.9); place('scout', 7, 3, 0.75);
    for (const u of state.units) {
      if (u.side === 'enemy') { u.alive = false; u.hp = 0; u.done = true; }
      else u.done = true;
    }
    const vex = state.units.find((u) => u.cls.key === 'captain');
    if (vex) { vex.x = 9; vex.y = 4; }
    buildQueue();
    state.turnIdx = 0;
    state.floaters = [
      { x: 6 * TILE, y: 40, text: '⚑ BANNER RECLAIMED!', color: '#ffe8a3', size: 24, life: 9999, persistent: true },
    ];
    burst(6, 4, '#ffe8a3', 26, 170);
    for (const p of state.particles) { p.life = 9999; p.maxLife = 9999; }
    state.log = [
      { text: '★ Ser Brine uses Banner Rally!', cls: 'gold' },
      { text: 'Wren Tidebow pierces Captain Vex for 13 — CRITICAL!', cls: 'good' },
      { text: '💀 Captain Vex (Captain Vex) is defeated!', cls: 'good' },
    ];
    state.screen = 'battle';
    showVictory();
    return;
  }
  showTitle();
}

/* ---------------- render loop ---------------- */

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(50, now - lastTime);
  lastTime = now;
  // Smooth unit movement.
  for (const u of state.units) {
    const k = Math.min(1, dt / 130);
    u.rx += (u.x - u.rx) * k;
    u.ry += (u.y - u.ry) * k;
    if (Math.abs(u.x - u.rx) < 0.01) u.rx = u.x;
    if (Math.abs(u.y - u.ry) < 0.01) u.ry = u.y;
  }
  // Floaters & particles.
  for (const f of state.floaters) {
    if (!f.persistent) { f.y -= dt * 0.045; f.life -= dt; }
  }
  state.floaters = state.floaters.filter((f) => f.persistent || f.life > 0);
  for (const p of state.particles) {
    if (p.life > 9000) continue; // staged frozen burst
    p.x += (p.vx * dt) / 1000;
    p.y += (p.vy * dt) / 1000;
    p.vy += 260 * (dt / 1000);
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  if (state.screen === 'title') drawCover(ctx, now);
  else {
    drawScene(ctx, {
      grid: state.grid, units: state.units,
      activeId: state.screen === 'battle' && activeUnit() ? activeUnit().id : null,
      moveTiles: state.moveTiles, targetTiles: state.targetTiles,
      cursor: state.screen === 'battle' ? state.cursor : null,
      hover: state.hover, floaters: state.floaters,
      particles: state.particles, mode: state.mode,
    }, now);
  }
  requestAnimationFrame(frame);
}

/* ---------------- boot ---------------- */

if (SHOT) stageShot(SHOT);
else showTitle();
requestAnimationFrame(frame);
