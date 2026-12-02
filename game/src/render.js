// Drawing only: bold sprites, a HUD that reads at thumbnail size, and a
// telegraph you can see before the dash lands.
import { BOSS, COLORS, HUNTER, PLAYER, SPLITTER, STREAK, TURRET, VIEW, WEAVER } from './config.js';
import { upgradeCardRect } from './world.js';

export function drawWorld(ctx, world) {
  drawFloor(ctx, world);
  drawVaultGate(ctx, world);
  for (const core of world.cores) drawCore(ctx, core);
  for (const turret of world.turrets) drawTurret(ctx, turret);
  for (const hunter of world.hunters) drawHunter(ctx, hunter, world);
  for (const weaver of world.weavers) drawWeaver(ctx, weaver);
  for (const splitter of world.splitters) drawSplitter(ctx, splitter);
  drawNearestThreat(ctx, world);
  if (world.boss) drawBoss(ctx, world.boss);
  for (const orb of world.orbs) drawOrb(ctx, orb);
  drawPlayer(ctx, world);
  drawPopups(ctx, world);
  drawHud(ctx, world);
  if (world.boss) drawBossBar(ctx, world.boss);
  if (world.bannerTimer > 0 && world.state === 'playing') drawBanner(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);
  if (world.state === 'upgrade') drawUpgradeChoice(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'over') drawGameOver(ctx, world);
}

function drawSplitter(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  if (s.shard) {
    ctx.rotate(Math.atan2(s.vy, s.vx));
    ctx.fillStyle = COLORS.shard;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    const r = SPLITTER.shardRadius;
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(-r * 0.8, r * 0.7); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r * 0.8, -r * 0.7);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  } else {
    ctx.rotate(Math.sin(s.pulse) * 0.15);
    ctx.fillStyle = COLORS.splitterDark;
    ctx.strokeStyle = COLORS.splitter;
    ctx.lineWidth = 7;
    const r = SPLITTER.radius;
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.55); ctx.lineTo(0, -r * 0.1); ctx.lineTo(-r * 0.2, r * 0.35); ctx.lineTo(r * 0.3, r * 0.6);
    ctx.stroke();
    ctx.fillStyle = COLORS.splitter;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The nearest threat gets a pulsing white ring and a warning mark, so the
