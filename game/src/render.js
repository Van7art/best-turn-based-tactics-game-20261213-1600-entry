// Canvas art for Tidebound Banner: teal-and-gold tidal archipelago,
// every sprite drawn in code — no external assets.

import { COLS, ROWS } from './terrain.js';

export const TILE = 60;
export const W = COLS * TILE; // 720
export const H = ROWS * TILE; // 540

// Small deterministic hash so decorations are stable frame to frame.
function hash(x, y, salt = 0) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrainTile(ctx, key, x, y, time) {
  const px = x * TILE, py = y * TILE;
  const v = hash(x, y);
  // Base: sun-bleached shoal grass / sand checker.
  const base = key === 's' ? (v > 0.5 ? '#e9d8a6' : '#e2cd8f')
    : key === 'w' ? '#0a5e73'
    : key === 'b' ? '#0a5e73'
    : (x + y) % 2 === 0 ? '#8ec9a7' : '#7fbc99';
  ctx.fillStyle = base;
  ctx.fillRect(px, py, TILE, TILE);

  if (key === 'w' || key === 'b') {
    const g = ctx.createLinearGradient(px, py, px, py + TILE);
    g.addColorStop(0, '#0e7c96'); g.addColorStop(1, '#084a63');
    ctx.fillStyle = g;
    ctx.fillRect(px, py, TILE, TILE);
    // Animated wavelets.
    ctx.strokeStyle = 'rgba(168,240,232,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 12 + i * 18 + Math.sin(time / 600 + x * 1.7 + i * 2.1) * 2.5;
      const wx = px + 6 + ((hash(x, y, i) * 18 + time / 90) % 22);
      ctx.beginPath();
      ctx.arc(wx, wy, 7, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(wx + 20, wy + 4, 6, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }

  if (key === 'b') {
    // Plank bridge with gold rope rails.
    ctx.fillStyle = '#9a6a3b';
    ctx.fillRect(px + 3, py + 14, TILE - 6, TILE - 28);
    ctx.fillStyle = '#b07f47';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 5 + i * 14, py + 16, 11, TILE - 32);
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px + 2, py + 14); ctx.lineTo(px + TILE - 2, py + 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px + 2, py + TILE - 14); ctx.lineTo(px + TILE - 2, py + TILE - 14); ctx.stroke();
  }

  if (key === '.' || key === 's') {
    // Grass tufts / sand speckles.
    ctx.strokeStyle = key === 's' ? 'rgba(160,125,60,0.5)' : 'rgba(35,110,70,0.55)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const gx = px + 8 + hash(x, y, i + 5) * (TILE - 16);
      const gy = py + 12 + hash(y, x, i + 9) * (TILE - 18);
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 6);
      ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 4, gy - 7);
      ctx.stroke();
    }
  }

  if (key === 'f') {
    // Palm / mangrove cluster.
    for (const [ox, oy, s] of [[18, 40, 1], [40, 34, 0.8], [29, 48, 0.65]]) {
      ctx.strokeStyle = '#6d4c2f';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy);
      ctx.quadraticCurveTo(px + ox + 3 * s, py + oy - 14 * s, px + ox + 6 * s, py + oy - 24 * s);
      ctx.stroke();
      ctx.strokeStyle = '#1d7a4f';
      ctx.lineWidth = 3.2 * s;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI * 0.95 + i * (Math.PI / 5.2);
        const tx = px + ox + 6 * s, ty = py + oy - 24 * s;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx + Math.cos(a) * 13 * s, ty + Math.sin(a) * 10 * s - 4,
          tx + Math.cos(a) * 19 * s, ty + Math.sin(a) * 14 * s + 5 * s);
        ctx.stroke();
      }
    }
  }

  if (key === 'h') {
    // Rocky plateau with gold rim light.
    ctx.fillStyle = '#b8a88a';
    ctx.beginPath();
    ctx.moveTo(px + 6, py + TILE - 8);
    ctx.lineTo(px + 16, py + 18);
    ctx.lineTo(px + TILE - 16, py + 14);
    ctx.lineTo(px + TILE - 6, py + TILE - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cdbd9c';
    ctx.beginPath();
    ctx.moveTo(px + 16, py + 18);
    ctx.lineTo(px + TILE - 16, py + 14);
    ctx.lineTo(px + TILE - 22, py + 30);
    ctx.lineTo(px + 22, py + 32);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + 16, py + 18); ctx.lineTo(px + TILE - 16, py + 14);
    ctx.stroke();
    ctx.fillStyle = 'rgba(90,75,50,0.6)';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲', px + TILE / 2, py + TILE - 12);
  }

  if (key === 'r') {
    // Coral reef: pink/orange branches over teal rock.
    ctx.fillStyle = '#5e8c7b';
    ctx.beginPath();
    ctx.ellipse(px + TILE / 2, py + TILE - 14, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    const cols = ['#ef476f', '#ff8fa3', '#f78c6b', '#ffd166'];
    for (let i = 0; i < 5; i++) {
      const cx = px + 14 + i * 9 + hash(x, y, i) * 5;
      const cy = py + TILE - 16;
      const hgt = 16 + hash(y, x, i + 3) * 18;
      ctx.strokeStyle = cols[i % cols.length];
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + (hash(x, i) - 0.5) * 8, cy - hgt); ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx, cy - hgt * 0.55); ctx.lineTo(cx - 7, cy - hgt * 0.85); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy - hgt * 0.7); ctx.lineTo(cx + 7, cy - hgt * 0.95); ctx.stroke();
      ctx.fillStyle = cols[(i + 1) % cols.length];
      ctx.beginPath(); ctx.arc(cx, cy - hgt, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineCap = 'butt';
  }

  // Grid line.
  ctx.strokeStyle = 'rgba(8,60,70,0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawWeapon(ctx, weapon, cx, cy, trim, facing) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(facing, 1);
  ctx.lineCap = 'round';
  if (weapon === 'banner') {
    ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(13, 16); ctx.lineTo(13, -34); ctx.stroke();
    ctx.fillStyle = '#0e7c86';
    ctx.beginPath();
    ctx.moveTo(13, -34); ctx.lineTo(34, -29); ctx.lineTo(30, -20); ctx.lineTo(13, -18);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = trim; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(21, -26, 3.4, 0, Math.PI * 2); ctx.fill();
  } else if (weapon === 'bow') {
    ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(14, -6, 15, -Math.PI * 0.55, Math.PI * 0.55); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(19, -19); ctx.lineTo(19, 7); ctx.stroke();
    ctx.strokeStyle = trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(27, -6); ctx.stroke();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.moveTo(27, -9); ctx.lineTo(33, -6); ctx.lineTo(27, -3); ctx.closePath(); ctx.fill();
  } else if (weapon === 'staff' || weapon === 'eelstaff') {
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(17, -26); ctx.stroke();
    const g = ctx.createRadialGradient(17, -31, 1, 17, -31, 9);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, trim); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(17, -31, 9, 0, Math.PI * 2); ctx.fill();
  } else if (weapon === 'lance' || weapon === 'harpoon') {
    ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(-8, 12); ctx.lineTo(26, -22); ctx.stroke();
    ctx.fillStyle = '#e9ecef';
    ctx.beginPath(); ctx.moveTo(26, -27); ctx.lineTo(34, -26); ctx.lineTo(27, -18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.moveTo(18, -16); ctx.lineTo(28, -14); ctx.lineTo(20, -8); ctx.closePath(); ctx.fill();
  } else if (weapon === 'censer') {
    ctx.strokeStyle = trim; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(13, -8); ctx.lineTo(19, 4); ctx.stroke();
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(20, 9, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.arc(22, -2, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(25, -9, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (weapon === 'knives') {
    ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(24, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(-23, -5); ctx.stroke();
    // Gull wings.
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.moveTo(-4, -14); ctx.quadraticCurveTo(-26, -30, -32, -18);
    ctx.quadraticCurveTo(-18, -16, -6, -8); ctx.closePath(); ctx.fill();
  } else if (weapon === 'maul') {
    ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(10, 10); ctx.lineTo(22, -18); ctx.stroke();
    ctx.fillStyle = '#ef476f';
    rr(ctx, 14, -30, 18, 15, 4); ctx.fill();
    ctx.fillStyle = '#ff8fa3';
    ctx.beginPath(); ctx.arc(19, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(27, -20, 2.4, 0, Math.PI * 2); ctx.fill();
  } else { // cutlass / sabre
    ctx.strokeStyle = '#e9ecef'; ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(12, 2);
    ctx.quadraticCurveTo(24, -8, 30, -22);
    ctx.stroke();
    ctx.strokeStyle = trim; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(9, 5); ctx.lineTo(16, -2); ctx.stroke();
  }
  ctx.restore();
}

function drawUnit(ctx, unit, time, isActive, isTargeted) {
  const cx = unit.rx * TILE + TILE / 2;
  const cy = unit.ry * TILE + TILE / 2 + 4;
  const bob = Math.sin(time / 420 + unit.id * 1.7) * 1.6;
  const facing = unit.side === 'player' ? 1 : -1;
  const cls = unit.cls;

  ctx.save();
  if (unit.done && !isActive) ctx.globalAlpha = 0.62;

  // Shadow + side ring.
  ctx.fillStyle = 'rgba(4,40,48,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 19, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.side === 'player' ? '#f2c14e' : '#ff5964';
  ctx.lineWidth = isActive ? 3.4 : 2.2;
  ctx.beginPath(); ctx.ellipse(cx, cy + 20, 20, 7.5, 0, 0, Math.PI * 2); ctx.stroke();

  if (isActive) {
    const pulse = 1 + Math.sin(time / 220) * 0.08;
    ctx.strokeStyle = 'rgba(255,232,163,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, cy + 20, 25 * pulse, 10 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
    // Bouncing chevron.
    const chy = cy - 52 + Math.sin(time / 200) * 3;
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.moveTo(cx - 8, chy); ctx.lineTo(cx + 8, chy); ctx.lineTo(cx, chy + 10);
    ctx.closePath(); ctx.fill();
  }
  if (isTargeted) {
    ctx.strokeStyle = 'rgba(255,60,60,0.95)';
    ctx.lineWidth = 2.4;
    const r = 24 + Math.sin(time / 160) * 2;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + sx * r, cy - 8 + sy * r * 0.55);
      ctx.lineTo(cx + sx * (r - 8), cy - 8 + sy * r * 0.55);
      ctx.moveTo(cx + sx * r, cy - 8 + sy * r * 0.55);
      ctx.lineTo(cx + sx * r, cy - 8 + sy * (r * 0.55 - 8));
      ctx.stroke();
    }
  }

  const flash = unit.flashUntil && time < unit.flashUntil;
  // Cloak / body.
  ctx.fillStyle = flash ? '#ffffff' : cls.color;
  ctx.beginPath();
  ctx.moveTo(cx - 13, cy + 20);
  ctx.quadraticCurveTo(cx - 15, cy - 8, cx - 7, cy - 17 + bob);
  ctx.lineTo(cx + 7, cy - 17 + bob);
  ctx.quadraticCurveTo(cx + 15, cy - 8, cx + 13, cy + 20);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.4; ctx.stroke();
  // Trim sash.
  ctx.strokeStyle = cls.trim; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(cx - 8, cy - 6 + bob); ctx.lineTo(cx + 8, cy + 8); ctx.stroke();
  // Belt.
  ctx.fillStyle = cls.trim;
  ctx.fillRect(cx - 9, cy + 9, 18, 3.4);

  drawWeapon(ctx, cls.weapon, cx, cy + bob, cls.trim, facing);

  // Head.
  ctx.fillStyle = flash ? '#fff' : '#f2c49b';
  ctx.beginPath(); ctx.arc(cx, cy - 24 + bob, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.2; ctx.stroke();
  // Helm / hood / hat per faction.
  if (unit.side === 'player') {
    ctx.fillStyle = cls.trim;
    ctx.beginPath(); ctx.arc(cx, cy - 26 + bob, 9.4, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 9.4, cy - 27 + bob, 18.8, 3);
    ctx.fillStyle = cls.color;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 36 + bob); ctx.lineTo(cx + 3, cy - 28 + bob); ctx.lineTo(cx - 3, cy - 28 + bob);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath(); ctx.arc(cx, cy - 25 + bob, 10, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.fillRect(cx - 12, cy - 27 + bob, 24, 3.4); // pirate brim
    ctx.fillStyle = cls.trim;
    ctx.beginPath(); ctx.arc(cx, cy - 31 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.arc(cx + facing * 3.4, cy - 23 + bob, 1.5, 0, Math.PI * 2); ctx.fill();

  // HP bar.
  const bw = 40, bx = cx - bw / 2, by = cy - 46 + bob;
  ctx.fillStyle = 'rgba(6,30,38,0.82)';
  rr(ctx, bx - 1.5, by - 1.5, bw + 3, 8, 3); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.55 ? '#2ec4b6' : frac > 0.28 ? '#f2c14e' : '#ef476f';
  if (frac > 0) { rr(ctx, bx, by, bw * frac, 5, 2.4); ctx.fill(); }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 8.5px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(unit.hp)}`, cx, by + 4.6);

  // Ability-ready pip.
  if (unit.cooldown <= 0 && unit.side === 'player') {
    ctx.fillStyle = '#ffe8a3';
    ctx.strokeStyle = '#8a6d1f'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx + 19, cy - 40 + bob, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6b5310';
    ctx.font = 'bold 8px Verdana, sans-serif';
    ctx.fillText('★', cx + 19, cy - 37.2 + bob);
  }
  ctx.restore();
}

export function drawScene(ctx, state, time) {
  ctx.clearRect(0, 0, W, H);
  const { grid, units, activeId, moveTiles, targetTiles, cursor, hover, floaters, particles, mode } = state;

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, grid[y][x], x, y, time);
  }

  // Move-range highlight.
  if (moveTiles) {
    for (const key of moveTiles.keys()) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = 'rgba(46,196,182,0.38)';
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = 'rgba(127,231,220,0.85)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(x * TILE + 2.5, y * TILE + 2.5, TILE - 5, TILE - 5);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(x * TILE + TILE / 2, y * TILE + TILE / 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Attack / ability target highlight.
  if (targetTiles && targetTiles.size) {
    const col = mode === 'ability' ? '255,190,60' : '255,70,80';
    for (const key of targetTiles) {
      const [x, y] = key.split(',').map(Number);
      ctx.fillStyle = `rgba(${col},0.30)`;
      ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = `rgba(${col},0.95)`;
      ctx.lineWidth = 2;
      ctx.strokeRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    }
  }

  // Hover + keyboard cursor.
  if (hover) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(hover.x * TILE + 2, hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (cursor) {
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(cursor.x * TILE + 4, cursor.y * TILE + 4, TILE - 8, TILE - 8);
    ctx.setLineDash([]);
  }

  const sorted = units.filter((u) => u.alive).slice().sort((a, b) => a.ry - b.ry);
  const targeted = new Set();
  if (targetTiles) {
    for (const u of units) if (u.alive && targetTiles.has(`${u.x},${u.y}`)) targeted.add(u.id);
  }
  for (const u of sorted) drawUnit(ctx, u, time, u.id === activeId, targeted.has(u.id));

  // Particles.
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Floating damage / heal numbers.
  ctx.textAlign = 'center';
  for (const f of floaters) {
    const a = f.persistent ? 1 : Math.min(1, f.life / 350);
    ctx.globalAlpha = a;
    ctx.font = `900 ${f.size || 21}px Georgia, serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(6,30,38,0.9)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Soft vignette.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(3,32,42,0.28)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

/** Painted cover art behind the title screen (shot=1 / title). */
export function drawCover(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#073b4c'); sky.addColorStop(0.55, '#0e7c86'); sky.addColorStop(1, '#118ab2');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Sun.
  const sun = ctx.createRadialGradient(560, 110, 8, 560, 110, 120);
  sun.addColorStop(0, 'rgba(255,240,190,1)');
  sun.addColorStop(0.25, 'rgba(242,193,78,0.9)');
  sun.addColorStop(1, 'rgba(242,193,78,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(400, 0, 320, 280);
  ctx.fillStyle = '#ffe8a3';
  ctx.beginPath(); ctx.arc(560, 110, 34, 0, Math.PI * 2); ctx.fill();
  // Distant islands.
  ctx.fillStyle = 'rgba(6,64,74,0.75)';
  for (const [ix, iy, iw] of [[60, 300, 220], [430, 320, 260], [250, 345, 180]]) {
    ctx.beginPath();
    ctx.moveTo(ix, iy + 40);
    ctx.quadraticCurveTo(ix + iw / 2, iy - 55, ix + iw, iy + 40);
    ctx.closePath(); ctx.fill();
  }
  // Sea with waves.
  const sea = ctx.createLinearGradient(0, 330, 0, H);
  sea.addColorStop(0, '#0a6e8c'); sea.addColorStop(1, '#063f57');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 340, W, H - 340);
  ctx.strokeStyle = 'rgba(168,240,232,0.5)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 26; i++) {
    const wx = (hash(i, 7) * W + time / 40) % W;
    const wy = 355 + hash(i, 11) * 165;
    ctx.beginPath(); ctx.arc(wx, wy, 10 + hash(i, 3) * 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
  }
  // Foreground shoal + great banner.
  ctx.fillStyle = '#e9d8a6';
  ctx.beginPath(); ctx.ellipse(360, 545, 330, 78, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dcc27e';
  ctx.beginPath(); ctx.ellipse(360, 552, 270, 58, 0, 0, Math.PI * 2); ctx.fill();
  // Tall banner rising behind/above the title card.
  ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(330, 500); ctx.lineTo(330, 34); ctx.stroke();
  ctx.lineCap = 'butt';
  const wave = Math.sin(time / 500) * 5;
  ctx.fillStyle = '#0e7c86';
  ctx.beginPath();
  ctx.moveTo(330, 38);
  ctx.quadraticCurveTo(408, 26 + wave, 492, 46 + wave);
  ctx.quadraticCurveTo(440, 72 + wave, 492, 100 + wave);
  ctx.quadraticCurveTo(408, 118 + wave, 330, 108);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3.4; ctx.stroke();
  // Gold wave sigil on the banner.
  ctx.strokeStyle = '#ffe8a3'; ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(378 + i * 28, 74 + wave * 0.6, 13, Math.PI * 0.1, Math.PI * 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(330, 28, 8, 0, Math.PI * 2); ctx.fill();
  // Gulls.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const gx = 90 + i * 62 + Math.sin(time / 700 + i) * 8;
    const gy = 84 + (i % 3) * 30 + Math.cos(time / 600 + i * 2) * 5;
    ctx.beginPath();
    ctx.arc(gx - 9, gy, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.arc(gx + 9, gy, 9, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}
