// The whole game rule in one place: grab prism cores before the streak
// window closes to raise the multiplier to x8, and never let a hunter
// sentry finish its telegraphed dash through you.
import { FIELD, HUNTER, PLAYER, STREAK, VIEW, WAVE } from './config.js';
import { clamp, createRandom, distance } from './random.js';

export function createWorld(seed) {
  const world = {
    seed: seed || 1,
    random: createRandom(seed || 1),
    state: 'title',
    time: 0,
    score: 0,
    bestScore: 0,
    lives: PLAYER.startLives,
    wave: 1,
    coresThisWave: 0,
    coresNeeded: WAVE.coresForFirstWave,
    streak: 0,
    bestStreak: 0,
    multiplier: 1,
    streakTimer: 0,
    goldenTimer: STREAK.goldenEverySeconds,
    bannerTimer: 0,
    bannerText: '',
    deathReason: '',
    player: makePlayer(),
    cores: [],
    hunters: [],
    popups: [],
    events: [],
  };
  seedField(world);
  return world;
}

function makePlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height / 2 + 60,
    vx: 0,
    vy: 0,
    facingX: 0,
    facingY: -1,
    dashTimer: 0,
    dashCooldown: 0,
    invulnerableTimer: 0,
  };
}

export function startRun(world) {
  world.state = 'playing';
  world.time = 0;
  world.score = 0;
  world.lives = PLAYER.startLives;
  world.wave = 1;
  world.coresThisWave = 0;
  world.coresNeeded = coresNeededForWave(1);
  world.streak = 0;
  world.bestStreak = 0;
  world.multiplier = 1;
  world.streakTimer = 0;
  world.goldenTimer = STREAK.goldenEverySeconds;
  world.deathReason = '';
  world.player = makePlayer();
  world.popups = [];
  world.events = [];
  seedField(world);
  showBanner(world, 'WAVE 1');
}

export function coresNeededForWave(wave) {
  return WAVE.coresForFirstWave + (wave - 1) * WAVE.coresPerExtraWave;
}

export function huntersForWave(wave) {
  return Math.min(WAVE.maxHunters, WAVE.huntersForFirstWave + Math.floor((wave - 1) / 1));
}

function showBanner(world, text) {
  world.bannerText = text;
  world.bannerTimer = WAVE.bannerSeconds;
}

function seedField(world) {
  world.cores = [];
  world.hunters = [];
  const target = coreTarget(world);
  for (let i = 0; i < target; i += 1) world.cores.push(makeCore(world, false));
  const hunters = huntersForWave(world.wave);
  for (let i = 0; i < hunters; i += 1) world.hunters.push(makeHunter(world, i));
}

function coreTarget(world) {
  return Math.min(FIELD.coreTargetMax, FIELD.coreTargetBase + (world.wave - 1) * FIELD.coreTargetPerWave);
}

function freeSpot(world, minPlayerDistance) {
  for (let tries = 0; tries < 24; tries += 1) {
    const x = world.random.range(FIELD.margin, VIEW.width - FIELD.margin);
    const y = world.random.range(FIELD.margin + 70, VIEW.height - FIELD.margin);
    if (distance(x, y, world.player.x, world.player.y) < minPlayerDistance) continue;
    let crowded = false;
    for (const core of world.cores) {
      if (distance(x, y, core.x, core.y) < 52) crowded = true;
    }
    if (!crowded) return { x, y };
  }
  return { x: VIEW.width / 2, y: 160 };
}

function makeCore(world, golden) {
  const spot = golden ? riskySpot(world) : freeSpot(world, 90);
  return {
    x: spot.x,
    y: spot.y,
    radius: golden ? FIELD.goldenRadius : FIELD.coreRadius,
    golden,
    spin: world.random.range(0, Math.PI * 2),
    pulse: world.random.range(0, Math.PI * 2),
  };
}

// Golden cores pay triple but spawn beside a hunter: risk is the price.
function riskySpot(world) {
  if (world.hunters.length === 0) return freeSpot(world, 120);
  const hunter = world.random.pick(world.hunters);
  const angle = world.random.range(0, Math.PI * 2);
  const x = clamp(hunter.x + Math.cos(angle) * 95, FIELD.margin, VIEW.width - FIELD.margin);
  const y = clamp(hunter.y + Math.sin(angle) * 95, FIELD.margin + 70, VIEW.height - FIELD.margin);
  return { x, y };
}

