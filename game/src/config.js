// config.js — every tuning number, palette colour and layout constant for Season's Keep.
// Nothing else in the game hard-codes a balance value or a colour: change it here.

export const VIEW = { w: 1280, h: 720 };

// ---- palette: warm soil + fresh green, flat hand-drawn look ----
export const PALETTE = {
  grassLight: '#8fbf6a',
  grass: '#7fb069',
  grassDark: '#6a9e4f',
  lawnEdge: '#5d8a44',
  soilDry: '#b98a5a',
  soilMoist: '#8a5a33',
  soilWet: '#6b4423',
  soilLine: '#5e3d20',
  bedEdge: '#5d8a44',
  cream: '#fdf6e3',
  creamDark: '#f3e7c8',
  panel: '#fffaf0',
  panelEdge: '#d9c9a3',
  ink: '#2f3a26',
  inkSoft: '#5c6b4e',
  accent: '#e07840',
  accentDark: '#c25a28',
  gold: '#e8b93c',
  goldDark: '#b98a1d',
  leaf: '#4e9a51',
  leafDark: '#2f7a33',
  water: '#5db8e8',
  waterDark: '#2f8fc4',
  topbar: '#2f5233',
  topbarEdge: '#22401f',
  danger: '#c0392b',
  withered: '#a08c5a',
};

// ---- layout (logical 1280x720) ----
export const LAYOUT = {
  topbar: { x: 0, y: 0, w: 1280, h: 56 },
  leftPanel: { x: 8, y: 64, w: 188, h: 532 },
  rightPanel: { x: 1084, y: 64, w: 188, h: 532 },
  garden: { x: 204, y: 64, w: 872, h: 532 },
  toolbar: { x: 8, y: 604, w: 1264, h: 108 },
  bedCols: 6,
  bedRows: 4,
  bedW: 134,
  bedH: 122,
  bedGapX: 10,
  bedGapY: 12,
  gardenX0: 213,
  gardenY0: 70,
};

// ---- seasons: 5 days each, 20 days a game ----
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7fbf6a', bonusCrop: 'strawberry', bonusText: 'Strawberry +50%' },
  { id: 'summer', name: 'Summer', color: '#f2c14e', bonusCrop: 'tomato', bonusText: 'Tomato +50%' },
  { id: 'autumn', name: 'Autumn', color: '#e07840', bonusCrop: 'pumpkin', bonusText: 'Pumpkin +50%' },
  { id: 'winter', name: 'Winter', color: '#9cc3e5', bonusCrop: 'sunflower', bonusText: 'Sunflower only' },
];
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = 20;

// ---- crops: 4 visible growth stages (seed -> sprout -> seedling -> mature) ----
export const CROPS = {
  carrot: {
    id: 'carrot', name: 'Carrot', icon: '🥕',
    days: 2, seedPrice: 2, sellPrice: 8,
    bonusSeason: null, needsWater: true, secondCrop: false, beds: 1,
    color: '#e07840', leafColor: '#4e9a51',
    blurb: 'Steady. 2 days, any season but winter.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', icon: '🍅',
    days: 3, seedPrice: 4, sellPrice: 20,
    bonusSeason: 'summer', needsWater: true, secondCrop: false, beds: 1,
    color: '#d64541', leafColor: '#3f8f3a',
    blurb: 'Thirsty: water every day. +50% in summer.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', icon: '🎃',
    days: 4, seedPrice: 6, sellPrice: 35,
    bonusSeason: 'autumn', needsWater: true, secondCrop: false, beds: 2,
    color: '#f2a93b', leafColor: '#4e9a51',
    blurb: 'Big: takes 2 beds. +50% in autumn.',
  },
  sunflower: {
    id: 'sunflower', name: 'Sunflower', icon: '🌻',
    days: 1, seedPrice: 1, sellPrice: 5,
    bonusSeason: null, needsWater: false, secondCrop: false, beds: 1,
    color: '#f2c14e', leafColor: '#4e9a51',
    blurb: 'Fast, needs no water. Grows in winter.',
  },
  strawberry: {
    id: 'strawberry', name: 'Strawberry', icon: '🍓',
    days: 3, seedPrice: 5, sellPrice: 18,
    bonusSeason: 'spring', needsWater: true, secondCrop: true, beds: 1,
    color: '#e84a6f', leafColor: '#3f8f3a',
    blurb: 'Bears a second crop. +50% in spring.',
  },
};
export const CROP_ORDER = ['carrot', 'tomato', 'pumpkin', 'sunflower', 'strawberry'];
export const STAGE_NAMES = ['Seed', 'Sprout', 'Seedling', 'Mature'];
export const MOISTURE_NAMES = ['Dry', 'Moist', 'Wet'];

// ---- tools ----
export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', icon: '⛏', blurb: 'Till soil, clear plants' },
  { id: 'seeds', name: 'Seed Bag', key: '2', icon: '🌱', blurb: 'Sow the selected seed' },
  { id: 'can', name: 'Watering Can', key: '3', icon: '💧', blurb: 'Water a bed' },
  { id: 'sickle', name: 'Sickle', key: '4', icon: '🔪', blurb: 'Harvest ripe crops' },
];

// ---- economy ----
export const ECONOMY = {
  startGold: 40,
  startSeeds: { carrot: 3, tomato: 2, pumpkin: 1, sunflower: 2, strawberry: 1 },
  canCapacity: 10,
  bigCanCapacity: 20,
  bigCanPrice: 50,
  greenhousePrice: 120,
  sprinklerPrice: 90,
  goalGold: 300,
  rotationPenalty: 0.7, // same crop in the same bed twice running sells for less
  seasonBonus: 1.5,
  beeBonus: 0.15, // extra growth progress beside a sunflower
};

// ---- weather ----
export const WEATHER = {
  sunny: { id: 'sunny', name: 'Sunny', icon: '☀️', chance: 0.55 },
  rain: { id: 'rain', name: 'Rain', icon: '🌧️', chance: 0.25 },
  pests: { id: 'pests', name: 'Pests!', icon: '🐛', chance: 0.12 },
  bees: { id: 'bees', name: 'Bees', icon: '🐝', chance: 0.08 },
};

// ---- ranks at the end of 20 days ----
export const RANKS = [
  { min: 300, name: 'Master Gardener', blurb: 'A garden to be proud of.' },
  { min: 200, name: 'Skilled Keeper', blurb: 'Green fingers, nearly there.' },
  { min: 120, name: 'Sprout Hand', blurb: 'A fair first harvest.' },
  { min: 0, name: 'Garden Apprentice', blurb: 'Every master starts with one seed.' },
];
