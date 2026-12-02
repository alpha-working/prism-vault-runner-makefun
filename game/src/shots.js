// Screenshot scenes: each one stages a real world state through the same
// rules the player gets, then lets the normal renderer draw it.
import { VIEW } from './config.js';
import { startRun } from './world.js';

export function shotNameFromLocation() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot') || '';
}

export function seedFromLocation() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') || '7', 10);
  return Number.isFinite(seed) && seed > 0 ? seed : 7;
}

export function applyShotScene(world, name) {
  if (!name) return false;
  if (name === 'start') {
    world.state = 'title';
    return true;
  }
  startRun(world);
  world.bannerTimer = 0;
  if (name === 'cover') stageCover(world);
  else if (name === 'wave') stageLateWave(world);
  else if (name === 'over') stageGameOver(world);
  else return false;
  return true;
}

function stageCover(world) {
  world.wave = 3;
  world.coresNeeded = 13;
  world.coresThisWave = 9;
  world.score = 12400;
  world.lives = 3;
  world.streak = 11;
  world.bestStreak = 11;
  world.multiplier = 8;
  world.streakTimer = 2.5;
  world.player.x = 640;
  world.player.y = 430;
  world.player.facingX = 0.7;
  world.player.facingY = -0.7;
  scatterCores(world, 22);
  placeHunter(world, 0, 330, 250, 'telegraph');
  placeHunter(world, 1, 980, 540, 'patrol');
  placeHunter(world, 2, 1050, 210, 'patrol');
  world.popups = [
    { x: 700, y: 360, text: '+800 x8', color: '#2ee6ff', timer: 0.9 },
    { x: 560, y: 300, text: '+2400 x8', color: '#ffb703', timer: 0.9 },
    { x: 820, y: 470, text: '+800 x8', color: '#2ee6ff', timer: 0.9 },
  ];
}

function stageLateWave(world) {
  world.wave = 6;
  world.coresNeeded = 19;
  world.coresThisWave = 14;
  world.score = 38900;
  world.lives = 2;
  world.streak = 8;
  world.bestStreak = 14;
  world.multiplier = 8;
  world.streakTimer = 1.4;
  world.player.x = 520;
  world.player.y = 520;
  world.player.facingX = -0.6;
  world.player.facingY = -0.8;
  scatterCores(world, 26);
  placeHunter(world, 0, 900, 300, 'dash');
  placeHunter(world, 1, 250, 220, 'telegraph');
  placeHunter(world, 2, 1080, 600, 'patrol');
  placeHunter(world, 3, 640, 170, 'patrol');
  world.popups = [
    { x: 460, y: 450, text: '+800 x8', color: '#2ee6ff', timer: 0.9 },
    { x: 980, y: 430, text: 'DASH!', color: '#ff5d5d', timer: 0.9 },
  ];
}

function stageGameOver(world) {
  world.wave = 5;
  world.coresNeeded = 17;
  world.coresThisWave = 11;
  world.score = 27400;
  world.bestScore = 27400;
  world.lives = 0;
  world.bestStreak = 13;
  world.deathReason = 'CAUGHT BY A DASH';
  world.state = 'over';
  scatterCores(world, 16);
  placeHunter(world, 0, 640, 430, 'patrol');
  placeHunter(world, 1, 300, 260, 'patrol');
}

function scatterCores(world, count) {
  world.cores = [];
  for (let i = 0; i < count; i += 1) {
    const golden = i % 7 === 3;
    world.cores.push({
      x: 90 + world.random.next() * (VIEW.width - 180),
      y: 140 + world.random.next() * (VIEW.height - 210),
      radius: golden ? 21 : 17,
      golden,
      spin: world.random.range(0, Math.PI * 2),
      pulse: world.random.range(0, Math.PI * 2),
    });
  }
}

function placeHunter(world, index, x, y, state) {
  while (world.hunters.length <= index) {
    world.hunters.push({
      x, y, state: 'patrol', timer: 0, cooldown: 1, dashX: 0, dashY: 0, aimX: 0, aimY: 0, pulse: 0,
    });
  }
  const hunter = world.hunters[index];
  hunter.x = x;
  hunter.y = y;
  hunter.state = state;
  const dx = world.player.x - x;
  const dy = world.player.y - y;
  const len = Math.max(1, Math.hypot(dx, dy));
  hunter.aimX = dx / len;
  hunter.aimY = dy / len;
  hunter.dashX = hunter.aimX;
  hunter.dashY = hunter.aimY;
  hunter.timer = state === 'telegraph' ? 0.45 : 0.3;
  hunter.cooldown = 1.2;
}
