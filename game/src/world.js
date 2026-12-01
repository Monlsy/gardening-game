// world.js — the garden's rules: beds, crops, soil moisture, seasons, weather,
// the seed shop, upgrades and the 20-day economy. No drawing here, only state.

import { CROPS, CROP_ORDER, ECONOMY, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, RANKS, WEATHER } from './config.js';
import { makeRng, randPick, randWeighted } from './random.js';

export const BED_COUNT = 24;

export function seasonOf(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}
export function seasonBonusCrop(day) {
  return SEASONS[seasonOf(day)].bonusCrop;
}

/** A fresh bed: untilled grass, no crop, dry soil. */
function freshBed() {
  return {
    tilled: false, crop: null, progress: 0, moisture: 0,
    lastCrop: null, tired: false, withered: false, dryDays: 0,
    pest: false, partner: -1, isPartner: false, regrowth: false,
  };
}

/** A fresh game world. `seed` fixes weather, pests and bees. */
export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    screen: 'title',
    day: 1,
    gold: ECONOMY.startGold,
    earned: 0,
    seeds: { ...ECONOMY.startSeeds },
    harvest: {},
    selectedSeed: 'carrot',
    tool: 'can',
    canLevel: ECONOMY.canCapacity,
    canMax: ECONOMY.canCapacity,
    upgrades: { bigCan: false, greenhouse: false, sprinkler: false },
    beds: Array.from({ length: BED_COUNT }, freshBed),
    weather: 'sunny',
    particles: [],
    bees: [],
    message: '',
    messageT: 0,
    hoverBed: -1,
    selectedBed: -1,
    mouse: { x: 640, y: 360 },
    mouseDown: false,
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0 },
    over: null,
    time: 0,
  };
  for (const id of CROP_ORDER) world.harvest[id] = { n: 0, tired: 0 };
  return world;
}

/** True when a crop may be sown on this day (winter blocks all but sunflower). */
export function canPlant(cropId, day, hasGreenhouse) {
  const season = SEASONS[seasonOf(day)];
  if (season.id === 'winter' && !hasGreenhouse && cropId !== 'sunflower') return false;
  return true;
}

/** Sell price of one harvested unit, in the season it is sold. */
export function sellPrice(cropId, day, tired) {
  const crop = CROPS[cropId];
  let price = crop.sellPrice;
  if (crop.bonusSeason && SEASONS[seasonOf(day)].id === crop.bonusSeason) price *= ECONOMY.seasonBonus;
  if (tired) price *= ECONOMY.rotationPenalty;
  return Math.round(price);
}

function setMessage(world, text) {
  world.message = text;
  world.messageT = 4;
}

function bedIndexOf(col, row) { return row * 6 + col; }
function colRowOf(i) { return { col: i % 6, row: Math.floor(i / 6) }; }

/** Beds next to bed i (left/right/above/below) that hold a sunflower. */
function hasSunflowerNeighbour(world, i) {
  const { col, row } = colRowOf(i);
  const neighbours = [];
  if (col > 0) neighbours.push(i - 1);
  if (col < 5) neighbours.push(i + 1);
  if (row > 0) neighbours.push(i - 6);
  if (row < 3) neighbours.push(i + 6);
  return neighbours.some((j) => world.beds[j].crop === 'sunflower');
}

/** The bed that owns a pumpkin's growth (the left bed of the pair). */
function mainBed(world, i) {
  const bed = world.beds[i];
  if (bed.crop === 'pumpkin' && bed.isPartner) return world.beds[bed.partner];
  return bed;
}

// ---- particles (drawn by render.js, simulated here) ----
export function spawnSplash(world, x, y) {
  for (let k = 0; k < 14; k++) {
    world.particles.push({
      kind: 'drop', x: x + (world.rng() - 0.5) * 26, y,
      vx: (world.rng() - 0.5) * 40, vy: -30 - world.rng() * 60,
      life: 0.5 + world.rng() * 0.3, maxLife: 0.8, size: 2 + world.rng() * 2.5,
    });
  }
}
export function spawnSparkle(world, x, y, color) {
  for (let k = 0; k < 10; k++) {
    world.particles.push({
      kind: 'spark', x: x + (world.rng() - 0.5) * 60, y: y + (world.rng() - 0.5) * 30,
      vx: (world.rng() - 0.5) * 20, vy: -20 - world.rng() * 30,
      life: 0.6 + world.rng() * 0.4, maxLife: 1, size: 2 + world.rng() * 2, color: color || '#e8b93c',
    });
  }
}
export function stepParticles(world, dt) {
  for (const p of world.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'drop') p.vy += 260 * dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  if (world.messageT > 0) world.messageT -= dt;
}

