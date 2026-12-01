// shots.js — deterministic screenshot scenes. Each scene drives the real world
// (real beds, real crops, real rules) into a fixed state, so a screenshot is a
// render of the game itself, never a posed composite. seed is always 1.

import { bedRect } from './input.js';

/** Till a bed and plant a crop at a given growth progress and moisture. */
function plantAt(world, i, cropId, progress, moisture) {
  const bed = world.beds[i];
  bed.tilled = true;
  bed.crop = cropId;
  bed.progress = progress;
  bed.moisture = moisture;
  bed.lastCrop = null;
  bed.tired = false;
  bed.withered = false;
  bed.dryDays = 0;
  bed.pest = false;
  if (cropId === 'pumpkin') {
    const right = world.beds[i + 1];
    right.tilled = true;
    right.crop = 'pumpkin';
    right.progress = progress;
    right.moisture = moisture;
    right.partner = i;
    right.isPartner = true;
    bed.partner = i + 1;
    bed.isPartner = false;
  }
}

/** Till a bed and leave it empty. */
function tillAt(world, i, moisture) {
  const bed = world.beds[i];
  bed.tilled = true;
  bed.moisture = moisture || 0;
}

/** Put the watering can in hand over a bed, with a splash frozen mid-air. */
function canOverBed(world, i) {
  const r = bedRect(i);
  world.tool = 'can';
  world.mouse = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  world.shotSplash = { x: r.x + r.w / 2, y: r.y + r.h / 2 + 10 };
}

/** A garden panorama: every crop, every growth stage, for the title screen. */
function titleGarden(world) {
  plantAt(world, 0, 'carrot', 0, 1);
  plantAt(world, 1, 'carrot', 0.7, 2);
  plantAt(world, 2, 'carrot', 1.4, 1);
  plantAt(world, 3, 'tomato', 1.1, 2);
  plantAt(world, 4, 'tomato', 2.2, 1);
  plantAt(world, 5, 'tomato', 3, 2);
  plantAt(world, 6, 'sunflower', 0, 1);
  plantAt(world, 7, 'sunflower', 1, 2);
  plantAt(world, 8, 'pumpkin', 2.8, 1);
  plantAt(world, 10, 'strawberry', 1.2, 2);
  plantAt(world, 11, 'strawberry', 3, 1);
  plantAt(world, 12, 'carrot', 2, 2);
  plantAt(world, 13, 'tomato', 3, 2);
  plantAt(world, 14, 'sunflower', 1, 1);
  plantAt(world, 15, 'strawberry', 2.1, 2);
  plantAt(world, 16, 'carrot', 1.4, 1);
  plantAt(world, 17, 'tomato', 2.2, 2);
  plantAt(world, 18, 'pumpkin', 4, 2);
  plantAt(world, 20, 'strawberry', 3, 2);
  plantAt(world, 21, 'carrot', 0.7, 1);
  plantAt(world, 22, 'sunflower', 1, 2);
  plantAt(world, 23, 'tomato', 1.1, 1);
  tillAt(world, 19, 0);
}

export const SHOT_NAMES = ['title', 'planting', 'harvest', 'season'];

