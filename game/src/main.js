// Boot, the fixed-step loop, and the bridge from world events to sound
// and the screen-reader status line.
import { VIEW } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { applyShotScene, seedFromLocation, shotNameFromLocation } from './shots.js';
import { createWorld, stepWorld } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seedFromLocation());
const shot = shotNameFromLocation();
const staged = applyShotScene(world, shot);

function resize() {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}

function playEvents() {
  for (const event of world.events) {
    if (event === 'collect') audio.collect(world.multiplier);
    else if (event === 'golden') audio.golden();
    else if (event === 'warn') audio.warn();
    else if (event === 'dash') audio.dash();
    else if (event === 'hurt') audio.hurt();
    else if (event === 'wave') audio.wave();
    else if (event === 'over') audio.over();
  }
}

function announce() {
  if (!status) return;
  if (world.state === 'title') status.textContent = 'Prism Vault Runner. Press Enter to play.';
  else if (world.state === 'paused') status.textContent = 'Paused. Press P to resume.';
  else if (world.state === 'over') status.textContent = 'Game over. Final score ' + world.score + '. Press R to run again.';
  else status.textContent = 'Score ' + world.score + ', wave ' + world.wave + ', lives ' + world.lives + ', multiplier x' + world.multiplier + '.';
}

resize();
window.addEventListener('resize', resize);
window.addEventListener('pointerdown', () => audio.unlock());
window.addEventListener('keydown', () => audio.unlock());

if (staged) {
  drawWorld(ctx, world);
  announce();
  window.__shotReady = true;
} else {
  const stepSeconds = 1 / 60;
  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min(0.1, (now - last) / 1000);
    last = now;
    while (accumulator >= stepSeconds) {
      const frameInput = input.read(world.player.x, world.player.y);
      stepWorld(world, frameInput, stepSeconds);
      playEvents();
      accumulator -= stepSeconds;
    }
    drawWorld(ctx, world);
    announce();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