// eye lands on the one sprite that can kill next, even shrunk.
function drawNearestThreat(ctx, world) {
  if (world.state !== 'playing') return;
  const p = world.player;
  let best = null;
  let bestD = Infinity;
  const consider = (x, y, r) => { const d = Math.hypot(x - p.x, y - p.y); if (d < bestD) { bestD = d; best = { x, y, r }; } };
  for (const h of world.hunters) consider(h.x, h.y, HUNTER.radius);
  for (const wv of world.weavers) consider(wv.x, wv.y, WEAVER.radius);
  for (const s of world.splitters) consider(s.x, s.y, s.shard ? SPLITTER.shardRadius : SPLITTER.radius);
  for (const o of world.orbs) consider(o.x, o.y, o.radius);
  if (world.boss) consider(world.boss.x, world.boss.y, BOSS.radius);
  if (!best) return;
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(best.x, best.y, best.r + 12 + Math.sin(world.time * 6) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.telegraph;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', best.x, best.y - best.r - 20);
  ctx.restore();
}

function drawWeaver(ctx, weaver) {
  if (weaver.state === 'telegraph') drawTelegraph(ctx, weaver, WEAVER.telegraphSeconds, WEAVER.radius);
  ctx.save();
  ctx.translate(weaver.x, weaver.y);
  ctx.rotate(weaver.pulse * 1.6);
  ctx.fillStyle = COLORS.weaverDark;
  ctx.strokeStyle = COLORS.weaver;
  ctx.lineWidth = 5;
  const r = WEAVER.radius;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.9, r * 0.75);
  ctx.lineTo(-r * 0.9, r * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.weaver;
  ctx.beginPath();
  ctx.arc(0, 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 2, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (weaver.state === 'telegraph') {
    ctx.save();
    ctx.fillStyle = COLORS.weaver;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', weaver.x, weaver.y - WEAVER.radius - 12);
    ctx.restore();
  }
}

function drawTurret(ctx, turret) {
  ctx.save();
  ctx.translate(turret.x, turret.y);
  ctx.fillStyle = COLORS.turretDark;
  ctx.strokeStyle = COLORS.turret;
  ctx.lineWidth = 5;
  const r = TURRET.radius;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.strokeRect(-r, -r, r * 2, r * 2);
  ctx.rotate(Math.atan2(turret.aimY, turret.aimX));
  ctx.fillStyle = turret.state === 'aim' ? COLORS.telegraph : COLORS.turret;
  ctx.fillRect(0, -6, r + 16, 12);
  ctx.restore();
  ctx.save();
  ctx.translate(turret.x, turret.y);
  ctx.fillStyle = COLORS.turret;
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, orb) {
  ctx.save();
  ctx.fillStyle = COLORS.orb;
  ctx.strokeStyle = COLORS.turret;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, orb.radius + Math.sin(orb.pulse) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBoss(ctx, boss) {
  if (boss.state === 'telegraph') drawTelegraph(ctx, boss, BOSS.telegraphSeconds, BOSS.radius);
  ctx.save();
  ctx.translate(boss.x, boss.y);
  const shake = boss.state === 'telegraph' ? Math.sin(boss.pulse * 16) * 3 : 0;
  ctx.translate(shake, 0);
  ctx.fillStyle = COLORS.bossDark;
  ctx.strokeStyle = COLORS.boss;
  ctx.lineWidth = 8;
  const r = BOSS.radius;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + boss.pulse * 0.25;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.boss;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.boss;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WARDEN', 0, -r - 12);
  ctx.restore();
}

function drawBossBar(ctx, boss) {
  ctx.save();
  const w = 560;
  const x = (VIEW.width - w) / 2;
  ctx.fillStyle = '#2a0a12';
  ctx.fillRect(x, 92, w, 20);
  ctx.fillStyle = COLORS.boss;
  ctx.fillRect(x, 92, w * Math.max(0, boss.hp / boss.maxHp), 20);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, 92, w, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VAULT WARDEN — BANK CORES TO DRAIN IT', VIEW.width / 2, 108);
  ctx.restore();
}

function drawUpgradeChoice(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,12,32,0.82)';
  ctx.fillRect(0, 86, VIEW.width, VIEW.height - 86);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.good;
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText('WAVE ' + world.wave + ' — PICK ONE UPGRADE', VIEW.width / 2, 210);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press 1, 2 or 3 — or click a card', VIEW.width / 2, 250);
  world.upgradeChoices.forEach((upgrade, i) => {
    const card = upgradeCardRect(i, world.upgradeChoices.length);
    ctx.fillStyle = '#111a3d';
    ctx.fillRect(card.x, card.y, card.w, card.h);
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 4;
    ctx.strokeRect(card.x, card.y, card.w, card.h);
    ctx.fillStyle = COLORS.player;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(upgrade.icon, card.x + card.w / 2, card.y + 74);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 27px system-ui, sans-serif';
    ctx.fillText(upgrade.name, card.x + card.w / 2, card.y + 124);
    ctx.fillStyle = COLORS.dimText;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText(upgrade.detail, card.x + card.w / 2, card.y + 158);
    ctx.fillStyle = COLORS.good;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('[' + (i + 1) + ']', card.x + card.w / 2, card.y + 192);
  });
  ctx.restore();
}

function drawFloor(ctx, world) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = COLORS.floor;
  ctx.fillRect(14, 86, VIEW.width - 28, VIEW.height - 100);
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = 14; x <= VIEW.width - 14; x += 56) {
    ctx.beginPath();
    ctx.moveTo(x, 86);
    ctx.lineTo(x, VIEW.height - 14);
    ctx.stroke();
  }
  for (let y = 86; y <= VIEW.height - 14; y += 56) {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(VIEW.width - 14, y);
    ctx.stroke();
  }
  ctx.strokeStyle = COLORS.gate;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 86, VIEW.width - 28, VIEW.height - 100);
}

