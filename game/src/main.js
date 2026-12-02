// Boot and fixed-timestep loop. Shot mode renders one staged deterministic frame.
import { createWorld, step } from './world.js';
import { createInput } from './input.js';
import { createEffects, consumeEvents, updateEffects } from './effects.js';
import { makeRng } from './random.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const fx = createEffects(makeRng(seed * 31 + 5));
let world;
let time = 0;

if (shot) {
  world = stageShot(shot, seed, fx);
  time = 12.5;
  render(ctx, world, fx, time);
  document.title = 'shot-ready';
} else {
  world = createWorld(seed);
  const input = createInput(canvas);
  let last = performance.now();
  let acc = 0;
  let paused = false;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const inp = input.read();
    if (inp.pause) paused = !paused;
    if (!paused) {
      acc += dt;
      const stepDt = 1 / 60;
      while (acc >= stepDt) {
        step(world, inp, stepDt);
        consumeEvents(fx, world.events);
        updateEffects(fx, stepDt);
        time += stepDt;
        acc -= stepDt;
      }
    }
    render(ctx, world, fx, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
