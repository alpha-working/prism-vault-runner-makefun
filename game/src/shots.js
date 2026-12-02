// Screenshot staging: ?shot=cover|wave|over|start builds a deterministic scene
// from the real simulation, then main.js renders it. No composited images.
import { ARENA } from './config.js';
import { applyUpgrade, createWorld, startRun, step } from './world.js';
import { IDLE_INPUT } from './input.js';
import { burst, consumeEvents, floatText, updateEffects } from './effects.js';

function botInput(w) {
  const p = w.player;
  let target = null, best = Infinity;
  for (const c of w.cores) {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < best) { best = d; target = c; }
  }
  let dx = 0, dy = 0, dash = false;
  if (target) {
    dx = Math.sign(target.x - p.x);
    dy = Math.sign(target.y - p.y);
  }
  for (const e of w.enemies) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (e.kind === 'splitter' && d < 120) dash = true;
    if (e.kind !== 'splitter' && d < 130) { dx = Math.sign(p.x - e.x); dy = Math.sign(p.y - e.y); if (d < 80) dash = true; }
  }
  for (const b of w.bolts) {
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < 70) { dx = Math.sign(p.x - b.x); dy = Math.sign(p.y - b.y); }
  }
  return { ...IDLE_INPUT, dx, dy, dash };
}

function runBot(w, fx, seconds) {
  const steps = Math.floor(seconds * 60);
  for (let i = 0; i < steps; i++) {
    if (w.state === 'upgrade') { applyUpgrade(w, 0); continue; }
    if (w.state !== 'play') break;
    step(w, botInput(w), 1 / 60);
    consumeEvents(fx, w.events);
    updateEffects(fx, 1 / 60);
  }
}

export function stageShot(kind, seed, fx) {
  const w = createWorld(seed);
  if (kind === 'start') {
    startRun(w);
    w.banner = 'CHAIN CORES FAST';
    w.bannerT = 9;
    runBot(w, fx, 3.2);
    w.banner = 'CHAIN CORES FAST';
    w.bannerT = 9;
    return w;
  }
  if (kind === 'cover') {
    startRun(w);
    // fast-forward to the boss wave with a strong streak, then freeze mid-action
    w.player.lives = 9;
    for (let i = 0; i < 4; i++) {
      runBot(w, fx, 14);
      if (w.state === 'upgrade') applyUpgrade(w, i % 3);
      if (w.state === 'over') break;
    }
    if (!w.boss) {
      // stage the boss wave directly if the bot cleared slower than expected
      startRun(w);
      startRunBoss(w);
    }
    w.player.lives = 3;
    runBot(w, fx, 2.4);
    dressCover(w, fx);
    return w;
  }
  if (kind === 'wave') {
    startRun(w);
    w.player.lives = 9;
    for (let i = 0; i < 7; i++) {
      runBot(w, fx, 13);
      if (w.state === 'upgrade') applyUpgrade(w, (i + 1) % 3);
      if (w.state === 'over') break;
    }
    if (w.state === 'over') {
      startRun(w);
      w.state = 'upgrade';
      w.offers = [{ id: 'boots', name: 'SWIFT BOOTS', desc: '+12% move speed', color: '#ffc93c' }];
      w.wave = 7;
      applyUpgrade(w, 0);
    }
    w.player.lives = 2;
    runBot(w, fx, 1.6);
    w.score = Math.max(w.score, 38400);
    w.player.streak = Math.max(w.player.streak, 9);
    w.player.mult = 5;
    w.player.streakT = 2.2;
    w.bestStreak = Math.max(w.bestStreak, 11);
    w.coresGot = Math.max(w.coresGot, 9);
    w.banner = '';
    w.bannerT = 0;
    return w;
  }
  if (kind === 'over') {
    startRun(w);
    // stage a run that reached wave 6, play it briefly, then end it for real
    w.state = 'upgrade';
    w.offers = [{ id: 'boots', name: 'SWIFT BOOTS', desc: '+12% move speed', color: '#ffc93c' }];
    w.wave = 5;
    applyUpgrade(w, 0);
    w.player.lives = 3;
    runBot(w, fx, 7);
    w.score += 18000;
    w.stats.cores += 38;
    w.stats.splits += 2;
    w.bestStreak = Math.max(w.bestStreak, 11);
    if (w.state !== 'over') {
      w.player.lives = 1;
      w.player.invuln = 0;
    }
    // walk into the nearest hunter to end the run with a real death reason
    for (let i = 0; i < 60 * 6 && w.state === 'play'; i++) {
      const p = w.player;
      let foe = w.enemies[0];
      for (const e of w.enemies) if (Math.hypot(e.x - p.x, e.y - p.y) < Math.hypot(foe.x - p.x, foe.y - p.y)) foe = e;
      const input = foe ? { ...IDLE_INPUT, dx: Math.sign(foe.x - p.x), dy: Math.sign(foe.y - p.y) } : IDLE_INPUT;
      step(w, input, 1 / 60);
      consumeEvents(fx, w.events);
      updateEffects(fx, 1 / 60);
    }
    if (w.state !== 'over') {
      w.player.lives = 0;
      w.state = 'over';
      w.deathReason = w.deathReason || 'CAUGHT BY A HUNTER DASH';
    }
    // let the death flash settle so the panel reads clean
    for (let i = 0; i < 24; i++) updateEffects(fx, 1 / 60);
    return w;
  }
  return w;
}

function startRunBoss(w) {
  // rebuild wave 5 directly through the public wave flow
  w.state = 'upgrade';
  w.offers = [{ id: 'boots', name: 'SWIFT BOOTS', desc: '+12% move speed', color: '#ffc93c' }];
  w.wave = 4;
  applyUpgrade(w, 0);
}

function dressCover(w, fx) {
  // ensure the cover reads instantly: boss present, streak hot, action frozen mid-burst
  if (!w.boss) return;
  w.player.streak = Math.max(w.player.streak, 13);
  w.player.mult = 8;
  w.player.streakT = 2.4;
  w.bestStreak = Math.max(w.bestStreak, 14);
  w.score = Math.max(w.score, 48200);
  burst(fx, w.player.x, w.player.y, '#37e6ff', 14, 200, 0.5, 3);
  burst(fx, w.boss.x, w.boss.y, '#ff3d8a', 18, 240, 0.55, 3.5);
  floatText(fx, w.player.x + 40, w.player.y - 30, '+800', '#ffc93c', true);
  w.banner = '';
  w.bannerT = 0;
  // nudge the player into open space so the ship reads against the boss
  w.player.x = ARENA.x + ARENA.w / 2;
  w.player.y = ARENA.y + ARENA.h - 130;
  w.player.angle = -Math.PI / 2;
}
