// Prism Vault Runner — world state and rules: waves of dense enemy formations,
// chain-dash scoring, mid-run upgrades and the multi-part Vault Warden boss.

import { SKINS, THEMES, TUNING, UPGRADES, VIEW } from './config.js';
import { makeRandom, pick, range } from './random.js';

export const ARCHETYPES = ['dart', 'weaver', 'tank', 'splitter'];

export function createWorld(seed) {
  const rng = makeRandom(seed);
  return {
    rng,
    time: 0,
    mode: 'title', // title | skin | theme | play | upgrade | over
    skinIndex: 0,
    themeIndex: 0,
    score: 0,
    lives: TUNING.startLives,
    wave: 1,
    chain: 0,
    chainTimer: 0,
    bestChain: 0,
    player: freshPlayer(),
    bullets: [],
    enemyBullets: [],
    enemies: [],
    particles: [],
    stars: makeStars(rng),
    boss: null,
    spawnQueue: 0,
    spawnTimer: 0,
    waveClearTimer: 0,
    upgradeChoices: [],
    message: '',
    messageTimer: 0,
    shake: 0,
  };
}

function freshPlayer() {
  return {
    x: VIEW.width / 2,
    y: VIEW.height - 70,
    vx: 0,
    vy: 0,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDir: { x: 0, y: -1 },
    invulnerable: 0,
    shield: 0,
    cannons: 1,
    fireInterval: TUNING.fireInterval,
    trail: [],
  };
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng() * VIEW.width, y: rng() * VIEW.height, speed: range(rng, 12, 60), size: range(rng, 0.6, 2.2) });
  }
  return stars;
}

export function skinOf(world) {
  return SKINS[world.skinIndex];
}

export function themeOf(world) {
  return THEMES[world.themeIndex];
}

export function startRun(world) {
  world.score = 0;
  world.lives = TUNING.startLives;
  world.wave = 1;
  world.chain = 0;
  world.bestChain = 0;
  world.player = freshPlayer();
  world.bullets = [];
  world.enemyBullets = [];
  world.enemies = [];
  world.particles = [];
  world.boss = null;
  world.mode = 'play';
  beginWave(world);
}

export function beginWave(world) {
  world.spawnQueue = TUNING.waveBaseCount + (world.wave - 1) * TUNING.waveGrowth;
  world.spawnTimer = 0.4;
  world.waveClearTimer = 0;
  world.message = world.wave % TUNING.bossEveryWaves === 0 ? 'VAULT WARDEN APPROACHES' : `WAVE ${world.wave}`;
  world.messageTimer = 1.6;
  if (world.wave % TUNING.bossEveryWaves === 0) spawnBoss(world);
}

// Dense formations: a whole mixed squadron enters at once so the arena stays
// crowded but readable — rows of darts, weaving pairs, armoured tanks.
export function spawnFormation(world) {
  const rng = world.rng;
  const kind = pick(rng, ['row', 'vee', 'mixed', 'wall']);
  const cx = range(rng, 140, VIEW.width - 140);
  if (kind === 'row') {
    for (let i = -3; i <= 3; i++) addEnemy(world, 'dart', cx + i * 52, -30 - Math.abs(i) * 8);
  } else if (kind === 'vee') {
    for (let i = 0; i < 5; i++) {
      addEnemy(world, 'weaver', cx + (i - 2) * 46, -30 - Math.abs(i - 2) * 22);
    }
  } else if (kind === 'wall') {
    addEnemy(world, 'tank', cx - 90, -40);
    addEnemy(world, 'tank', cx + 90, -40);
    for (let i = -2; i <= 2; i++) addEnemy(world, 'dart', cx + i * 44, -90);
  } else {
    addEnemy(world, 'splitter', cx, -36);
    addEnemy(world, 'weaver', cx - 70, -70);
    addEnemy(world, 'weaver', cx + 70, -70);
    addEnemy(world, 'dart', cx - 130, -50);
    addEnemy(world, 'dart', cx + 130, -50);
  }
  world.spawnQueue -= 6;
}

function addEnemy(world, type, x, y) {
  const base = {
    dart: { hp: 1, radius: 13, speed: 118, score: 100 },
    weaver: { hp: 2, radius: 14, speed: 92, score: 150 },
    tank: { hp: 7, radius: 22, speed: 44, score: 300 },
    splitter: { hp: 3, radius: 16, speed: 76, score: 200 },
  }[type];
  world.enemies.push({
    type,
    x,
    y,
    hp: base.hp,
    maxHp: base.hp,
    radius: base.radius,
    speed: base.speed * range(world.rng, 0.9, 1.12),
    score: base.score,
    phase: world.rng() * Math.PI * 2,
    fireTimer: range(world.rng, 1.2, 2.6),
    flash: 0,
  });
}

