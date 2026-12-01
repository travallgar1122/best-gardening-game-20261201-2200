// Keyboard and mouse: tracks the pointer in canvas pixels and turns keys and clicks into actions
// (select a tool, pause, mute, restart, end day, refill, start, click). main.js drains the queue.
import { CROPS, H, W } from './config.js';

export function createInput(canvas) {
  const input = { mouse: { x: W / 2, y: H / 2, inside: false }, actions: [], onGesture: null };

  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const gesture = () => input.onGesture && input.onGesture();

  canvas.addEventListener('mousemove', (e) => {
    Object.assign(input.mouse, toCanvas(e), { inside: true });
  });
  canvas.addEventListener('mouseleave', () => { input.mouse.inside = false; });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    gesture();
    const p = toCanvas(e);
    Object.assign(input.mouse, p, { inside: true });
    input.actions.push({ type: 'click', x: p.x, y: p.y });
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    gesture();
    const k = e.key.toLowerCase();
    let action = null;
    if (k >= '1' && k <= '5') action = { type: 'tool', tool: CROPS[Number(k) - 1].id };
    else if (k === 'w' || k === '6') action = { type: 'tool', tool: 'can' };
    else if (k === ' ' || k === 'spacebar') action = { type: 'endDay' };
    else if (k === 'enter') action = { type: 'start' };
    else if (k === 'p') action = { type: 'pause' };
    else if (k === 'm') action = { type: 'mute' };
    else if (k === 'r') action = { type: 'restart' };
    else if (k === 'f') action = { type: 'refill' };
    if (action) {
      e.preventDefault();
      input.actions.push(action);
    }
  });

  input.drain = () => input.actions.splice(0, input.actions.length);
  return input;
}
