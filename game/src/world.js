// The garden simulation: plots and moisture, crops and growth, seasons and calendar, the seed
// shop, harvests and coins, day end, campaign end, score and goal. No drawing here; actions push
// events (plant, water, harvest, ...) onto world.events for main.js to turn into sound and effects.
import {
  BEDS, BED_X, BED_YS, CAN_MAX, CROPS, CROP_BY_ID, DAY_SECONDS, DAYS_PER_SEASON, GOAL_COINS, GOAL_DAY,
  MOIST_DECAY, NIGHT_DRY, PLOTS_PER_BED, PLOT_GAP, PLOT_H, PLOT_W, POND, SEASONS, START_COINS,
  START_SEEDS, TOTAL_DAYS, WATER_ADD,
} from './config.js';
import { makeRng } from './random.js';

export const STAGES = ['seed', 'sprout', 'growing', 'mature'];

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const plots = [];
  for (let b = 0; b < BEDS; b++) {
    for (let c = 0; c < PLOTS_PER_BED; c++) {
      plots.push({
        index: plots.length, bed: b, col: c,
        x: BED_X + c * (PLOT_W + PLOT_GAP), y: BED_YS[b], w: PLOT_W, h: PLOT_H,
        crop: null, moisture: 0,
        cracks: makeCracks(rng),
      });
    }
  }
  return {
    seed, rng, plots,
    day: 1, time: 0,
    coins: START_COINS, score: 0, harvests: 0,
    seeds: { ...START_SEEDS },
    harvested: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    can: CAN_MAX,
    totalGrowth: 0,
    goalReached: false, goalMissed: false,
    ended: false,
    events: [],
  };
}

// Each plot gets its own crack pattern for when it dries out.
function makeCracks(rng) {
  const lines = [];
  for (let i = 0; i < 5; i++) {
    let x = rng.range(0.12, 0.88), y = rng.range(0.15, 0.85);
    const pts = [[x, y]];
    for (let k = 0; k < 3; k++) {
      x = Math.min(0.95, Math.max(0.05, x + rng.range(-0.14, 0.14)));
      y = Math.min(0.92, Math.max(0.08, y + rng.range(-0.16, 0.16)));
      pts.push([x, y]);
    }
    lines.push(pts);
  }
  return lines;
}

export const seasonIndex = (day) => Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
export const seasonOf = (day) => SEASONS[seasonIndex(day)];
export const dayInSeason = (day) => ((day - 1) % DAYS_PER_SEASON) + 1;

export function salePrice(cropId, day) {
  const crop = CROP_BY_ID[cropId];
  return crop.bonus === seasonIndex(day) ? crop.sell * 2 : crop.sell;
}

export function growthFraction(plot) {
  if (!plot.crop) return 0;
  return Math.min(1, plot.crop.growth / CROP_BY_ID[plot.crop.id].days);
}

/** 0 seed, 1 sprout, 2 growing, 3 mature. */
export function stageOf(plot) {
  if (!plot.crop) return -1;
  const g = growthFraction(plot);
  if (g >= 1) return 3;
  if (g >= 0.55) return 2;
  if (g >= 0.2) return 1;
  return 0;
}

export const isMature = (plot) => stageOf(plot) === 3;

export function plotAt(world, x, y) {
  for (const p of world.plots) {
    if (x >= p.x && x <= p.x + p.w && y >= p.y - 30 && y <= p.y + p.h) return p;
  }
  return null;
}

export function inPond(x, y) {
  const dx = (x - POND.x) / (POND.rx + 8), dy = (y - POND.y) / (POND.ry + 8);
  return dx * dx + dy * dy <= 1;
}

const cx = (p) => p.x + p.w / 2;
const cy = (p) => p.y + p.h / 2;

/** Advances daylight by dt seconds. Returns true when the day's light has run out. */
export function tickWorld(world, dt) {
  if (world.ended) return false;
  const speed = seasonOf(world.day).speed;
  for (const p of world.plots) {
    if (p.crop && p.moisture > 0) {
      const crop = CROP_BY_ID[p.crop.id];
      const before = p.crop.growth;
      p.crop.growth = Math.min(crop.days, before + (dt / DAY_SECONDS) * speed);
      world.totalGrowth += p.crop.growth - before;
      if (before < crop.days && p.crop.growth >= crop.days) world.events.push({ type: 'ripe', x: cx(p), y: cy(p) });
    }
    p.moisture = Math.max(0, p.moisture - MOIST_DECAY * dt);
  }
  world.time = Math.min(DAY_SECONDS, world.time + dt);
  return world.time >= DAY_SECONDS;
}

