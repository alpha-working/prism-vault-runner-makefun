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
    startRun(world);
    stageFirstWave(world);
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

// The cover is a dense mid-wave fight, not the boss: the runner dashes
// through a splitter at x8 while a hunter telegraphs and a weaver dives.
// One glance must read score, lives, wave, risk and nearest threat.
function stageCover(world) {
  world.wave = 4;
  world.coresNeeded = 15;
  world.coresThisWave = 11;
  world.score = 48200;
  world.lives = 3;
  world.streak = 14;
  world.bestStreak = 14;
  world.multiplier = 8;
  world.streakTimer = 2.6;
  world.upgrades = { boots: 1, dash: 1, magnet: 0, window: 1 };
  world.player.x = 560;
  world.player.y = 440;
  world.player.facingX = 0.8;
  world.player.facingY = -0.35;
  world.player.dashTimer = 0.1;
  world.player.dashCooldown = 0.7;
  world.time = 42;
  world.cores = [];
  const trail = [[300,520],[380,500],[460,480],[660,400],[730,370],[820,470],[900,520],[240,380],[1020,430],[640,300],[430,300],[860,250]];
  trail.forEach(([x,y],i)=>world.cores.push({x,y,radius:i===4?28:23,golden:i===4,spin:i,pulse:i}));
  placeHunter(world, 0, 290, 290, 'telegraph');
  placeHunter(world, 1, 940, 580, 'dash');
  world.hunters.length = 2;
  world.weavers = [{ x: 1010, y: 300, state: 'telegraph', timer: 0.35, cooldown: 0, angle: 0, dashX: -0.8, dashY: 0.4, aimX: -0.8, aimY: 0.4, pulse: 0.8 }];
  world.turrets = [{ x: 180, y: 600, state: 'aim', timer: 0.4, aimX: 0.85, aimY: -0.3, pulse: 0.5 }];
  world.splitters = [
    { x: 720, y: 430, shard: false, vx: 0, vy: 0, pulse: 1 },
    { x: 640, y: 360, shard: true, vx: -160, vy: -120, pulse: 0 },
    { x: 800, y: 500, shard: true, vx: 140, vy: 150, pulse: 0 },
  ];
  world.orbs = [{ x: 330, y: 540, vx: 180, vy: -60, radius: 16, pulse: 1 }];
  world.popups = [
    { x: 545, y: 398, text: '+800 x8', color: '#2ee6ff', timer: 0.9 },
    { x: 775, y: 345, text: 'SPLIT +2000', color: '#ff6ee7', timer: 0.9 },
  ];
}

// The second shot proves escalation: wave 8 packs every archetype at
// once, shards loose, lives down to two, streak still hot.
function stageLateWave(world) {
  world.wave = 8;
  world.coresNeeded = 23;
  world.coresThisWave = 13;
  world.score = 96500;
  world.lives = 2;
  world.streak = 19;
  world.bestStreak = 21;
  world.multiplier = 8;
  world.streakTimer = 2.2;
  world.upgrades = { boots: 2, dash: 1, magnet: 1, window: 1 };
  world.player.x = 640;
  world.player.y = 470;
  world.player.facingX = -0.6;
  world.player.facingY = -0.8;
  world.time = 96;
  scatterCores(world, 14);
  placeHunter(world, 0, 260, 260, 'telegraph');
  placeHunter(world, 1, 1040, 560, 'dash');
  placeHunter(world, 2, 1080, 220, 'patrol');
  world.hunters.length = 3;
  world.weavers = [
    { x: 380, y: 580, state: 'dive', timer: 0.3, cooldown: 0, angle: 0, dashX: 0.7, dashY: -0.5, aimX: 0.7, aimY: -0.5, pulse: 1 },
    { x: 900, y: 300, state: 'orbit', timer: 0, cooldown: 1, angle: 2, dashX: 0, dashY: 0, aimX: 0, aimY: 0, pulse: 2 },
  ];
  world.turrets = [{ x: 170, y: 220, state: 'aim', timer: 0.3, aimX: 0.9, aimY: 0.4, pulse: 0.4 }];
  world.splitters = [
    { x: 470, y: 330, shard: false, vx: 0, vy: 0, pulse: 0.5 },
    { x: 560, y: 400, shard: true, vx: 180, vy: 60, pulse: 0 },
    { x: 730, y: 540, shard: true, vx: -150, vy: -140, pulse: 0 },
    { x: 820, y: 420, shard: true, vx: -200, vy: 40, pulse: 0 },
  ];
  world.orbs = [
    { x: 300, y: 300, vx: 190, vy: 80, radius: 16, pulse: 1 },
    { x: 430, y: 350, vx: 190, vy: 80, radius: 16, pulse: 2 },
  ];
  world.popups = [{ x: 715, y: 425, text: '+2400 x8', color: '#ffb703', timer: 0.9 }];
}

// The fourth shot teaches the one rule in ten seconds: a clean first
// wave, a line of cores to chain, one distant hunter.
function stageFirstWave(world) {
  world.wave = 1;
  world.coresNeeded = 9;
  world.coresThisWave = 3;
  world.score = 1200;
  world.lives = 3;
  world.streak = 3;
  world.multiplier = 3;
  world.streakTimer = 3;
  world.player.x = 470;
  world.player.y = 525;
  world.player.facingX = 1;
  world.player.facingY = -0.15;
  world.bannerText = 'CHAIN TO x8';
  world.bannerTimer = 1.6;
  world.cores = [];
  const line = [[580,512],[660,505],[740,498],[820,491],[900,484]];
  line.forEach(([x,y],i)=>world.cores.push({x,y,radius:23,golden:false,spin:i,pulse:i}));
  world.cores.push({ x: 1010, y: 300, radius: 28, golden: true, spin: 1, pulse: 1 });
  placeHunter(world, 0, 1060, 230, 'patrol');
  world.hunters.length = 1;
  world.popups = [{ x: 520, y: 468, text: '+300 x3', color: '#2ee6ff', timer: 0.9 }];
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
      radius: golden ? 28 : 23,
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
