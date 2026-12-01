// PETALPATCH GARDEN constants: canvas layout, crop table, seasons, timings and palette.

export const W = 1280;
export const H = 800;
export const TOP = 64;          // top bar height
export const GARDEN_W = 880;    // garden area width (left)
export const PANEL_X = 880;     // right panel x

export const START_COINS = 40;
export const START_SEEDS = { radish: 2, carrot: 1, sunflower: 1, tomato: 0, pumpkin: 0 };
export const CAN_MAX = 6;
export const WATER_ADD = 60;
export const DAY_SECONDS = 30;       // daylight per day (real seconds)
export const MOIST_DECAY = 0.8;      // moisture lost per real second of daylight
export const NIGHT_DRY = 25;         // moisture lost at each day end
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const GOAL_COINS = 300;
export const GOAL_DAY = 21;
export const NIGHT_SECONDS = 4.5;
export const BEST_KEY = 'petalpatch.best';

export const SEASONS = [
  { name: 'Spring', speed: 1.1, sky: ['#8fd3f4', '#e9f7d8'], lawn: '#7cc25a', lawnDark: '#63a948', tint: '#f7a8c4' },
  { name: 'Summer', speed: 1.3, sky: ['#5fb8ee', '#fff0b8'], lawn: '#86c24c', lawnDark: '#6aa83a', tint: '#ffd447' },
  { name: 'Autumn', speed: 1.0, sky: ['#9cc3dd', '#fbd9a8'], lawn: '#a7b552', lawnDark: '#8c9a40', tint: '#e8843b' },
  { name: 'Winter', speed: 0.5, sky: ['#b9cfe0', '#eef3f8'], lawn: '#c9d8c4', lawnDark: '#aec2aa', tint: '#9fc7e8' },
];

// Crop table: id, name, seed cost, grow days, sell price, bonus season index (x2), colours.
export const CROPS = [
  { id: 'radish', name: 'Radish', cost: 2, days: 1, sell: 5, bonus: 0, color: '#d8344a', leaf: '#4fa83d' },
  { id: 'carrot', name: 'Carrot', cost: 3, days: 2, sell: 9, bonus: 3, color: '#f07c1e', leaf: '#5cb94a' },
  { id: 'sunflower', name: 'Sunflower', cost: 4, days: 2, sell: 11, bonus: 1, color: '#ffcc22', leaf: '#3f9a3a' },
  { id: 'tomato', name: 'Tomato', cost: 5, days: 3, sell: 16, bonus: -1, color: '#e33b2e', leaf: '#3c8f39' },
  { id: 'pumpkin', name: 'Pumpkin', cost: 8, days: 4, sell: 26, bonus: 2, color: '#f08a1c', leaf: '#4b9b3c' },
];
export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Garden: 3 beds of 4 plots each.
export const PLOT_W = 128;
export const PLOT_H = 96;
export const PLOT_GAP = 14;
export const BED_X = 48;
export const BED_YS = [330, 492, 654];
export const BEDS = 3;
export const PLOTS_PER_BED = 4;

export const POND = { x: 768, y: 702, rx: 86, ry: 50 };

// Right panel sections.
export const CAL = { x: PANEL_X + 16, y: TOP + 12, w: 368, h: 186 };
export const SEEDS_BOX = { x: PANEL_X + 16, y: TOP + 210, w: 368, h: 246, rowH: 40, rowY: TOP + 246 };
export const HARVEST_BOX = { x: PANEL_X + 16, y: TOP + 468, w: 368, h: 92 };
export const CAN_BOX = { x: PANEL_X + 16, y: TOP + 572, w: 368, h: 76 };
export const END_BTN = { x: PANEL_X + 16, y: TOP + 660, w: 368, h: 60 };

export const COL = {
  ink: '#4a3424',
  inkSoft: '#7a5d43',
  panel: '#fbf3e0',
  panelEdge: '#c9a46a',
  bar: '#5b3b25',
  barText: '#fff4da',
  accent: '#e8743b',
  gold: '#f2b632',
  wood: '#8b5a2b',
  woodDark: '#6b4220',
  soilWet: '#4f321d',
  soilDry: '#a98258',
  water: '#4aa8e0',
  fence: '#f1e4c8',
  fenceShade: '#cdb994',
  good: '#4f9c3a',
};

export const FONT = '"Trebuchet MS", Verdana, sans-serif';
