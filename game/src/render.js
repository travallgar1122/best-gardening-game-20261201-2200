// Garden drawing: sky and sun, seasonal tree, fence, lawn, pond, beds and soil, every crop at every
// stage, the watering can in the gardener's hand, particles and floating text. Canvas code only.
import { COL, CROP_BY_ID, DAY_SECONDS, FONT, GARDEN_W, H, PLOT_GAP, PLOT_W, POND, TOP } from './config.js';
import { growthFraction, seasonIndex, seasonOf, stageOf } from './world.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

// ---------- small shape helpers ----------
function ellipse(ctx, x, y, rx, ry, fill, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}
function circle(ctx, x, y, r, fill) { ellipse(ctx, x, y, r, r, fill); }
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
/** A pointed leaf from (x, y) along angle a. */
function leaf(ctx, x, y, len, wid, a, fill, vein = true) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  if (vein) {
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(1, 0);
    ctx.lineTo(len * 0.85, 0);
    ctx.stroke();
  }
  ctx.restore();
}
function stem(ctx, x0, y0, x1, y1, w, color, bend = 0) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1);
  ctx.stroke();
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---------- background ----------
const cloudRng = makeRng(4242);
const CLOUDS = Array.from({ length: 5 }, () => ({ x: cloudRng.range(0, GARDEN_W), y: cloudRng.range(TOP + 22, TOP + 120), s: cloudRng.range(0.7, 1.3), v: cloudRng.range(4, 10) }));

function drawSky(ctx, world, t) {
  const season = seasonOf(world.day);
  const g = ctx.createLinearGradient(0, TOP, 0, 300);
  g.addColorStop(0, season.sky[0]);
  g.addColorStop(1, season.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, TOP, GARDEN_W, 250);
  // the sun crosses the sky as the day's light runs down
  const f = Math.min(1, world.time / DAY_SECONDS);
  const sx = 70 + f * (GARDEN_W - 140);
  const sy = 200 - Math.sin(f * Math.PI) * 110;
  const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 70);
  glow.addColorStop(0, 'rgba(255,240,170,0.9)');
  glow.addColorStop(1, 'rgba(255,240,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 70, sy - 70, 140, 140);
  circle(ctx, sx, sy, 26, '#ffd94a');
  circle(ctx, sx - 6, sy - 6, 14, '#ffe98a');
  for (const c of CLOUDS) {
    const x = ((c.x + t * c.v) % (GARDEN_W + 160)) - 80;
    ctx.globalAlpha = 0.9;
    ellipse(ctx, x, c.y, 34 * c.s, 14 * c.s, '#ffffff');
    ellipse(ctx, x + 22 * c.s, c.y - 8 * c.s, 24 * c.s, 15 * c.s, '#ffffff');
    ellipse(ctx, x - 20 * c.s, c.y - 4 * c.s, 20 * c.s, 12 * c.s, '#ffffff');
    ctx.globalAlpha = 1;
  }
  // far hills
  ctx.fillStyle = shade(season.lawnDark, 0.85);
  ctx.beginPath();
  ctx.moveTo(0, 262);
  for (let x = 0; x <= GARDEN_W; x += 40) ctx.lineTo(x, 236 + Math.sin(x * 0.011) * 16 + Math.sin(x * 0.027) * 6);
  ctx.lineTo(GARDEN_W, 300);
  ctx.lineTo(0, 300);
  ctx.fill();
}

