// HUD and screens: designed panels, layered display lettering, PlayStore-grade title.
import { ARENA, PALETTE, PLAYER, STREAK, VIEW_W } from './config.js';
import { drawBoss, drawHunter, drawPlayer, drawSplitter, drawTurret, drawWeaver } from './sprites.js';

const DISPLAY = '"Arial Black", "Segoe UI", Arial, sans-serif';
const BODY = '"Segoe UI", Arial, sans-serif';
const NUM = '"Consolas", "DejaVu Sans Mono", monospace';

export function displayText(ctx, text, x, y, size, c1, c2, align = 'center') {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px ${DISPLAY}`;
  ctx.lineJoin = 'round';
  ctx.fillStyle = 'rgba(2,6,24,0.85)';
  ctx.fillText(text, x + 3, y + 4);
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = '#0a1230';
  ctx.strokeText(text, x, y);
  const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2);
  g.addColorStop(0, c1);
  g.addColorStop(1, c2);
  ctx.fillStyle = g;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function panel(ctx, x, y, w, h, edge = PALETTE.panelEdge) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 8);
  ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, color = PALETTE.dim, size = 13, align = 'left') {
  ctx.save();
  ctx.font = `700 ${size}px ${BODY}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawShipIcon(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(12, 0); ctx.lineTo(-7, 7); ctx.lineTo(-4, 0); ctx.lineTo(-7, -7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, w, time) {
  const p = w.player;
  // score panel (left): big tabular digits that never shift layout
  panel(ctx, 24, 16, 300, 76);
  label(ctx, 'SCORE', 42, 34);
  ctx.save();
  ctx.font = `700 40px ${NUM}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(55,230,255,0.7)';
  ctx.shadowBlur = 10;
  ctx.fillText(String(Math.floor(w.score)).padStart(6, '0'), 40, 64);
  ctx.restore();
  // streak badge
  const hot = p.mult >= 5;
  panel(ctx, 236, 26, 76, 56, hot ? PALETTE.gold : PALETTE.panelEdge);
  displayText(ctx, `x${p.mult}`, 274, 50, 30, hot ? '#fff3c4' : '#d8fbff', hot ? '#ff8a3d' : '#12b5e5');
  label(ctx, 'STREAK', 274, 74, PALETTE.dim, 10, 'center');
  // streak window bar under the score panel
  const frac = Math.max(0, Math.min(1, p.streakT / (STREAK.window + w.upgrades.window * 0.8)));
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(24, 96, 300, 6);
  ctx.fillStyle = hot ? PALETTE.gold : PALETTE.cyan;
  ctx.fillRect(24, 96, 300 * frac, 6);
  ctx.restore();
  // dash readiness bar: gold and full when the dash (or a chain refund) is ready
  const dashCdMax = Math.max(0.2, PLAYER.dashCooldown - w.upgrades.dash * 0.12);
  const dashFrac = Math.max(0, Math.min(1, 1 - p.dashCd / dashCdMax));
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(24, 104, 300, 4);
  ctx.fillStyle = p.dashCd <= 0 ? PALETTE.gold : PALETTE.cyan;
  ctx.fillRect(24, 104, 300 * dashFrac, 4);
  ctx.restore();
  label(ctx, p.dashCd <= 0 ? 'DASH READY' : 'DASH', 330, 108, p.dashCd <= 0 ? PALETTE.gold : PALETTE.dim, 9, 'right');

  // wave + core progress (center)
  panel(ctx, 470, 16, 340, 76);
  displayText(ctx, `WAVE ${w.wave}`, 640, 42, 34, '#ffffff', '#8fb4d8');
  const need = w.coresNeeded || 1;
  const got = Math.min(w.coresGot, need);
  for (let i = 0; i < Math.min(need, 24); i++) {
    const x = 640 - (Math.min(need, 24) * 13) / 2 + i * 13 + 6;
    ctx.save();
    ctx.translate(x, 68);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < got ? PALETTE.cyan : 'rgba(255,255,255,0.18)';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  label(ctx, `CORES ${w.coresGot}/${w.coresNeeded}`, 640, 84, PALETTE.dim, 11, 'center');

  // lives panel (right): ship icons, dimmed when spent
  panel(ctx, 956, 16, 300, 76);
  label(ctx, 'LIVES', 1238, 34, PALETTE.dim, 13, 'right');
  const total = Math.max(3, p.lives);
  for (let i = 0; i < total; i++) {
    drawShipIcon(ctx, 1010 + i * 44, 62, 1.5, i < p.lives ? PALETTE.gold : 'rgba(255,255,255,0.15)');
  }
  label(ctx, `BEST STREAK ${w.bestStreak}`, 1238, 82, PALETTE.dim, 11, 'right');

  // boss bar
  if (w.boss) {
    panel(ctx, 390, 108, 500, 34, PALETTE.magenta);
    label(ctx, 'VAULT WARDEN', 640, 118, '#ffb3d1', 11, 'center');
    const f = Math.max(0, w.boss.hp / w.boss.maxHp);
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(404, 126, 472, 9);
    const g = ctx.createLinearGradient(404, 0, 876, 0);
    g.addColorStop(0, '#ff3d8a');
    g.addColorStop(1, '#9b5cff');
    ctx.fillStyle = g;
    ctx.fillRect(404, 126, 472 * f, 9);
    ctx.restore();
  }

  // center banner (transient)
  if (w.bannerT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, w.bannerT);
    displayText(ctx, w.banner, VIEW_W / 2, ARENA.y + 130, 44, '#ffffff', '#37e6ff');
    ctx.restore();
  }
  void time;
}

function drawUpgradeIcon(ctx, id, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  if (id === 'boots') {
    ctx.beginPath(); ctx.moveTo(-16, -10); ctx.lineTo(2, 0); ctx.lineTo(-16, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(18, 0); ctx.lineTo(0, 10); ctx.stroke();
  } else if (id === 'magnet') {
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'window') {
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -10); ctx.moveTo(0, 0); ctx.lineTo(8, 3); ctx.stroke();
  } else if (id === 'dash') {
    ctx.beginPath(); ctx.moveTo(4, -17); ctx.lineTo(-8, 2); ctx.lineTo(0, 2); ctx.lineTo(-4, 17); ctx.lineTo(9, -3); ctx.lineTo(1, -3); ctx.closePath(); ctx.fill();
  } else if (id === 'hull') {
    drawShipIcon(ctx, 0, 0, 1.8, color);
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(11, 0); ctx.lineTo(0, 16); ctx.lineTo(-11, 0);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawUpgrade(ctx, w, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,6,20,0.72)';
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  displayText(ctx, 'CHOOSE AN UPGRADE', VIEW_W / 2, ARENA.y + 92, 42, '#ffffff', '#3dff8e');
  label(ctx, 'press 1, 2 or 3', VIEW_W / 2, ARENA.y + 130, PALETTE.dim, 15, 'center');
  w.offers.forEach((up, i) => {
    const x = 300 + i * 240, y = ARENA.y + 180, cw = 210, ch = 250;
    const lift = Math.sin(time * 2.4 + i * 1.3) * 4;
    panel(ctx, x, y + lift, cw, ch, up.color);
    drawUpgradeIcon(ctx, up.id, x + cw / 2, y + 74 + lift, up.color);
    displayText(ctx, up.name, x + cw / 2, y + 140 + lift, 21, '#ffffff', up.color);
    label(ctx, up.desc, x + cw / 2, y + 172 + lift, PALETTE.ink, 14, 'center');
    panel(ctx, x + cw / 2 - 22, y + ch - 52 + lift, 44, 34, up.color);
    displayText(ctx, String(i + 1), x + cw / 2, y + ch - 35 + lift, 20, '#ffffff', up.color);
  });
  ctx.restore();
}

export function drawGameOver(ctx, w, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,3,14,0.66)';
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  panel(ctx, 340, 170, 600, 380, PALETTE.red);
  displayText(ctx, 'RUN TERMINATED', VIEW_W / 2, 232, 46, '#ffd6dd', '#ff4655');
  label(ctx, w.deathReason || 'THE VAULT CLAIMS ANOTHER', VIEW_W / 2, 272, '#ffb3c0', 16, 'center');
  label(ctx, 'FINAL SCORE', VIEW_W / 2, 322, PALETTE.dim, 14, 'center');
  ctx.save();
  ctx.font = `700 64px ${NUM}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,201,60,0.8)';
  ctx.shadowBlur = 16;
  ctx.fillText(String(Math.floor(w.score)).padStart(6, '0'), VIEW_W / 2, 368);
  ctx.restore();
  const stats = [
    ['WAVE REACHED', String(w.wave)],
    ['BEST STREAK', String(w.bestStreak)],
    ['CORES BANKED', String(w.stats.cores)],
    ['SPLITTERS SPLIT', String(w.stats.splits)],
  ];
  stats.forEach(([k, v], i) => {
    const x = 420 + (i % 2) * 280, y = 438 + Math.floor(i / 2) * 44;
    label(ctx, k, x, y, PALETTE.dim, 12, 'left');
    ctx.save();
    ctx.font = `700 22px ${NUM}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(v, x + 190, y);
    ctx.restore();
  });
  const pulse = 1 + Math.sin(time * 4) * 0.04;
  ctx.save();
  ctx.translate(VIEW_W / 2, 516);
  ctx.scale(pulse, pulse);
  displayText(ctx, 'PRESS R TO RUN AGAIN', 0, 0, 24, '#d8ffd8', '#3dff8e');
  ctx.restore();
  ctx.restore();
}

export function drawTitle(ctx, w, time) {
  ctx.save();
  // boss looming behind the logo, enemy lineup below: a store-cover composition
  const fakeBoss = { x: VIEW_W / 2, y: 250, r: 54, hp: 100, maxHp: 100, phase: 1, t: time, burstT: 9, telegraph: 0, angle: time * 0.8, hitFlash: 0 };
  ctx.globalAlpha = 0.9;
  drawBoss(ctx, fakeBoss, time);
  ctx.globalAlpha = 1;
  displayText(ctx, 'PRISM VAULT', VIEW_W / 2, 150, 84, '#fff3c4', '#ff8a3d');
  displayText(ctx, 'RUNNER', VIEW_W / 2, 228, 84, '#d8fbff', '#12b5e5');
  label(ctx, 'CHAIN CORES. DASH THROUGH SPLITTERS. DRAIN THE WARDEN.', VIEW_W / 2, 292, PALETTE.ink, 16, 'center');
  // enemy lineup with names
  const lineup = [
    { draw: drawHunter, e: { x: 330, y: 420, angle: 0, state: 'stalk', aim: 0, t: time }, name: 'HUNTER' },
    { draw: drawWeaver, e: { x: 500, y: 420, angle: 0, phase: time * 4, t: time }, name: 'WEAVER' },
    { draw: drawTurret, e: { x: 670, y: 420, angle: 0.6, state: 'stalk', t: time }, name: 'TURRET' },
    { draw: drawSplitter, e: { x: 840, y: 420, angle: time, t: time }, name: 'SPLITTER' },
  ];
  for (const item of lineup) {
    item.draw(ctx, item.e, time);
    label(ctx, item.name, item.e.x, 468, PALETTE.dim, 12, 'center');
  }
  const ship = { x: VIEW_W / 2, y: 540, angle: -Math.PI / 2, invuln: 0, dashT: 0, trail: [] };
  drawPlayer(ctx, ship, time);
  const pulse = 1 + Math.sin(time * 4) * 0.05;
  ctx.save();
  ctx.translate(VIEW_W / 2, 610);
  ctx.scale(pulse, pulse);
  panel(ctx, -170, -30, 340, 60, PALETTE.green);
  displayText(ctx, 'PRESS ENTER TO PLAY', 0, 2, 24, '#d8ffd8', '#3dff8e');
  ctx.restore();
  label(ctx, 'WASD / ARROWS / MOUSE move    SPACE / CLICK dash    P pause', VIEW_W / 2, 678, PALETTE.dim, 14, 'center');
  void w;
  ctx.restore();
}
