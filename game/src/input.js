// Sunpatch Garden — input.js
// One job: turn mouse clicks and key presses into garden actions.
// It knows where every button and bed is (from render.js) and nothing else.

import { CROPS, TOOLS } from './config.js';
import { regions } from './render.js';

function pointIn(rect, x, y) {
  return rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function plotCentre(index) {
  const col = index % 6;
  const row = Math.floor(index / 6);
  return { x: 28 + col * 156 + 74, y: 118 + row * 140 + 66 };
}

export function attachInput(canvas, world, hooks) {
  const state = { mouse: null, hoverPlot: -1, hoverWell: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 800,
    };
  }

  function refreshHover(point) {
    const hit = regions(world);
    state.hoverPlot = -1;
    state.hoverWell = false;
    if (!point) return;
    for (const plot of hit.plots) {
      if (pointIn(plot, point.x, point.y)) state.hoverPlot = plot.index;
    }
    state.hoverWell = pointIn(hit.well, point.x, point.y);
  }

  function useToolOnPlot(index) {
    const centre = plotCentre(index);
    switch (world.selectedTool) {
      case 'shovel': hooks.sound('till'); world.tillPlot(index); break;
      case 'seed': hooks.sound('plant'); world.plantPlot(index); break;
      case 'water': hooks.sound('water'); world.waterPlot(index, centre.x, centre.y - 20); break;
      case 'harvest': hooks.sound('harvest'); world.harvestPlot(index, centre.x, centre.y); break;
      case 'net': hooks.sound('net'); world.clearPest(index); break;
      default: break;
    }
  }

  function click(point) {
    if (hooks.screen() !== 'play') { hooks.advance(); return; }
    const hit = regions(world);
    for (const tool of hit.tools) {
      if (pointIn(tool, point.x, point.y)) {
        world.selectedTool = tool.id;
        hooks.sound('click');
        return;
      }
    }
    for (const seed of hit.seeds) {
      if (pointIn(seed, point.x, point.y)) {
        const crop = CROPS.find((c) => c.id === seed.id);
        if (crop.rare && !world.goldenUnlocked()) {
          world.say(`Golden Sunmelon unlocks after ${crop.unlockHarvests} harvests.`);
          return;
        }
        world.selectedSeed = seed.id;
        world.selectedTool = 'seed';
        hooks.sound('click');
        world.say(`${crop.name} selected. Click a tilled bed to plant it.`);
        return;
      }
    }
    if (pointIn(hit.sell, point.x, point.y)) { hooks.sound('coin'); world.sellBasket(); return; }
    if (pointIn(hit.endDay, point.x, point.y)) { hooks.endDay(); return; }
    if (pointIn(hit.well, point.x, point.y)) { hooks.sound('water'); world.refillTank(); return; }
    for (const plot of hit.plots) {
      if (pointIn(plot, point.x, point.y)) { useToolOnPlot(plot.index); return; }
    }
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = toCanvas(event);
    state.mouse = point;
    refreshHover(point);
  });
  canvas.addEventListener('mouseleave', () => {
    state.mouse = null;
    state.hoverPlot = -1;
    state.hoverWell = false;
  });
  canvas.addEventListener('click', (event) => click(toCanvas(event)));

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (hooks.screen() !== 'play') {
      if (key === 'enter' || key === ' ') { event.preventDefault(); hooks.advance(); }
      return;
    }
    const tool = TOOLS.find((t) => t.key === event.key);
    if (tool) { world.selectedTool = tool.id; hooks.sound('click'); return; }
    const seedIndex = ['a', 's', 'd', 'f', 'g', 'h'].indexOf(key);
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      const crop = CROPS[seedIndex];
      if (!crop.rare || world.goldenUnlocked()) {
        world.selectedSeed = crop.id;
        world.selectedTool = 'seed';
        hooks.sound('click');
      }
      return;
    }
    if (key === ' ') { event.preventDefault(); hooks.endDay(); }
    if (key === 'm') hooks.toggleMute();
  });

  return state;
}