function drawTree(ctx, world, t) {
  const s = seasonIndex(world.day);
  const x = 770, y = 440;
  ctx.fillStyle = '#7a4e2a';
  ctx.beginPath();
  ctx.moveTo(x - 12, y);
  ctx.lineTo(x - 7, y - 120);
  ctx.lineTo(x + 7, y - 120);
  ctx.lineTo(x + 12, y);
  ctx.fill();
  stem(ctx, x, y - 90, x - 46, y - 150, 6, '#7a4e2a', 6);
  stem(ctx, x, y - 100, x + 44, y - 158, 6, '#7a4e2a', -6);
  ellipse(ctx, x, y + 2, 34, 7, 'rgba(0,0,0,0.15)');
  if (s === 3) {
    // bare branches with snow
    stem(ctx, x - 30, y - 132, x - 60, y - 170, 3, '#7a4e2a');
    stem(ctx, x + 30, y - 140, x + 64, y - 176, 3, '#7a4e2a');
    stem(ctx, x, y - 120, x + 4, y - 190, 4, '#7a4e2a');
    ellipse(ctx, x - 46, y - 152, 12, 4, '#ffffff');
    ellipse(ctx, x + 44, y - 160, 12, 4, '#ffffff');
    ellipse(ctx, x + 3, y - 188, 8, 3, '#ffffff');
    return;
  }
  const leafCol = ['#6fbf5a', '#3f9a3f', '#e08a2c', ''][s];
  const blobs = [[0, -170, 58], [-48, -150, 40], [48, -152, 42], [-24, -196, 38], [28, -198, 36]];
  for (const [dx, dy, r] of blobs) circle(ctx, x + dx, y + dy + Math.sin(t + dx) * 1.5, r, shade(leafCol, 0.85));
  for (const [dx, dy, r] of blobs) circle(ctx, x + dx - 6, y + dy - 6, r * 0.8, leafCol);
  const dots = s === 0 ? '#ffc2d6' : s === 1 ? '#e8412f' : '#c4561c';
  const r2 = makeRng(77 + s);
  for (let i = 0; i < 18; i++) circle(ctx, x + r2.range(-80, 80), y + r2.range(-225, -125), s === 1 ? 4 : 3.5, dots);
}

function drawFence(ctx) {
  const top = 252, bot = 318;
  ctx.fillStyle = COL.fenceShade;
  ctx.fillRect(0, top + 14, GARDEN_W, 8);
  ctx.fillRect(0, bot - 22, GARDEN_W, 8);
  for (let x = 6; x < GARDEN_W; x += 30) {
    ctx.fillStyle = COL.fence;
    ctx.beginPath();
    ctx.moveTo(x, bot);
    ctx.lineTo(x, top + 8);
    ctx.lineTo(x + 10, top);
    ctx.lineTo(x + 20, top + 8);
    ctx.lineTo(x + 20, bot);
    ctx.fill();
    ctx.fillStyle = COL.fenceShade;
    ctx.fillRect(x + 16, top + 8, 4, bot - top - 8);
  }
}

function drawLawn(ctx, world) {
  const season = seasonOf(world.day);
  ctx.fillStyle = season.lawn;
  ctx.fillRect(0, 300, GARDEN_W, H - 300);
  ctx.fillStyle = season.lawnDark;
  for (let y = 320; y < H; y += 48) ctx.fillRect(0, y, GARDEN_W, 20);
  // tufts
  const r = makeRng(9);
  ctx.strokeStyle = shade(season.lawnDark, 0.85);
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = r.range(0, GARDEN_W), y = r.range(310, H);
    ctx.beginPath();
    ctx.moveTo(x - 3, y);
    ctx.lineTo(x - 5, y - 7);
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 9);
    ctx.moveTo(x + 3, y);
    ctx.lineTo(x + 5, y - 7);
    ctx.stroke();
  }
  if (seasonIndex(world.day) === 0) {
    for (let i = 0; i < 26; i++) {
      const x = r.range(0, GARDEN_W), y = r.range(310, H);
      for (let k = 0; k < 5; k++) circle(ctx, x + Math.cos(k * 1.256) * 3, y + Math.sin(k * 1.256) * 3, 2.4, i % 2 ? '#ffffff' : '#ffd1e3');
      circle(ctx, x, y, 1.8, '#ffd447');
    }
  }
  if (seasonIndex(world.day) === 3) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 40; i++) ellipse(ctx, r.range(0, GARDEN_W), r.range(310, H), r.range(10, 26), r.range(3, 6), 'rgba(255,255,255,0.6)');
  }
}

