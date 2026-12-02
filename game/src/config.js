// Sunpatch Garden — config.js
// One job: every tunable number, crop, season and tool definition.
// Nothing here reads the network or the clock; the world seeds its own RNG.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const GRID_COLS = 6;
export const GRID_ROWS = 3;
export const PLOT_W = 148;
export const PLOT_H = 132;
export const GRID_X = 28;
export const GRID_Y = 118;

export const DAYS_PER_SEASON = 7;
export const WATER_TANK_MAX = 10;
export const WATER_PER_POUR = 1;
export const WATER_GAIN = 0.65;
export const GROWTH_PER_WATERED_DAY = 0.5;
export const START_COINS = 40;
export const GOLDEN_UNLOCK_HARVESTS = 12;
export const MASTER_COINS = 300;

// A crop: days to ripen, seed price, sale price, colours, and the season
// that loves it (double growth and +50% sale price while it lasts).
export const CROPS = [
  { id: 'sunbean', name: 'Sunbean', days: 2, seed: 3, sell: 8, star: 'Spring',
    leaf: '#4da34a', fruit: '#f2c531', desc: 'Fast and cheerful. Ready in 2 days.' },
  { id: 'tomato', name: 'Ruby Tomato', days: 3, seed: 6, sell: 16, star: 'Summer',
    leaf: '#3f8f3a', fruit: '#e8442e', desc: 'Juicy and reliable. Ready in 3 days.' },
  { id: 'carrot', name: 'Ember Carrot', days: 3, seed: 5, sell: 14, star: 'Autumn',
    leaf: '#57a047', fruit: '#ef7d1a', desc: 'Sweet roots. Ready in 3 days.' },
  { id: 'pumpkin', name: 'Moon Pumpkin', days: 5, seed: 10, sell: 28, star: 'Summer',
    leaf: '#3e7d33', fruit: '#f08a1d', desc: 'Big and proud. Ready in 5 days.' },
  { id: 'starberry', name: 'Starberry', days: 4, seed: 12, sell: 34, star: 'Winter',
    leaf: '#2f7d4f', fruit: '#8b4fd8', desc: 'Frost-sweet berries. Ready in 4 days.' },
  { id: 'sunmelon', name: 'Golden Sunmelon', days: 6, seed: 25, sell: 80, star: 'Spring',
    leaf: '#2e7d32', fruit: '#ffd94d', rare: true, unlockHarvests: 12,
    desc: 'Rare and golden. Unlocks after 12 harvests.' },
];

export const SEASONS = [
  { name: 'Spring', sky: '#bfe8c9', star: 'sunbean', note: 'Sunbeans grow double' },
  { name: 'Summer', sky: '#ffe9a8', star: 'tomato', note: 'Ruby Tomatoes grow double' },
  { name: 'Autumn', sky: '#f6c98f', star: 'carrot', note: 'Ember Carrots grow double' },
  { name: 'Winter', sky: '#cfe4f2', star: 'starberry', note: 'Starberries grow double' },
];

// Weather rolled each morning: how it waters, grows and dries the beds.
export const WEATHER = [
  { id: 'sunny', label: 'Sunny', rain: 0, growth: 1, dry: 0.25, icon: '☀' },
  { id: 'cloudy', label: 'Cloudy', rain: 0, growth: 1, dry: 0.15, icon: '☁' },
  { id: 'rainy', label: 'Rainy', rain: 0.5, growth: 1.15, dry: 0, icon: '☂' },
  { id: 'breezy', label: 'Breezy', rain: 0, growth: 0.9, dry: 0.2, icon: '≋' },
];

export const TOOLS = [
  { id: 'shovel', name: 'Shovel', key: '1', hint: 'Till grass, pull weeds, buy locked beds' },
  { id: 'seed', name: 'Seeds', key: '2', hint: 'Plant the selected seed packet' },
  { id: 'water', name: 'Watering Can', key: '3', hint: 'Pour water on a bed (1 tank each)' },
  { id: 'harvest', name: 'Harvest Hand', key: '4', hint: 'Pick ripe crops into the basket' },
  { id: 'net', name: 'Bug Net', key: '5', hint: 'Sweep pests off a bed' },
];

export const LEVELS = [
  { harvests: 0, name: 'Sprout' },
  { harvests: 6, name: 'Grower' },
  { harvests: 15, name: 'Keeper' },
  { harvests: 30, name: 'Master Gardener' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(dayIndex) {
  return SEASONS[Math.floor(dayIndex / DAYS_PER_SEASON) % SEASONS.length];
}

export function levelFor(harvests) {
  let level = LEVELS[0];
  for (const entry of LEVELS) if (harvests >= entry.harvests) level = entry;
  return level;
}
