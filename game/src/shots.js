// Screenshot scenes: each one stages a real world state through the same
// rules the player gets, then lets the normal renderer draw it.
import { UPGRADES, VIEW } from './config.js';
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

// The cover is the boss wave at its clearest: the Warden telegraphs its
// charge under a half-drained health bar, one weaver dives, one turret
// aims, and the field stays sparse enough to read at thumbnail size.
function stageCover(world) {
  world.wave = 5;
  world.coresNeeded = 17;
  world.coresThisWave = 9;
  world.score = 48200;
  world.lives = 3;
  world.streak = 12;
  world.bestStreak = 12;
  world.multiplier = 8;
  world.streakTimer = 2.6;
  world.upgrades = { boots: 1, dash: 1, magnet: 0, window: 1 };
  world.player.x = 640;
  world.player.y = 520;
  world.player.facingX = 0.3;
  world.player.facingY = -1;
  scatterCores(world, 13);
  placeHunter(world, 0, 250, 300, 'patrol');
  world.hunters.length = 1;
  world.boss = {
    x: 640, y: 240, hp: 7, maxHp: 12, state: 'telegraph', timer: 0.6,
    cooldown: 0, orbTimer: 2, dashX: 0, dashY: 1, aimX: 0, aimY: 1, pulse: 1.2,
  };
  world.weavers = [{
    x: 1010, y: 360, state: 'telegraph', timer: 0.35, cooldown: 0, angle: 0,
    dashX: -0.8, dashY: 0.4, aimX: -0.8, aimY: 0.4, pulse: 0.8,
  }];
  world.turrets = [{
    x: 180, y: 580, state: 'aim', timer: 0.4, aimX: 0.85, aimY: -0.3, pulse: 0.5,
  }];
  world.orbs = [{ x: 330, y: 540, vx: 180, vy: -60, radius: 13, pulse: 1 }];
  world.popups = [
    { x: 760, y: 470, text: '+800 x8', color: '#2ee6ff', timer: 0.9 },
  ];
}

// The second shot is the between-wave upgrade choice: three cards, one
// pick, and the run visibly changes.
function stageLateWave(world) {
  world.wave = 6;
  world.coresNeeded = 19;
  world.coresThisWave = 0;
  world.score = 38900;
  world.lives = 2;
  world.streak = 0;
  world.bestStreak = 14;
  world.multiplier = 1;
  world.streakTimer = 0;
  world.upgrades = { boots: 1, dash: 0, magnet: 1, window: 0 };
  world.player.x = 640;
  world.player.y = 620;
  scatterCores(world, 8);
  world.hunters.length = 0;
  world.upgradeChoices = [UPGRADES[1], UPGRADES[3], UPGRADES[4]];
  world.state = 'upgrade';
  world.popups = [];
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