function drawPond(ctx, world, t) {
  const { x, y, rx, ry } = POND;
  const r = makeRng(31);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    ellipse(ctx, x + Math.cos(a) * (rx + 4), y + Math.sin(a) * (ry + 4), r.range(9, 13), r.range(6, 9), i % 2 ? '#a9a39a' : '#bdb7ad');
  }
  const winter = seasonIndex(world.day) === 3;
  const g = ctx.createRadialGradient(x - 20, y - 10, 6, x, y, rx);
  g.addColorStop(0, winter ? '#d4ecf7' : '#7fd0f0');
  g.addColorStop(1, winter ? '#8fc1da' : '#2f86c0');
  ellipse(ctx, x, y, rx, ry, g);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    const p = (t * 0.4 + k * 0.5) % 1;
    ctx.globalAlpha = 1 - p;
    ctx.beginPath();
    ctx.ellipse(x + 18, y + 6, 8 + p * 30, 3 + p * 12, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  if (!winter) {
    ellipse(ctx, x - 34, y + 10, 16, 9, '#4f9c3a');
    ctx.fillStyle = shade('#2f86c0', 1);
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 10);
    ctx.lineTo(x - 20, y + 4);
    ctx.lineTo(x - 22, y + 12);
    ctx.fill();
    circle(ctx, x - 38, y + 6, 4, '#ffb3cf');
  }
  for (let i = 0; i < 4; i++) {
    const rx2 = x + rx - 16 + i * 6;
    stem(ctx, rx2, y - 4, rx2 + Math.sin(t + i) * 2, y - 44 - i * 5, 3, '#5d8f3a');
    ellipse(ctx, rx2 + Math.sin(t + i) * 2, y - 44 - i * 5, 3, 8, '#7b4f2a');
  }
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('POND  refill (F)', x, y + ry + 26);
}

// ---------- beds and soil ----------
function drawBedFrame(ctx, plots) {
  const x0 = plots[0].x - 12, y0 = plots[0].y - 10;
  const w = plots.length * PLOT_W + (plots.length - 1) * PLOT_GAP + 24, h = plots[0].h + 22;
  ellipse(ctx, x0 + w / 2, y0 + h + 4, w / 2 + 6, 10, 'rgba(0,0,0,0.13)');
  roundRect(ctx, x0, y0, w, h, 8);
  ctx.fillStyle = COL.wood;
  ctx.fill();
  ctx.fillStyle = COL.woodDark;
  ctx.fillRect(x0 + 4, y0 + h - 8, w - 8, 4);
  for (let i = 1; i < plots.length; i++) ctx.fillRect(plots[i].x - PLOT_GAP / 2 - 2, y0 + 3, 4, h - 6);
}

function drawSoil(ctx, p, hover) {
  const m = p.moisture / 100;
  const dry = p.moisture <= 0;
  const top = dry ? COL.soilDry : mix(COL.soilDry, COL.soilWet, 0.45 + m * 0.55);
  roundRect(ctx, p.x, p.y, p.w, p.h, 6);
  ctx.fillStyle = top;
  ctx.fill();
  // furrows
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let k = 1; k < 4; k++) {
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y + (p.h * k) / 4);
    ctx.lineTo(p.x + p.w - 8, p.y + (p.h * k) / 4);
    ctx.stroke();
  }
  if (dry) {
    ctx.strokeStyle = '#6e5133';
    ctx.lineWidth = 1.6;
    for (const line of p.cracks) {
      ctx.beginPath();
      line.forEach(([u, v], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, p.x + u * p.w, p.y + v * p.h));
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(120,190,255,0.18)';
    ctx.fillRect(p.x + 4, p.y + p.h - 10, (p.w - 8) * m, 4);
  }
  // moisture gauge
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, p.x + 8, p.y + p.h - 8, p.w - 16, 5, 2);
  ctx.fill();
  if (m > 0) {
    ctx.fillStyle = COL.water;
    roundRect(ctx, p.x + 8, p.y + p.h - 8, (p.w - 16) * m, 5, 2);
    ctx.fill();
  }
  if (hover) {
    ctx.strokeStyle = 'rgba(255,248,220,0.95)';
    ctx.lineWidth = 3;
    roundRect(ctx, p.x - 2, p.y - 2, p.w + 4, p.h + 4, 8);
    ctx.stroke();
  }
}
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}

