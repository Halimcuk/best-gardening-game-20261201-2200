// Sunpatch Garden — render.js
// One job: draw everything on the canvas — sky, beds, plants at every
// growth stage, watering can, seed and harvest inventory, season calendar,
// panels and overlays. No rules here, only pictures.

import {
  CANVAS_HEIGHT, CANVAS_WIDTH, CROPS, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS,
  GRID_X, GRID_Y, PLOT_H, PLOT_W, SEASONS, TOOLS, WATER_TANK_MAX, cropById,
} from './config.js';

export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_WIDTH, h: 56 },
  calendar: { x: 28, y: 62, w: 1224, h: 40 },
  plots: { x: GRID_X, y: GRID_Y, w: PLOT_W, h: PLOT_H, gap: 8 },
  well: { x: 60, y: 596, r: 44 },
  gardener: { x: 260, y: 560 },
  message: { x: 28, y: 532, w: 928, h: 30 },
  panel: { x: 972, y: 112, w: 280, h: 588 },
  toolbar: { x: 28, y: 712, w: 1224, h: 72 },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(angle) * rad;
    const py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.fillStyle = '#f2c531';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#b8860b';
  ctx.font = `bold ${Math.round(r)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¢', x, y + 1);
}

function drawPlant(ctx, crop, growth, cx, baseY, size, wilt) {
  const droop = wilt ? 0.5 : 0;
  const leafColor = wilt ? '#8a7a3a' : crop.leaf;
  const stemColor = wilt ? '#7a6a2e' : '#3d7a35';
  if (growth < 0.25) {
    // Sprout: two small leaves.
    ctx.strokeStyle = stemColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - size * 0.35);
    ctx.stroke();
    leaf(ctx, cx - size * 0.16, baseY - size * 0.4, size * 0.2, -0.6 - droop, leafColor);
    leaf(ctx, cx + size * 0.16, baseY - size * 0.4, size * 0.2, 0.6 + droop, leafColor);
    return;
  }
  // Stem and leaves.
  const height = size * (0.55 + growth * 0.45);
  ctx.strokeStyle = stemColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + size * 0.08, baseY - height * 0.6, cx, baseY - height);
  ctx.stroke();
  leaf(ctx, cx - size * 0.3, baseY - height * 0.45, size * 0.3, -0.7 - droop, leafColor);
  leaf(ctx, cx + size * 0.3, baseY - height * 0.55, size * 0.3, 0.7 + droop, leafColor);
  leaf(ctx, cx - size * 0.22, baseY - height * 0.8, size * 0.24, -0.5 - droop, leafColor);
  if (growth < 0.6) return;
  // Buds, then fruit for the ripe stage.
  const topY = baseY - height;
  if (growth < 1) {
    ctx.fillStyle = wilt ? '#a08a4a' : '#ffffff';
    ellipse(ctx, cx - size * 0.18, topY, size * 0.1, size * 0.1);
    ellipse(ctx, cx + size * 0.18, topY - size * 0.06, size * 0.1, size * 0.1);
    ctx.fillStyle = wilt ? '#a08a4a' : '#ffd94d';
    ellipse(ctx, cx, topY - size * 0.12, size * 0.09, size * 0.09);
    return;
  }
  ctx.fillStyle = crop.fruit;
  if (crop.id === 'sunbean') {
    // Two yellow pods hanging from the stem.
    ellipse(ctx, cx - size * 0.14, topY + size * 0.16, size * 0.1, size * 0.22);
    ellipse(ctx, cx + size * 0.14, topY + size * 0.2, size * 0.1, size * 0.22);
  } else if (crop.id === 'carrot') {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.22, baseY - size * 0.28);
    ctx.lineTo(cx + size * 0.22, baseY - size * 0.28);
    ctx.lineTo(cx, baseY + size * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d96a12';
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.14, baseY - size * 0.1);
    ctx.lineTo(cx + size * 0.14, baseY - size * 0.1);
    ctx.lineTo(cx, baseY + size * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'pumpkin' || crop.id === 'sunmelon') {
    ellipse(ctx, cx, topY + size * 0.28, size * 0.42, size * 0.34);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, topY + size * 0.28, size * 0.2, size * 0.34, 0, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    if (crop.id === 'sunmelon') {
      ctx.strokeStyle = '#7fb069';
      ctx.beginPath();
      ctx.ellipse(cx, topY + size * 0.28, size * 0.32, size * 0.34, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
  } else if (crop.id === 'starberry') {
    star(ctx, cx - size * 0.2, topY + size * 0.08, size * 0.2, crop.fruit);
    star(ctx, cx + size * 0.2, topY - size * 0.02, size * 0.17, '#a86ee0');
    star(ctx, cx, topY + size * 0.26, size * 0.15, crop.fruit);
  } else {
    ellipse(ctx, cx - size * 0.2, topY + size * 0.1, size * 0.2, size * 0.2);
    ellipse(ctx, cx + size * 0.2, topY + size * 0.02, size * 0.2, size * 0.2);
    ellipse(ctx, cx, topY + size * 0.28, size * 0.18, size * 0.18);
  }
}

function plotRect(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return {
    x: GRID_X + col * (PLOT_W + LAYOUT.plots.gap),
    y: GRID_Y + row * (PLOT_H + LAYOUT.plots.gap),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function drawPlot(ctx, world, index, hover) {
  const plot = world.plots[index];
  const r = plotRect(index);
  ctx.save();
  if (hover) { ctx.shadowColor = '#ffd94d'; ctx.shadowBlur = 14; }
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  if (plot.locked) {
    ctx.fillStyle = '#9aa58f';
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(r.x, r.y + r.h - 26, r.w, 26);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`LOCKED  ${plot.price}¢`, r.x + r.w / 2, r.y + r.h - 13);
    ctx.strokeStyle = '#6b7a5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r.x + 14, r.y + 18);
    ctx.lineTo(r.x + r.w - 14, r.y + 18);
    ctx.moveTo(r.x + 14, r.y + 34);
    ctx.lineTo(r.x + r.w - 14, r.y + 34);
    ctx.stroke();
  } else if (!plot.tilled) {
    ctx.fillStyle = '#79b657';
    ctx.fill();
    ctx.strokeStyle = '#5da03f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      const tx = r.x + 22 + i * 26;
      ctx.beginPath();
      ctx.moveTo(tx, r.y + r.h - 26);
      ctx.lineTo(tx - 5, r.y + r.h - 44);
      ctx.moveTo(tx, r.y + r.h - 26);
      ctx.lineTo(tx + 5, r.y + r.h - 44);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('wild grass — till it', r.x + r.w / 2, r.y + 22);
  } else {
    const dry = plot.crop && plot.crop.water <= 0.25;
    ctx.fillStyle = dry ? '#a98a5f' : '#6b4a2f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h * i) / 4);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h * i) / 4);
      ctx.stroke();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop.id);
      const ready = plot.crop.growth >= 1;
      if (ready) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2, r.y + r.h / 2 + 6, 52, 0, Math.PI * 2);
        ctx.stroke();
      }
      drawPlant(ctx, crop, plot.crop.growth, r.x + r.w / 2, r.y + r.h - 34, 52, plot.crop.wilt);
      // Water bar.
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, r.x + 10, r.y + r.h - 14, r.w - 20, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#4db2ff';
      roundRect(ctx, r.x + 10, r.y + r.h - 14, (r.w - 20) * plot.crop.water, 7, 3);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(crop.name, r.x + 10, r.y + 16);
      if (plot.crop.wilt) {
        ctx.fillStyle = '#ff5a3c';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('WILTED!', r.x + r.w - 10, r.y + 16);
      } else if (ready) {
        ctx.fillStyle = '#ffd94d';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('READY!', r.x + r.w - 10, r.y + 16);
      } else if (dry) {
        ctx.fillStyle = '#ffe9a8';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('THIRSTY', r.x + r.w - 10, r.y + 16);
      }
      if (plot.crop.pest) {
        ctx.fillStyle = '#3a2a1a';
        ellipse(ctx, r.x + r.w - 26, r.y + 44, 7, 5);
        ellipse(ctx, r.x + r.w - 40, r.y + 56, 6, 4);
        ctx.fillStyle = '#ff5a3c';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', r.x + r.w - 26, r.y + 30);
      }
      if (plot.crop.weed) {
        ctx.strokeStyle = '#2f6b2f';
        ctx.lineWidth = 3;
        for (const [wx, wy] of [[r.x + 22, r.y + r.h - 30], [r.x + 34, r.y + r.h - 26]]) {
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx - 6, wy - 16);
          ctx.moveTo(wx, wy);
          ctx.lineTo(wx + 6, wy - 16);
          ctx.stroke();
        }
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('tilled — plant a seed', r.x + r.w / 2, r.y + 22);
    }
  }
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4db2ff';
  roundRect(ctx, -16, -14, 30, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#2f8fd0';
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(30, -2);
  ctx.lineTo(30, 2);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7cc8ff';
  ellipse(ctx, 33, 0, 4, 6);
  ctx.strokeStyle = '#2f8fd0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-16, 0, 10, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.stroke();
  ctx.restore();
}

function drawGardener(ctx, world, mouse) {
  const gx = LAYOUT.gardener.x;
  const gy = LAYOUT.gardener.y;
  // Straw hat.
  ctx.fillStyle = '#f2c531';
  ellipse(ctx, gx, gy + 8, 34, 10);
  ctx.fillStyle = '#e8b820';
  roundRect(ctx, gx - 18, gy - 14, 36, 22, 8);
  ctx.fill();
  // Face and body.
  ctx.fillStyle = '#f2c09a';
  ellipse(ctx, gx, gy + 26, 17, 16);
  ctx.fillStyle = '#2f2f2f';
  ellipse(ctx, gx - 6, gy + 24, 2, 2.5);
  ellipse(ctx, gx + 6, gy + 24, 2, 2.5);
  ctx.strokeStyle = '#2f2f2f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(gx, gy + 30, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#4da34a';
  roundRect(ctx, gx - 22, gy + 44, 44, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#3d7a35';
  ctx.fillRect(gx - 22, gy + 44, 44, 8);
  // Arm holding the watering can when it is the active tool.
  if (world.selectedTool === 'water') {
    ctx.strokeStyle = '#f2c09a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(gx + 20, gy + 56);
    ctx.lineTo(gx + 52, gy + 44);
    ctx.stroke();
    drawWateringCan(ctx, gx + 66, gy + 46, 1.1, 0.15);
  } else {
    ctx.strokeStyle = '#f2c09a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(gx + 20, gy + 56);
    ctx.lineTo(gx + 40, gy + 78);
    ctx.stroke();
  }
  ctx.fillStyle = '#5a4632';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('Pip the gardener', gx + 96, gy + 40);
  ctx.fillStyle = '#4a5a3a';
  ctx.fillText(world.selectedTool === 'water'
    ? 'Can in hand — click a bed to water it.'
    : 'Pick a tool below, then click a bed.', gx + 96, gy + 60);
}

function drawWell(ctx, world, hover) {
  const w = LAYOUT.well;
  ctx.save();
  if (hover) { ctx.shadowColor = '#4db2ff'; ctx.shadowBlur = 12; }
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4db2ff';
  ctx.beginPath();
  ctx.arc(w.x, w.y, w.r - 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.ellipse(w.x - 10, w.y - 8, 12, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2f3a2f';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WELL', w.x, w.y + w.r + 18);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#4a5a3a';
  ctx.fillText('click to refill the can', w.x, w.y + w.r + 34);
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#2f5d34';
  ctx.fillRect(0, 0, CANVAS_WIDTH, 56);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpatch Garden', 20, 29);
  drawCoin(ctx, 330, 28, 13);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${world.coins}¢`, 350, 29);
  // Water tank.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 470, 18, 130, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#4db2ff';
  roundRect(ctx, 470, 18, 130 * (world.tank / WATER_TANK_MAX), 20, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`💧 ${world.tank}/${WATER_TANK_MAX}`, 535, 29);
  // Day, season, weather.
  const season = world.season();
  ctx.textAlign = 'left';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText(`Day ${world.dayInSeason()}/${DAYS_PER_SEASON} · ${season.name}`, 640, 22);
  ctx.font = '15px sans-serif';
  ctx.fillText(`${world.weather.icon} ${world.weather.label} · ${world.level().name}`, 640, 42);
  // Season goal progress.
  const goal = world.seasonGoal();
  const progress = Math.min(1, world.earnedThisSeason / goal);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 980, 16, 180, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  roundRect(ctx, 980, 16, 180 * progress, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Season goal ${world.earnedThisSeason}/${goal}¢`, 980, 42);
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(`Harvests: ${world.harvests}`, 1260, 29);
}

function drawCalendar(ctx, world) {
  const cal = LAYOUT.calendar;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, cal.x - 8, cal.y - 6, cal.w + 16, cal.h + 12, 10);
  ctx.fill();
  ctx.fillStyle = '#2f3a2f';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEASON CALENDAR', cal.x, cal.y + 14);
  const cellW = 22;
  const startX = cal.x + 160;
  const season = world.season();
  for (let s = 0; s < SEASONS.length; s += 1) {
    const seasonStartX = startX + s * (DAYS_PER_SEASON * (cellW + 3) + 16);
    ctx.fillStyle = s === Math.floor(world.day / DAYS_PER_SEASON) % 4 ? '#2f5d34' : '#6b7a5e';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(SEASONS[s].name.slice(0, 3).toUpperCase(), seasonStartX, cal.y + 4);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayIndex = s * DAYS_PER_SEASON + d;
      const cx = seasonStartX + d * (cellW + 3);
      const isToday = dayIndex === world.day;
      const isPast = dayIndex < world.day;
      ctx.fillStyle = isToday ? '#ffd94d' : isPast ? '#9dc08a' : '#e8e4d2';
      roundRect(ctx, cx, cal.y + 12, cellW, 20, 5);
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = isToday ? '#5a3a00' : '#3a4a35';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${d + 1}`, cx + cellW / 2, cal.y + 23);
      if (SEASONS[s].star && d === 3) {
        ctx.fillStyle = '#e8a100';
        ctx.font = '11px sans-serif';
        ctx.fillText('★', cx + cellW / 2, cal.y + 8);
      }
    }
  }
  ctx.fillStyle = '#2f3a2f';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`★ star: ${cropById(season.star).name} · 2× growth · +50% sale`, cal.x + cal.w, cal.y + 14);
}

