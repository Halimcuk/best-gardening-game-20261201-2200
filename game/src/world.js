// Sunpatch Garden — world.js
// One job: the garden's rules. Plots, planting, watering, growth, pests,
// weeds, wilt, weather, seasons, coins and unlocks. No drawing here.

import {
  CROPS, DAYS_PER_SEASON, GOLDEN_UNLOCK_HARVESTS, GRID_COLS, GRID_ROWS,
  GROWTH_PER_WATERED_DAY, LEVELS, MASTER_COINS, SEASONS, START_COINS,
  WATER_GAIN, WATER_PER_POUR, WATER_TANK_MAX, WEATHER, cropById, levelFor,
  seasonOf,
} from './config.js';
import { chance, makeRng, pick } from './random.js';

const PLOT_COUNT = GRID_COLS * GRID_ROWS;
const LOCK_PRICES = [15, 15, 20, 20, 25, 25, 30, 35, 40, 50];
const UNLOCKED_AT_START = 8;

export function seasonGoalFor(seasonIndex) {
  return 60 + seasonIndex * 40;
}

function freshPlot(index) {
  if (index < UNLOCKED_AT_START) return { locked: false, price: 0, tilled: false, crop: null };
  return { locked: true, price: LOCK_PRICES[index - UNLOCKED_AT_START], tilled: false, crop: null };
}