// ---------- plants ----------
/** A little wooden marker with the crop's colour, shown while the crop is small. */
function marker(ctx, x, y, id) {
  ctx.fillStyle = '#d9b27a';
  ctx.fillRect(x - 1.5, y - 26, 3, 26);
  roundRect(ctx, x - 11, y - 38, 22, 15, 3);
  ctx.fillStyle = '#f6e7c4';
  ctx.fill();
  drawCropIcon(ctx, id, x, y - 30.5, 6);
}

/** A compact icon of the harvested crop (used on markers and in the panels). */
export function drawCropIcon(ctx, id, x, y, s) {
  const c = CROP_BY_ID[id];
  if (id === 'radish') {
    leaf(ctx, x, y - s * 0.6, s * 0.9, s * 0.35, -2.2, c.leaf, false);
    leaf(ctx, x, y - s * 0.6, s * 0.9, s * 0.35, -0.9, c.leaf, false);
    circle(ctx, x, y + s * 0.1, s * 0.62, c.color);
    circle(ctx, x - s * 0.2, y - s * 0.1, s * 0.18, 'rgba(255,255,255,0.5)');
  } else if (id === 'carrot') {
    leaf(ctx, x, y - s * 0.6, s * 0.9, s * 0.25, -2.0, c.leaf, false);
    leaf(ctx, x, y - s * 0.6, s * 0.9, s * 0.25, -1.1, c.leaf, false);
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.45, y - s * 0.6);
    ctx.lineTo(x + s * 0.45, y - s * 0.6);
    ctx.lineTo(x, y + s);
    ctx.fill();
  } else if (id === 'sunflower') {
    for (let k = 0; k < 10; k++) ellipse(ctx, x + Math.cos(k * 0.628) * s * 0.55, y + Math.sin(k * 0.628) * s * 0.55, s * 0.36, s * 0.18, c.color, k * 0.628);
    circle(ctx, x, y, s * 0.4, '#6b3d1c');
  } else if (id === 'tomato') {
    circle(ctx, x, y + s * 0.1, s * 0.7, c.color);
    for (let k = 0; k < 5; k++) leaf(ctx, x, y - s * 0.5, s * 0.4, s * 0.14, k * 1.256, c.leaf, false);
    circle(ctx, x - s * 0.25, y - s * 0.05, s * 0.16, 'rgba(255,255,255,0.5)');
  } else {
    ellipse(ctx, x, y + s * 0.1, s * 0.85, s * 0.62, c.color);
    ctx.strokeStyle = shade(c.color, 0.75);
    ctx.lineWidth = Math.max(1, s * 0.1);
    ctx.beginPath();
    ctx.ellipse(x, y + s * 0.1, s * 0.32, s * 0.6, 0, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#5c7a2a';
    ctx.fillRect(x - s * 0.08, y - s * 0.75, s * 0.16, s * 0.3);
  }
}

/**
 * Draws one crop. base is the soil point under the plant; stage 0..3; f is progress within the
 * stage (0..1) used for gentle growth; t is time for the sway.
 */