function drawPanel(ctx, world, ui) {
  const p = LAYOUT.panel;
  ctx.fillStyle = '#f7f3e3';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d8cfae';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#2f5d34';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('SEED SHOP — click to buy', p.x + 14, p.y + 26);
  let y = p.y + 38;
  for (const crop of CROPS) {
    const locked = crop.rare && !world.goldenUnlocked();
    const selected = world.selectedSeed === crop.id;
    const row = { x: p.x + 10, y, w: p.w - 20, h: 44 };
    ctx.fillStyle = selected ? '#ffe9a8' : '#fff';
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#e8a100';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, row.x + 20, row.y + 22, 11, 11);
    ctx.fillStyle = '#2f3a2f';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, row.x + 38, row.y + 18);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#5a6a55';
    ctx.fillText(`${crop.seed}¢ · ${crop.days}d · sells ${crop.sell}¢`, row.x + 38, row.y + 35);
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = locked ? '#b03a2e' : '#2f5d34';
    ctx.fillText(locked ? `🔒 ${crop.unlockHarvests} harvests` : `×${world.seeds[crop.id] || 0}`, row.x + row.w - 10, row.y + 25);
    y += 50;
  }
  const basketY = y + 8;
  ctx.fillStyle = '#2f5d34';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST BASKET', p.x + 14, basketY);
  let by = basketY + 8;
  const entries = Object.entries(world.basket);
  if (entries.length === 0) {
    ctx.fillStyle = '#5a6a55';
    ctx.font = '13px sans-serif';
    ctx.fillText('Empty — pick ripe crops!', p.x + 14, by + 16);
    by += 22;
  } else {
    for (const [id, count] of entries) {
      const crop = cropById(id);
      ctx.fillStyle = '#2f3a2f';
      ctx.font = '13px sans-serif';
      ctx.fillText(`${crop.name} ×${count}`, p.x + 14, by + 16);
      ctx.textAlign = 'right';
      ctx.fillText(`${crop.sell * count}¢`, p.x + p.w - 14, by + 16);
      ctx.textAlign = 'left';
      by += 20;
    }
  }
  // Sell button.
  const sell = { x: p.x + 14, y: by + 8, w: p.w - 28, h: 40 };
  ctx.fillStyle = world.basketValue() > 0 ? '#2f8f3a' : '#9aa58f';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`SELL ALL — ${world.basketValue()}¢`, sell.x + sell.w / 2, sell.y + 26);
  // End day button.
  const end = { x: p.x + 14, y: sell.y + 52, w: p.w - 28, h: 44 };
  ctx.fillStyle = '#e8722a';
  roundRect(ctx, end.x, end.y, end.w, end.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('END DAY  (Space)', end.x + end.w / 2, end.y + 29);
  ctx.fillStyle = '#5a6a55';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.muted ? 'Sound: off (M)' : 'Sound: on (M)', p.x + p.w / 2, end.y + 62);
}

