// Pure simulation: waves, enemies, streak scoring, dash-risk splitters, boss.
// No DOM here, so the same code runs in the browser and in node tests.
import { ARENA, PLAYER, STREAK, UPGRADES, wavePlan } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

export function createWorld(seed = 7) {
  const w = {
    seed,
    rng: makeRng(seed),
    time: 0,
    state: 'title',
    score: 0,
    bestStreak: 0,
    wave: 0,
    coresGot: 0,
    coresNeeded: 0,
    deathReason: '',
    banner: '',
    bannerT: 0,
    player: null,
    cores: [],
    enemies: [],
    bolts: [],
    boss: null,
    upgrades: { boots: 0, magnet: 0, window: 0, dash: 0, greed: 0 },
    offers: [],
    events: [],
    stats: { splits: 0, cores: 0, deaths: 0 },
  };
  resetPlayer(w);
  return w;
}

function resetPlayer(w) {
  w.player = {
    x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    lives: PLAYER.lives, invuln: 0, dashT: 0, dashCd: 0, dashDirX: 0, dashDirY: -1,
    streak: 0, streakT: 0, mult: 1, trail: [],
  };
}

export function startRun(w) {
  w.score = 0; w.bestStreak = 0; w.time = 0;
  w.upgrades = { boots: 0, magnet: 0, window: 0, dash: 0, greed: 0 };
  w.stats = { splits: 0, cores: 0, deaths: 0 };
  w.deathReason = '';
  resetPlayer(w);
  startWave(w, 1);
}

function startWave(w, wave) {
  const plan = wavePlan(wave);
  w.wave = wave;
  w.coresGot = 0;
  w.coresNeeded = plan.cores;
  w.enemies = [];
  w.bolts = [];
  w.cores = [];
  w.boss = null;
  w.state = 'play';
  w.banner = plan.boss ? 'VAULT WARDEN AWAKENS' : `WAVE ${wave}`;
  w.bannerT = 1.6;
  for (let i = 0; i < 5; i++) spawnCore(w);
  for (let i = 0; i < plan.hunters; i++) spawnEnemy(w, 'hunter', plan);
  for (let i = 0; i < plan.weavers; i++) spawnEnemy(w, 'weaver', plan);
  for (let i = 0; i < plan.turrets; i++) spawnEnemy(w, 'turret', plan);
  for (let i = 0; i < plan.splitters; i++) spawnEnemy(w, 'splitter', plan);
  if (plan.boss) {
    w.boss = {
      x: ARENA.x + ARENA.w / 2, y: ARENA.y + 120, r: 54, hp: 100, maxHp: 100,
      phase: 1, t: 0, burstT: 2.2, telegraph: 0, angle: 0, hitFlash: 0,
    };
    w.events.push({ type: 'boss', x: w.boss.x, y: w.boss.y });
  }
}

function edgePoint(w) {
  const side = w.rng.int(0, 3);
  if (side === 0) return { x: w.rng.range(ARENA.x + 40, ARENA.x + ARENA.w - 40), y: ARENA.y + 34 };
  if (side === 1) return { x: w.rng.range(ARENA.x + 40, ARENA.x + ARENA.w - 40), y: ARENA.y + ARENA.h - 34 };
  if (side === 2) return { x: ARENA.x + 34, y: w.rng.range(ARENA.y + 40, ARENA.y + ARENA.h - 40) };
  return { x: ARENA.x + ARENA.w - 34, y: w.rng.range(ARENA.y + 40, ARENA.y + ARENA.h - 40) };
}

function spawnCore(w, x, y, kind = 'core') {
  const px = x ?? w.rng.range(ARENA.x + 50, ARENA.x + ARENA.w - 50);
  const py = y ?? w.rng.range(ARENA.y + 50, ARENA.y + ARENA.h - 50);
  w.cores.push({ x: px, y: py, kind, r: kind === 'shard' ? 11 : 12, spin: w.rng.range(0, TAU), bob: w.rng.range(0, TAU) });
}

