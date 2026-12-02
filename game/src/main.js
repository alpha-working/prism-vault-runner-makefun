// Prism Vault Runner — boot, main loop, menu navigation and demo states.
// Demo states (?shot=cover|skin|theme|alt) pose the real game deterministically
// so screenshots are true renders of this code.

import { createInput, consumeFrameInput, moveVector } from './input.js';
import { applyUpgrade, createWorld, spawnBoss, spawnFormation, startRun, updateWorld } from './world.js';
import { cardRects, menuButtons, render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const world = createWorld(shot ? 20261203 : (Date.now() % 1000000007));
if (shot) poseShot(world, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  const frameInput = consumeFrameInput(input);
  handleMenus(frameInput);
  const move = moveVector(input);
  updateWorld(world, shot ? 0 : dt, {
    move,
    fire: input.keys.has(' ') || input.keys.has('j'),
    mouseFire: input.mouse.down,
    dash: frameInput.pressed.has('shift') || frameInput.pressed.has('k'),
  });
  render(ctx, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function handleMenus(frameInput) {
  if (shot) return;
  const clicked = frameInput.clicked;
  const mx = input.mouse.x;
  const my = input.mouse.y;
  const hit = (rect) => mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h;

  if (world.mode === 'skin' || world.mode === 'theme') {
    if (frameInput.pressed.has('escape')) world.mode = 'title';
    if (clicked) {
      cardRects().forEach((card, i) => {
        if (!hit(card)) return;
        if (world.mode === 'skin') world.skinIndex = i;
        else world.themeIndex = i;
      });
    }
  }
  if (world.mode === 'upgrade') {
    ['1', '2', '3'].forEach((key, i) => {
      if (frameInput.pressed.has(key) && world.upgradeChoices[i]) applyUpgrade(world, world.upgradeChoices[i].id);
    });
    if (clicked) {
      cardRects().forEach((card, i) => {
        if (hit({ ...card, h: 150 }) && world.upgradeChoices[i]) applyUpgrade(world, world.upgradeChoices[i].id);
      });
    }
    return;
  }
  if (clicked) {
    for (const button of menuButtons(world)) {
      if (!hit(button)) continue;
      if (button.id === 'play') startRun(world);
      if (button.id === 'skin') world.mode = 'skin';
      if (button.id === 'theme') world.mode = 'theme';
      if (button.id === 'back') world.mode = 'title';
    }
  }
  if (world.mode === 'title' && frameInput.pressed.has('enter')) startRun(world);
  if (world.mode === 'play' && frameInput.pressed.has('escape')) world.mode = 'title';
}

// Deterministic poses for screenshots: a crowded arena with the floating HUD,
// the open skin menu, the open theme menu, and play with alternate skin+theme.
function poseShot(world, name) {
  if (name === 'skin') {
    world.mode = 'skin';
    world.skinIndex = 1;
    return;
  }
  if (name === 'theme') {
    world.mode = 'theme';
    world.themeIndex = 1;
    return;
  }
  startRun(world);
  world.wave = 2;
  world.score = 12450;
  world.chain = 4;
  world.bestChain = 6;
  world.spawnQueue = 9;
  for (let i = 0; i < 4; i++) spawnFormation(world);
  // Spread the swarm across the whole arena in staggered ranks so the shot
  // shows the crowd the player actually faces mid-wave.
  for (let i = world.enemies.length - 1; i > 0; i--) {
    const j = Math.floor(world.rng() * (i + 1));
    [world.enemies[i], world.enemies[j]] = [world.enemies[j], world.enemies[i]];
  }
  world.enemies.forEach((enemy, i) => {
    const rank = Math.floor(i / 7);
    enemy.x = 80 + (i % 7) * 132 + (world.rng() - 0.5) * 46;
    enemy.y = 118 + rank * 62 + (world.rng() - 0.5) * 26;
  });
  world.player.x = 480;
  world.player.y = 462;
  world.player.shield = 1;
  for (let i = 0; i < 6; i++) {
    world.bullets.push({ x: 472 + (i % 2) * 16, y: 420 - i * 34, vy: -620 });
  }
  world.messageTimer = 0;
  if (name === 'alt') {
    world.skinIndex = 2;
    world.themeIndex = 2;
    world.score = 23800;
  }
  if (name === 'boss') {
    world.wave = 3;
    spawnBoss(world);
  }
}