function drawToolbar(ctx, world) {
  const t = LAYOUT.toolbar;
  ctx.fillStyle = '#2f5d34';
  roundRect(ctx, t.x, t.y, t.w, t.h, 14);
  ctx.fill();
  let x = t.x + 12;
  for (const tool of TOOLS) {
    const selected = world.selectedTool === tool.id;
    const bw = 168;
    ctx.fillStyle = selected ? '#ffd94d' : 'rgba(255,255,255,0.14)';
    roundRect(ctx, x, t.y + 10, bw, 52, 10);
    ctx.fill();
    ctx.fillStyle = selected ? '#5a3a00' : '#fff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`[${tool.key}] ${tool.name}`, x + 12, t.y + 28);
    ctx.font = '12px sans-serif';
    ctx.fillText(tool.id === 'water' ? '💧 in hand' : tool.id === 'seed' ? 'plant selected seed' : '', x + 12, t.y + 48);
    x += bw + 10;
  }
  const tool = TOOLS.find((entry) => entry.id === world.selectedTool);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(tool ? tool.hint : '', x + 6, t.y + 36);
}

function drawFx(ctx, world) {
  for (const particle of world.fx) {
    const alpha = Math.max(0, particle.ttl);
    ctx.globalAlpha = alpha;
    if (particle.kind === 'drop') {
      ctx.fillStyle = '#4db2ff';
      for (let i = 0; i < 5; i += 1) {
        ellipse(ctx, particle.x - 16 + i * 8, particle.y + (1 - particle.ttl) * 26 + (i % 2) * 6, 3, 5);
      }
    } else {
      drawCoin(ctx, particle.x, particle.y - (1 - particle.ttl) * 30, 9);
    }
  }
  ctx.globalAlpha = 1;
}