/** Drive the world into the named screenshot scene. Returns false for unknown names. */
export function applyShot(world, name) {
  world.screen = 'play';
  world.tool = 'can';
  world.message = '';
  world.messageT = 0;
  if (name === 'title') {
    world.day = 1;
    world.screen = 'title';
    titleGarden(world);
    world.gold = 40;
    world.earned = 0;
    canOverBed(world, 0);
    return true;
  }
  if (name === 'planting') {
    world.day = 2; // spring, day 2 of 5
    world.weather = 'sunny';
    world.gold = 38;
    world.canLevel = 7;
    world.seeds = { carrot: 4, tomato: 3, pumpkin: 2, sunflower: 5, strawberry: 2 };
    // Seed, sprout and seedling stages side by side.
    plantAt(world, 0, 'carrot', 0, 1);
    plantAt(world, 1, 'carrot', 0.7, 2);
    plantAt(world, 2, 'carrot', 1.4, 1);
    plantAt(world, 3, 'tomato', 0.4, 2);
    plantAt(world, 4, 'tomato', 1.5, 1);
    plantAt(world, 5, 'tomato', 2.2, 2);
    plantAt(world, 6, 'sunflower', 0, 1);
    plantAt(world, 7, 'sunflower', 1, 2);
    plantAt(world, 8, 'pumpkin', 1.2, 1);
    plantAt(world, 10, 'strawberry', 1.2, 2);
    plantAt(world, 11, 'strawberry', 2.1, 1);
    plantAt(world, 12, 'carrot', 0.7, 2);
    tillAt(world, 13, 0);
    tillAt(world, 14, 0);
    tillAt(world, 15, 1);
    canOverBed(world, 4);
    world.selectedBed = 4;
    return true;
  }
  if (name === 'harvest') {
    world.day = 13; // autumn, day 3 of 5 — pumpkin bonus season
    world.weather = 'sunny';
    world.gold = 187;
    world.earned = 212;
    world.canLevel = 9;
    world.seeds = { carrot: 2, tomato: 1, pumpkin: 0, sunflower: 3, strawberry: 1 };
    world.harvest = {
      carrot: { n: 6, tired: 0 },
      tomato: { n: 4, tired: 1 },
      pumpkin: { n: 2, tired: 0 },
      sunflower: { n: 5, tired: 0 },
      strawberry: { n: 3, tired: 0 },
    };
    plantAt(world, 0, 'tomato', 3, 2);
    plantAt(world, 1, 'tomato', 3, 1);
    plantAt(world, 2, 'tomato', 2.2, 2);
    plantAt(world, 3, 'pumpkin', 4, 2);
    plantAt(world, 5, 'strawberry', 3, 1);
    plantAt(world, 6, 'strawberry', 3, 2);
    plantAt(world, 7, 'carrot', 2, 2);
    plantAt(world, 8, 'carrot', 2, 1);
    plantAt(world, 9, 'sunflower', 1, 1);
    plantAt(world, 10, 'pumpkin', 4, 1);
    plantAt(world, 13, 'strawberry', 2.1, 2);
    plantAt(world, 14, 'carrot', 1.4, 1);
    plantAt(world, 15, 'sunflower', 1, 2);
    tillAt(world, 16, 0);
    canOverBed(world, 0);
    world.selectedBed = 0;
    return true;
  }
  if (name === 'season') {
    world.day = 20; // winter, day 5 of 5 — the last day
    world.weather = 'sunny';
    world.gold = 342;
    world.earned = 312;
    world.canLevel = 10;
    world.upgrades.greenhouse = true;
    world.seeds = { carrot: 1, tomato: 2, pumpkin: 0, sunflower: 4, strawberry: 1 };
    world.harvest = {
      carrot: { n: 8, tired: 1 },
      tomato: { n: 6, tired: 0 },
      pumpkin: { n: 3, tired: 0 },
      sunflower: { n: 9, tired: 0 },
      strawberry: { n: 5, tired: 0 },
    };
    // Winter garden under glass: sunflowers and a tomato kept alive by the greenhouse.
    plantAt(world, 0, 'sunflower', 1, 1);
    plantAt(world, 1, 'sunflower', 0.4, 2);
    plantAt(world, 2, 'sunflower', 1, 1);
    plantAt(world, 3, 'tomato', 2.2, 2);
    plantAt(world, 4, 'sunflower', 1, 2);
    plantAt(world, 5, 'sunflower', 0.4, 1);
    plantAt(world, 6, 'tomato', 3, 2);
    plantAt(world, 7, 'sunflower', 1, 1);
    tillAt(world, 8, 0);
    tillAt(world, 9, 0);
    plantAt(world, 10, 'sunflower', 1, 2);
    plantAt(world, 11, 'sunflower', 0.4, 1);
    world.over = {
      earned: 312,
      gold: 342,
      harvested: 31,
      planted: 46,
      rank: 'Master Gardener',
      rankBlurb: 'A garden to be proud of.',
      goalMet: true,
    };
    world.screen = 'over';
    canOverBed(world, 5);
    world.selectedBed = 3;
    return true;
  }
  return false;
}
