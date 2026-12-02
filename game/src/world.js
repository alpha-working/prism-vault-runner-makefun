// The whole game rule in one place: grab prism cores before the streak
// window closes to raise the multiplier to x8, pick one upgrade after
// every wave, and never let a hunter, weaver, turret orb, or the Vault
// Warden finish its telegraphed attack through you. Every fifth wave
// the Warden arrives, and the cores you bank drain its health.
import { BOSS, FIELD, HUNTER, PLAYER, SPLITTER, STREAK, TURRET, UPGRADES, VIEW, WAVE, WEAVER } from './config.js';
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
    weavers: [],
    turrets: [],
    splitters: [],
    orbs: [],
    boss: null,
    bossesDefeated: 0,
    upgrades: { boots: 0, dash: 0, magnet: 0, window: 0 },
    upgradeChoices: [],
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
  world.boss = null;
  world.bossesDefeated = 0;
  world.upgrades = { boots: 0, dash: 0, magnet: 0, window: 0 };
  world.upgradeChoices = [];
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
  world.weavers = [];
  world.turrets = [];
  world.splitters = [];
  world.orbs = [];
  const target = coreTarget(world);
  for (let i = 0; i < target; i += 1) world.cores.push(makeCore(world, false));
  const hunters = huntersForWave(world.wave);
  for (let i = 0; i < hunters; i += 1) world.hunters.push(makeHunter(world, i));
  spawnArchetypes(world);
}

// New enemy kinds join on a readable schedule: weavers from wave 3,
// turrets from wave 4, so each wave teaches one new pattern.
function spawnArchetypes(world) {
  if (world.wave >= WEAVER.fromWave && world.weavers.length < Math.min(3, world.wave - 2)) {
    world.weavers.push(makeWeaver(world, world.weavers.length));
  }
  if (world.wave >= TURRET.fromWave && world.turrets.length < Math.min(2, world.wave - 3)) {
    world.turrets.push(makeTurret(world, world.turrets.length));
  }
  const splittersWanted = world.wave >= SPLITTER.fromWave ? Math.min(3, world.wave - 1) : 0;
  const brutes = world.splitters.filter((s) => !s.shard).length;
  if (brutes < splittersWanted) world.splitters.push(makeSplitter(world, brutes));
}

function makeSplitter(world, index) {
  return {
    x: index % 2 === 0 ? 300 : VIEW.width - 300,
    y: 300 + index * 90,
    shard: false,
    vx: 0,
    vy: 0,
    pulse: world.random.range(0, Math.PI * 2),
  };
}

function makeWeaver(world, index) {
  return {
    x: index % 2 === 0 ? 240 : VIEW.width - 240,
    y: 200 + index * 60,
    state: 'orbit',
    timer: 0,
    cooldown: 1.4 + index * 0.5,
    angle: world.random.range(0, Math.PI * 2),
    dashX: 0,
    dashY: 0,
    aimX: 0,
    aimY: 0,
    pulse: world.random.range(0, Math.PI * 2),
  };
}

function makeTurret(world, index) {
  return {
    x: index % 2 === 0 ? 190 : VIEW.width - 190,
    y: index % 2 === 0 ? VIEW.height - 170 : 210,
    state: 'idle',
    timer: TURRET.fireEverySeconds * (0.5 + index * 0.3),
    aimX: 0,
    aimY: 1,
    pulse: world.random.range(0, Math.PI * 2),
  };
}

export function isBossWave(wave) {
  return wave % BOSS.everyWaves === 0;
}

function spawnBoss(world) {
  const hp = BOSS.hpBase + world.bossesDefeated * BOSS.hpPerBoss;
  world.boss = {
    x: VIEW.width / 2,
    y: 210,
    hp,
    maxHp: hp,
    state: 'patrol',
    timer: 0,
    cooldown: 1.6,
    orbTimer: BOSS.orbEverySeconds,
    dashX: 0,
    dashY: 0,
    aimX: 0,
    aimY: 1,
    pulse: 0,
  };
  showBanner(world, 'VAULT WARDEN');
  world.events.push('boss');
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
  if (world.state === 'upgrade') {
    stepUpgradeChoice(world, input);
    return;
  }
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  stepPlayer(world, input, dt);
  stepStreak(world, dt);
  stepCores(world, dt);
  if (world.state !== 'playing') return;
  stepHunters(world, dt);
  stepWeavers(world, dt);
  stepSplitters(world, dt);
  if (world.state !== 'playing') return;
  stepTurrets(world, dt);
  stepBoss(world, dt);
  stepOrbs(world, dt);
  stepPopups(world, dt);
  refillField(world);
}