export function drawPlant(ctx, id, stage, f, bx, by, t, phase) {
  const c = CROP_BY_ID[id];
  const sway = Math.sin(t * 1.7 + phase) * (stage === 3 ? 0.05 : 0.08);
  const g = 0.75 + 0.25 * f; // gentle growth within a stage
  ellipse(ctx, bx, by + 2, 16 + stage * 7, 5, 'rgba(0,0,0,0.18)');
  if (stage === 0) {
    ellipse(ctx, bx, by, 18, 7, '#3e2716');
    ellipse(ctx, bx, by - 2, 15, 5, '#5b3a22');
    const seedCol = { radish: '#6b4a3a', carrot: '#c9a46a', sunflower: '#3b3b3b', tomato: '#e8d29a', pumpkin: '#f1e3b4' }[id];
    for (let k = -1; k <= 1; k++) ellipse(ctx, bx + k * 6, by - 3 + Math.abs(k), 2.4, 1.6, seedCol);
    marker(ctx, bx + 30, by + 4, id);
    return;
  }
  ctx.save();
  ctx.translate(bx, by);
  ctx.rotate(sway);
  if (stage === 1) {
    const h = (id === 'sunflower' ? 18 : 12) * g;
    if (id === 'carrot') {
      for (let k = -1; k <= 1; k++) stem(ctx, 0, 0, k * 6, -h - 6, 2, c.leaf, k * 3);
      for (let k = -1; k <= 1; k++) circle(ctx, k * 6, -h - 6, 2.5, c.leaf);
    } else {
      stem(ctx, 0, 0, 0, -h, 3, shade(c.leaf, 0.85));
      const big = id === 'pumpkin' ? 1.4 : 1;
      leaf(ctx, 0, -h, 13 * big * g, 6 * big, -2.6, c.leaf);
      leaf(ctx, 0, -h, 13 * big * g, 6 * big, -0.55, c.leaf);
    }
    ctx.restore();
    marker(ctx, bx + 30, by + 4, id);
    return;
  }
  const mature = stage === 3;
  if (id === 'radish') {
    const n = mature ? 6 : 5;
    for (let k = 0; k < n; k++) leaf(ctx, 0, -6, (mature ? 30 : 22) * g, mature ? 9 : 7, -Math.PI / 2 + (k - (n - 1) / 2) * 0.42, k % 2 ? c.leaf : shade(c.leaf, 0.85));
    if (mature) {
      circle(ctx, 0, 2, 15, c.color);
      circle(ctx, -5, -3, 5, 'rgba(255,255,255,0.45)');
      ctx.fillStyle = '#f4eadf';
      ctx.beginPath();
      ctx.moveTo(-4, 14);
      ctx.lineTo(4, 14);
      ctx.lineTo(0, 26);
      ctx.fill();
    } else {
      ellipse(ctx, 0, 0, 9 * g, 6, c.color);
    }
  } else if (id === 'carrot') {
    const h = (mature ? 50 : 36) * g;
    for (let k = -3; k <= 3; k++) {
      const tx = k * (mature ? 8 : 6), ty = -h + Math.abs(k) * 6;
      stem(ctx, 0, -4, tx, ty, 2, shade(c.leaf, 0.8), k * 4);
      for (let j = 1; j <= 3; j++) {
        const px = (tx * j) / 3.4, py = -4 + ((ty + 4) * j) / 3.4;
        leaf(ctx, px, py, 8, 3, -Math.PI / 2 - 0.9 + (k > 0 ? 0.5 : 0), c.leaf, false);
        leaf(ctx, px, py, 8, 3, -Math.PI / 2 + 0.9 - (k < 0 ? 0.5 : 0), c.leaf, false);
      }
    }
    const sw = mature ? 15 : 8;
    ctx.fillStyle = c.color;
    ctx.beginPath();
    ctx.moveTo(-sw, -6);
    ctx.quadraticCurveTo(0, -12, sw, -6);
    ctx.lineTo(sw * 0.7, 8);
    ctx.lineTo(-sw * 0.7, 8);
    ctx.fill();
    if (mature) {
      ctx.strokeStyle = shade(c.color, 0.75);
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.moveTo(-sw * 0.7, -2 + k * 4);
        ctx.lineTo(-sw * 0.2, -2 + k * 4);
        ctx.stroke();
      }
    }
  } else if (id === 'sunflower') {
    const h = (mature ? 104 : 62) * g;
    stem(ctx, 0, 0, 0, -h, mature ? 6 : 5, '#4f8f2e', 6);
    for (let k = 0; k < (mature ? 4 : 3); k++) {
      const y = -14 - k * (h / 4.5);
      leaf(ctx, 0, y, 22 - k * 2, 9, k % 2 ? -0.5 : -2.65, k % 2 ? c.leaf : shade(c.leaf, 0.9));
    }
    if (mature) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * TAU;
        ellipse(ctx, Math.cos(a) * 17, -h + Math.sin(a) * 17, 11, 5, k % 2 ? c.color : '#ffb81c', a);
      }
      circle(ctx, 0, -h, 12, '#6b3d1c');
      ctx.fillStyle = '#4a2a12';
      for (let k = 0; k < 7; k++) circle(ctx, Math.cos(k * 0.9) * 6, -h + Math.sin(k * 0.9) * 6, 1.5, '#4a2a12');
    } else {
      ellipse(ctx, 0, -h, 9, 8, '#5fa23a');
      for (let k = 0; k < 5; k++) leaf(ctx, 0, -h, 10, 3.5, -Math.PI / 2 + (k - 2) * 0.5, '#7cbc4c', false);
      if (f > 0.5) circle(ctx, 0, -h - 4, 3, '#ffd447');
    }
  } else if (id === 'tomato') {
    const h = (mature ? 64 : 46) * g;
    ctx.fillStyle = '#c9a46a';
    ctx.fillRect(14, -h - 8, 4, h + 10);
    stem(ctx, 0, 0, 2, -h, 4, '#4f8a2e', -6);
    const blobs = [[-12, -h * 0.35, 14], [12, -h * 0.45, 14], [-6, -h * 0.7, 15], [8, -h * 0.85, 13], [-14, -h * 0.9, 10]];
    for (const [x, y, r] of blobs) circle(ctx, x, y, r, shade(c.leaf, 0.9));
    for (const [x, y, r] of blobs) {
      leaf(ctx, x, y, r * 1.1, r * 0.45, -0.4, c.leaf);
      leaf(ctx, x, y, r * 1.1, r * 0.45, -2.7, c.leaf);
    }
    const fruits = mature ? [[-12, -h * 0.3], [10, -h * 0.4], [-3, -h * 0.6], [13, -h * 0.75], [-14, -h * 0.82]] : [[-10, -h * 0.4], [8, -h * 0.6]];
    for (const [x, y] of fruits) {
      circle(ctx, x, y, mature ? 8 : 5, mature ? c.color : '#9ccc4a');
      circle(ctx, x - 2.5, y - 2.5, mature ? 2.5 : 1.5, 'rgba(255,255,255,0.55)');
      leaf(ctx, x, y - (mature ? 7 : 4), 4, 2, -Math.PI / 2, '#3c7a2a', false);
    }
  } else if (id === 'pumpkin') {
    ctx.strokeStyle = '#4f8a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-40, -4);
    ctx.bezierCurveTo(-20, -18, 20, 8, 44, -6);
    ctx.stroke();
    const leaves = [[-34, -10], [-12, -18], [22, -12], [40, -12]];
    for (const [x, y] of leaves) {
      circle(ctx, x, y - 6, 12, shade(c.leaf, 0.85));
      circle(ctx, x - 3, y - 9, 9, c.leaf);
    }
    const rx = (mature ? 34 : 15) * g, ry = (mature ? 24 : 11) * g;
    const col = mature ? c.color : mix('#b6c94a', '#f0a43a', f * 0.6);
    ellipse(ctx, 0, -ry + 6, rx, ry, col);
    ctx.strokeStyle = shade(mature ? c.color : '#9aae3a', 0.72);
    ctx.lineWidth = 2;
    for (const k of [0.35, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(0, -ry + 6, rx * k, ry, 0, 0, TAU);
      ctx.stroke();
    }
    ellipse(ctx, -rx * 0.45, -ry * 1.3 + 6, rx * 0.18, ry * 0.25, 'rgba(255,255,255,0.35)');
    ctx.fillStyle = '#5c6b22';
    ctx.fillRect(-3, -ry * 2 + 2, 6, 10);
  }
  ctx.restore();
  if (mature) {
    // a soft "ready" glint that bobs
    const a = 0.5 + 0.5 * Math.sin(t * 4 + phase);
    const top = { radish: 36, carrot: 56, sunflower: 128, tomato: 74, pumpkin: 54 }[id];
    ctx.globalAlpha = 0.5 + a * 0.5;
    star(ctx, bx + 22, by - top + a * 3, 5 + a * 2, '#fff7c2');
    ctx.globalAlpha = 1;
  }
}

