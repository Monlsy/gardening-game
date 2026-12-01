// main.js — game loop and screen switching for Season's Keep.
// Fixed 1/60 s step, a 1280x720 logical canvas scaled to the window,
// ?seed=N fixes the random weather, ?shot=<name> jumps to a screenshot scene.

import { VIEW } from './config.js';
import { createWorld, stepParticles } from './world.js';
import { render } from './render.js';
import { handleClick, handleKey, bedAtPoint } from './input.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = params.get('seed');
const shotParam = params.get('shot');
const seed = seedParam !== null ? Number(seedParam) || 1 : (Date.now() % 2147483647);

let world = createWorld(seed);
let shotMode = false;
if (shotParam) {
  shotMode = applyShot(world, shotParam);
  if (shotMode) {
    // Freeze the clock so the screenshot is deterministic: the PRESS ENTER
    // blink stays on, particles stay where the scene put them.
    world.time = 0.4;
  }
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale);
  canvas.height = Math.round(VIEW.h * scale);
  canvas.style.width = `${canvas.width}px`;
  canvas.style.height = `${canvas.height}px`;
}
window.addEventListener('resize', resize);
resize();

function toLogical(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((ev.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener('mousemove', (ev) => {
  const p = toLogical(ev);
  world.mouse = p;
  world.hoverBed = world.screen === 'play' ? bedAtPoint(p.x, p.y) : -1;
  canvas.style.cursor = world.tool === 'can' && world.screen !== 'paused' ? 'none' : 'default';
});
canvas.addEventListener('mousedown', (ev) => {
  const p = toLogical(ev);
  world.mouse = p;
  world.mouseDown = true;
  handleClick(world, p.x, p.y, (w) => {
    if (w.screen === 'over') sfx.chime();
  });
  updateStatus();
});
window.addEventListener('mouseup', () => { world.mouseDown = false; });
window.addEventListener('keydown', (ev) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(ev.key)) ev.preventDefault();
  const before = world.screen;
  handleKey(world, ev.key, (w) => {
    if (w.screen === 'over') sfx.chime();
  });
  if (world.screen !== before) updateStatus();
});

function updateStatus() {
  if (!statusEl) return;
  const screens = { title: 'Title screen. Press Enter to start.', play: 'Gardening.', paused: 'Paused.', over: 'Season over.' };
  statusEl.textContent = screens[world.screen] || '';
}

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;
let frames = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!shotMode) {
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      world.time += STEP;
      stepParticles(world, STEP);
      for (const bee of world.bees) bee.t += STEP;
    }
  }
  ctx.setTransform(canvas.width / VIEW.w, 0, 0, canvas.height / VIEW.h, 0, 0);
  render(ctx, world);
  frames++;
  if (shotMode && frames >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}

updateStatus();
requestAnimationFrame(frame);