export function spawnBoss(world) {
  world.boss = {
    x: VIEW.width / 2,
    y: 96,
    hp: 90 + world.wave * 12,
    maxHp: 90 + world.wave * 12,
    phase: 0,
    fireTimer: 1,
    parts: [
      { dx: -86, dy: 18, hp: 18, alive: true },
      { dx: 86, dy: 18, hp: 18, alive: true },
      { dx: 0, dy: -26, hp: 24, alive: true },
    ],
  };
}

export function updateWorld(world, dt, control) {
  world.time += dt;
  for (const star of world.stars) {
    star.y += star.speed * dt;
    if (star.y > VIEW.height) {
      star.y = -2;
      star.x = world.rng() * VIEW.width;
    }
  }
  if (world.messageTimer > 0) world.messageTimer -= dt;
  updateParticles(world, dt);
  if (world.mode !== 'play') return;

  const p = world.player;
  if (p.invulnerable > 0) p.invulnerable -= dt;
  if (p.dashCooldown > 0) p.dashCooldown -= dt;
  if (world.chainTimer > 0) {
    world.chainTimer -= dt;
    if (world.chainTimer <= 0) world.chain = 0;
  }

  // Movement and chain-dash: dashing through an enemy extends the chain and
  // refunds the dash, so skilled play keeps dashing from kill to kill.
  const dashing = p.dashTimer > 0;
  if (control.dash && p.dashCooldown <= 0 && !dashing) {
    p.dashTimer = TUNING.dashTime;
    p.dashCooldown = TUNING.dashCooldown;
    p.dashDir = control.move.x || control.move.y ? control.move : { x: 0, y: -1 };
  }
  if (dashing) {
    p.dashTimer -= dt;
    p.x += p.dashDir.x * TUNING.dashSpeed * dt;
    p.y += p.dashDir.y * TUNING.dashSpeed * dt;
    p.trail.push({ x: p.x, y: p.y, life: 0.28 });
  } else {
    p.x += control.move.x * TUNING.playerSpeed * dt;
    p.y += control.move.y * TUNING.playerSpeed * dt;
  }
  p.x = Math.max(24, Math.min(VIEW.width - 24, p.x));
  p.y = Math.max(60, Math.min(VIEW.height - 26, p.y));
  p.trail = p.trail.filter((t) => (t.life -= dt) > 0);

  // Firing.
  p.fireTimer -= dt;
  if ((control.fire || control.mouseFire) && p.fireTimer <= 0) {
    p.fireTimer = p.fireInterval;
    const offsets = p.cannons === 2 ? [-9, 9] : [0];
    for (const dx of offsets) world.bullets.push({ x: p.x + dx, y: p.y - 16, vy: -TUNING.bulletSpeed });
  }

  // Spawning keeps the arena crowded: formations arrive in quick succession.
  if (world.spawnQueue > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      spawnFormation(world);
      world.spawnTimer = Math.max(0.5, 1.15 - world.wave * 0.06);
    }
  }

  updateBullets(world, dt);
  updateEnemies(world, dt);
  updateBoss(world, dt);
  collide(world);

  if (world.spawnQueue <= 0 && world.enemies.length === 0 && !world.boss) {
    world.waveClearTimer += dt;
    if (world.waveClearTimer > 0.8) offerUpgrade(world);
  }
}

function updateBullets(world, dt) {
  for (const b of world.bullets) b.y += b.vy * dt;
  world.bullets = world.bullets.filter((b) => b.y > -20);
  for (const b of world.enemyBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.enemyBullets = world.enemyBullets.filter((b) => b.y < VIEW.height + 20 && b.x > -20 && b.x < VIEW.width + 20);
}

function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.phase += dt * 3;
    if (e.flash > 0) e.flash -= dt;
    if (e.type === 'weaver') {
      e.x += Math.sin(e.phase) * 90 * dt;
      e.y += e.speed * dt;
    } else if (e.type === 'tank') {
      e.y += e.speed * dt;
      e.x += Math.sign(p.x - e.x) * 12 * dt;
    } else {
      e.y += e.speed * dt;
      e.x += Math.sin(e.phase * 0.6) * 18 * dt;
    }
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && e.y > 10 && e.y < p.y - 60) {
      e.fireTimer = range(world.rng, 1.6, 3.0);
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const len = Math.hypot(dx, dy) || 1;
      world.enemyBullets.push({ x: e.x, y: e.y + e.radius, vx: (dx / len) * 150, vy: (dy / len) * 150 });
    }
  }
  world.enemies = world.enemies.filter((e) => e.y < VIEW.height + 40);
}