function drawOverlay(ctx, title, lines, button) {
  ctx.fillStyle = 'rgba(20,40,25,0.72)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#f7f3e3';
  roundRect(ctx, 290, 150, 700, 470, 18);
  ctx.fill();
  ctx.fillStyle = '#2f5d34';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 640, 210);
  ctx.fillStyle = '#2f3a2f';
  ctx.font = '17px sans-serif';
  let y = 258;
  for (const line of lines) {
    ctx.fillText(line, 640, y);
    y += 32;
  }
  if (button) {
    ctx.fillStyle = '#e8722a';
    roundRect(ctx, 490, 540, 300, 52, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(button, 640, 574);
  }
}

export function regions(world) {
  const list = { plots: [], seeds: [], tools: [], sell: null, endDay: null, well: null, overlayButton: null };
  for (let i = 0; i < world.plots.length; i += 1) list.plots.push({ ...plotRect(i), index: i });
  const p = LAYOUT.panel;
  let y = p.y + 38;
  for (const crop of CROPS) {
    list.seeds.push({ x: p.x + 10, y, w: p.w - 20, h: 44, id: crop.id });
    y += 50;
  }
  const basketY = y + 8;
  let by = basketY + 8;
  const entries = Object.entries(world.basket);
  by += entries.length === 0 ? 22 : entries.length * 20;
  list.sell = { x: p.x + 14, y: by + 8, w: p.w - 28, h: 40 };
  list.endDay = { x: p.x + 14, y: list.sell.y + 52, w: p.w - 28, h: 44 };
  list.well = { x: LAYOUT.well.x - LAYOUT.well.r, y: LAYOUT.well.y - LAYOUT.well.r, w: LAYOUT.well.r * 2, h: LAYOUT.well.r * 2 };
  let x = LAYOUT.toolbar.x + 12;
  for (const tool of TOOLS) {
    list.tools.push({ x, y: LAYOUT.toolbar.y + 10, w: 168, h: 52, id: tool.id });
    x += 178;
  }
  list.overlayButton = { x: 490, y: 540, w: 300, h: 52 };
  return list;
}

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function drawGame(ctx, world, ui) {
  const season = world.season();
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Garden fence.
  ctx.strokeStyle = '#8a6a4a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, GRID_Y - 12);
  ctx.lineTo(20 + GRID_COLS * (PLOT_W + 8), GRID_Y - 12);
  ctx.stroke();
  const hoverPlot = ui.hoverPlot;
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, hoverPlot === i);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  // Message line.
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  roundRect(ctx, LAYOUT.message.x - 6, LAYOUT.message.y - 4, LAYOUT.message.w + 12, LAYOUT.message.h, 8);
  ctx.fill();
  ctx.fillStyle = '#2f3a2f';
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(world.message, LAYOUT.message.x + 6, LAYOUT.message.y + 11);
  drawWell(ctx, world, ui.hoverWell);
  drawGardener(ctx, world, ui.mouse);
  drawPanel(ctx, world, ui);
  drawToolbar(ctx, world);
  drawFx(ctx, world);
  // Watering can follows the mouse when it is the active tool.
  if (ui.screen === 'play' && world.selectedTool === 'water' && ui.mouse) {
    drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 10, 1, -0.35);
    ctx.fillStyle = '#4db2ff';
    for (let i = 0; i < 3; i += 1) {
      ellipse(ctx, ui.mouse.x + 18 + i * 7, ui.mouse.y + 12 + i * 8, 2.5, 4);
    }
  }
  if (ui.screen === 'title') {
    drawOverlay(ctx, '🌻 Sunpatch Garden', [
      'Till beds, plant seeds, water them and harvest.',
      'Sell the harvest to buy more seeds and new beds.',
      'Watch the season calendar: the star crop grows double',
      'and sells for +50%. Mind pests, weeds and thirsty plants!',
      'Mouse to play · keys 1-5 tools · Space ends the day.',
      'Goal: earn 300 coins and become Master Gardener.',
    ], 'START GARDENING');
  } else if (ui.screen === 'summary' && world.summary) {
    const s = world.summary;
    drawOverlay(ctx, `${s.season} Season Report`, [
      `You harvested ${s.harvests} crops and earned ${s.earned}¢ (goal was ${s.goal}¢).`,
      `Next season: ${s.next}. Star crop: ${cropById(s.star).name}.`,
      `Total harvests: ${world.harvests} · Coins: ${world.coins}¢`,
      world.goldenUnlocked() ? 'Golden Sunmelon seeds are unlocked!' : `Golden Sunmelon unlocks at ${12} harvests.`,
      'Keep the beds watered — a new season brings new weather.',
    ], 'CONTINUE');
  } else if (ui.screen === 'master') {
    drawOverlay(ctx, '🏆 Master Gardener!', [
      `You earned ${world.earnedTotal} coins in Sunpatch Garden.`,
      `${world.harvests} crops harvested across the seasons.`,
      'The garden is yours. Keep growing, or start a fresh season!',
    ], 'KEEP GARDENING');
  }
  void pointIn;
}