// ---- tools ----
/** Apply the current tool to a bed. Returns 'ok' | 'error' and sets a message. */
export function applyTool(world, i) {
  const bed = world.beds[i];
  const tool = world.tool;
  if (tool === 'hoe') {
    if (bed.withered) {
      Object.assign(bed, freshBed(), { tilled: true, lastCrop: bed.lastCrop });
      setMessage(world, 'Cleared the withered plant.');
      return 'ok';
    }
    if (bed.crop) { setMessage(world, 'A crop grows here — harvest it with the sickle.'); return 'error'; }
    if (!bed.tilled) {
      bed.tilled = true;
      setMessage(world, 'Soil tilled. Ready for seeds.');
      return 'ok';
    }
    return 'error';
  }
  if (tool === 'seeds') {
    const cropId = world.selectedSeed;
    const crop = CROPS[cropId];
    if (!bed.tilled) { setMessage(world, 'Till the soil with the hoe first.'); return 'error'; }
    if (bed.crop) { setMessage(world, 'This bed is already planted.'); return 'error'; }
    if (bed.withered) { setMessage(world, 'Clear the withered plant with the hoe first.'); return 'error'; }
    if (!canPlant(cropId, world.day, world.upgrades.greenhouse)) {
      setMessage(world, `${crop.name} cannot grow in ${SEASONS[seasonOf(world.day)].name}.`);
      return 'error';
    }
    if (world.seeds[cropId] <= 0) { setMessage(world, `No ${crop.name} seeds left — buy more in the seed shop.`); return 'error'; }
    if (crop.beds === 2) {
      const { col } = colRowOf(i);
      if (col >= 5) { setMessage(world, 'Pumpkins need two beds side by side.'); return 'error'; }
      const right = world.beds[i + 1];
      if (!right.tilled || right.crop || right.withered) {
        setMessage(world, 'Pumpkins need the bed to the right tilled and empty.');
        return 'error';
      }
      world.seeds[cropId]--;
      bed.crop = cropId; bed.progress = 0; bed.partner = i + 1; bed.isPartner = false;
      bed.tired = bed.lastCrop === cropId;
      right.crop = cropId; right.progress = 0; right.partner = i; right.isPartner = true;
      right.tired = right.lastCrop === cropId;
      world.stats.planted++;
      setMessage(world, `Planted a pumpkin across two beds.`);
      return 'ok';
    }
    world.seeds[cropId]--;
    bed.crop = cropId; bed.progress = 0; bed.tired = bed.lastCrop === cropId;
    bed.dryDays = 0; bed.withered = false;
    world.stats.planted++;
    setMessage(world, `Planted ${crop.name}. Water it!`);
    return 'ok';
  }
  if (tool === 'can') {
    if (!bed.tilled) { setMessage(world, 'Till the soil with the hoe first.'); return 'error'; }
    if (!bed.crop) { setMessage(world, 'Nothing planted here to water.'); return 'error'; }
    if (bed.moisture >= 2) { setMessage(world, 'This bed is soaked already.'); return 'error'; }
    if (world.canLevel <= 0) { setMessage(world, 'The can is empty — refill at the well.'); return 'error'; }
    world.canLevel--;
    bed.moisture++;
    if (bed.crop === 'pumpkin' && bed.partner >= 0) {
      const other = world.beds[bed.partner];
      other.moisture = Math.max(other.moisture, bed.moisture);
      bed.moisture = other.moisture;
    }
    world.stats.watered++;
    return 'ok';
  }
  if (tool === 'sickle') {
    if (bed.pest) {
      bed.pest = false;
      setMessage(world, 'Squashed the pest!');
      return 'ok';
    }
    if (bed.withered) {
      Object.assign(bed, freshBed(), { tilled: true, lastCrop: bed.lastCrop });
      setMessage(world, 'Cleared the withered plant.');
      return 'ok';
    }
    if (!bed.crop) { setMessage(world, 'Nothing to harvest here.'); return 'error'; }
    const main = mainBed(world, i);
    const crop = CROPS[bed.crop];
    if (main.progress < crop.days) {
      setMessage(world, `${crop.name} is not ripe yet — ${Math.ceil(crop.days - main.progress)} day(s) to go.`);
      return 'error';
    }
    // Harvest: strawberry bears a second crop once.
    const tired = bed.tired;
    world.harvest[bed.crop].n++;
    if (tired) world.harvest[bed.crop].tired++;
    world.stats.harvested++;
    const harvestedId = bed.crop;
    if (harvestedId === 'strawberry' && !bed.regrowth) {
      bed.regrowth = true;
      bed.progress = crop.days - 1;
      const other = bed.partner >= 0 ? world.beds[bed.partner] : null;
      if (other) { other.regrowth = true; other.progress = crop.days - 1; }
      setMessage(world, 'Strawberry picked — the plant will bear a second crop!');
    } else {
      const lastCrop = harvestedId;
      const partner = bed.partner;
      Object.assign(bed, freshBed(), { tilled: true, lastCrop });
      if (partner >= 0) Object.assign(world.beds[partner], freshBed(), { tilled: true, lastCrop });
      setMessage(world, `Harvested ${CROPS[harvestedId].name}! Sell it in the harvest panel.`);
    }
    return 'ok';
  }
  return 'error';
}