function spawnEnemy(w, kind, plan) {
  let p = edgePoint(w);
  if (kind === 'turret') {
    // keep turrets spread out so fortresses never stack on one spot
    for (let tries = 0; tries < 8; tries++) {
      const clash = w.enemies.some((e) => e.kind === 'turret' && Math.hypot(e.x - p.x, e.y - p.y) < 190);
      if (!clash) break;
      p = edgePoint(w);
    }
  }
  const base = { kind, x: p.x, y: p.y, vx: 0, vy: 0, t: w.rng.range(0, 10), state: 'stalk', stateT: 0, angle: 0, hitFlash: 0, scale: plan.speedScale };
  if (kind === 'hunter') Object.assign(base, { r: 17, speed: 118 });
  if (kind === 'weaver') Object.assign(base, { r: 16, speed: 88, phase: w.rng.range(0, TAU) });
  if (kind === 'turret') Object.assign(base, { r: 19, speed: 0, chargeT: w.rng.range(1, 2.4) });
  if (kind === 'splitter') Object.assign(base, { r: 20, speed: 46 });
  w.enemies.push(base);
}

function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

function hurtPlayer(w, reason) {
  const p = w.player;
  if (p.invuln > 0 || w.state !== 'play') return;
  p.lives -= 1;
  p.invuln = PLAYER.invulnTime;
  p.streak = 0; p.mult = 1; p.streakT = 0;
  w.deathReason = reason;
  w.stats.deaths += 1;
  w.events.push({ type: 'hurt', x: p.x, y: p.y, reason });
  if (p.lives <= 0) {
    w.state = 'over';
    w.events.push({ type: 'over', x: p.x, y: p.y });
  }
}

function collectCore(w, c) {
  const p = w.player;
  p.streak += 1;
  p.streakT = STREAK.window + w.upgrades.window * 0.8;
  p.mult = Math.min(STREAK.maxMult, 1 + Math.floor(p.streak / 2));
  w.bestStreak = Math.max(w.bestStreak, p.streak);
  const base = c.kind === 'shard' ? STREAK.shardBase : STREAK.coreBase;
  const gain = Math.round(base * p.mult * (1 + w.upgrades.greed * 0.5));
  w.score += gain;
  w.stats.cores += 1;
  if (c.kind === 'core') w.coresGot += 1;
  w.events.push({ type: 'core', x: c.x, y: c.y, gain, mult: p.mult, shard: c.kind === 'shard' });
  if (w.boss && c.kind === 'core') {
    w.boss.hp -= 7;
    w.boss.hitFlash = 0.15;
    w.events.push({ type: 'bossDrain', x: w.boss.x, y: w.boss.y });
    if (w.boss.hp <= 0) {
      w.score += 5000;
      w.events.push({ type: 'bossDown', x: w.boss.x, y: w.boss.y });
      w.boss = null;
    }
  }
}

function waveCleared(w) {
  const plan = wavePlan(w.wave);
  if (plan.boss) return w.boss === null && w.coresGot >= Math.min(w.coresNeeded, 6);
  return w.coresGot >= w.coresNeeded;
}

function offerUpgrades(w) {
  const pool = [...UPGRADES];
  w.offers = [];
  for (let i = 0; i < 3; i++) {
    const idx = Math.floor(w.rng.next() * pool.length);
    w.offers.push(pool.splice(idx, 1)[0]);
  }
  w.state = 'upgrade';
  w.banner = 'WAVE CLEAR';
  w.bannerT = 1.2;
}

export function applyUpgrade(w, idx) {
  const up = w.offers[idx];
  if (!up) return;
  if (up.id === 'hull') w.player.lives += 1;
  else w.upgrades[up.id] = (w.upgrades[up.id] || 0) + 1;
  w.events.push({ type: 'upgrade', id: up.id });
  startWave(w, w.wave + 1);
}

