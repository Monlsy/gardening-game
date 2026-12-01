// render.js — every pixel of Season's Keep: the garden, the plants at each
// growth stage, the season calendar, the seed and harvest panels, the toolbar,
// the watering-can cursor and the title / pause / end screens. All art is
// drawn with canvas paths (no image files, no emoji — headless fonts vary).

import { PALETTE, LAYOUT, SEASONS, CROPS, CROP_ORDER, STAGE_NAMES, MOISTURE_NAMES, TOOLS, ECONOMY, DAYS_PER_SEASON, TOTAL_DAYS } from './config.js';
import { seasonOf, dayInSeason, growthStage, isMature, sellPrice } from './world.js';
import { bedRect, TOOLBAR_BUTTONS, WELL_BUTTON, NEXT_DAY_BUTTON, SELL_BUTTON, seedRowRect, upgradeRowRect, UPGRADES } from './input.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight, align) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 400} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Season-tinted lawn behind the garden.
function seasonLawn(seasonId) {
  switch (seasonId) {
    case 'spring': return '#8fbf6a';
    case 'summer': return '#7fb069';
    case 'autumn': return '#a8a05e';
    case 'winter': return '#cfdde8';
    default: return '#7fb069';
  }
}

// ---- plants: one recognisable drawing per crop per stage ----
function drawPlant(ctx, cropId, stage, cx, cy, s, withered) {
  const crop = CROPS[cropId];
  const leafC = withered ? PALETTE.withered : crop.leafColor;
  const fruitC = withered ? '#8a7a52' : crop.color;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seeds: three little mounds with dots.
    ctx.fillStyle = '#6b4423';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.ellipse(dx, 4, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, dx, 0, 2.5, '#e8d5a8');
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = leafC;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(0, -4); ctx.stroke();
    leaf(ctx, 0, -4, 16, -0.7, leafC);
    leaf(ctx, 0, -4, 16, Math.PI + 0.7, leafC);
  } else if (stage === 2) {
    // Seedling: stem with a ring of leaves.
    ctx.strokeStyle = leafC;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -10); ctx.stroke();
    for (let k = 0; k < 5; k++) leaf(ctx, 0, -6, 18, (k / 5) * Math.PI * 2 - 0.4, leafC);
    circle(ctx, 0, -12, 4, leafC);
  } else {
    // Mature: each crop looks different.
    if (cropId === 'carrot') {
      for (let k = 0; k < 5; k++) leaf(ctx, 0, -2, 26, (k / 5) * Math.PI * 2 - 0.5, leafC);
      ctx.fillStyle = fruitC;
      ctx.beginPath(); ctx.ellipse(-9, 12, 8, 6, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(9, 12, 8, 6, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c25a28';
      ctx.fillRect(-11, 8, 4, 3); ctx.fillRect(7, 8, 4, 3);
    } else if (cropId === 'tomato') {
      ctx.strokeStyle = leafC; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -14); ctx.stroke();
      for (let k = 0; k < 4; k++) leaf(ctx, 0, -4, 22, (k / 4) * Math.PI * 2 + 0.3, leafC);
      circle(ctx, -14, 6, 9, fruitC);
      circle(ctx, 12, 2, 9, fruitC);
      circle(ctx, 0, 12, 9, fruitC);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      circle(ctx, -17, 3, 2.5, 'rgba(255,255,255,0.4)');
      circle(ctx, 9, -1, 2.5, 'rgba(255,255,255,0.4)');
    } else if (cropId === 'pumpkin') {
      ctx.strokeStyle = leafC; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-30, 8); ctx.quadraticCurveTo(0, -18, 30, 8); ctx.stroke();
      leaf(ctx, -18, -4, 20, -0.9, leafC);
      leaf(ctx, 18, -4, 20, Math.PI + 0.9, leafC);
      ctx.fillStyle = fruitC;
      ctx.beginPath(); ctx.ellipse(0, 10, 26, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d18a1d'; ctx.lineWidth = 2;
      for (const dx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.ellipse(dx, 10, 5, 19, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      }
      ctx.fillStyle = '#7a5a20';
      ctx.fillRect(-2, -10, 4, 8);
    } else if (cropId === 'sunflower') {
      ctx.strokeStyle = leafC; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -16); ctx.stroke();
      leaf(ctx, 0, 2, 20, -0.8, leafC);
      leaf(ctx, 0, 6, 20, Math.PI + 0.8, leafC);
      // Flower head: yellow petals around a brown centre.
      ctx.fillStyle = fruitC;
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        ctx.save();
        ctx.translate(Math.cos(a) * 13, -22 + Math.sin(a) * 13);
        ctx.rotate(a);
        ctx.beginPath(); ctx.ellipse(7, 0, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      circle(ctx, 0, -22, 10, '#7a4a1d');
      ctx.fillStyle = '#a87a3a';
      circle(ctx, -3, -24, 1.5, '#a87a3a'); circle(ctx, 3, -20, 1.5, '#a87a3a'); circle(ctx, 1, -25, 1.5, '#a87a3a');
    } else if (cropId === 'strawberry') {
      for (let k = 0; k < 5; k++) leaf(ctx, 0, 0, 22, (k / 5) * Math.PI * 2, leafC);
      circle(ctx, -13, 8, 6.5, fruitC);
      circle(ctx, 12, 6, 6.5, fruitC);
      circle(ctx, 0, 13, 6.5, fruitC);
      ctx.fillStyle = '#ffd9e2';
      circle(ctx, -15, 6, 1.5, '#ffd9e2'); circle(ctx, 10, 4, 1.5, '#ffd9e2'); circle(ctx, -2, 11, 1.5, '#ffd9e2');
    }
  }
  ctx.restore();
}

// ---- the watering can, drawn at the mouse when it is the active tool ----
function drawWateringCan(ctx, x, y, scale, tilt, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt || -0.15);
  ctx.scale(scale || 1, scale || 1);
  // Body.
  ctx.fillStyle = '#5db8e8';
  rr(ctx, -16, -14, 34, 28, 8);
  ctx.fill();
  ctx.fillStyle = '#2f8fc4';
  rr(ctx, -16, 6, 34, 8, 4);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f8fc4';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(18, 0, 10, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  // Spout with rose head.
  ctx.strokeStyle = '#2f8fc4';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-16, -6); ctx.lineTo(-34, -20); ctx.stroke();
  ctx.fillStyle = '#2f8fc4';
  ctx.beginPath(); ctx.arc(-36, -22, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bfe6f7';
  circle(ctx, -38, -24, 1.6, '#bfe6f7'); circle(ctx, -34, -25, 1.6, '#bfe6f7');
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = '#5db8e8';
    for (let k = 0; k < 6; k++) {
      const dx = -34 + (k % 3) * 7 - 4;
      const dy = -8 + Math.floor(k / 3) * 12 + ((k * 7) % 5);
      circle(ctx, x + dx, y + dy + 14, 2.5, '#5db8e8');
    }
  }
}