// Between waves the run pauses on three upgrade cards: keys 1-3 or a
// click picks one, and the next wave starts at once.
function stepUpgradeChoice(world, input) {
  let pick = -1;
  if (input.choose >= 1 && input.choose <= world.upgradeChoices.length) pick = input.choose - 1;
  else if (input.click) {
    for (let i = 0; i < world.upgradeChoices.length; i += 1) {
      const card = upgradeCardRect(i, world.upgradeChoices.length);
      if (input.clickX >= card.x && input.clickX <= card.x + card.w && input.clickY >= card.y && input.clickY <= card.y + card.h) pick = i;
    }
  }
  if (pick < 0) return;
  applyUpgrade(world, world.upgradeChoices[pick]);
  world.upgradeChoices = [];
  world.state = 'playing';
  if (isBossWave(world.wave) && !world.boss) spawnBoss(world);
  else showBanner(world, 'WAVE ' + world.wave);
}

export function upgradeCardRect(index, count) {
  const w = 300;
  const h = 210;
  const gap = 36;
  const total = count * w + (count - 1) * gap;
  return { x: (VIEW.width - total) / 2 + index * (w + gap), y: 300, w, h };
}

function applyUpgrade(world, upgrade) {
  if (upgrade.id === 'life') world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
  else world.upgrades[upgrade.id] += 1;
  addPopup(world, world.player.x, world.player.y - 56, upgrade.name, '#3dff8e');
  world.events.push('upgrade');
}

function offerUpgrades(world) {
  const pool = UPGRADES.filter((u) => u.id !== 'life' || world.lives < PLAYER.maxLives);
  const choices = [];
  const used = new Set();
  while (choices.length < 3 && used.size < pool.length) {
    const pick = world.random.pick(pool);
    if (used.has(pick.id)) continue;
    used.add(pick.id);
    choices.push(pick);
  }
  world.upgradeChoices = choices;
  world.state = 'upgrade';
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
    player.dashCooldown = PLAYER.dashCooldown * Math.pow(0.7, world.upgrades.dash);
    world.events.push('dash');
  }
  const speed = player.dashTimer > 0 ? PLAYER.dashSpeed : PLAYER.speed * (1 + world.upgrades.boots * 0.12);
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
    const reach = PLAYER.radius + core.radius + 4 + world.upgrades.magnet * 16;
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
  world.streakTimer = STREAK.windowSeconds + world.upgrades.window * 0.8;
  const base = core.golden ? STREAK.goldenPoints : STREAK.corePoints;
  const gained = base * world.multiplier;
  world.score += gained;
  world.coresThisWave += 1;
  addPopup(world, core.x, core.y - 26, '+' + gained + ' x' + world.multiplier, core.golden ? '#ffb703' : '#2ee6ff');
  world.events.push(core.golden ? 'golden' : 'collect');
  // Banking a core drains the Warden: the boss fight is the scoring rule.
  if (world.boss) {
    world.boss.hp -= core.golden ? 2 : 1;
    world.events.push('bossHit');
    if (world.boss.hp <= 0) defeatBoss(world);
  }
  if (world.coresThisWave >= world.coresNeeded) advanceWave(world);
}

function defeatBoss(world) {
  world.boss = null;
  world.bossesDefeated += 1;
  world.score += BOSS.defeatPoints;
  addPopup(world, VIEW.width / 2, 250, 'WARDEN DOWN +' + BOSS.defeatPoints, '#ff2e88');
  world.events.push('bossDown');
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
  spawnArchetypes(world);
  world.events.push('wave');
  offerUpgrades(world);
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
      hurtPlayer(world, hunter.state === 'dash' ? 'CAUGHT BY A DASH' : 'RAMMED BY A SENTRY');
      if (world.state !== 'playing') return;
    }
  }
}