function updateBoss(world, dt) {
  const boss = world.boss;
  if (!boss) return;
  boss.phase += dt;
  boss.x = VIEW.width / 2 + Math.sin(boss.phase * 0.7) * 190;
  boss.y = 96 + Math.sin(boss.phase * 1.3) * 14;
  boss.fireTimer -= dt;
  if (boss.fireTimer <= 0) {
    boss.fireTimer = 0.85;
    for (const part of boss.parts) {
      if (!part.alive) continue;
      for (const spread of [-0.22, 0, 0.22]) {
        world.enemyBullets.push({ x: boss.x + part.dx, y: boss.y + part.dy + 14, vx: Math.sin(spread) * 190, vy: 190 });
      }
    }
  }
}

function collide(world) {
  const p = world.player;
  const dashing = p.dashTimer > 0;

  for (const b of world.bullets) {
    for (const e of world.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(b.x - e.x, b.y - e.y) < e.radius + 4) {
        b.y = -999;
        damageEnemy(world, e, 1);
      }
    }
    if (world.boss && Math.abs(b.x - world.boss.x) < 110 && Math.abs(b.y - world.boss.y) < 52) {
      b.y = -999;
      damageBoss(world, b);
    }
  }

  for (const e of world.enemies) {
    if (e.hp <= 0) continue;
    if (Math.hypot(p.x - e.x, p.y - e.y) < e.radius + TUNING.playerRadius) {
      if (dashing) {
        damageEnemy(world, e, 99);
        world.chain += 1;
        world.bestChain = Math.max(world.bestChain, world.chain);
        world.chainTimer = 2.2;
        p.dashCooldown = 0;
        p.dashTimer = Math.max(p.dashTimer, 0.1);
        world.score += 50 * world.chain;
      } else {
        damageEnemy(world, e, 99);
        hurtPlayer(world);
      }
    }
  }

  for (const b of world.enemyBullets) {
    if (Math.hypot(p.x - b.x, p.y - b.y) < TUNING.playerRadius + 3) {
      b.y = VIEW.height + 999;
      if (!dashing) hurtPlayer(world);
    }
  }

  world.enemies = world.enemies.filter((e) => e.hp > 0);
}

function damageEnemy(world, enemy, amount) {
  enemy.hp -= amount;
  enemy.flash = 0.08;
  if (enemy.hp > 0) return;
  const multiplier = 1 + Math.min(world.chain, 8) * 0.25;
  world.score += Math.round(enemy.score * multiplier);
  burst(world, enemy.x, enemy.y, enemy.type === 'tank' ? 22 : 12);
  if (enemy.type === 'splitter') {
    addEnemy(world, 'dart', enemy.x - 18, enemy.y);
    addEnemy(world, 'dart', enemy.x + 18, enemy.y);
  }
  world.shake = Math.min(6, world.shake + (enemy.type === 'tank' ? 3 : 1));
}

function damageBoss(world, bullet) {
  const boss = world.boss;
  let hitPart = false;
  for (const part of boss.parts) {
    if (!part.alive) continue;
    if (Math.hypot(bullet.x - (boss.x + part.dx), bullet.y - (boss.y + part.dy)) < 26) {
      part.hp -= 1;
      hitPart = true;
      if (part.hp <= 0) {
        part.alive = false;
        world.score += 500;
        burst(world, boss.x + part.dx, boss.y + part.dy, 26);
      }
    }
  }
  if (!hitPart) boss.hp -= 1;
  if (boss.hp <= 0 || boss.parts.every((part) => !part.alive)) {
    world.score += 2500;
    burst(world, boss.x, boss.y, 60);
    world.boss = null;
    world.shake = 8;
  }
}

function hurtPlayer(world) {
  const p = world.player;
  if (p.invulnerable > 0) return;
  if (p.shield > 0) {
    p.shield -= 1;
    p.invulnerable = 1;
    burst(world, p.x, p.y, 14);
    return;
  }
  world.lives -= 1;
  world.chain = 0;
  world.shake = 7;
  burst(world, p.x, p.y, 26);
  if (world.lives <= 0) {
    world.mode = 'over';
  } else {
    p.invulnerable = 2;
    p.x = VIEW.width / 2;
    p.y = VIEW.height - 70;
  }
}

function offerUpgrade(world) {
  world.mode = 'upgrade';
  world.upgradeChoices = [...UPGRADES];
}

export function applyUpgrade(world, id) {
  const p = world.player;
  if (id === 'rapid') p.fireInterval = Math.max(0.06, p.fireInterval * 0.65);
  if (id === 'twin') p.cannons = 2;
  if (id === 'aegis') p.shield += 1;
  world.wave += 1;
  world.mode = 'play';
  beginWave(world);
}

function burst(world, x, y, count) {
  for (let i = 0; i < count; i++) {
    const angle = world.rng() * Math.PI * 2;
    const speed = range(world.rng, 40, 260);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: range(world.rng, 0.25, 0.7),
      maxLife: 0.7,
      size: range(world.rng, 1.5, 3.6),
    });
  }
}

function updateParticles(world, dt) {
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 22);
}