export function step(w, input, dt) {
  w.events = [];
  if (w.state === 'title') {
    if (input.start) startRun(w);
    return;
  }
  if (w.state === 'over') {
    if (input.restart || input.start) startRun(w);
    return;
  }
  if (w.state === 'upgrade') {
    if (input.pick >= 0) applyUpgrade(w, input.pick);
    return;
  }
  w.time += dt;
  if (w.bannerT > 0) w.bannerT -= dt;
  const p = w.player;
  const plan = wavePlan(w.wave);

  // --- player movement, same-frame response with snappy acceleration
  let dx = input.dx, dy = input.dy;
  if (input.useMouse) {
    const mdx = input.mx - p.x, mdy = input.my - p.y;
    const m = Math.hypot(mdx, mdy);
    if (m > 8) { dx = mdx / m; dy = mdy / m; }
  }
  const mag = Math.hypot(dx, dy);
  if (mag > 0) { dx /= mag; dy /= mag; p.angle = Math.atan2(dy, dx); }
  const speed = PLAYER.speed * (1 + w.upgrades.boots * 0.12);
  p.dashCd = Math.max(0, p.dashCd - dt);
  if (input.dash && p.dashCd <= 0 && p.dashT <= 0) {
    p.dashT = PLAYER.dashTime;
    p.dashCd = Math.max(0.2, PLAYER.dashCooldown - w.upgrades.dash * 0.12);
    p.dashDirX = mag > 0 ? dx : Math.cos(p.angle);
    p.dashDirY = mag > 0 ? dy : Math.sin(p.angle);
    w.events.push({ type: 'dash', x: p.x, y: p.y });
  }
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.vx = p.dashDirX * PLAYER.dashSpeed;
    p.vy = p.dashDirY * PLAYER.dashSpeed;
    p.trail.push({ x: p.x, y: p.y, angle: p.angle, life: 0.22 });
  } else {
    p.vx += (dx * speed - p.vx) * Math.min(1, dt * 14);
    p.vy += (dy * speed - p.vy) * Math.min(1, dt * 14);
  }
  p.x = Math.min(ARENA.x + ARENA.w - PLAYER.radius, Math.max(ARENA.x + PLAYER.radius, p.x + p.vx * dt));
  p.y = Math.min(ARENA.y + ARENA.h - PLAYER.radius, Math.max(ARENA.y + PLAYER.radius, p.y + p.vy * dt));
  p.invuln = Math.max(0, p.invuln - dt);
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);
  if (p.streakT > 0) {
    p.streakT -= dt;
    if (p.streakT <= 0) { p.streak = 0; p.mult = 1; }
  }

  // --- cores: magnet pull, collect, keep the field stocked
  const magnetR = 46 + w.upgrades.magnet * 30;
  for (const c of w.cores) {
    c.spin += dt * 2.4; c.bob += dt * 3;
    const d = dist(p, c);
    if (d < magnetR && d > 1) { c.x += ((p.x - c.x) / d) * 240 * dt; c.y += ((p.y - c.y) / d) * 240 * dt; }
  }
  w.cores = w.cores.filter((c) => {
    if (dist(p, c) < PLAYER.radius + c.r + 4) { collectCore(w, c); return false; }
    return true;
  });
  const coreTarget = w.boss ? 6 : 5;
  while (w.cores.filter((c) => c.kind === 'core').length < coreTarget && !waveCleared(w)) spawnCore(w);

  // --- enemies
  for (const e of w.enemies) {
    e.t += dt; e.stateT += dt; e.hitFlash = Math.max(0, e.hitFlash - dt);
    const toP = Math.atan2(p.y - e.y, p.x - e.x);
    if (e.kind === 'hunter') {
      e.angle = toP;
      if (e.state === 'stalk') {
        e.vx = Math.cos(toP) * e.speed * e.scale; e.vy = Math.sin(toP) * e.speed * e.scale;
        if (e.stateT > 1.7 && dist(p, e) < 340) { e.state = 'telegraph'; e.stateT = 0; e.aim = toP; }
      } else if (e.state === 'telegraph') {
        e.vx *= 0.9; e.vy *= 0.9; e.aim = toP;
        if (e.stateT > 0.5) { e.state = 'lunge'; e.stateT = 0; e.vx = Math.cos(e.aim) * 560; e.vy = Math.sin(e.aim) * 560; w.events.push({ type: 'lunge', x: e.x, y: e.y }); }
      } else if (e.state === 'lunge') {
        if (e.stateT > 0.34) { e.state = 'stalk'; e.stateT = 0; }
      }
      e.x += e.vx * dt; e.y += e.vy * dt;
      if (dist(p, e) < PLAYER.radius + e.r - 3) hurtPlayer(w, e.state === 'lunge' ? 'CAUGHT BY A HUNTER DASH' : 'RAMMED BY A HUNTER');
    } else if (e.kind === 'weaver') {
      e.phase += dt * 4.2;
      const sway = Math.sin(e.phase) * 130;
      e.vx = Math.cos(toP) * e.speed * e.scale + Math.cos(toP + Math.PI / 2) * sway;
      e.vy = Math.sin(toP) * e.speed * e.scale + Math.sin(toP + Math.PI / 2) * sway;
      e.x += e.vx * dt; e.y += e.vy * dt;
      e.angle = Math.atan2(e.vy, e.vx);
      if (dist(p, e) < PLAYER.radius + e.r + 6) hurtPlayer(w, 'CROSSED A WEAVER BLADE');
    } else if (e.kind === 'turret') {
      e.angle = toP;
      e.chargeT -= dt;
      e.state = e.chargeT < 0.55 ? 'telegraph' : 'stalk';
      if (e.chargeT <= 0) {
        e.chargeT = Math.max(1.1, 2.1 - w.wave * 0.08);
        w.bolts.push({ x: e.x + Math.cos(toP) * 24, y: e.y + Math.sin(toP) * 24, vx: Math.cos(toP) * 330, vy: Math.sin(toP) * 330, r: 6, life: 2.4 });
        w.events.push({ type: 'shot', x: e.x, y: e.y });
      }
    } else if (e.kind === 'splitter') {
      e.vx = Math.cos(toP) * e.speed * e.scale; e.vy = Math.sin(toP) * e.speed * e.scale;
      e.x += e.vx * dt; e.y += e.vy * dt;
      e.angle += dt * 1.6;
      if (dist(p, e) < PLAYER.radius + e.r) {
        if (p.dashT > 0) {
          e.dead = true;
          w.stats.splits += 1;
          // chain-dash: a splitter dash-kill refunds the dash and refreshes
          // the streak window, so aggressive chaining sustains the multiplier
          p.dashCd = 0;
          p.streakT = Math.max(p.streakT, STREAK.window + w.upgrades.window * 0.8);
          w.stats.chains = (w.stats.chains || 0) + 1;
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * TAU + e.angle;
            spawnCore(w, e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26, 'shard');
          }
          w.events.push({ type: 'split', x: e.x, y: e.y, chain: true });
        } else {
          hurtPlayer(w, 'TOUCHED A SPLITTER');
        }
      }
    }
    e.x = Math.min(ARENA.x + ARENA.w - e.r, Math.max(ARENA.x + e.r, e.x));
    e.y = Math.min(ARENA.y + ARENA.h - e.r, Math.max(ARENA.y + e.r, e.y));
  }
  w.enemies = w.enemies.filter((e) => !e.dead);

  // --- bolts
  for (const b of w.bolts) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (dist(p, b) < PLAYER.radius + b.r - 2) { b.life = 0; hurtPlayer(w, 'SHOT BY A TURRET BOLT'); }
  }
  w.bolts = w.bolts.filter((b) => b.life > 0 && b.x > ARENA.x - 20 && b.x < ARENA.x + ARENA.w + 20 && b.y > ARENA.y - 20 && b.y < ARENA.y + ARENA.h + 20);

  // --- boss
  if (w.boss) {
    const b = w.boss;
    b.t += dt; b.angle += dt * (b.phase === 2 ? 1.5 : 0.8); b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.phase = b.hp <= 45 ? 2 : 1;
    b.x += Math.sin(b.t * 0.7) * 46 * dt;
    b.y = ARENA.y + 120 + Math.sin(b.t * 1.3) * 22;
    b.burstT -= dt;
    b.telegraph = b.burstT < 0.6 ? 1 : 0;
    if (b.burstT <= 0) {
      b.burstT = b.phase === 2 ? 2.0 : 2.8;
      const n = b.phase === 2 ? 14 : 10;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + b.angle;
        w.bolts.push({ x: b.x + Math.cos(a) * 58, y: b.y + Math.sin(a) * 58, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 6, life: 2.8 });
      }
      w.events.push({ type: 'burst', x: b.x, y: b.y });
    }
    if (dist(p, b) < PLAYER.radius + b.r - 6) hurtPlayer(w, 'STRUCK BY THE WARDEN');
  }

  if (w.state === 'play' && waveCleared(w)) offerUpgrades(w);
}

export function snapshot(w) {
  const parts = [w.state, w.wave, w.score, w.player.lives, w.player.streak];
  parts.push(Math.round(w.player.x * 10), Math.round(w.player.y * 10));
  for (const e of w.enemies) parts.push(e.kind, Math.round(e.x * 10), Math.round(e.y * 10));
  for (const c of w.cores) parts.push(c.kind, Math.round(c.x * 10), Math.round(c.y * 10));
  if (w.boss) parts.push('boss', Math.round(w.boss.hp));
  return parts.join('|');
}
