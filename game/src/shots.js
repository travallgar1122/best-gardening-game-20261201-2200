// Screenshot modes (?shot=start|play|end): each stages a frozen, deterministic frame. main.js draws
// it once, never starts the loop, and markShotReady() sets window.__shotReady after that first draw.
import { CROP_BY_ID, DAY_SECONDS } from './config.js';
import { createWorld } from './world.js';
import { burst, canSpout, createFx, floatText, updateFx } from './render.js';

const SHOT_MODES = ['start', 'play', 'end'];

export function shotMode(search) {
  const mode = new URLSearchParams(search).get('shot');
  return SHOT_MODES.includes(mode) ? mode : null;
}

export function shotSeed(search) {
  const n = Number(new URLSearchParams(search).get('seed'));
  return Number.isInteger(n) && n > 0 ? n : 1;
}

/** Puts a crop in plot i at a fraction of its growth (1 = mature), with soil moisture m. */
function put(world, i, id, frac, m) {
  const p = world.plots[i];
  p.crop = id ? { id, growth: CROP_BY_ID[id].days * frac, planted: 1 } : null;
  p.moisture = m;
}

/** Fills `game` (world, fx, state, tool, mouse, ...) for a frozen screenshot. */
export function stageShot(mode, game, seed) {
  const world = createWorld(seed);
  const fx = createFx(seed);
  game.world = world;
  game.fx = fx;
  game.t = 2.2;
  if (mode === 'start') {
    game.state = 'title';
    game.tool = 'radish';
    world.time = 8;
    put(world, 0, 'radish', 0.5, 70);
    put(world, 1, 'carrot', 0.6, 55);
    put(world, 2, 'sunflower', 1, 60);
    put(world, 5, 'tomato', 0.3, 40);
    put(world, 8, 'pumpkin', 0.7, 35);
    put(world, 10, 'radish', 1, 50);
    return;
  }
  if (mode === 'play') {
    game.state = 'playing';
    game.tool = 'can';
    world.day = 9;
    world.time = 11;
    world.coins = 87;
    world.score = 142;
    world.can = 4;
    world.seeds = { radish: 3, carrot: 2, sunflower: 2, tomato: 1, pumpkin: 1 };
    world.harvested = { radish: 7, carrot: 3, sunflower: 4, tomato: 1, pumpkin: 0 };
    world.harvests = 15;
    // bed 1
    put(world, 0, 'radish', 1, 62);
    put(world, 1, 'carrot', 0.7, 48);
    put(world, 2, 'sunflower', 1, 55);
    put(world, 3, 'tomato', 0.35, 30);
    // bed 2
    put(world, 4, 'pumpkin', 0.62, 70);
    put(world, 5, null, 0, 0);
    put(world, 6, 'tomato', 1, 44);
    put(world, 7, 'sunflower', 0.6, 0);
    // bed 3
    put(world, 8, 'carrot', 0.08, 80);
    put(world, 9, 'radish', 0.35, 66);
    put(world, 10, 'pumpkin', 1, 52);
    put(world, 11, 'sunflower', 0.25, 90);
    // the can in hand, pouring over the young sunflower (plot 11)
    const p = world.plots[11];
    game.mouse = { x: p.x + p.w / 2 + 80, y: p.y - 18, inside: true };
    game.canTilt = 0.55;
    game.hover = 11;
    const spout = canSpout(game.mouse.x, game.mouse.y, game.canTilt);
    for (let k = 0; k < 8; k++) {
      burst(fx, 'drop', spout.x, spout.y, 3);
      updateFx(fx, 0.05);
    }
    burst(fx, 'splash', p.x + p.w / 2, p.y + p.h * 0.55, 10);
    updateFx(fx, 0.08);
    // a sale a moment ago from the plot that now lies empty
    const e = world.plots[5];
    burst(fx, 'spark', e.x + e.w / 2, e.y + 30, 14);
    updateFx(fx, 0.15);
    floatText(fx, e.x + e.w / 2, e.y - 6, '+22 coins  Sunflower x2!', '#ffe08a', 20);
    updateFx(fx, 0.2);
    return;
  }
  // end
  game.state = 'ended';
  game.tool = 'can';
  world.day = 28;
  world.time = DAY_SECONDS;
  world.coins = 166;
  world.score = 412;
  world.harvests = 23;
  world.harvested = { radish: 8, carrot: 6, sunflower: 4, tomato: 3, pumpkin: 2 };
  world.goalReached = true;
  world.ended = true;
  world.seeds = { radish: 1, carrot: 0, sunflower: 0, tomato: 0, pumpkin: 0 };
  put(world, 0, 'carrot', 1, 40);
  put(world, 1, 'carrot', 0.6, 20);
  put(world, 3, 'radish', 1, 10);
  put(world, 6, 'carrot', 1, 30);
  put(world, 9, 'pumpkin', 0.5, 0);
  game.best = 412;
}

export function markShotReady() {
  window.__shotReady = true;
}