export class GardenWorld {
  constructor(seed) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.day = 0;
    this.coins = START_COINS;
    this.tank = WATER_TANK_MAX;
    this.seeds = { sunbean: 3, tomato: 2, carrot: 1, pumpkin: 0, starberry: 0, sunmelon: 0 };
    this.basket = {};
    this.plots = Array.from({ length: PLOT_COUNT }, (_, i) => freshPlot(i));
    this.harvests = 0;
    this.harvestedThisSeason = 0;
    this.earnedTotal = 0;
    this.earnedThisSeason = 0;
    this.weather = pick(this.rng, WEATHER);
    this.message = 'Welcome to Sunpatch Garden! Till a bed, plant a seed, water it.';
    this.selectedTool = 'shovel';
    this.selectedSeed = 'sunbean';
    this.fx = [];
    this.summary = null;
    this.masterShown = false;
    this.seasonIndex = 0;
  }

  season() { return seasonOf(this.day); }
  dayInSeason() { return (this.day % DAYS_PER_SEASON) + 1; }
  seasonGoal() { return seasonGoalFor(this.seasonIndex); }
  level() { return levelFor(this.harvests); }
  nextLevel() { return LEVELS.find((l) => l.harvests > this.harvests) || null; }
  goldenUnlocked() { return this.harvests >= GOLDEN_UNLOCK_HARVESTS; }
  isMaster() { return this.earnedTotal >= MASTER_COINS; }

  basketCount() {
    return Object.values(this.basket).reduce((sum, n) => sum + n, 0);
  }

  basketValue() {
    let total = 0;
    for (const [id, count] of Object.entries(this.basket)) {
      total += cropById(id).sell * count;
    }
    return total;
  }

  plotAt(col, row) {
    if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
    return row * GRID_COLS + col;
  }

  say(text) { this.message = text; }

  addFx(x, y, kind) {
    this.fx.push({ x, y, kind, ttl: 1 });
    if (this.fx.length > 60) this.fx.shift();
  }

  tickFx(dt) {
    for (const particle of this.fx) particle.ttl -= dt * 1.4;
    this.fx = this.fx.filter((p) => p.ttl > 0);
  }

  buyPlot(index) {
    const plot = this.plots[index];
    if (!plot || !plot.locked) return false;
    if (this.coins < plot.price) {
      this.say(`That bed costs ${plot.price} coins. Sell some harvest first!`);
      return false;
    }
    this.coins -= plot.price;
    plot.locked = false;
    this.say(`New bed unlocked for ${plot.price} coins. Till it and plant!`);
    return true;
  }

  tillPlot(index) {
    const plot = this.plots[index];
    if (!plot || plot.locked) return this.buyPlot(index);
    if (plot.crop && plot.crop.weed) {
      plot.crop.weed = false;
      this.say('Weed pulled. The bed can breathe again.');
      return true;
    }
    if (plot.tilled) { this.say('Already tilled. Plant a seed here.'); return false; }
    plot.tilled = true;
    this.say('Bed tilled. Rich dark soil, ready for seeds.');
    return true;
  }

  plantPlot(index) {
    const plot = this.plots[index];
    if (!plot || plot.locked) return this.buyPlot(index);
    if (!plot.tilled) { this.say('Till this bed with the shovel first.'); return false; }
    if (plot.crop) { this.say('Something already grows here.'); return false; }
    const crop = cropById(this.selectedSeed);
    if (crop.rare && !this.goldenUnlocked()) {
      this.say(`Golden Sunmelon unlocks after ${GOLDEN_UNLOCK_HARVESTS} harvests.`);
      return false;
    }
    if ((this.seeds[crop.id] || 0) <= 0) {
      this.say(`No ${crop.name} seeds left. Buy more in the seed shop.`);
      return false;
    }
    this.seeds[crop.id] -= 1;
    plot.crop = { id: crop.id, growth: 0, water: 0.3, dryDays: 0, wilt: false, pest: false, weed: false };
    this.say(`${crop.name} planted. Water it so it can grow.`);
    return true;
  }

  waterPlot(index, px, py) {
    const plot = this.plots[index];
    if (!plot || plot.locked || !plot.crop) {
      this.say(plot && plot.locked ? 'Unlock this bed first.' : 'Water a planted bed.');
      return false;
    }
    if (this.tank < WATER_PER_POUR) {
      this.say('The can is empty! Click the well to refill it.');
      return false;
    }
    this.tank -= WATER_PER_POUR;
    plot.crop.water = Math.min(1, plot.crop.water + WATER_GAIN);
    plot.crop.dryDays = 0;
    plot.crop.wilt = false;
    if (px !== undefined) this.addFx(px, py, 'drop');
    this.say('Splish! The bed drinks it up.');
    return true;
  }

  harvestPlot(index, px, py) {
    const plot = this.plots[index];
    if (!plot || !plot.crop) { this.say('Nothing to pick here.'); return false; }
    if (plot.crop.growth < 1) {
      this.say('Not ripe yet. Water it and wait a day or two.');
      return false;
    }
    const crop = cropById(plot.crop.id);
    this.basket[crop.id] = (this.basket[crop.id] || 0) + 1;
    this.harvests += 1;
    this.harvestedThisSeason += 1;
    plot.crop = null;
    if (px !== undefined) this.addFx(px, py, 'coin');
    const bonus = this.season().star === crop.id ? ' (season star!)' : '';
    this.say(`${crop.name} harvested${bonus}. Sell it in the basket.`);
    if (crop.rare) this.say('A Golden Sunmelon! The garden glows.');
    return true;
  }

  clearPest(index) {
    const plot = this.plots[index];
    if (!plot || !plot.crop || !plot.crop.pest) {
      this.say('No pests here. The net is for buggy beds.');
      return false;
    }
    plot.crop.pest = false;
    this.say('Pest swept away. The plant sighs with relief.');
    return true;
  }

  buySeed(id) {
    const crop = cropById(id);
    if (crop.rare && !this.goldenUnlocked()) {
      this.say(`Golden Sunmelon unlocks after ${GOLDEN_UNLOCK_HARVESTS} harvests.`);
      return false;
    }
    if (this.coins < crop.seed) {
      this.say(`A ${crop.name} seed costs ${crop.seed} coins.`);
      return false;
    }
    this.coins -= crop.seed;
    this.seeds[id] = (this.seeds[id] || 0) + 1;
    this.selectedSeed = id;
    this.say(`Bought 1 ${crop.name} seed. It is selected now.`);
    return true;
  }

  sellBasket() {
    const value = this.basketValue();
    if (value <= 0) { this.say('The basket is empty. Harvest ripe crops first.'); return false; }
    const starBonus = Object.entries(this.basket).reduce((sum, [id, count]) => {
      const crop = cropById(id);
      return sum + (this.season().star === id ? Math.floor(crop.sell * count * 0.5) : 0);
    }, 0);
    const total = value + starBonus;
    this.coins += total;
    this.earnedTotal += total;
    this.earnedThisSeason += total;
    this.basket = {};
    this.say(starBonus > 0
      ? `Sold the harvest for ${total} coins (includes ${starBonus} season-star bonus)!`
      : `Sold the harvest for ${total} coins!`);
    return true;
  }

  refillTank() {
    if (this.tank >= WATER_TANK_MAX) { this.say('The can is already full.'); return false; }
    this.tank = WATER_TANK_MAX;
    this.say('Can refilled at the well. Fresh rainwater!');
    return true;
  }

  growthRate(crop) {
    const season = this.season();
    let rate = GROWTH_PER_WATERED_DAY / crop.days;
    rate *= this.weather.growth;
    if (season.star === crop.id) rate *= 2;
    if (season.name === 'Winter' && season.star !== crop.id) rate *= 0.75;
    return rate;
  }

  applyDayToPlot(plot) {
    const cropState = plot.crop;
    if (!cropState) return;
    const crop = cropById(cropState.id);
    if (this.weather.rain > 0) cropState.water = Math.min(1, cropState.water + this.weather.rain);
    if (cropState.water > 0.25 && !cropState.pest) {
      let rate = this.growthRate(crop);
      if (cropState.weed) rate *= 0.5;
      cropState.growth = Math.min(1, cropState.growth + rate);
    }
    cropState.water = Math.max(0, cropState.water - (0.3 + this.weather.dry));
    if (cropState.water <= 0.05) {
      cropState.dryDays += 1;
      if (cropState.dryDays >= 2) cropState.wilt = true;
    } else {
      cropState.dryDays = 0;
    }
    if (!cropState.pest && chance(this.rng, this.weather.id === 'breezy' ? 0.16 : 0.09)) cropState.pest = true;
    if (!cropState.weed && chance(this.rng, 0.11)) cropState.weed = true;
  }

  endDay() {
    for (const plot of this.plots) this.applyDayToPlot(plot);
    if (this.weather.id === 'rainy') this.tank = Math.min(WATER_TANK_MAX, this.tank + 3);
    this.day += 1;
    this.weather = pick(this.rng, WEATHER);
    const seasonChanged = this.day % DAYS_PER_SEASON === 0;
    if (seasonChanged) {
      const goal = this.seasonGoal();
      this.seasonIndex += 1;
      this.summary = {
        season: SEASONS[(this.seasonIndex - 1) % SEASONS.length].name,
        next: this.season().name,
        star: this.season().star,
        earned: this.earnedThisSeason,
        goal,
        harvests: this.harvestedThisSeason,
      };
      this.earnedThisSeason = 0;
      this.harvestedThisSeason = 0;
      this.say(`A new season begins: ${this.season().name}! ${cropById(this.season().star).name} is the star crop.`);
      return 'season';
    }
    this.say(`Day ${this.dayInSeason()} of ${this.season().name}. Weather: ${this.weather.label}.`);
    return 'day';
  }
}