function stepWeavers(world, dt) {
  const player = world.player;
  for (const weaver of world.weavers) {
    weaver.pulse += dt * 3;
    if (weaver.cooldown > 0) weaver.cooldown -= dt;
    const gap = distance(weaver.x, weaver.y, player.x, player.y);
    if (weaver.state === 'orbit') {
      weaver.angle += WEAVER.orbitSpeed * dt;
      const tx = player.x + Math.cos(weaver.angle) * WEAVER.orbitRadius;
      const ty = player.y + Math.sin(weaver.angle) * WEAVER.orbitRadius;
      const dx = tx - weaver.x;
      const dy = ty - weaver.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      weaver.x += (dx / len) * Math.min(len, WEAVER.approachSpeed * dt + len * dt * 2);
      weaver.y += (dy / len) * Math.min(len, WEAVER.approachSpeed * dt + len * dt * 2);
      if (weaver.cooldown <= 0 && gap < WEAVER.orbitRadius + 60) {
        weaver.state = 'telegraph';
        weaver.timer = WEAVER.telegraphSeconds;
        const px = player.x - weaver.x;
        const py = player.y - weaver.y;
        const plen = Math.max(1, Math.hypot(px, py));
        weaver.aimX = px / plen;
        weaver.aimY = py / plen;
        world.events.push('warn');
      }
    } else if (weaver.state === 'telegraph') {
      weaver.timer -= dt;
      if (weaver.timer <= 0) {
        weaver.state = 'dive';
        weaver.timer = WEAVER.diveSeconds;
        weaver.dashX = weaver.aimX;
        weaver.dashY = weaver.aimY;
        world.events.push('dash');
      }
    } else if (weaver.state === 'dive') {
      weaver.x += weaver.dashX * WEAVER.diveSpeed * dt;
      weaver.y += weaver.dashY * WEAVER.diveSpeed * dt;
      weaver.timer -= dt;
      if (weaver.timer <= 0) {
        weaver.state = 'orbit';
        weaver.cooldown = WEAVER.cooldownSeconds;
        weaver.angle = Math.atan2(weaver.y - player.y, weaver.x - player.x);
      }
    }
    weaver.x = clamp(weaver.x, WEAVER.radius + 6, VIEW.width - WEAVER.radius - 6);
    weaver.y = clamp(weaver.y, WEAVER.radius + 92, VIEW.height - WEAVER.radius - 6);
    if (player.invulnerableTimer <= 0 && gap <= PLAYER.radius + WEAVER.radius - 4) {
      hurtPlayer(world, weaver.state === 'dive' ? 'SPEARED BY A WEAVER' : 'RAMMED BY A WEAVER');
      if (world.state !== 'playing') return;
    }
  }
}