function drawVaultGate(ctx, world) {
  const cx = VIEW.width / 2;
  const cy = 392;
  const open = world.state === 'playing' ? world.coresThisWave / Math.max(1, world.coresNeeded) : 0.25;
  ctx.save();
  ctx.strokeStyle = COLORS.gate;
  ctx.lineWidth = 16;
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 148, Math.PI * (0.5 + open * 0.35), Math.PI * (1.5 - open * 0.35));
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 148, Math.PI * (1.5 + open * 0.35), Math.PI * (2.5 - open * 0.35));
  ctx.stroke();
  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = COLORS.gateGlow;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 126, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.gateGlow;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VAULT GATE', cx, cy - 162);
  ctx.restore();
}

function drawCore(ctx, core) {
  const bob = Math.sin(core.pulse) * 3;
  ctx.save();
  ctx.translate(core.x, core.y + bob);
  ctx.rotate(core.spin);
  ctx.fillStyle = core.golden ? COLORS.golden : COLORS.core;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  const r = core.radius;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.72, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.72, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (core.golden) {
    ctx.save();
    ctx.fillStyle = COLORS.golden;
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('300', core.x, core.y - core.radius - 10 + bob);
    ctx.restore();
  }
}

function drawHunter(ctx, hunter, world) {
  if (hunter.state === 'telegraph') drawTelegraph(ctx, hunter);
  if (hunter.state === 'dash') drawDashTrail(ctx, hunter);
  ctx.save();
  ctx.translate(hunter.x, hunter.y);
  const shake = hunter.state === 'telegraph' ? Math.sin(hunter.pulse * 14) * 2.5 : 0;
  ctx.translate(shake, 0);
  ctx.fillStyle = COLORS.hunterDark;
  ctx.strokeStyle = COLORS.hunter;
  ctx.lineWidth = 5;
  const r = HUNTER.radius;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2 + hunter.pulse * 0.4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.hunter;
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (hunter.state === 'telegraph') {
    ctx.save();
    ctx.fillStyle = COLORS.telegraph;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', hunter.x, hunter.y - HUNTER.radius - 14);
    ctx.restore();
  }
}

function drawTelegraph(ctx, hunter, telegraphSeconds = HUNTER.telegraphSeconds, radius = HUNTER.radius) {
  const length = 560;
  const endX = hunter.x + hunter.aimX * length;
  const endY = hunter.y + hunter.aimY * length;
  const charge = 1 - hunter.timer / telegraphSeconds;
  ctx.save();
  ctx.strokeStyle = COLORS.telegraph;
  ctx.globalAlpha = 0.35 + charge * 0.5;
  ctx.lineWidth = 30;
  ctx.beginPath();
  ctx.moveTo(hunter.x, hunter.y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 10]);
  ctx.beginPath();
  ctx.moveTo(hunter.x, hunter.y);
  ctx.lineTo(endX, endY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = COLORS.telegraph;
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - hunter.aimX * 34 - hunter.aimY * 15, endY - hunter.aimY * 34 + hunter.aimX * 15);
  ctx.lineTo(endX - hunter.aimX * 34 + hunter.aimY * 15, endY - hunter.aimY * 34 - hunter.aimX * 15);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a0a12';
  ctx.fillRect(hunter.x - 42, hunter.y + radius + 8, 84, 10);
  ctx.fillStyle = COLORS.telegraph;
  ctx.fillRect(hunter.x - 42, hunter.y + radius + 8, 84 * charge, 10);
  ctx.restore();
}

function drawDashTrail(ctx, hunter) {
  ctx.save();
  ctx.strokeStyle = COLORS.hunter;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(hunter.x - hunter.dashX * 120, hunter.y - hunter.dashY * 120);
  ctx.lineTo(hunter.x, hunter.y);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const player = world.player;
  if (world.state === 'over') return;
  const blink = player.invulnerableTimer > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  const angle = Math.atan2(player.facingY, player.facingX);
  ctx.rotate(angle + Math.PI / 2);
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.fillStyle = COLORS.player;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER.radius - 10);
  ctx.lineTo(PLAYER.radius * 0.82, PLAYER.radius * 0.85);
  ctx.lineTo(0, PLAYER.radius * 0.45);
  ctx.lineTo(-PLAYER.radius * 0.82, PLAYER.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(0, -2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (player.dashCooldown <= 0 && world.state === 'playing') {
    ctx.save();
    ctx.strokeStyle = COLORS.good;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.min(1, popup.timer * 2);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.fillStyle = '#070c20';
  ctx.fillRect(0, 0, VIEW.width, 82);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 24, 30);
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), 24, 70);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('WAVE', 330, 30);
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.fillText(String(world.wave), 330, 70);
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('CORES ' + world.coresThisWave + '/' + world.coresNeeded, 430, 66);
  const owned = [];
  if (world.upgrades.boots) owned.push('BOOTS x' + world.upgrades.boots);
  if (world.upgrades.dash) owned.push('DASH x' + world.upgrades.dash);
  if (world.upgrades.magnet) owned.push('MAGNET x' + world.upgrades.magnet);
  if (world.upgrades.window) owned.push('WINDOW x' + world.upgrades.window);
  if (owned.length) {
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.good;
    ctx.fillText(owned.join('  '), 430, 80);
  }
  drawMultiplier(ctx, world);
  drawLives(ctx, world);
  ctx.restore();
}

