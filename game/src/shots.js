// Sunpatch Garden — shots.js
// One job: stage the screenshot scenes. Each one plays the real rules
// forward from a fresh world for a fixed number of days, using the world's
// own till/plant/water/harvest/sell actions, so the frame is what a short
// game really looks like and the same seed always gives the same frame.

const ROTATION = ['sunbean', 'tomato', 'carrot', 'pumpkin', 'starberry'];

function ensureSeeds(world, cropId) {
  if ((world.seeds[cropId] || 0) > 0) return;
  world.buySeed(cropId);
}

function autopilotDay(world, harvestReady, sell = true) {
  if (sell && world.basketValue() > 0) world.sellBasket();
  for (let index = 0; index < world.plots.length; index += 1) {
    const plot = world.plots[index];
    if (plot.locked) continue;
    if (!plot.tilled) world.tillPlot(index);
    if (plot.crop && plot.crop.growth >= 1 && harvestReady) {
      world.harvestPlot(index);
    }
    if (!plot.crop && plot.tilled) {
      const cropId = ROTATION[(index + world.day) % ROTATION.length];
      ensureSeeds(world, cropId);
      world.selectedSeed = cropId;
      world.plantPlot(index);
    }
    if (plot.crop && plot.crop.pest) world.clearPest(index);
    if (plot.crop && plot.crop.weed) world.tillPlot(index);
    if (plot.crop) {
      if (world.tank < 1) world.refillTank();
      world.waterPlot(index);
    }
  }
}

function playDays(world, days, harvestReady) {
  for (let day = 0; day < days; day += 1) {
    autopilotDay(world, harvestReady);
    world.endDay();
  }
}

/**
 * Set `world` to the named scene (start, play, harvest or season) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'harvest') {
    playDays(world, 5, true);
    // Final morning: water and tend, but do not sell.
    autopilotDay(world, false, false);
    world.endDay();
    // Pick half the ripe beds into the basket, leave the rest showing READY.
    for (let index = 0; index < world.plots.length; index += 1) {
      const plot = world.plots[index];
      if (plot.crop && plot.crop.growth >= 1 && index % 2 === 0) world.harvestPlot(index);
    }
    world.selectedTool = 'harvest';
    return { screen: 'play' };
  }
  if (name === 'season') {
    playDays(world, 7, true);
    world.selectedTool = 'water';
    return { screen: 'summary' };
  }
  if (name === 'play') {
    playDays(world, 2, true);
    // A pest and a weed, staged on real beds, so the shot shows the living challenges.
    const planted = world.plots.map((p, i) => (p.crop ? i : -1)).filter((i) => i >= 0);
    if (planted[1] !== undefined) world.plots[planted[1]].crop.pest = true;
    if (planted[3] !== undefined) world.plots[planted[3]].crop.weed = true;
    world.selectedTool = 'water';
    return { screen: 'play' };
  }
  // start: a fresh morning, first beds tilled and planted, can in hand.
  // (Only the 8 beds unlocked at the start: indices 0-7.)
  const firstBeds = [0, 1, 2, 3, 6, 7];
  for (const index of firstBeds) world.tillPlot(index);
  const starters = ['sunbean', 'tomato', 'carrot', 'sunbean', 'tomato', 'carrot'];
  firstBeds.forEach((index, i) => {
    const cropId = starters[i];
    ensureSeeds(world, cropId);
    world.selectedSeed = cropId;
    world.plantPlot(index);
    world.waterPlot(index);
  });
  world.selectedSeed = 'tomato';
  world.selectedTool = 'water';
  world.say('Day 1 of Spring. Water the sprouts and watch them grow!');
  return { screen: 'play' };
}