function makeHunter(world, index) {
  const corners = [
    { x: 150, y: 170 },
    { x: VIEW.width - 150, y: 170 },
    { x: 150, y: VIEW.height - 130 },
    { x: VIEW.width - 150, y: VIEW.height - 130 },
    { x: VIEW.width / 2, y: 150 },
    { x: VIEW.width / 2, y: VIEW.height - 110 },
  ];
  const spot = corners[index % corners.length];
  return {
    x: spot.x,
    y: spot.y,
    state: 'patrol',
    timer: 0,
    cooldown: 0.8 + index * 0.4,
    dashX: 0,
    dashY: 0,
    aimX: 0,
    aimY: 0,
    pulse: world.random.range(0, Math.PI * 2),
  };
}

export function stepWorld(world, input, dt) {
  world.events = [];
  if (world.state === 'paused') {
    if (input.pause || input.start) world.state = 'playing';
    return;
  }
  if (world.state === 'playing' && input.pause) {
    world.state = 'paused';
    return;
  }
  if (world.state === 'title') {
    if (input.start) startRun(world);
    idleField(world, dt);
    return;
  }
  if (world.state === 'over') {
    if (input.restart || input.start) startRun(world);
    return;
  }
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  stepPlayer(world, input, dt);
  stepStreak(world, dt);
  stepCores(world, dt);
  stepHunters(world, dt);
  stepPopups(world, dt);
  refillField(world);
}

function idleField(world, dt) {
  for (const core of world.cores) core.pulse += dt * 2;
  for (const hunter of world.hunters) hunter.pulse += dt * 2;
}

function stepPlayer(world, input, dt) {
  const player = world.player;
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (player.invulnerableTimer > 0) player.invulnerableTimer -= dt;
  if (input.dash && player.dashCooldown <= 0 && player.dashTimer <= 0) {
    player.dashTimer = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    world.events.push('dash');
  }
  const speed = player.dashTimer > 0 ? PLAYER.dashSpeed : PLAYER.speed;
  if (player.dashTimer > 0) player.dashTimer -= dt;
  // A dash with no direction held still lunges along the facing, so Space
  // alone always answers; the player never pays cooldown for standing still.
  let moveX = input.moveX;
  let moveY = input.moveY;
  if (player.dashTimer > 0 && moveX === 0 && moveY === 0) {
    moveX = player.facingX;
    moveY = player.facingY;
  }
  player.vx = moveX * speed;
  player.vy = moveY * speed;
  if (input.moveX !== 0 || input.moveY !== 0) {
    player.facingX = input.moveX;
    player.facingY = input.moveY;
  }
  player.x = clamp(player.x + player.vx * dt, PLAYER.radius + 8, VIEW.width - PLAYER.radius - 8);
  player.y = clamp(player.y + player.vy * dt, PLAYER.radius + 92, VIEW.height - PLAYER.radius - 8);
}

function stepStreak(world, dt) {
  if (world.streakTimer > 0) {
    world.streakTimer -= dt;
    if (world.streakTimer <= 0) {
      world.streak = 0;
      world.multiplier = 1;
      world.streakTimer = 0;
      addPopup(world, world.player.x, world.player.y - 44, 'STREAK LOST', '#9db2e8');
    }
  }
}

function stepCores(world, dt) {
  world.goldenTimer -= dt;
  if (world.goldenTimer <= 0) {
    world.goldenTimer = STREAK.goldenEverySeconds;
    world.cores.push(makeCore(world, true));
  }
  const player = world.player;
  for (let i = world.cores.length - 1; i >= 0; i -= 1) {
    const core = world.cores[i];
    core.spin += dt * 2.4;
    core.pulse += dt * 3;
    const reach = PLAYER.radius + core.radius + 4;
    if (distance(player.x, player.y, core.x, core.y) <= reach) {
      collectCore(world, core);
      world.cores.splice(i, 1);
    }
  }
}

function collectCore(world, core) {
  world.streak += 1;
  world.bestStreak = Math.max(world.bestStreak, world.streak);
  world.multiplier = Math.min(STREAK.maxMultiplier, world.streak);
  world.streakTimer = STREAK.windowSeconds;
  const base = core.golden ? STREAK.goldenPoints : STREAK.corePoints;
  const gained = base * world.multiplier;
  world.score += gained;
  world.coresThisWave += 1;
  addPopup(world, core.x, core.y - 26, '+' + gained + ' x' + world.multiplier, core.golden ? '#ffb703' : '#2ee6ff');
  world.events.push(core.golden ? 'golden' : 'collect');
  if (world.coresThisWave >= world.coresNeeded) advanceWave(world);
}