function drawMultiplier(ctx, world) {
  const hot = world.multiplier >= STREAK.maxMultiplier;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = hot ? COLORS.golden : COLORS.core;
  ctx.font = 'bold 50px system-ui, sans-serif';
  ctx.fillText('x' + world.multiplier, 830, 50);
  const fraction = Math.max(0, world.streakTimer / STREAK.windowSeconds);
  ctx.fillStyle = '#1d2a5e';
  ctx.fillRect(700, 56, 260, 8);
  ctx.fillStyle = hot ? COLORS.golden : COLORS.core;
  ctx.fillRect(700, 56, 260 * fraction, 8);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('STREAK ' + world.streak, 830, 80);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('STREAK WINDOW', 830, 14);
  ctx.restore();
}

function drawLives(ctx, world) {
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('LIVES', VIEW.width - 24, 30);
  ctx.font = 'bold 40px system-ui, sans-serif';
  let hearts = '';
  for (let i = 0; i < world.lives; i += 1) hearts += '♥';
  ctx.fillStyle = COLORS.hunter;
  ctx.fillText(hearts || '—', VIEW.width - 24, 70);
  ctx.restore();
}

function drawBanner(ctx, world) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.fillStyle = 'rgba(7,12,32,0.72)';
  ctx.fillRect(340, 300, 600, 110);
  ctx.strokeStyle = COLORS.gateGlow;
  ctx.lineWidth = 4;
  ctx.strokeRect(340, 300, 600, 110);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 62px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(world.bannerText, VIEW.width / 2, 375);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,12,32,0.72)';
  ctx.fillRect(340, 300, 600, 110);
  ctx.strokeStyle = COLORS.gateGlow;
  ctx.lineWidth = 4;
  ctx.strokeRect(340, 300, 600, 110);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED — P TO RESUME', VIEW.width / 2, 372);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,12,32,0.78)';
  ctx.fillRect(190, 150, 900, 420);
  ctx.strokeStyle = COLORS.gateGlow;
  ctx.lineWidth = 5;
  ctx.strokeRect(190, 150, 900, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('PRISM VAULT', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.core;
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText('RUNNER', VIEW.width / 2, 330);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Grab cores fast: chain them inside the window to reach x8.', VIEW.width / 2, 390);
  ctx.fillText('Pick an upgrade each wave. Every 5th wave: drain the Vault Warden!', VIEW.width / 2, 428);
  ctx.fillStyle = COLORS.dimText;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS / MOUSE move    SPACE / CLICK dash    P pause', VIEW.width / 2, 480);
  ctx.fillStyle = COLORS.good;
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO PLAY', VIEW.width / 2, 535);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(7,12,32,0.84)';
  ctx.fillRect(240, 140, 800, 440);
  ctx.strokeStyle = COLORS.hunter;
  ctx.lineWidth = 5;
  ctx.strokeRect(240, 140, 800, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hunter;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW.width / 2, 250);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(world.deathReason || 'THE VAULT CLAIMS YOU', VIEW.width / 2, 300);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('FINAL SCORE', VIEW.width / 2, 360);
  ctx.fillStyle = COLORS.player;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 445);
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('WAVE ' + world.wave + '    BEST STREAK ' + world.bestStreak, VIEW.width / 2, 500);
  ctx.fillStyle = COLORS.good;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('PRESS R TO RUN AGAIN', VIEW.width / 2, 550);
  ctx.restore();
}