// Splitters drift at the runner. A dash through one cracks it into two
// shards worth points each; walking into one is death. Risk pays twice:
// the crack and both shards score at the live multiplier.
function stepSplitters(world, dt) {
  const player = world.player;
  for (let i = world.splitters.length - 1; i >= 0; i -= 1) {
    const s = world.splitters[i];
    s.pulse += dt * 3;
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    if (s.shard) {
      s.vx += (dx / len) * 620 * dt;
      s.vy += (dy / len) * 620 * dt;
      const sp = Math.hypot(s.vx, s.vy);
      if (sp > SPLITTER.shardSpeed) { s.vx *= SPLITTER.shardSpeed / sp; s.vy *= SPLITTER.shardSpeed / sp; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    } else {
      s.x += (dx / len) * SPLITTER.driftSpeed * dt;
      s.y += (dy / len) * SPLITTER.driftSpeed * dt;
    }
    const r = s.shard ? SPLITTER.shardRadius : SPLITTER.radius;
    s.x = clamp(s.x, r + 6, VIEW.width - r - 6);
    s.y = clamp(s.y, r + 92, VIEW.height - r - 6);
    if (distance(s.x, s.y, player.x, player.y) <= PLAYER.radius + r - 4) {
      if (player.dashTimer > 0) {
        const gained = (s.shard ? SPLITTER.shardPoints : SPLITTER.splitPoints) * world.multiplier;
        world.score += gained;
        world.events.push('split');
        addPopup(world, s.x, s.y - 30, (s.shard ? 'SHARD +' : 'SPLIT +') + gained, '#ff6ee7');
        world.splitters.splice(i, 1);
        if (!s.shard) {
          for (let k = 0; k < 2; k += 1) {
            const a = Math.atan2(dy, dx) + (k === 0 ? 0.9 : -0.9);
            world.splitters.push({ x: s.x, y: s.y, shard: true, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, pulse: 0 });
          }
        }
        continue;
      }
      if (player.invulnerableTimer <= 0) {
        hurtPlayer(world, s.shard ? 'CUT BY A SHARD' : 'CRUSHED BY A SPLITTER');
        if (world.state !== 'playing') return;
      }
    }
  }
}

function stepTurrets(world, dt) {
  const player = world.player;
  for (const turret of world.turrets) {
    turret.pulse += dt * 2;
    const dx = player.x - turret.x;
    const dy = player.y - turret.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    turret.aimX = dx / len;
    turret.aimY = dy / len;
    turret.timer -= dt;
    if (turret.timer <= TURRET.aimSeconds && turret.state === 'idle') turret.state = 'aim';
    if (turret.timer <= 0) {
      turret.timer = TURRET.fireEverySeconds;
      turret.state = 'idle';
      world.orbs.push({
        x: turret.x + turret.aimX * (TURRET.radius + 6),
        y: turret.y + turret.aimY * (TURRET.radius + 6),
        vx: turret.aimX * TURRET.orbSpeed,
        vy: turret.aimY * TURRET.orbSpeed,
        radius: TURRET.orbRadius,
        pulse: 0,
      });
      world.events.push('orb');
    }
    if (player.invulnerableTimer <= 0 && len <= PLAYER.radius + TURRET.radius - 4) {
      hurtPlayer(world, 'RAMMED BY A TURRET');
      if (world.state !== 'playing') return;
    }
  }
}

function stepBoss(world, dt) {
  const boss = world.boss;
  if (!boss) return;
  const player = world.player;
  boss.pulse += dt * 2.4;
  if (boss.cooldown > 0) boss.cooldown -= dt;
  boss.orbTimer -= dt;
  if (boss.orbTimer <= 0) {
    boss.orbTimer = BOSS.orbEverySeconds;
    for (let i = 0; i < 3; i += 1) {
      const angle = Math.atan2(player.y - boss.y, player.x - boss.x) + (i - 1) * 0.35;
      world.orbs.push({
        x: boss.x + Math.cos(angle) * (BOSS.radius + 8),
        y: boss.y + Math.sin(angle) * (BOSS.radius + 8),
        vx: Math.cos(angle) * TURRET.orbSpeed * 1.1,
        vy: Math.sin(angle) * TURRET.orbSpeed * 1.1,
        radius: TURRET.orbRadius + 2,
        pulse: 0,
      });
    }
    world.events.push('orb');
  }
  const gap = distance(boss.x, boss.y, player.x, player.y);
  if (boss.state === 'patrol') {
    const dx = player.x - boss.x;
    const dy = player.y - boss.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    boss.x += (dx / len) * BOSS.patrolSpeed * dt;
    boss.y += (dy / len) * BOSS.patrolSpeed * dt;
    if (gap < BOSS.triggerRange && boss.cooldown <= 0) {
      boss.state = 'telegraph';
      boss.timer = BOSS.telegraphSeconds;
      boss.aimX = dx / len;
      boss.aimY = dy / len;
      world.events.push('warn');
    }
  } else if (boss.state === 'telegraph') {
    boss.timer -= dt;
    if (boss.timer <= 0) {
      boss.state = 'dash';
      boss.timer = BOSS.dashSeconds;
      boss.dashX = boss.aimX;
      boss.dashY = boss.aimY;
      world.events.push('dash');
    }
  } else if (boss.state === 'dash') {
    boss.x += boss.dashX * BOSS.dashSpeed * dt;
    boss.y += boss.dashY * BOSS.dashSpeed * dt;
    boss.timer -= dt;
    if (boss.timer <= 0) {
      boss.state = 'patrol';
      boss.cooldown = BOSS.cooldownSeconds;
    }
  }
  boss.x = clamp(boss.x, BOSS.radius + 6, VIEW.width - BOSS.radius - 6);
  boss.y = clamp(boss.y, BOSS.radius + 92, VIEW.height - BOSS.radius - 6);
  if (player.invulnerableTimer <= 0 && gap <= PLAYER.radius + BOSS.radius - 6) {
    hurtPlayer(world, boss.state === 'dash' ? 'CRUSHED BY THE WARDEN' : 'RAMMED BY THE WARDEN');
  }
}

function stepOrbs(world, dt) {
  const player = world.player;
  for (let i = world.orbs.length - 1; i >= 0; i -= 1) {
    const orb = world.orbs[i];
    orb.pulse += dt * 4;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.x < 10 || orb.x > VIEW.width - 10 || orb.y < 90 || orb.y > VIEW.height - 10) {
      world.orbs.splice(i, 1);
      continue;
    }
    if (player.invulnerableTimer <= 0 && distance(orb.x, orb.y, player.x, player.y) <= PLAYER.radius + orb.radius - 4) {
      world.orbs.splice(i, 1);
      hurtPlayer(world, 'HIT BY A PULSE ORB');
      if (world.state !== 'playing') return;
    }
  }
}

function hurtPlayer(world, reason) {
  world.lives -= 1;
  world.deathReason = reason;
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
  for (const weaver of world.weavers) {
    weaver.state = 'orbit';
    weaver.cooldown = Math.max(weaver.cooldown, 1.6);
  }
  if (world.boss) {
    world.boss.state = 'patrol';
    world.boss.cooldown = Math.max(world.boss.cooldown, 1.8);
  }
  world.orbs = [];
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
