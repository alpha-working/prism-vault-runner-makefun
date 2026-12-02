// Rendering: layered neon arena (nebula, parallax stars, energy grid, vignette).
import { ARENA, VIEW_H, VIEW_W } from './config.js';
import { drawBolt, drawBoss, drawCore, drawEnemy, drawPlayer } from './sprites.js';
import { drawEffects } from './effects.js';
import { drawGameOver, drawHud, drawTitle, drawUpgrade } from './hud.js';

function makeStars(seed, count, size, speed) {
  const stars = [];
  let a = seed;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < count; i++) stars.push({ x: rnd() * VIEW_W, y: rnd() * VIEW_H, s: rnd() * size + 0.6, v: speed * (0.5 + rnd()) });
  return stars;
}

const STAR_LAYERS = [makeStars(11, 90, 1.6, 6), makeStars(23, 60, 2.4, 14), makeStars(37, 34, 3.2, 26)];

function drawBackground(ctx, time) {
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  bg.addColorStop(0, '#0a1030');
  bg.addColorStop(0.55, '#070b22');
  bg.addColorStop(1, '#04060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // nebula glows drifting slowly
  const neb = [
    [300 + Math.sin(time * 0.11) * 30, 200, 300, 'rgba(46,107,255,0.16)'],
    [980 + Math.cos(time * 0.09) * 36, 520, 340, 'rgba(255,61,138,0.12)'],
    [640, 380 + Math.sin(time * 0.07) * 24, 420, 'rgba(155,92,255,0.10)'],
  ];
  for (const [x, y, r, color] of neb) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // parallax star layers
  for (const layer of STAR_LAYERS) {
    ctx.fillStyle = 'rgba(220,240,255,0.8)';
    for (const s of layer) {
      const y = (s.y + time * s.v) % VIEW_H;
      ctx.globalAlpha = 0.35 + 0.3 * Math.sin(time * 2 + s.x);
      ctx.fillRect(s.x, y, s.s, s.s);
    }
  }
  ctx.globalAlpha = 1;
  // energy grid inside the arena, brighter near the center gate
  ctx.save();
  ctx.beginPath();
  ctx.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.clip();
  ctx.strokeStyle = 'rgba(55,140,255,0.13)';
  ctx.lineWidth = 1;
  for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += 48) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); ctx.stroke();
  }
  for (let y = ARENA.y; y <= ARENA.y + ARENA.h; y += 48) {
    ctx.beginPath(); ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); ctx.stroke();
  }
  // vault gate: rotating rings at arena center
  const gx = ARENA.x + ARENA.w / 2, gy = ARENA.y + ARENA.h / 2;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.strokeStyle = `rgba(55,230,255,${0.16 - i * 0.04})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([26, 18]);
    ctx.lineDashOffset = time * (12 + i * 9) * (i % 2 === 0 ? 1 : -1);
    ctx.beginPath();
    ctx.arc(gx, gy, 70 + i * 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  // arena frame with corner accents
  ctx.strokeStyle = '#2e6bff';
  ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.strokeStyle = '#37e6ff';
  ctx.lineWidth = 5;
  const c = 26;
  const corners = [[ARENA.x, ARENA.y, 1, 1], [ARENA.x + ARENA.w, ARENA.y, -1, 1], [ARENA.x, ARENA.y + ARENA.h, 1, -1], [ARENA.x + ARENA.w, ARENA.y + ARENA.h, -1, -1]];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + sx * c, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * c);
    ctx.stroke();
  }
  // vignette
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,10,0.5)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

export function render(ctx, w, fx, time) {
  ctx.save();
  if (fx.shake > 0.2) {
    ctx.translate((Math.sin(time * 91) * fx.shake) / 2, (Math.cos(time * 83) * fx.shake) / 2);
  }
  drawBackground(ctx, time);
  if (w.state === 'title') {
    drawTitle(ctx, w, time);
    ctx.restore();
    return;
  }
  for (const c of w.cores) drawCore(ctx, c);
  for (const e of w.enemies) drawEnemy(ctx, e, time);
  if (w.boss) drawBoss(ctx, w.boss, time);
  for (const b of w.bolts) drawBolt(ctx, b);
  if (w.state !== 'over') drawPlayer(ctx, w.player, time);
  drawEffects(ctx, fx);
  drawHud(ctx, w, time);
  if (w.state === 'upgrade') drawUpgrade(ctx, w, time);
  if (w.state === 'over') drawGameOver(ctx, w, time);
  ctx.restore();
  if (fx.flash > 0) {
    ctx.fillStyle = `rgba(255,70,85,${fx.flash * 0.4})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}
