// Mouse + keyboard input. Converts events to tile coordinates and
// named actions; the game logic in main.js decides what they mean.

import { TILE } from './render.js';
import { COLS, ROWS } from './terrain.js';

export function eventToTile(canvas, ev) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const x = Math.floor(((ev.clientX - rect.left) * scaleX) / TILE);
  const y = Math.floor(((ev.clientY - rect.top) * scaleY) / TILE);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

const KEY_ACTIONS = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', NumpadEnter: 'confirm',
  Space: 'endTurn',
  KeyU: 'undo',
  Digit1: 'attackMode',
  Digit2: 'abilityMode',
  KeyM: 'mute',
  KeyH: 'help',
  Escape: 'cancel',
  Tab: 'nextUnit',
};

export function attachInput(canvas, handlers) {
  canvas.addEventListener('click', (ev) => {
    const tile = eventToTile(canvas, ev);
    if (tile) handlers.onTile(tile.x, tile.y);
  });
  canvas.addEventListener('mousemove', (ev) => {
    handlers.onHover(eventToTile(canvas, ev));
  });
  canvas.addEventListener('mouseleave', () => handlers.onHover(null));
  canvas.addEventListener('contextmenu', (ev) => {
    ev.preventDefault();
    handlers.onAction('cancel');
  });
  window.addEventListener('keydown', (ev) => {
    const action = KEY_ACTIONS[ev.code];
    if (!action) return;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(ev.code)) {
      ev.preventDefault();
    }
    handlers.onAction(action);
  });
}