export function plant(world, plot, cropId) {
  if (plot.crop) return fail(world, plot, 'Plot taken');
  if ((world.seeds[cropId] ?? 0) < 1) return fail(world, plot, `No ${CROP_BY_ID[cropId].name} seeds`);
  world.seeds[cropId] -= 1;
  plot.crop = { id: cropId, growth: 0, planted: world.day };
  world.events.push({ type: 'plant', x: cx(plot), y: cy(plot), crop: cropId });
  return true;
}

export function water(world, plot) {
  if (world.can < 1) return fail(world, plot, 'Can empty: click the pond (F)');
  if (!plot.crop) return fail(world, plot, 'Plant a seed first');
  world.can -= 1;
  plot.moisture = Math.min(100, plot.moisture + WATER_ADD);
  world.events.push({ type: 'water', x: cx(plot), y: cy(plot), plot: plot.index });
  return true;
}

export function harvest(world, plot) {
  if (!isMature(plot)) return false;
  const id = plot.crop.id;
  const price = salePrice(id, world.day);
  const bonus = price > CROP_BY_ID[id].sell;
  plot.crop = null;
  world.coins += price;
  world.score += price;
  world.harvests += 1;
  world.harvested[id] += 1;
  world.events.push({ type: 'harvest', x: cx(plot), y: cy(plot) - 20, crop: id, price, bonus });
  if (!world.goalReached && world.score >= GOAL_COINS && world.day <= GOAL_DAY) {
    world.goalReached = true;
    world.events.push({ type: 'goal', x: cx(plot), y: cy(plot) - 60 });
  }
  return true;
}

export function buySeed(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (world.coins < crop.cost) {
    world.events.push({ type: 'deny', text: `Need ${crop.cost} coins` });
    return false;
  }
  world.coins -= crop.cost;
  world.seeds[cropId] += 1;
  world.events.push({ type: 'buy', crop: cropId });
  return true;
}

export function refill(world) {
  if (world.can === CAN_MAX) return false;
  world.can = CAN_MAX;
  world.events.push({ type: 'refill', x: POND.x, y: POND.y });
  return true;
}

function fail(world, plot, text) {
  world.events.push({ type: 'deny', x: cx(plot), y: cy(plot), text });
  return false;
}

/**
 * Ends the current day: the rest of the daylight is grown out (so ending early never cheats a crop
 * of its day), the night dries every plot by NIGHT_DRY, the calendar turns. Returns the night summary.
 */
export function endDay(world) {
  const stagesBefore = world.plots.map(stageOf);
  while (world.time < DAY_SECONDS) tickWorld(world, Math.min(0.5, DAY_SECONDS - world.time));
  const grew = [];
  world.plots.forEach((p, i) => {
    const s = stageOf(p);
    if (p.crop && s > stagesBefore[i]) grew.push({ crop: p.crop.id, stage: s });
  });
  for (const p of world.plots) p.moisture = Math.max(0, p.moisture - NIGHT_DRY);
  const ready = world.plots.filter(isMature).length;
  const growing = world.plots.filter((p) => p.crop && !isMature(p)).length;
  const dry = world.plots.filter((p) => p.crop && !isMature(p) && p.moisture <= 0).length;
  const endedDay = world.day;
  const summary = {
    day: endedDay, grew, ready, growing, dry,
    seasonChange: null, goalNote: null, final: false,
  };
  if (endedDay === GOAL_DAY && !world.goalReached) {
    world.goalMissed = true;
    summary.goalNote = `Autumn is over: ${world.score} of ${GOAL_COINS} coins. Keep growing for a high score!`;
  }
  if (endedDay >= TOTAL_DAYS) {
    world.ended = true;
    summary.final = true;
    return summary;
  }
  world.day += 1;
  world.time = 0;
  if (seasonIndex(world.day) !== seasonIndex(endedDay)) summary.seasonChange = seasonOf(world.day).name;
  world.events.push({ type: summary.seasonChange ? 'season' : 'night' });
  return summary;
}

export function goalProgress(world) {
  return Math.min(1, world.score / GOAL_COINS);
}
