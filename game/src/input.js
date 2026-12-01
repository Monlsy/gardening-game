// input.js — mouse + keyboard: converts pointer events to logical 1280x720
// coordinates, tracks the hovered bed and the selected tool, and routes clicks
// to toolbar buttons, panels, the well, the next-day button or a bed.

import { LAYOUT, TOOLS, CROPS, CROP_ORDER } from './config.js';
import { applyTool, buySeed, buyUpgrade, sellHarvest, refillCan, advanceDay, spawnSplash, createWorld } from './world.js';
import { sfx, unlockAudio } from './audio.js';

export const TOOLBAR_BUTTONS = [
  { id: 'hoe', x: 24, y: 616, w: 156, h: 84 },
  { id: 'seeds', x: 188, y: 616, w: 156, h: 84 },
  { id: 'can', x: 352, y: 616, w: 156, h: 84 },
  { id: 'sickle', x: 516, y: 616, w: 156, h: 84 },
];
export const WELL_BUTTON = { x: 684, y: 616, w: 110, h: 84 };
export const NEXT_DAY_BUTTON = { x: 1136, y: 616, w: 128, h: 84 };
export const SELL_BUTTON = { x: 1096, y: 340, w: 164, h: 36 };

/** Bed rectangle (logical coords) for bed index i. */
export function bedRect(i) {
  const col = i % LAYOUT.bedCols;
  const row = Math.floor(i / LAYOUT.bedCols);
  return {
    x: LAYOUT.gardenX0 + col * (LAYOUT.bedW + LAYOUT.bedGapX),
    y: LAYOUT.gardenY0 + row * (LAYOUT.bedH + LAYOUT.bedGapY),
    w: LAYOUT.bedW,
    h: LAYOUT.bedH,
  };
}

/** Which bed (if any) contains logical point (x, y). */
export function bedAtPoint(x, y) {
  for (let i = 0; i < 24; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

/** Seed-shop row rectangles in the left panel. */
export function seedRowRect(k) {
  return { x: 16, y: 96 + k * 64, w: 172, h: 58 };
}

/** Upgrade row rectangles in the right panel. */
export function upgradeRowRect(k) {
  return { x: 1096, y: 396 + k * 56, w: 164, h: 50 };
}

export const UPGRADES = [
  { id: 'bigCan', name: 'Big Can', price: 50, blurb: 'Can holds 20 water' },
  { id: 'greenhouse', name: 'Greenhouse', price: 120, blurb: 'Grow anything in winter' },
  { id: 'sprinkler', name: 'Sprinkler', price: 90, blurb: 'Waters one bed each dawn' },
];

/**
 * Handle a click at logical (x, y). Returns true when the click did something.
 * `onDayEnd` is called after a day is settled (for the chime); `redraw` is unused
 * (the loop renders every frame) but kept for the pause overlay timing.
 */
export function handleClick(world, x, y, onDayEnd) {
  unlockAudio();
  if (world.screen === 'title') { world.screen = 'play'; sfx.click(); return true; }
  if (world.screen === 'over') { return false; }
  if (world.screen === 'paused') { world.screen = 'play'; return true; }

  // Toolbar: pick a tool.
  for (const b of TOOLBAR_BUTTONS) {
    if (inside(x, y, b)) {
      world.tool = b.id;
      sfx.click();
      return true;
    }
  }
  // Well: refill the can.
  if (inside(x, y, WELL_BUTTON)) {
    refillCan(world);
    sfx.water();
    return true;
  }
  // Next day.
  if (inside(x, y, NEXT_DAY_BUTTON)) {
    advanceDay(world);
    sfx.dayEnd();
    if (onDayEnd) onDayEnd(world);
    return true;
  }
  // Seed shop: click a row to select it; click again (or the price) to buy.
  for (let k = 0; k < CROP_ORDER.length; k++) {
    const r = seedRowRect(k);
    if (inside(x, y, r)) {
      const id = CROP_ORDER[k];
      if (world.selectedSeed === id) buySeed(world, id);
      else { world.selectedSeed = id; world.tool = 'seeds'; }
      sfx.click();
      return true;
    }
  }
  // Sell button.
  if (inside(x, y, SELL_BUTTON)) {
    const total = sellHarvest(world);
    if (total > 0) sfx.coin();
    return true;
  }
  // Upgrades.
  for (let k = 0; k < UPGRADES.length; k++) {
    if (inside(x, y, upgradeRowRect(k))) {
      if (buyUpgrade(world, UPGRADES[k].id)) sfx.coin();
      else sfx.error();
      return true;
    }
  }
  // A bed: apply the current tool.
  const bed = bedAtPoint(x, y);
  if (bed >= 0) {
    world.selectedBed = bed;
    const result = applyTool(world, bed);
    if (result === 'ok') {
      if (world.tool === 'can') {
        const r = bedRect(bed);
        spawnSplash(world, r.x + r.w / 2, r.y + r.h / 2);
        sfx.water();
      } else if (world.tool === 'seeds') sfx.sow();
      else if (world.tool === 'sickle') sfx.harvest();
      else if (world.tool === 'hoe') sfx.till();
    } else {
      sfx.error();
    }
    return true;
  }
  return false;
}

/** Keyboard: 1-4 tools, Space next day, Esc pause, R restart, Enter start, M mute. */
export function handleKey(world, key, onDayEnd) {
  unlockAudio();
  const k = key.toLowerCase();
  if (world.screen === 'title' && (k === 'enter' || k === ' ')) {
    world.screen = 'play';
    sfx.click();
    return;
  }
  if (world.screen === 'over' && (k === 'r' || k === 'enter')) {
    restartWorld(world);
    return;
  }
  if (k === 'escape') {
    if (world.screen === 'play') world.screen = 'paused';
    else if (world.screen === 'paused') world.screen = 'play';
    return;
  }
  if (world.screen !== 'play') return;
  if (k === ' ') {
    advanceDay(world);
    sfx.dayEnd();
    if (onDayEnd) onDayEnd(world);
    return;
  }
  if (k === 'r') { restartWorld(world); return; }
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) { world.tool = tool.id; sfx.click(); }
}

/** Restart the game in place, keeping the same seed. */
export function restartWorld(world) {
  const fresh = createWorld(world.seed);
  fresh.screen = 'play';
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
}