function advanceWave(world) {
  world.wave += 1;
  world.coresThisWave = 0;
  world.coresNeeded = coresNeededForWave(world.wave);
  if (world.wave % WAVE.extraLifeEveryWaves === 0 && world.lives < PLAYER.maxLives) {
    world.lives += 1;
    addPopup(world, world.player.x, world.player.y - 60, '+1 LIFE', '#3dff8e');
  }
  const wanted = huntersForWave(world.wave);
  while (world.hunters.length < wanted) {
    world.hunters.push(makeHunter(world, world.hunters.length));
  }
  for (const hunter of world.hunters) {
    hunter.state = 'patrol';
    hunter.cooldown = Math.max(hunter.cooldown, 1.2);
  }
  showBanner(world, 'WAVE ' + world.wave);
  world.events.push('wave');
}

function stepHunters(world, dt) {
  const player = world.player;
  const patrolSpeed = HUNTER.patrolSpeed + (world.wave - 1) * HUNTER.patrolSpeedPerWave;
  for (const hunter of world.hunters) {
    hunter.pulse += dt * 3;
    if (hunter.cooldown > 0) hunter.cooldown -= dt;
    const gap = distance(hunter.x, hunter.y, player.x, player.y);
    if (hunter.state === 'patrol') {
      const dx = player.x - hunter.x;
      const dy = player.y - hunter.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      hunter.x += (dx / len) * patrolSpeed * dt;
      hunter.y += (dy / len) * patrolSpeed * dt;
      if (gap < HUNTER.triggerRange && hunter.cooldown <= 0) {
        hunter.state = 'telegraph';
        hunter.timer = HUNTER.telegraphSeconds;
        hunter.aimX = dx / len;
        hunter.aimY = dy / len;
        world.events.push('warn');
      }
    } else if (hunter.state === 'telegraph') {
      hunter.timer -= dt;
      if (hunter.timer <= 0) {
        hunter.state = 'dash';
        hunter.timer = HUNTER.dashSeconds;
        hunter.dashX = hunter.aimX;
        hunter.dashY = hunter.aimY;
        world.events.push('dash');
      }
    } else if (hunter.state === 'dash') {
      hunter.x += hunter.dashX * HUNTER.dashSpeed * dt;
      hunter.y += hunter.dashY * HUNTER.dashSpeed * dt;
      hunter.timer -= dt;
      if (hunter.timer <= 0) {
        hunter.state = 'patrol';
        hunter.cooldown = HUNTER.cooldownSeconds;
      }
    }
    hunter.x = clamp(hunter.x, HUNTER.radius + 6, VIEW.width - HUNTER.radius - 6);
    hunter.y = clamp(hunter.y, HUNTER.radius + 92, VIEW.height - HUNTER.radius - 6);
    if (player.invulnerableTimer <= 0 && gap <= PLAYER.radius + HUNTER.radius - 4) {
      hurtPlayer(world, hunter);
      if (world.state !== 'playing') return;
    }
  }
}

function hurtPlayer(world, hunter) {
  world.lives -= 1;
  world.deathReason = hunter.state === 'dash' ? 'CAUGHT BY A DASH' : 'RAMMED BY A SENTRY';
  world.streak = 0;
  world.multiplier = 1;
  world.streakTimer = 0;
  world.events.push('hurt');
  if (world.lives <= 0) {
    world.state = 'over';
    world.bestScore = Math.max(world.bestScore, world.score);
    world.events.push('over');
    return;
  }
  world.player.x = VIEW.width / 2;
  world.player.y = VIEW.height / 2 + 60;
  world.player.invulnerableTimer = PLAYER.invulnerableTime;
  addPopup(world, world.player.x, world.player.y - 52, world.deathReason, '#ff5d5d');
  for (const other of world.hunters) {
    other.state = 'patrol';
    other.cooldown = Math.max(other.cooldown, 1.4);
  }
}

function refillField(world) {
  const target = coreTarget(world);
  let plain = 0;
  for (const core of world.cores) if (!core.golden) plain += 1;
  while (plain < target) {
    world.cores.push(makeCore(world, false));
    plain += 1;
  }
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, timer: 0.95 });
  if (world.popups.length > 14) world.popups.shift();
}

function stepPopups(world, dt) {
  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const popup = world.popups[i];
    popup.timer -= dt;
    popup.y -= 34 * dt;
    if (popup.timer <= 0) world.popups.splice(i, 1);
  }
}
