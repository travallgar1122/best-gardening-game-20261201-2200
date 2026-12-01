// PETALPATCH GARDEN: game loop, state machine (title, playing, night, paused, ended) and wiring.
import { BEST_KEY, CROP_BY_ID, GARDEN_W, H, NIGHT_SECONDS, TOP, W } from './config.js';
import {
  buySeed, createWorld, endDay, harvest, inPond, isMature, plant, plotAt, refill, seasonOf, tickWorld, water,
} from './world.js';
import {
  HAND_SCALE, burst, canSpout, createFx, drawCan, drawCropIcon, drawGarden, drawPour, floatText, roundRect, updateFx,
} from './render.js';
import { drawEnd, drawNight, drawPanel, drawPause, drawTitle, drawToast, drawTopBar, hudHit } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { markShotReady, shotMode, shotSeed, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const PLAY_SEED = 20261201;

function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage may be off */ }
}

const game = {
  state: 'title', world: createWorld(PLAY_SEED), fx: createFx(PLAY_SEED), tool: 'radish',
  t: 0, toast: null, night: null, best: loadBest(), canTilt: 0, pour: 0, hover: -1,
  mouse: { x: W / 2, y: H / 2, inside: false },
};

// ---------- drawing ----------
function draw() {
  const { world } = game;
  ctx.clearRect(0, 0, W, H);
  drawGarden(ctx, world, { t: game.t, fx: game.fx, hover: game.state === 'playing' ? game.hover : -1 });
  drawCursor();
  const ui = { t: game.t, tool: game.tool, muted: audio.muted, hoverHud: game.state === 'playing' ? hudHit(game.mouse.x, game.mouse.y) : null };
  drawTopBar(ctx, world, ui);
  drawPanel(ctx, world, ui);
  if (game.state === 'title') drawTitle(ctx, game.t);
  else if (game.state === 'night') drawNight(ctx, game.night.summary, game.night.timer, game.t);
  else if (game.state === 'paused') drawPause(ctx);
  else if (game.state === 'ended') drawEnd(ctx, world, game.best, game.t);
  drawToast(ctx, game.toast);
}

/** The tool in hand follows the mouse over the garden: the watering can, or a seed packet. */
function drawCursor() {
  const { x, y, inside } = game.mouse;
  const overGarden = inside && x < GARDEN_W && y > TOP;
  canvas.style.cursor = overGarden && game.state === 'playing' ? 'none' : 'default';
  if (!overGarden || game.state !== 'playing') return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP, GARDEN_W, H - TOP);
  ctx.clip();
  if (game.tool === 'can') {
    drawPour(ctx, x, y, game.canTilt, game.t);
    drawCan(ctx, x, y, game.canTilt, game.world.can, HAND_SCALE);
  } else {
    ctx.translate(x + 4, y + 4);
    ctx.rotate(-0.12);
    roundRect(ctx, -16, -20, 32, 40, 4);
    ctx.fillStyle = '#f6e7c4';
    ctx.fill();
    ctx.strokeStyle = '#b08a52';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = CROP_BY_ID[game.tool].color;
    ctx.fillRect(-16, -20, 32, 7);
    drawCropIcon(ctx, game.tool, 0, 4, 9);
    ctx.fillStyle = '#4a3424';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(game.world.seeds[game.tool]), 0, 33);
  }
  ctx.restore();
}

// ---------- actions ----------
function toast(text) {
  game.toast = { text, life: 2.2 };
}

function startPlay() {
  game.state = 'playing';
  toast('Pick a seed (1-5) and click a plot to plant it');
}

function restart() {
  game.world = createWorld(PLAY_SEED);
  game.fx = createFx(PLAY_SEED);
  game.tool = 'radish';
  game.night = null;
  game.state = 'playing';
  toast('A fresh spring: plant, water, harvest!');
}

function beginNight() {
  const summary = endDay(game.world);
  if (summary.final) {
    game.state = 'ended';
    if (game.world.score > game.best) {
      game.best = game.world.score;
      saveBest(game.best);
    }
    audio.play('end');
    return;
  }
  game.night = { summary, timer: 0 };
  game.state = 'night';
}

function wake() {
  game.state = 'playing';
  toast(`Good morning! Day ${game.world.day}, ${seasonOf(game.world.day).name}`);
}

function clickGarden(x, y) {
  const { world } = game;
  const hit = hudHit(x, y);
  if (hit) {
    if (hit.type === 'buy') {
      game.tool = hit.id;
      buySeed(world, hit.id);
    } else if (hit.type === 'can') game.tool = 'can';
    else if (hit.type === 'end') beginNight();
    return;
  }
  if (x < GARDEN_W && inPond(x, y)) {
    if (!refill(world)) toast('The can is already full');
    return;
  }
  const plot = plotAt(world, x, y);
  if (!plot) return;
  if (isMature(plot)) harvest(world, plot);
  else if (game.tool === 'can') water(world, plot);
  else if (plot.crop) {
    game.tool = 'can';
    toast('Already planted: switched to the watering can (W)');
  } else plant(world, plot, game.tool);
}