// ---- shop & upgrades ----
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.gold < crop.seedPrice) { setMessage(world, `Not enough gold for ${crop.name} seeds.`); return false; }
  world.gold -= crop.seedPrice;
  world.seeds[cropId]++;
  setMessage(world, `Bought a ${crop.name} seed for ${crop.seedPrice} gold.`);
  return true;
}

export function buyUpgrade(world, id) {
  const prices = { bigCan: ECONOMY.bigCanPrice, greenhouse: ECONOMY.greenhousePrice, sprinkler: ECONOMY.sprinklerPrice };
  if (world.upgrades[id]) return false;
  if (world.gold < prices[id]) { setMessage(world, 'Not enough gold for that upgrade.'); return false; }
  world.gold -= prices[id];
  world.upgrades[id] = true;
  if (id === 'bigCan') { world.canMax = ECONOMY.bigCanCapacity; world.canLevel = ECONOMY.bigCanCapacity; }
  const names = { bigCan: 'Big Watering Can', greenhouse: 'Greenhouse', sprinkler: 'Sprinkler' };
  setMessage(world, `Bought the ${names[id]}!`);
  return true;
}

export function sellHarvest(world) {
  let total = 0;
  for (const id of CROP_ORDER) {
    const h = world.harvest[id];
    if (h.n === 0) continue;
    const fresh = h.n - h.tired;
    total += fresh * sellPrice(id, world.day, false) + h.tired * sellPrice(id, world.day, true);
    h.n = 0; h.tired = 0;
  }
  if (total === 0) { setMessage(world, 'Nothing to sell yet — harvest something first.'); return 0; }
  world.gold += total;
  world.earned += total;
  world.stats.sold += total;
  setMessage(world, `Sold the harvest for ${total} gold!`);
  return total;
}

export function refillCan(world) {
  world.canLevel = world.canMax;
  setMessage(world, 'Can refilled at the well.');
}

// ---- days ----
function rollWeather(world) {
  return randWeighted(world.rng, [
    ['sunny', WEATHER.sunny.chance],
    ['rain', WEATHER.rain.chance],
    ['pests', WEATHER.pests.chance],
    ['bees', WEATHER.bees.chance],
  ]);
}