function star(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU, rr = k % 2 ? r * 0.35 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.fill();
}

// ---------- the watering can ----------
export const HAND_SCALE = 1.35; // the can in the gardener's hand is drawn larger than the panel icon

export function canSpout(x, y, tilt, scale = HAND_SCALE) {
  const sx = -48 * scale, sy = -26 * scale;
  const c = Math.cos(-tilt), s = Math.sin(-tilt);
  return { x: x + sx * c - sy * s, y: y + sx * s + sy * c };
}

/** A stream of water falling from the spout while the can is tipped (tilt 0..0.6). */
export function drawPour(ctx, x, y, tilt, t) {
  if (tilt < 0.15) return;
  const s = canSpout(x, y, tilt);
  const k = Math.min(1, (tilt - 0.15) / 0.4);
  const len = 70 * k;
  ctx.globalAlpha = 0.55 * k;
  ctx.strokeStyle = '#9ad8ff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let j = -1; j <= 1; j++) {
    ctx.beginPath();
    ctx.moveTo(s.x + j * 4, s.y);
    ctx.quadraticCurveTo(s.x - 10 + j * 6, s.y + len * 0.4, s.x - 8 + j * 9, s.y + len);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < 9; i++) {
    const p = (t * 2.4 + i / 9) % 1;
    const j = (i % 3) - 1;
    ellipse(ctx, s.x - 4 * p + j * 8 * p, s.y + len * p, 2.6, 4.2, i % 2 ? '#6cc3f0' : '#c8ecff');
  }
}

