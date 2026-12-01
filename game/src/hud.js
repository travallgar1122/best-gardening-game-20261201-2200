// HUD and screens: top bar, season calendar, seed inventory (the shop), harvest basket, watering
// can gauge, End Day button, the night summary, title screen, pause and the season-end summary.
import {
  CAL, CAN_BOX, CAN_MAX, COL, CROPS, DAY_SECONDS, END_BTN, FONT, GARDEN_W, GOAL_COINS, GOAL_DAY,
  H, HARVEST_BOX, PANEL_X, SEASONS, SEEDS_BOX, TOP, TOTAL_DAYS, W,
} from './config.js';
import { dayInSeason, goalProgress, salePrice, seasonIndex, seasonOf } from './world.js';
import { drawCan, drawCropIcon, roundRect } from './render.js';

const inRect = (x, y, r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
const seedRow = (i) => ({ x: SEEDS_BOX.x + 8, y: SEEDS_BOX.rowY + i * SEEDS_BOX.rowH, w: SEEDS_BOX.w - 16, h: SEEDS_BOX.rowH - 4 });

/** What a click at (x, y) on the HUD means, or null. */
export function hudHit(x, y) {
  for (let i = 0; i < CROPS.length; i++) if (inRect(x, y, seedRow(i))) return { type: 'buy', id: CROPS[i].id };
  if (inRect(x, y, CAN_BOX)) return { type: 'can' };
  if (inRect(x, y, END_BTN)) return { type: 'end' };
  return null;
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function box(ctx, r, fill = COL.panel, edge = COL.panelEdge, radius = 10) {
  roundRect(ctx, r.x, r.y + 3, r.w, r.h, radius);
  ctx.fillStyle = 'rgba(80,50,20,0.18)';
  ctx.fill();
  roundRect(ctx, r.x, r.y, r.w, r.h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function coin(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = COL.gold;
  ctx.fill();
  ctx.strokeStyle = '#b07d14';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'c', x, y + 0.5, r * 1.2, '#8a5d0c', 'center');
}

function flower(ctx, x, y, r, petal, center = '#ffd447') {
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.75, r * 0.5, a, 0, Math.PI * 2);
    ctx.fillStyle = petal;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.fillStyle = center;
  ctx.fill();
}

function chip(ctx, x, w, label, value) {
  roundRect(ctx, x, 12, w, 40, 10);
  ctx.fillStyle = 'rgba(255,244,218,0.12)';
  ctx.fill();
  text(ctx, label, x + 10, 24, 11, '#e9cf9f');
  text(ctx, value, x + 10, 41, 17, COL.barText);
}

// ---------- top bar ----------
export function drawTopBar(ctx, world, ui) {
  const g = ctx.createLinearGradient(0, 0, 0, TOP);
  g.addColorStop(0, '#6c4630');
  g.addColorStop(1, COL.bar);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, TOP);
  ctx.fillStyle = '#7fbf55';
  ctx.fillRect(0, TOP - 4, W, 4);
  flower(ctx, 30, 32, 9, '#f7a8c4');
  text(ctx, 'PETALPATCH GARDEN', 50, 33, 21, COL.barText);

  // coins
  roundRect(ctx, 318, 12, 118, 40, 10);
  ctx.fillStyle = 'rgba(255,244,218,0.12)';
  ctx.fill();
  coin(ctx, 340, 32, 11);
  text(ctx, 'COINS', 358, 24, 11, '#e9cf9f');
  text(ctx, String(world.coins), 358, 41, 18, '#ffe08a');

  // day and season, with the daylight left
  const season = seasonOf(world.day);
  chip(ctx, 448, 196, `DAY ${world.day} OF ${TOTAL_DAYS}`, `Day ${world.day}  ${season.name}`);
  ctx.beginPath();
  ctx.arc(624, 32, 9, 0, Math.PI * 2);
  ctx.fillStyle = season.tint;
  ctx.fill();
  const left = 1 - world.time / DAY_SECONDS;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(560, 22, 50, 5);
  ctx.fillStyle = '#ffd94a';
  ctx.fillRect(560, 22, 50 * left, 5);

  chip(ctx, 656, 130, 'SCORE (EARNED)', String(world.score));

  // goal progress
  const gx = 798, gw = 340;
  roundRect(ctx, gx, 12, gw, 40, 10);
  ctx.fillStyle = 'rgba(255,244,218,0.12)';
  ctx.fill();
  const goalLabel = world.goalReached ? 'GOAL REACHED!' : world.goalMissed ? 'GOAL MISSED' : `GOAL: EARN ${GOAL_COINS} BY DAY ${GOAL_DAY}`;
  text(ctx, goalLabel, gx + 10, 24, 11, world.goalReached ? '#bff59a' : '#e9cf9f');
  text(ctx, `${Math.min(world.score, GOAL_COINS)} of ${GOAL_COINS}`, gx + gw - 10, 24, 12, COL.barText, 'right');
  roundRect(ctx, gx + 10, 34, gw - 20, 11, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fill();
  const p = goalProgress(world);
  if (p > 0) {
    roundRect(ctx, gx + 10, 34, Math.max(10, (gw - 20) * p), 11, 5);
    ctx.fillStyle = world.goalReached ? '#8fdc5a' : '#f2b632';
    ctx.fill();
  }

  // pause and sound state
  text(ctx, ui.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', W - 12, 24, 10, '#e9cf9f', 'right');
  text(ctx, 'P PAUSE', W - 12, 41, 10, '#e9cf9f', 'right');
}

// ---------- right panel ----------
export function drawPanel(ctx, world, ui) {
  const g = ctx.createLinearGradient(PANEL_X, 0, W, 0);
  g.addColorStop(0, '#e8d3a8');
  g.addColorStop(1, '#f1e0bb');
  ctx.fillStyle = g;
  ctx.fillRect(PANEL_X, TOP, W - PANEL_X, H - TOP);
  ctx.fillStyle = '#c9a46a';
  ctx.fillRect(PANEL_X, TOP, 4, H - TOP);
  drawCalendar(ctx, world, ui.t);
  drawSeeds(ctx, world, ui);
  drawHarvest(ctx, world);
  drawCanBox(ctx, world, ui);
  drawEndButton(ctx, ui);
}

function drawCalendar(ctx, world, t) {
  box(ctx, CAL);
  text(ctx, 'SEASON CALENDAR', CAL.x + 12, CAL.y + 18, 14, COL.ink);
  text(ctx, `${seasonOf(world.day).name}, day ${dayInSeason(world.day)} of 7`, CAL.x + CAL.w - 12, CAL.y + 18, 12, COL.inkSoft, 'right', 'normal');
  const cur = seasonIndex(world.day);
  for (let s = 0; s < 4; s++) {
    const y = CAL.y + 38 + s * 36;
    const season = SEASONS[s];
    const bonus = CROPS.find((c) => c.bonus === s);
    roundRect(ctx, CAL.x + 8, y, 80, 30, 6);
    ctx.fillStyle = s === cur ? season.tint : 'rgba(0,0,0,0.06)';
    ctx.fill();
    text(ctx, season.name, CAL.x + 14, y + 15, 13, s === cur ? '#3a2414' : COL.inkSoft);
    if (bonus) drawCropIcon(ctx, bonus.id, CAL.x + 76, y + 15, 6);
    for (let d = 0; d < 7; d++) {
      const day = s * 7 + d + 1;
      const x = CAL.x + 94 + d * 38.5;
      roundRect(ctx, x, y, 34, 30, 5);
      if (day < world.day) ctx.fillStyle = season.tint;
      else if (day === world.day) ctx.fillStyle = '#fffaf0';
      else ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fill();
      if (day === world.day) {
        ctx.strokeStyle = COL.accent;
        ctx.lineWidth = 2.5 + Math.sin(t * 4) * 0.8;
        ctx.stroke();
      }
      text(ctx, String(day), x + (day < world.day ? 13 : 17), y + 14, 12, day < world.day ? 'rgba(58,36,20,0.6)' : COL.ink, 'center', day === world.day ? 'bold' : 'normal');
      if (day < world.day) {
        // a small tick in the corner for each day already gardened
        ctx.strokeStyle = 'rgba(58,36,20,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + 22, y + 23);
        ctx.lineTo(x + 25, y + 26);
        ctx.lineTo(x + 31, y + 19);
        ctx.stroke();
      }
      if (day === GOAL_DAY) {
        ctx.fillStyle = '#8a5d0c';
        ctx.fillRect(x + 27, y + 3, 1.5, 12);
        ctx.fillStyle = world.goalReached ? COL.good : COL.accent;
        ctx.beginPath();
        ctx.moveTo(x + 28.5, y + 3);
        ctx.lineTo(x + 34, y + 6);
        ctx.lineTo(x + 28.5, y + 9);
        ctx.fill();
      }
    }
  }
}

function drawSeeds(ctx, world, ui) {
  box(ctx, SEEDS_BOX);
  text(ctx, 'SEEDS', SEEDS_BOX.x + 12, SEEDS_BOX.y + 18, 14, COL.ink);
  text(ctx, 'click a row to buy 1', SEEDS_BOX.x + 64, SEEDS_BOX.y + 18, 11, COL.inkSoft, 'left', 'normal');
  text(ctx, 'cost  days  sells     own', SEEDS_BOX.x + SEEDS_BOX.w - 12, SEEDS_BOX.y + 18, 11, COL.inkSoft, 'right', 'normal');
  const s = seasonIndex(world.day);
  CROPS.forEach((c, i) => {
    const r = seedRow(i);
    const selected = ui.tool === c.id;
    const hover = ui.hoverHud && ui.hoverHud.type === 'buy' && ui.hoverHud.id === c.id;
    roundRect(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fillStyle = selected ? '#fff1cf' : hover ? '#fbf7ec' : 'rgba(255,255,255,0.4)';
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = COL.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    const cy = r.y + r.h / 2;
    roundRect(ctx, r.x + 6, cy - 10, 20, 20, 5);
    ctx.fillStyle = selected ? COL.accent : '#d9c39a';
    ctx.fill();
    text(ctx, String(i + 1), r.x + 16, cy + 1, 12, selected ? '#fff' : COL.ink, 'center');
    drawCropIcon(ctx, c.id, r.x + 44, cy, 9);
    text(ctx, c.name, r.x + 60, cy - (c.bonus >= 0 ? 6 : 0), 14, COL.ink);
    if (c.bonus >= 0) {
      const on = c.bonus === s;
      text(ctx, on ? `x2 in ${SEASONS[c.bonus].name}!` : `x2 in ${SEASONS[c.bonus].name}`, r.x + 60, cy + 9, 10, on ? '#c2410c' : COL.inkSoft, 'left', on ? 'bold' : 'normal');
    }
    text(ctx, `${c.cost}c`, r.x + 182, cy, 13, world.coins >= c.cost ? COL.ink : '#b44', 'center');
    text(ctx, `${c.days}d`, r.x + 218, cy, 13, COL.ink, 'center', 'normal');
    const price = salePrice(c.id, world.day);
    text(ctx, String(price), r.x + 254, cy, 13, price > c.sell ? '#c2410c' : COL.good, 'center');
    roundRect(ctx, r.x + r.w - 64, cy - 12, 28, 24, 6);
    ctx.fillStyle = world.seeds[c.id] > 0 ? '#e4f2d4' : 'rgba(0,0,0,0.07)';
    ctx.fill();
    text(ctx, String(world.seeds[c.id]), r.x + r.w - 50, cy + 1, 14, COL.ink, 'center');
    roundRect(ctx, r.x + r.w - 30, cy - 12, 24, 24, 6);
    ctx.fillStyle = world.coins >= c.cost ? COL.good : '#b9a888';
    ctx.fill();
    text(ctx, '+', r.x + r.w - 18, cy + 1, 18, '#fff', 'center');
  });
}

function drawHarvest(ctx, world) {
  box(ctx, HARVEST_BOX);
  text(ctx, 'HARVEST BASKET', HARVEST_BOX.x + 12, HARVEST_BOX.y + 18, 14, COL.ink);
  text(ctx, `${world.harvests} picked`, HARVEST_BOX.x + HARVEST_BOX.w - 12, HARVEST_BOX.y + 18, 12, COL.inkSoft, 'right', 'normal');
  CROPS.forEach((c, i) => {
    const x = HARVEST_BOX.x + 12 + i * 70, y = HARVEST_BOX.y + 36;
    roundRect(ctx, x, y, 62, 46, 8);
    ctx.fillStyle = world.harvested[c.id] > 0 ? '#fff8e6' : 'rgba(0,0,0,0.05)';
    ctx.fill();
    ctx.globalAlpha = world.harvested[c.id] > 0 ? 1 : 0.35;
    drawCropIcon(ctx, c.id, x + 20, y + 24, 11);
    ctx.globalAlpha = 1;
    text(ctx, `x${world.harvested[c.id]}`, x + 54, y + 30, 14, COL.ink, 'right');
  });
}

function drawCanBox(ctx, world, ui) {
  const active = ui.tool === 'can';
  box(ctx, CAN_BOX, active ? '#e9f6fb' : COL.panel, active ? '#3f9fb5' : COL.panelEdge);
  ctx.save();
  ctx.translate(CAN_BOX.x + 46, CAN_BOX.y + 40);
  ctx.scale(0.72, 0.72);
  drawCan(ctx, 6, 0, 0, world.can);
  ctx.restore();
  text(ctx, 'WATERING CAN', CAN_BOX.x + 92, CAN_BOX.y + 18, 14, COL.ink);
  text(ctx, active ? 'in hand' : 'press W or 6', CAN_BOX.x + 210, CAN_BOX.y + 18, 11, active ? '#2f7f93' : COL.inkSoft, 'left', active ? 'bold' : 'normal');
  for (let k = 0; k < CAN_MAX; k++) {
    const x = CAN_BOX.x + 100 + k * 30, y = CAN_BOX.y + 48;
    ctx.beginPath();
    ctx.moveTo(x, y - 13);
    ctx.quadraticCurveTo(x + 10, y, x, y + 7);
    ctx.quadraticCurveTo(x - 10, y, x, y - 13);
    ctx.fillStyle = k < world.can ? COL.water : 'rgba(0,0,0,0.12)';
    ctx.fill();
  }
  text(ctx, `${world.can}/${CAN_MAX}`, CAN_BOX.x + CAN_BOX.w - 12, CAN_BOX.y + 44, 16, COL.ink, 'right');
  text(ctx, 'refill: F', CAN_BOX.x + CAN_BOX.w - 12, CAN_BOX.y + 62, 10, COL.inkSoft, 'right', 'normal');
}

function drawEndButton(ctx, ui) {
  const hover = ui.hoverHud && ui.hoverHud.type === 'end';
  roundRect(ctx, END_BTN.x, END_BTN.y + 4, END_BTN.w, END_BTN.h, 12);
  ctx.fillStyle = '#2c2a55';
  ctx.fill();
  roundRect(ctx, END_BTN.x, END_BTN.y + (hover ? 2 : 0), END_BTN.w, END_BTN.h, 12);
  const g = ctx.createLinearGradient(0, END_BTN.y, 0, END_BTN.y + END_BTN.h);
  g.addColorStop(0, hover ? '#6a68b8' : '#5552a0');
  g.addColorStop(1, '#3d3a7c');
  ctx.fillStyle = g;
  ctx.fill();
  const mx = END_BTN.x + 40, my = END_BTN.y + 30;
  ctx.beginPath();
  ctx.arc(mx, my, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe9a0';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(mx + 7, my - 5, 12, 0, Math.PI * 2);
  ctx.fillStyle = hover ? '#5f5dac' : '#4e4b93';
  ctx.fill();
  text(ctx, 'END DAY', END_BTN.x + END_BTN.w / 2 + 10, my - 6, 20, '#fff', 'center');
  text(ctx, 'Space', END_BTN.x + END_BTN.w / 2 + 10, my + 14, 11, '#cfcdf5', 'center', 'normal');
}

// ---------- overlays ----------
function dim(ctx, color, all = false) {
  ctx.fillStyle = color;
  ctx.fillRect(0, TOP, all ? W : GARDEN_W, H - TOP);
}

function card(ctx, x, y, w, h) {
  roundRect(ctx, x, y + 6, w, h, 18);
  ctx.fillStyle = 'rgba(40,25,10,0.35)';
  ctx.fill();
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = '#fbf3e0';
  ctx.fill();
  ctx.strokeStyle = COL.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
}

export function drawNight(ctx, summary, k, t) {
  ctx.globalAlpha = Math.min(1, k * 3);
  dim(ctx, 'rgba(20,24,60,0.72)');
  for (let i = 0; i < 40; i++) {
    const x = (i * 211) % GARDEN_W, y = TOP + 20 + ((i * 97) % 220);
    ctx.fillStyle = `rgba(255,255,230,${0.4 + 0.4 * Math.sin(t * 3 + i)})`;
    ctx.fillRect(x, y, 2.5, 2.5);
  }
  ctx.beginPath();
  ctx.arc(760, 150, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#fff2b8';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(776, 140, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#2a2f63';
  ctx.fill();
  const cx = GARDEN_W / 2, w = 520, h = summary.seasonChange || summary.goalNote ? 300 : 250, y = 250;
  card(ctx, cx - w / 2, y, w, h);
  text(ctx, `Night falls on Day ${summary.day}`, cx, y + 36, 26, COL.ink, 'center');
  const lines = [];
  lines.push(summary.grew.length ? `${summary.grew.length} crop${summary.grew.length > 1 ? 's' : ''} grew to a new stage overnight` : 'Nothing grew a stage today: keep the soil moist');
  lines.push(summary.ready ? `${summary.ready} crop${summary.ready > 1 ? 's are' : ' is'} ready to harvest` : 'No crops ready yet');
  if (summary.dry) lines.push(`${summary.dry} planted plot${summary.dry > 1 ? 's are' : ' is'} bone dry: water ${summary.dry > 1 ? 'them' : 'it'}!`);
  else if (summary.growing) lines.push('Every growing crop still has damp soil');
  lines.forEach((s, i) => text(ctx, s, cx, y + 80 + i * 30, 16, COL.inkSoft, 'center', 'normal'));
  let yy = y + 80 + lines.length * 30 + 8;
  if (summary.seasonChange) {
    text(ctx, `${summary.seasonChange} begins!`, cx, yy, 22, '#c2410c', 'center');
    yy += 30;
  }
  if (summary.goalNote) {
    text(ctx, summary.goalNote, cx, yy, 13, COL.inkSoft, 'center', 'normal');
  }
  text(ctx, 'click or press Space to wake up', cx, y + h - 22, 12, '#9a7d5f', 'center', 'normal');
  ctx.globalAlpha = 1;
}

export function drawTitle(ctx, t) {
  dim(ctx, 'rgba(40,30,15,0.35)');
  const cx = GARDEN_W / 2, w = 620, h = 392, x = cx - w / 2, y = 196;
  card(ctx, x, y, w, h);
  for (let i = 0; i < 7; i++) {
    const cols = ['#f7a8c4', '#ffd447', '#e8843b', '#9fc7e8'];
    flower(ctx, x + 50 + i * 90, y + 22 + Math.sin(t * 2 + i) * 2, 8, cols[i % 4]);
  }
  text(ctx, 'PETALPATCH GARDEN', cx, y + 78, 46, '#4f8f2e', 'center');
  text(ctx, 'Sow, water and harvest a backyard plot through four seasons.', cx, y + 120, 17, COL.inkSoft, 'center', 'normal');
  const how = [
    '1-5 pick a seed, click soil to plant it (click a seed row to buy more)',
    'W picks the watering can: crops only grow while their soil is moist',
    'Refill the can at the pond (or F), and click ripe crops to sell them',
    'Space ends the day. Seasons pay double for their favourite crop',
    `Goal: earn ${GOAL_COINS} coins by Day ${GOAL_DAY}. P pause, M mute, R restart`,
  ];
  how.forEach((s, i) => text(ctx, s, cx, y + 162 + i * 27, 15, COL.ink, 'center', 'normal'));
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  roundRect(ctx, cx - 170, y + h - 72, 340, 46, 23);
  ctx.fillStyle = `rgb(${Math.round(222 + pulse * 20)},${Math.round(110 + pulse * 15)},55)`;
  ctx.fill();
  text(ctx, 'Press ENTER or click to start', cx, y + h - 49, 19, '#fff', 'center');
}

export function drawPause(ctx) {
  dim(ctx, 'rgba(30,20,10,0.5)', true);
  card(ctx, GARDEN_W / 2 - 180, 330, 360, 120);
  text(ctx, 'PAUSED', GARDEN_W / 2, 375, 34, COL.ink, 'center');
  text(ctx, 'press P to keep gardening', GARDEN_W / 2, 418, 15, COL.inkSoft, 'center', 'normal');
}

export function drawEnd(ctx, world, best, t) {
  dim(ctx, 'rgba(40,30,15,0.45)');
  const cx = GARDEN_W / 2, w = 620, h = 500, x = cx - w / 2, y = 150;
  card(ctx, x, y, w, h);
  for (let i = 0; i < 4; i++) flower(ctx, x + 60 + i * 167, y + 26 + Math.sin(t * 2 + i) * 2, 9, SEASONS[i].tint);
  text(ctx, "SEASON'S END", cx, y + 74, 40, '#4f8f2e', 'center');
  text(ctx, `Day ${world.day} reached: a whole year in the garden`, cx, y + 112, 16, COL.inkSoft, 'center', 'normal');
  const stats = [
    ['Coins earned', String(world.score)],
    ['Total harvests', String(world.harvests)],
    ['Coins on hand', String(world.coins)],
    ['Best ever', String(best)],
  ];
  stats.forEach(([k, v], i) => {
    const sx = x + 40 + (i % 2) * 280, sy = y + 140 + Math.floor(i / 2) * 76;
    roundRect(ctx, sx, sy, 260, 64, 12);
    ctx.fillStyle = i === 0 ? '#fff1cf' : '#f4e8cc';
    ctx.fill();
    text(ctx, k.toUpperCase(), sx + 16, sy + 20, 12, COL.inkSoft);
    text(ctx, v, sx + 16, sy + 44, 26, i === 0 ? '#c2410c' : COL.ink);
  });
  const goalText = world.goalReached ? `Goal reached: ${GOAL_COINS} coins by Day ${GOAL_DAY}!` : `Goal missed: ${GOAL_COINS} coins by Day ${GOAL_DAY}`;
  text(ctx, goalText, cx, y + 310, 18, world.goalReached ? COL.good : '#b44', 'center');
  CROPS.forEach((c, i) => {
    const ix = cx - 220 + i * 110;
    drawCropIcon(ctx, c.id, ix, y + 360, 13);
    text(ctx, `x${world.harvested[c.id]}`, ix + 22, y + 366, 15, COL.ink);
  });
  if (world.score >= best && world.score > 0) text(ctx, 'New best harvest!', cx, y + 412, 16, '#c2410c', 'center');
  text(ctx, 'Press R or click to plant a new year', cx, y + h - 34, 18, COL.ink, 'center');
}

export function drawToast(ctx, toast) {
  if (!toast || toast.life <= 0) return;
  ctx.globalAlpha = Math.min(1, toast.life * 2);
  ctx.font = `bold 15px ${FONT}`;
  const w = ctx.measureText(toast.text).width + 36;
  roundRect(ctx, GARDEN_W / 2 - w / 2, H - 46, w, 34, 17);
  ctx.fillStyle = 'rgba(60,35,20,0.85)';
  ctx.fill();
  text(ctx, toast.text, GARDEN_W / 2, H - 29, 15, '#fff4da', 'center');
  ctx.globalAlpha = 1;
}