/** Settle one day: crops grow overnight, soil dries, weather settles. */
export function advanceDay(world) {
  if (world.day >= TOTAL_DAYS) { finishGame(world); return; }
  const oldSeason = seasonOf(world.day);
  world.day++;
  const newSeason = seasonOf(world.day);

  world.weather = rollWeather(world);
  if (world.weather === 'rain') {
    for (const bed of world.beds) if (bed.crop) bed.moisture = 2;
    setMessage(world, 'Rain soaked the whole garden — no watering needed.');
  } else if (world.weather === 'pests') {
    const planted = world.beds.map((b, i) => (b.crop && !b.isPartner ? i : -1)).filter((i) => i >= 0);
    if (planted.length > 0) {
      const target = randPick(world.rng, planted);
      world.beds[target].pest = true;
      setMessage(world, 'Pests! Squash them with the sickle before they eat the crop.');
    }
  } else if (world.weather === 'bees') {
    world.bees = Array.from({ length: 3 }, () => ({
      x: 300 + world.rng() * 600, y: 120 + world.rng() * 380,
      t: 0, seed: world.rng() * 10,
    }));
    setMessage(world, 'Bees are visiting the flowers — crops beside sunflowers grow faster.');
  }

  // Sprinkler waters the driest planted bed each morning.
  if (world.upgrades.sprinkler) {
    let driest = null;
    for (let i = 0; i < world.beds.length; i++) {
      const b = world.beds[i];
      if (b.crop && !b.isPartner && b.moisture < 2 && (driest === null || b.moisture < world.beds[driest].moisture)) driest = i;
    }
    if (driest !== null) {
      world.beds[driest].moisture++;
      const p = world.beds[driest].partner;
      if (p >= 0) world.beds[p].moisture = world.beds[driest].moisture;
    }
  }

  // Growth, thirst and withering.
  for (let i = 0; i < world.beds.length; i++) {
    const bed = world.beds[i];
    if (!bed.crop || bed.isPartner || bed.withered) continue;
    const crop = CROPS[bed.crop];
    const hadWater = bed.moisture > 0 || !crop.needsWater;
    if (bed.pest) bed.progress = Math.max(0, bed.progress - 0.5);
    if (hadWater) {
      bed.progress += 1;
      if (hasSunflowerNeighbour(world, i)) bed.progress += ECONOMY.beeBonus;
      bed.dryDays = 0;
    } else {
      bed.dryDays++;
      if (bed.dryDays >= 2) {
        bed.withered = true;
        setMessage(world, `${crop.name} withered from thirst — clear it with the hoe.`);
      }
    }
    if (bed.partner >= 0) world.beds[bed.partner].progress = bed.progress;
    // Overnight evaporation (rain already re-wet the beds above).
    if (world.weather !== 'rain') bed.moisture = Math.max(0, bed.moisture - 1);
  }
  if (world.weather === 'rain') {
    for (const bed of world.beds) if (bed.crop) bed.moisture = 2;
  }
  // A pumpkin's two beds share one soil moisture.
  for (const bed of world.beds) {
    if (bed.crop === 'pumpkin' && bed.partner >= 0 && !bed.isPartner) {
      world.beds[bed.partner].moisture = bed.moisture;
    }
  }
  if (newSeason !== oldSeason) {
    setMessage(world, `${SEASONS[newSeason].name} has arrived — ${SEASONS[newSeason].bonusText}.`);
  }
  world.selectedBed = -1;
  if (world.day > TOTAL_DAYS) finishGame(world);
}

export function finishGame(world) {
  const rank = RANKS.find((r) => world.earned >= r.min) || RANKS[RANKS.length - 1];
  world.over = {
    earned: world.earned,
    gold: world.gold,
    harvested: world.stats.harvested,
    planted: world.stats.planted,
    rank: rank.name,
    rankBlurb: rank.blurb,
    goalMet: world.earned >= ECONOMY.goalGold,
  };
  world.screen = 'over';
}

/** Growth stage 0..3 of a bed's crop (seed, sprout, seedling, mature). */
export function growthStage(bed) {
  if (!bed.crop) return -1;
  const crop = CROPS[bed.crop];
  if (bed.progress >= crop.days) return 3;
  return Math.min(2, Math.floor((bed.progress / crop.days) * 3));
}

export function isMature(bed) {
  return !!bed.crop && bed.progress >= CROPS[bed.crop].days;
}