function handle(action) {
  const s = game.state;
  switch (action.type) {
    case 'click':
      if (s === 'title') startPlay();
      else if (s === 'night') wake();
      else if (s === 'ended') restart();
      else if (s === 'playing') clickGarden(action.x, action.y);
      break;
    case 'start':
      if (s === 'title') startPlay();
      else if (s === 'night') wake();
      else if (s === 'ended') restart();
      break;
    case 'endDay':
      if (s === 'playing') beginNight();
      else if (s === 'night') wake();
      else if (s === 'title') startPlay();
      break;
    case 'tool':
      if (s !== 'ended') game.tool = action.tool;
      break;
    case 'pause':
      if (s === 'playing') game.state = 'paused';
      else if (s === 'paused') game.state = 'playing';
      break;
    case 'mute':
      toast(audio.toggleMute() ? 'Sound off' : 'Sound on');
      break;
    case 'restart':
      restart();
      break;
    case 'refill':
      if (s === 'playing' && !refill(game.world)) toast('The can is already full');
      break;
  }
}

/** Turns world events into sound, particles and floating text. */
function react() {
  const { world, fx } = game;
  for (const e of world.events.splice(0)) {
    switch (e.type) {
      case 'plant':
        burst(fx, 'soil', e.x, e.y + 6, 14);
        burst(fx, 'leaf', e.x, e.y, 5);
        audio.play('plant');
        break;
      case 'water':
        game.pour = 0.7;
        burst(fx, 'splash', e.x, e.y + 8, 12);
        audio.play('water');
        break;
      case 'harvest':
        burst(fx, 'spark', e.x, e.y, 18);
        burst(fx, 'leaf', e.x, e.y + 10, 8);
        floatText(fx, e.x, e.y - 20, `+${e.price} coins${e.bonus ? '  x2!' : ''}`, '#ffe08a', 22);
        audio.play('harvest');
        audio.play('coin');
        break;
      case 'goal':
        floatText(fx, e.x, e.y, 'GOAL REACHED!', '#bff59a', 30);
        burst(fx, 'spark', e.x, e.y, 30);
        audio.play('goal');
        break;
      case 'buy':
        audio.play('buy');
        toast(`Bought 1 ${CROP_BY_ID[e.crop].name} seed`);
        break;
      case 'deny':
        audio.play('deny');
        if (e.x !== undefined) floatText(fx, e.x, e.y, e.text, '#ffd0c0', 15);
        else toast(e.text);
        break;
      case 'refill':
        burst(fx, 'splash', e.x, e.y, 22);
        audio.play('refill');
        toast('Watering can refilled: 6 waters');
        break;
      case 'ripe':
        burst(fx, 'spark', e.x, e.y - 20, 6);
        audio.play('ripe');
        break;
      case 'night':
        audio.play('dayEnd');
        break;
      case 'season':
        audio.play('dayEnd');
        audio.play('season');
        break;
    }
  }
}

// ---------- loop ----------
function update(dt) {
  for (const a of input.drain()) handle(a);
  game.mouse = input.mouse;
  game.t += dt;
  if (game.state === 'paused') return;
  if (game.state === 'playing') {
    if (tickWorld(game.world, dt)) beginNight();
    const p = plotAt(game.world, game.mouse.x, game.mouse.y);
    game.hover = p ? p.index : -1;
  } else if (game.state === 'night') {
    game.night.timer += dt;
    if (game.night.timer >= NIGHT_SECONDS) wake();
  }
  react();
  // the can tips while pouring, and drops fall from its spout
  game.pour = Math.max(0, game.pour - dt);
  const target = game.pour > 0 ? 0.6 : 0;
  game.canTilt += (target - game.canTilt) * Math.min(1, dt * 12);
  if (game.pour > 0.1 && game.tool === 'can') {
    const s = canSpout(game.mouse.x, game.mouse.y, game.canTilt);
    burst(game.fx, 'drop', s.x, s.y, 2);
  }
  updateFx(game.fx, dt);
  if (game.toast) game.toast.life -= dt;
}

const audio = createAudio();
const input = createInput(canvas);
input.onGesture = () => audio.start();

const mode = shotMode(location.search);
if (mode) {
  stageShot(mode, game, shotSeed(location.search));
  draw();
  markShotReady();
} else {
  window.__petalpatch = {
    get coins() { return game.world.coins; },
    get day() { return game.world.day; },
    get season() { return seasonOf(game.world.day).name; },
    get totalGrowth() { return game.world.totalGrowth; },
    get harvested() { return game.world.harvests; },
    get state() { return game.state; },
    get tool() { return game.tool; },
  };
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