/** The gardener's watering can, held at (x, y); tilt in radians tips the spout down. */
export function drawCan(ctx, x, y, tilt, level, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-tilt);
  ctx.scale(scale, scale);
  ellipse(ctx, 0, 30, 30, 6, 'rgba(0,0,0,0.18)');
  // spout
  ctx.fillStyle = '#2f7f93';
  ctx.beginPath();
  ctx.moveTo(-18, 4);
  ctx.lineTo(-44, -22);
  ctx.lineTo(-40, -27);
  ctx.lineTo(-14, -6);
  ctx.fill();
  ctx.save();
  ctx.translate(-46, -26);
  ctx.rotate(-0.75);
  roundRect(ctx, -5, -7, 9, 14, 3);
  ctx.fillStyle = '#e0b43a';
  ctx.fill();
  ctx.restore();
  // handle
  ctx.strokeStyle = '#2f7f93';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(4, -16, 20, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(22, 2, 14, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // body
  roundRect(ctx, -20, -14, 40, 40, 7);
  const g = ctx.createLinearGradient(-20, 0, 20, 0);
  g.addColorStop(0, '#5fc0d4');
  g.addColorStop(0.5, '#3fa2b8');
  g.addColorStop(1, '#2f7f93');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = '#e0b43a';
  ctx.fillRect(-20, -6, 40, 5);
  ctx.fillRect(-20, 18, 40, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-14, -10, 5, 30);
  // water level pips on the side
  for (let k = 0; k < 6; k++) circle(ctx, -10 + k * 4, 8, 1.5, k < level ? '#d6f3ff' : 'rgba(0,0,0,0.25)');
  ctx.restore();
}

// ---------- particles and floating text ----------
export function createFx(seed) {
  return { rng: makeRng(seed + 101), parts: [], texts: [] };
}

export function burst(fx, kind, x, y, n) {
  const r = fx.rng;
  for (let i = 0; i < n; i++) {
    let p;
    if (kind === 'soil') p = { x, y, vx: r.range(-70, 70), vy: r.range(-140, -40), g: 380, life: r.range(0.4, 0.8), size: r.range(2, 4.5), color: r.next() < 0.5 ? '#6b4426' : '#8d6238' };
    else if (kind === 'leaf') p = { x, y, vx: r.range(-60, 60), vy: r.range(-160, -60), g: 260, life: r.range(0.5, 1), size: r.range(2.5, 4.5), color: r.next() < 0.5 ? '#6fbf5a' : '#9bd46a' };
    else if (kind === 'drop') p = { x: x + r.range(-6, 6), y, vx: r.range(-40, 10), vy: r.range(40, 120), g: 520, life: r.range(0.35, 0.6), size: r.range(3, 4.5), color: r.next() < 0.6 ? '#6cc3f0' : '#bfe8ff', drop: true };
    else if (kind === 'splash') p = { x: x + r.range(-30, 30), y: y + r.range(-6, 14), vx: r.range(-50, 50), vy: r.range(-110, -30), g: 420, life: r.range(0.3, 0.6), size: r.range(1.8, 3), color: '#a9ddff', drop: true };
    else if (kind === 'spark') p = { x, y, vx: r.range(-120, 120), vy: r.range(-200, -60), g: 240, life: r.range(0.6, 1.1), size: r.range(2.5, 5), color: r.next() < 0.5 ? '#ffd447' : '#fff3a8', spark: true };
    else p = { x, y, vx: r.range(-90, 90), vy: r.range(-90, 0), g: 0, life: r.range(0.6, 1.2), size: r.range(3, 6), color: kind, spark: true };
    p.max = p.life;
    fx.parts.push(p);
  }
}

export function floatText(fx, x, y, text, color = '#fff4b0', size = 22) {
  fx.texts.push({ x, y, text, color, size, life: 1.4, max: 1.4 });
}

export function updateFx(fx, dt) {
  for (const p of fx.parts) {
    p.life -= dt;
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  fx.parts = fx.parts.filter((p) => p.life > 0);
  for (const t of fx.texts) {
    t.life -= dt;
    t.y -= 34 * dt;
  }
  fx.texts = fx.texts.filter((t) => t.life > 0);
}

export function drawFx(ctx, fx) {
  for (const p of fx.parts) {
    ctx.globalAlpha = Math.min(1, (p.life / p.max) * 1.6);
    if (p.drop) ellipse(ctx, p.x, p.y, p.size * 0.7, p.size * 1.2, p.color);
    else if (p.spark) star(ctx, p.x, p.y, p.size, p.color);
    else circle(ctx, p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of fx.texts) {
    ctx.globalAlpha = Math.min(1, (t.life / t.max) * 2);
    ctx.font = `bold ${t.size}px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(60,35,20,0.85)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

// ---------- the whole garden ----------
export function drawGarden(ctx, world, view) {
  const t = view.t;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, TOP, GARDEN_W, H - TOP);
  ctx.clip();
  drawSky(ctx, world, t);
  drawLawn(ctx, world);
  drawTree(ctx, world, t);
  drawFence(ctx);
  drawPond(ctx, world, t);
  for (let b = 0; b < 3; b++) {
    const plots = world.plots.filter((p) => p.bed === b);
    drawBedFrame(ctx, plots);
    for (const p of plots) drawSoil(ctx, p, view.hover === p.index);
    for (const p of plots) {
      if (!p.crop) continue;
      const stage = stageOf(p);
      const g = growthFraction(p);
      const edges = [0, 0.2, 0.55, 1, 1.0001];
      const f = stage === 3 ? 1 : (g - edges[stage]) / (edges[stage + 1] - edges[stage]);
      drawPlant(ctx, p.crop.id, stage, Math.max(0, Math.min(1, f)), p.x + p.w / 2, p.y + p.h * 0.62, t, p.index * 1.3);
    }
  }
  drawFx(ctx, view.fx);
  ctx.restore();
}
