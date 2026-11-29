// Lullock — the bootstrap: build the world, wire touch and sound, run the loop.
// The loop is frame-rate independent: every frame advances the world by the
// real time since the last frame, capped so a backgrounded tab never jumps.

import { VIEW } from './config.js';
import { LullockAudio } from './audio.js';
import { bindInput } from './input.js';
import { stepWorld } from './puzzle.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { PHASE_BREATH, PHASE_REST, PHASE_TITLE, World } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const beginButton = document.getElementById('begin');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');
const world = new World(seed);
const audio = new LullockAudio();

// Exposed for play-testing: window.__lullock.world shows the live state.
window.__lullock = { world };

/** Keep the canvas sharp on any screen, and the world at 1280 by 720. */
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}
const ctx = fitCanvas();
window.addEventListener('resize', fitCanvas);

/** The words a screen reader hears as the session changes. */
function announce() {
  if (world.phase === PHASE_TITLE) status.textContent = 'Lullock. A slow puzzle for switching off. Press Begin.';
  else if (world.phase === PHASE_REST) status.textContent = 'Good night. The lights are all home.';
  else status.textContent = `Round ${world.round + 1} of 3. ${world.settledCount} of ${world.motes.length} lights home.`;
}

function begin() {
  audio.start();
  world.begin();
  audio.setDim(world.dim);
  beginButton.classList.add('hidden');
  announce();
}

function restart() {
  world.restart();
  beginButton.classList.add('hidden');
  begin();
}

bindInput(canvas, beginButton, world, { onBegin: begin, onRestart: restart });

let lastPhase = world.phase;
let lastBreathPhase = world.breathPhase;
let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - lastTime) / 1000));
  lastTime = now;
  const prevSettled = world.settledCount;
  const prevRound = world.round;
  stepWorld(world, dt, {
    onSettle: (index) => audio.chime(index),
    onRound: () => audio.setDim(world.dim),
  });
  if (world.phase !== lastPhase || world.breathPhase !== lastBreathPhase) {
    if (world.phase === PHASE_BREATH && world.breathPhase === 'in') audio.breath(true);
    if (world.phase === PHASE_BREATH && world.breathPhase === 'out') audio.breath(false);
    if (world.phase === PHASE_REST) beginButton.classList.remove('hidden');
    if (world.phase === PHASE_TITLE) beginButton.classList.remove('hidden');
    announce();
    lastPhase = world.phase;
    lastBreathPhase = world.breathPhase;
  }
  if (world.settledCount !== prevSettled || world.round !== prevRound) announce();
  audio.setDim(world.dim);
  draw(ctx, world);
  requestAnimationFrame(frame);
}

if (shot) {
  // A screenshot scene: stage the world, then draw it still for the camera.
  const staged = stageShot(shot, world);
  if (staged.phase === PHASE_TITLE) beginButton.classList.remove('hidden');
  else beginButton.classList.add('hidden');
  draw(ctx, world);
  announce();
} else {
  beginButton.classList.remove('hidden');
  announce();
  requestAnimationFrame(frame);
}