// Small vector icons for the toolbar tools (no emoji — fonts vary).
function drawToolIcon(ctx, toolId, cx, cy, s, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  if (toolId === 'hoe') {
    ctx.beginPath(); ctx.moveTo(-8, 10); ctx.lineTo(8, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -10); ctx.lineTo(14, -4); ctx.lineTo(10, 0); ctx.lineTo(4, -6); ctx.closePath(); ctx.fill();
  } else if (toolId === 'seeds') {
    ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(0, -14); ctx.lineTo(8, -6); ctx.lineTo(6, 10); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.stroke();
  } else if (toolId === 'can') {
    drawWateringCan(ctx, 2, 2, 0.55, -0.1, false);
  } else if (toolId === 'sickle') {
    ctx.beginPath(); ctx.arc(2, 2, 11, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-9, 12); ctx.lineTo(-13, 16); ctx.stroke();
  }
  ctx.restore();
}

// ---- beds ----
function soilColor(moisture) {
  return moisture === 0 ? PALETTE.soilDry : moisture === 1 ? PALETTE.soilMoist : PALETTE.soilWet;
}

function drawBed(ctx, world, i) {
  const bed = world.beds[i];
  const r = bedRect(i);
  const seasonId = SEASONS[seasonOf(world.day)].id;
  // Grass base.
  ctx.fillStyle = bed.tilled ? soilColor(bed.moisture) : (seasonId === 'winter' ? '#b9cdd9' : PALETTE.grass);
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  if (!bed.tilled) {
    // Untilled grass: a few tufts.
    ctx.strokeStyle = seasonId === 'winter' ? '#9db8c6' : PALETTE.grassDark;
    ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const gx = r.x + 18 + k * 32 + ((i * 7 + k * 13) % 11);
      const gy = r.y + 24 + ((i * 5 + k * 29) % 70);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 8); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 8); ctx.stroke();
    }
  } else {
    // Tilled furrows.
    ctx.strokeStyle = PALETTE.soilLine;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.5;
    for (let k = 1; k < 4; k++) {
      const fy = r.y + (r.h / 4) * k;
      ctx.beginPath(); ctx.moveTo(r.x + 8, fy); ctx.lineTo(r.x + r.w - 8, fy); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Moisture dots.
    for (let k = 0; k < bed.moisture; k++) {
      ctx.fillStyle = '#7ec8ef';
      ctx.beginPath(); ctx.arc(r.x + r.w - 14 - k * 12, r.y + 14, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Greenhouse glass over winter beds.
  if (world.upgrades.greenhouse && bed.crop && seasonId === 'winter') {
    ctx.fillStyle = 'rgba(190,225,245,0.35)';
    rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.5;
    rr(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8);
    ctx.stroke();
  }
  // The plant.
  if (bed.crop && !bed.isPartner) {
    const stage = growthStage(bed);
    const cx = bed.crop === 'pumpkin' ? r.x + r.w + 5 : r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 8;
    const s = bed.crop === 'pumpkin' ? 1.5 : 1.15;
    drawPlant(ctx, bed.crop, stage, cx, cy, s, bed.withered);
    if (isMature(bed)) {
      // Ripe glow ring, centred on the plant itself (pumpkins span two beds).
      const gx = bed.crop === 'pumpkin' ? r.x + r.w + 5 : r.x + r.w / 2;
      const grx = bed.crop === 'pumpkin' ? 58 : 44;
      ctx.strokeStyle = 'rgba(232,185,60,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(gx, r.y + r.h / 2 + 8, grx, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Pest: a caterpillar on the bed.
  if (bed.pest) {
    const px = r.x + r.w - 30;
    const py = r.y + r.h - 26;
    ctx.fillStyle = '#7ac74f';
    for (let k = 0; k < 3; k++) circle(ctx, px + k * 8, py, 6, '#7ac74f');
    ctx.fillStyle = '#2f3a26';
    circle(ctx, px + 17, py - 2, 1.5, '#2f3a26');
    text(ctx, '!', px + 22, py - 16, 18, PALETTE.danger, 800);
  }
  // Hover / selected outline.
  if (world.hoverBed === i || world.selectedBed === i) {
    ctx.strokeStyle = world.selectedBed === i ? PALETTE.gold : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = world.selectedBed === i ? 3.5 : 2;
    rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
    ctx.stroke();
  }
}

// ---- top season calendar bar ----
function drawTopbar(ctx, world) {
  const bar = LAYOUT.topbar;
  ctx.fillStyle = PALETTE.topbar;
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  ctx.fillStyle = PALETTE.topbarEdge;
  ctx.fillRect(bar.x, bar.y + bar.h - 3, bar.w, 3);
  text(ctx, "SEASON'S KEEP", 20, 29, 20, '#fdf6e3', 800);
  // Calendar: 4 seasons x 5 day dots.
  const cx0 = 300;
  const segW = 150;
  SEASONS.forEach((season, si) => {
    const x = cx0 + si * segW;
    const active = si === seasonOf(world.day);
    const past = si < seasonOf(world.day);
    ctx.fillStyle = active ? season.color : past ? '#5c6b4e' : '#42513c';
    rr(ctx, x, 12, segW - 10, 32, 8);
    ctx.fill();
    text(ctx, season.name, x + 10, 21, 12, active ? '#2f3a26' : '#d9e2c9', 700);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dx = x + 14 + d * 13;
      const done = past || (active && d < dayInSeason(world.day));
      const today = active && d === dayInSeason(world.day) - 1;
      circle(ctx, dx, 36, today ? 5 : 3.5, done ? '#fdf6e3' : 'rgba(253,246,227,0.4)');
      if (today) { ctx.strokeStyle = '#fdf6e3'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(dx, 36, 7, 0, Math.PI * 2); ctx.stroke(); }
    }
  });
  const bonus = SEASONS[seasonOf(world.day)];
  text(ctx, `Day ${world.day} / ${TOTAL_DAYS}  ·  ${bonus.name} bonus: ${bonus.bonusText}`, 930, 22, 14, '#fdf6e3', 600);
  const weatherNames = { sunny: 'Sunny', rain: 'Rain', pests: 'Pests!', bees: 'Bees' };
  text(ctx, `Today: ${weatherNames[world.weather] || world.weather}`, 930, 42, 13, '#d9e2c9', 500);
}

// ---- left panel: seed shop / seed inventory ----
function drawLeftPanel(ctx, world) {
  const p = LAYOUT.leftPanel;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();
  text(ctx, 'SEED SHOP', p.x + 12, p.y + 18, 15, PALETTE.ink, 800);
  text(ctx, 'click to select · again to buy', p.x + 12, p.y + 38, 10.5, PALETTE.inkSoft, 500);
  CROP_ORDER.forEach((id, k) => {
    const r = seedRowRect(k);
    const crop = CROPS[id];
    const selected = world.selectedSeed === id;
    ctx.fillStyle = selected ? '#e8f3d8' : PALETTE.cream;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) { ctx.strokeStyle = PALETTE.leaf; ctx.lineWidth = 2; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    drawPlant(ctx, id, 3, r.x + 26, r.y + 30, 0.55, false);
    text(ctx, crop.name, r.x + 52, r.y + 16, 14, PALETTE.ink, 700);
    text(ctx, `x ${world.seeds[id]}`, r.x + 52, r.y + 36, 13, PALETTE.inkSoft, 600);
    text(ctx, `${crop.seedPrice}g`, r.x + r.w - 10, r.y + 16, 13, PALETTE.goldDark, 800, 'right');
    text(ctx, `${crop.days}d · ${crop.sellPrice}g`, r.x + r.w - 10, r.y + 36, 11, PALETTE.inkSoft, 500, 'right');
  });
  text(ctx, `Goal: earn ${ECONOMY.goalGold} gold`, p.x + 12, p.y + 470, 13, PALETTE.ink, 700);
  text(ctx, `in ${TOTAL_DAYS} days — you have`, p.x + 12, p.y + 490, 12, PALETTE.inkSoft, 500);
  text(ctx, `${world.earned} gold so far`, p.x + 12, p.y + 510, 12, PALETTE.inkSoft, 500);
}

// ---- right panel: harvest inventory, gold, upgrades ----
function drawRightPanel(ctx, world) {
  const p = LAYOUT.rightPanel;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.stroke();
  text(ctx, 'HARVEST', p.x + 12, p.y + 18, 15, PALETTE.ink, 800);
  // Gold purse.
  circle(ctx, p.x + 24, p.y + 52, 13, PALETTE.gold);
  text(ctx, 'G', p.x + 24, p.y + 53, 14, '#7a5a10', 800, 'center');
  text(ctx, `${world.gold} gold`, p.x + 44, p.y + 52, 18, PALETTE.ink, 800);
  CROP_ORDER.forEach((id, k) => {
    const y = p.y + 92 + k * 36;
    const crop = CROPS[id];
    const h = world.harvest[id];
    drawPlant(ctx, id, 3, p.x + 24, y + 8, 0.5, false);
    text(ctx, crop.name, p.x + 46, y + 8, 13, PALETTE.ink, 600);
    text(ctx, `x ${h.n}`, p.x + p.w - 12, y + 8, 13, h.n > 0 ? PALETTE.ink : PALETTE.inkSoft, 700, 'right');
  });
  const sb = SELL_BUTTON;
  const anyHarvest = CROP_ORDER.some((id) => world.harvest[id].n > 0);
  ctx.fillStyle = anyHarvest ? PALETTE.gold : '#cbbf9e';
  rr(ctx, sb.x, sb.y, sb.w, sb.h, 8);
  ctx.fill();
  text(ctx, 'SELL ALL', sb.x + sb.w / 2, sb.y + sb.h / 2 + 1, 15, '#5d3f0a', 800, 'center');
  text(ctx, 'UPGRADES', p.x + 12, p.y + 328, 15, PALETTE.ink, 800);
  UPGRADES.forEach((u, k) => {
    const r = upgradeRowRect(k);
    const owned = world.upgrades[u.id];
    ctx.fillStyle = owned ? '#e8f3d8' : PALETTE.cream;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    text(ctx, u.name, r.x + 10, r.y + 14, 13, PALETTE.ink, 700);
    text(ctx, owned ? 'OWNED' : `${u.price} gold`, r.x + r.w - 10, r.y + 14, 12, owned ? PALETTE.leafDark : PALETTE.goldDark, 800, 'right');
    text(ctx, u.blurb, r.x + 10, r.y + 33, 11, PALETTE.inkSoft, 500);
  });
}

// ---- bottom toolbar ----
function drawToolbar(ctx, world) {
  const t = LAYOUT.toolbar;
  ctx.fillStyle = PALETTE.cream;
  rr(ctx, t.x, t.y, t.w, t.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  rr(ctx, t.x, t.y, t.w, t.h, 12);
  ctx.stroke();
  TOOLS.forEach((tool) => {
    const b = TOOLBAR_BUTTONS.find((x) => x.id === tool.id);
    const active = world.tool === tool.id;
    ctx.fillStyle = active ? '#2f5233' : '#fffaf0';
    rr(ctx, b.x, b.y, b.w, b.h, 10);
    ctx.fill();
    if (active) { ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3; rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.stroke(); }
    drawToolIcon(ctx, tool.id, b.x + 26, b.y + 30, 1, active ? '#fdf6e3' : PALETTE.ink);
    text(ctx, `${tool.name} [${tool.key}]`, b.x + 50, b.y + 22, 12, active ? '#fdf6e3' : PALETTE.ink, 700);
    text(ctx, tool.blurb, b.x + 50, b.y + 44, 10, active ? '#d9e2c9' : PALETTE.inkSoft, 500);
    if (tool.id === 'can') {
      // Water-level bar inside the can button.
      const frac = world.canMax > 0 ? world.canLevel / world.canMax : 0;
      ctx.fillStyle = '#d9e2c9';
      rr(ctx, b.x + 52, b.y + 58, 82, 10, 5);
      ctx.fill();
      ctx.fillStyle = PALETTE.water;
      if (frac > 0) { rr(ctx, b.x + 52, b.y + 58, Math.max(10, 82 * frac), 10, 5); ctx.fill(); }
      text(ctx, `${world.canLevel}/${world.canMax}`, b.x + 152, b.y + 63, 10.5, active ? '#fdf6e3' : PALETTE.inkSoft, 600, 'right');
    }
  });
  // Well: refill the can.
  const w = WELL_BUTTON;
  ctx.fillStyle = '#dcebf5';
  rr(ctx, w.x, w.y, w.w, w.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#9cc3e5';
  ctx.lineWidth = 2;
  rr(ctx, w.x, w.y, w.w, w.h, 10);
  ctx.stroke();
  // Little well: stone ring + roof.
  ctx.fillStyle = '#8a7a6a';
  ctx.fillRect(w.x + 38, w.y + 44, 34, 26);
  ctx.fillStyle = '#5d8a44';
  ctx.beginPath(); ctx.moveTo(w.x + 28, w.y + 46); ctx.lineTo(w.x + 55, w.y + 22); ctx.lineTo(w.x + 82, w.y + 46); ctx.closePath(); ctx.fill();
  text(ctx, 'Well', w.x + w.w / 2, w.y + 80, 12, PALETTE.ink, 700, 'center');
  // Selected-bed info card.
  const bed = world.selectedBed >= 0 ? world.beds[world.selectedBed] : null;
  text(ctx, 'SELECTED BED', 810, 626, 11, PALETTE.inkSoft, 700);
  if (bed) {
    const cropName = bed.crop ? CROPS[bed.crop].name : 'Empty';
    const stage = bed.crop ? STAGE_NAMES[growthStage(bed)] : '—';
    const extra = bed.withered ? ' · WITHERED' : bed.pest ? ' · PESTS!' : bed.tired ? ' · tired soil' : '';
    text(ctx, `Bed ${world.selectedBed + 1}: ${cropName} · ${stage} · ${MOISTURE_NAMES[bed.moisture]}${extra}`, 810, 650, 14, PALETTE.ink, 600);
    if (bed.crop) {
      const crop = CROPS[bed.crop];
      const left = Math.max(0, Math.ceil(crop.days - bed.progress));
      text(ctx, bed.withered ? 'Clear it with the hoe.' : isMature(bed) ? 'Ripe! Harvest with the sickle.' : `${left} day(s) to ripen · last crop here: ${bed.lastCrop ? CROPS[bed.lastCrop].name : 'none'}`, 810, 672, 12, PALETTE.inkSoft, 500);
    } else {
      text(ctx, bed.tilled ? 'Tilled — sow a seed (tool 2).' : 'Untilled grass — till it with the hoe (tool 1).', 810, 672, 12, PALETTE.inkSoft, 500);
    }
  } else {
    text(ctx, 'Click a bed to inspect it.', 810, 650, 14, PALETTE.ink, 600);
    text(ctx, '1-4 tools · Space next day · Esc pause · R restart', 810, 672, 12, PALETTE.inkSoft, 500);
  }
  // Next day button.
  const n = NEXT_DAY_BUTTON;
  ctx.fillStyle = PALETTE.accent;
  rr(ctx, n.x, n.y, n.w, n.h, 10);
  ctx.fill();
  text(ctx, 'NEXT DAY', n.x + n.w / 2, n.y + 30, 17, '#fffaf0', 800, 'center');
  text(ctx, '[Space]', n.x + n.w / 2, n.y + 56, 12, '#ffe0c8', 600, 'center');
}

// ---- ambient weather: rain streaks, autumn leaves, winter snow ----
function drawAmbient(ctx, world) {
  const seasonId = SEASONS[seasonOf(world.day)].id;
  const t = world.time;
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(120,170,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + t * 60) % 1320 - 20;
      const y = (i * 53 + t * 320) % 760 - 20;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  }
  if (seasonId === 'autumn') {
    for (let i = 0; i < 18; i++) {
      const x = (i * 173 + t * 24) % 1320 - 20;
      const y = (i * 89 + t * 42) % 760 - 20;
      ctx.fillStyle = i % 2 ? 'rgba(224,120,64,0.8)' : 'rgba(242,193,78,0.8)';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 1.2 + i);
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
  }
  if (seasonId === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i++) {
      const x = (i * 131 + t * 14) % 1320 - 20;
      const y = (i * 67 + t * 36) % 760 - 20;
      circle(ctx, x, y, 2.2, 'rgba(255,255,255,0.9)');
    }
  }
}

function drawBees(ctx, world) {
  for (const bee of world.bees) {
    const t = world.time + bee.seed;
    const x = bee.x + Math.sin(t * 1.7) * 40;
    const y = bee.y + Math.cos(t * 2.3) * 22;
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath(); ctx.ellipse(x, y, 5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2f3a26';
    ctx.fillRect(x - 1, y - 3, 2, 6);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.ellipse(x - 2, y - 5, 4, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') {
      circle(ctx, p.x, p.y, p.size, `rgba(93,184,232,${a})`);
    } else {
      circle(ctx, p.x, p.y, p.size, p.color || '#e8b93c');
      ctx.globalAlpha = a;
      ctx.globalAlpha = 1;
    }
  }
  // Deterministic splash for the planting screenshot: drawn fresh every frame.
  if (world.shotSplash) {
    const { x, y } = world.shotSplash;
    ctx.fillStyle = '#5db8e8';
    for (let k = 0; k < 10; k++) {
      const dx = -30 + (k % 5) * 14;
      const dy = 6 + Math.floor(k / 5) * 14 + (k % 2) * 4;
      circle(ctx, x + dx, y + dy, 3, '#5db8e8');
      circle(ctx, x + dx + 3, y + dy + 5, 1.8, '#bfe6f7');
    }
  }
}

// ---- screens ----
function drawTitleOverlay(ctx, world) {
  ctx.fillStyle = 'rgba(31,58,34,0.55)';
  ctx.fillRect(204, 64, 872, 532);
  const cx = 640;
  ctx.fillStyle = 'rgba(253,246,227,0.97)';
  rr(ctx, cx - 330, 150, 660, 380, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  rr(ctx, cx - 330, 150, 660, 380, 16);
  ctx.stroke();
  text(ctx, "SEASON'S KEEP", cx, 210, 52, PALETTE.ink, 800, 'center');
  text(ctx, 'A little garden, twenty days, one good harvest.', cx, 252, 17, PALETTE.inkSoft, 500, 'center');
  text(ctx, 'Till · Sow · Water · Harvest — earn 300 gold before winter ends.', cx, 282, 15, PALETTE.ink, 600, 'center');
  text(ctx, 'Mouse: pick a tool, click a bed   ·   1-4 tools   ·   Space: next day', cx, 330, 14, PALETTE.inkSoft, 500, 'center');
  text(ctx, 'Esc: pause   ·   R: restart   ·   Click a seed to buy more', cx, 356, 14, PALETTE.inkSoft, 500, 'center');
  // Mini garden strip: the five crops at their mature stage.
  CROP_ORDER.forEach((id, k) => {
    drawPlant(ctx, id, 3, cx - 200 + k * 100, 420, 1.1, false);
    text(ctx, CROPS[id].name, cx - 200 + k * 100, 462, 12, PALETTE.inkSoft, 600, 'center');
  });
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER TO START', cx, 505, 20, PALETTE.accentDark, 800, 'center');
}

function drawPausedOverlay(ctx) {
  ctx.fillStyle = 'rgba(31,58,34,0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, 'PAUSED', 640, 330, 48, '#fdf6e3', 800, 'center');
  text(ctx, 'Esc to keep gardening', 640, 380, 18, '#d9e2c9', 500, 'center');
}

function drawOverOverlay(ctx, world) {
  // Dim the garden only; the calendar and panels stay readable.
  ctx.fillStyle = 'rgba(31,58,34,0.55)';
  ctx.fillRect(204, 64, 872, 532);
  const cx = 640;
  const o = world.over;
  ctx.fillStyle = 'rgba(253,246,227,0.97)';
  rr(ctx, cx - 300, 130, 600, 440, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  rr(ctx, cx - 300, 130, 600, 440, 16);
  ctx.stroke();
  text(ctx, 'THE SEASON IS OVER', cx, 178, 30, PALETTE.ink, 800, 'center');
  text(ctx, o.rank, cx, 228, 40, PALETTE.accentDark, 800, 'center');
  text(ctx, o.rankBlurb, cx, 262, 15, PALETTE.inkSoft, 500, 'center');
  text(ctx, `Gold earned in 20 days: ${o.earned}  (goal ${ECONOMY.goalGold})`, cx, 310, 17, PALETTE.ink, 700, 'center');
  text(ctx, o.goalMet ? 'Goal met — the pantry is full!' : 'The goal slipped away — the soil remembers.', cx, 338, 14, o.goalMet ? PALETTE.leafDark : PALETTE.danger, 600, 'center');
  text(ctx, `Planted ${o.planted} · Harvested ${o.harvested} · Purse now ${o.gold} gold`, cx, 380, 14, PALETTE.inkSoft, 500, 'center');
  // Season recap strip: one dot per day, coloured by season.
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = cx - 190 + (d - 1) * 20;
    circle(ctx, x, 425, 7, SEASONS[seasonOf(d)].color);
    ctx.strokeStyle = 'rgba(47,58,38,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, 425, 7, 0, Math.PI * 2); ctx.stroke();
  }
  text(ctx, 'Spring · Summer · Autumn · Winter — 5 days each', cx, 455, 12, PALETTE.inkSoft, 500, 'center');
  const blink = Math.floor(world.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R TO GARDEN AGAIN', cx, 525, 18, PALETTE.accentDark, 800, 'center');
}

// ---- main render ----
export function render(ctx, world) {
  const seasonId = SEASONS[seasonOf(world.day)].id;
  // Lawn.
  ctx.fillStyle = seasonLawn(seasonId);
  ctx.fillRect(0, 0, 1280, 720);
  // Garden lawn patch with a fence edge.
  ctx.fillStyle = seasonId === 'winter' ? '#dde8ee' : '#8fbf6a';
  rr(ctx, LAYOUT.garden.x, LAYOUT.garden.y, LAYOUT.garden.w, LAYOUT.garden.h, 14);
  ctx.fill();
  // A stone path down the middle of the garden.
  ctx.fillStyle = seasonId === 'winter' ? '#c3d2dc' : '#e8dcc0';
  for (let k = 0; k < 4; k++) {
    rr(ctx, 628, 78 + k * 132, 24, 110, 6);
    ctx.fill();
  }
  for (let i = 0; i < world.beds.length; i++) drawBed(ctx, world, i);
  drawAmbient(ctx, world);
  drawBees(ctx, world);
  drawParticles(ctx, world);
  drawTopbar(ctx, world);
  drawLeftPanel(ctx, world);
  drawRightPanel(ctx, world);
  drawToolbar(ctx, world);
  // Message toast.
  if (world.message && world.messageT > 0) {
    const w = ctx.measureText(world.message).width + 32;
    ctx.fillStyle = 'rgba(47,58,38,0.88)';
    rr(ctx, 640 - w / 2, 66, w, 30, 15);
    ctx.fill();
    text(ctx, world.message, 640, 82, 13, '#fdf6e3', 600, 'center');
  }
  if (world.screen === 'title') drawTitleOverlay(ctx, world);
  if (world.screen === 'paused') drawPausedOverlay(ctx);
  if (world.screen === 'over' && world.over) drawOverOverlay(ctx, world);
  // Watering can follows the mouse while the can is the active tool.
  if (world.screen !== 'paused' && world.tool === 'can') {
    drawWateringCan(ctx, world.mouse.x + 10, world.mouse.y - 6, 1, -0.15, world.mouseDown);
  }
}
