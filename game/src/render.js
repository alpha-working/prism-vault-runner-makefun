// Prism Vault Runner — rendering: layered themed arena, characterful enemy
// sprites, three ship skins, skin/theme menus and a floating HUD with no
// header background bar (score, lives and wave float over the arena).

import { SKINS, THEMES, VIEW } from './config.js';
import { skinOf, themeOf } from './world.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

export function menuButtons(world) {
  if (world.mode === 'title') {
    return [
      { id: 'play', label: 'PLAY', x: 380, y: 330, w: 200, h: 46 },
      { id: 'skin', label: 'SHIP SKIN', x: 380, y: 388, w: 200, h: 42 },
      { id: 'theme', label: 'THEME', x: 380, y: 440, w: 200, h: 42 },
    ];
  }
  if (world.mode === 'skin' || world.mode === 'theme') {
    return [{ id: 'back', label: 'BACK', x: 400, y: 452, w: 160, h: 40 }];
  }
  if (world.mode === 'over') {
    return [{ id: 'play', label: 'PLAY AGAIN', x: 380, y: 360, w: 200, h: 46 }];
  }
  return [];
}

export function cardRects() {
  return [0, 1, 2].map((i) => ({ x: 92 + i * 268, y: 168, w: 236, h: 252 }));
}

export function render(ctx, world) {
  const theme = themeOf(world);
  ctx.save();
  if (world.shake > 0) ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  drawArena(ctx, world, theme);
  if (world.mode === 'title') drawTitle(ctx, world, theme);
  else if (world.mode === 'skin') drawSkinMenu(ctx, world, theme);
  else if (world.mode === 'theme') drawThemeMenu(ctx, world, theme);
  else if (world.mode === 'upgrade') drawUpgrade(ctx, world, theme);
  else if (world.mode === 'over') drawGameOver(ctx, world, theme);
  else drawPlay(ctx, world, theme);
  ctx.restore();
}

function drawArena(ctx, world, theme) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, theme.bgTop);
  gradient.addColorStop(1, theme.bgBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  const scroll = (world.time * 26) % 48;
  if (theme.pattern === 'grid') {
    for (let x = 0; x <= VIEW.width; x += 48) line(ctx, x, 0, x, VIEW.height);
    for (let y = -48 + scroll; y <= VIEW.height; y += 48) line(ctx, 0, y, VIEW.width, y);
  } else if (theme.pattern === 'cracks') {
    for (let i = 0; i < 7; i++) {
      const x = ((i * 173 + world.time * 9) % (VIEW.width + 120)) - 60;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 26, 150);
      ctx.lineTo(x - 12, 300);
      ctx.lineTo(x + 20, VIEW.height);
      ctx.stroke();
    }
  } else {
    for (let x = 24; x < VIEW.width; x += 96) {
      for (let y = 24 + ((world.time * 18) % 96); y < VIEW.height; y += 96) {
        ctx.strokeRect(x, y, 42, 42);
        ctx.beginPath();
        ctx.arc(x + 21, y + 21, 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  ctx.fillStyle = theme.star;
  for (const star of world.stars) {
    ctx.globalAlpha = 0.35 + star.size * 0.25;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Vault frame: glowing corner brackets around the arena.
  ctx.strokeStyle = theme.glow;
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.55;
  corner(ctx, 10, 10, 1, 1);
  corner(ctx, VIEW.width - 10, 10, -1, 1);
  corner(ctx, 10, VIEW.height - 10, 1, -1);
  corner(ctx, VIEW.width - 10, VIEW.height - 10, -1, -1);
  ctx.globalAlpha = 1;
}

function corner(ctx, x, y, sx, sy) {
  ctx.beginPath();
  ctx.moveTo(x + 34 * sx, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + 34 * sy);
  ctx.stroke();
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Floating HUD: no header background bar — bold text and icons with a dark
// shadow so they stay readable over any theme.
function drawHud(ctx, world, theme) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 6;
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW.width / 2, 42);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = theme.glow;
  ctx.fillText('SCORE', VIEW.width / 2, 60);

  ctx.textAlign = 'left';
  ctx.fillStyle = theme.text;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText(`WAVE ${world.wave}`, 22, 40);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = theme.glow;
  ctx.fillText(world.boss ? 'VAULT WARDEN' : `${world.enemies.length + Math.max(0, world.spawnQueue)} HOSTILES`, 22, 60);

  ctx.textAlign = 'right';
  ctx.fillStyle = theme.text;
  ctx.font = `800 20px ${FONT}`;
  let hearts = '';
  for (let i = 0; i < Math.max(0, world.lives); i++) hearts += '♥ ';
  ctx.fillText(hearts.trim() || '—', VIEW.width - 22, 40);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = theme.glow;
  ctx.fillText(world.player.shield > 0 ? `SHIELD ×${world.player.shield}` : 'LIVES', VIEW.width - 22, 60);

  if (world.chain > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.font = `900 24px ${FONT}`;
    ctx.fillText(`CHAIN ×${world.chain}`, VIEW.width / 2, 92);
  }
  ctx.restore();

  if (world.messageTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.messageTimer);
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.font = `900 40px ${FONT}`;
    ctx.fillText(world.message, VIEW.width / 2, 150);
    ctx.restore();
  }
}

function drawPlay(ctx, world, theme) {
  for (const particle of world.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.fillStyle = theme.glow;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;

  for (const enemy of world.enemies) drawEnemy(ctx, enemy, theme);
  if (world.boss) drawBoss(ctx, world.boss, theme);

  ctx.fillStyle = '#fff6b8';
  for (const bullet of world.bullets) ctx.fillRect(bullet.x - 2, bullet.y - 7, 4, 12);
  ctx.fillStyle = '#ff5d7a';
  for (const bullet of world.enemyBullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(ctx, world);
  drawHud(ctx, world, theme);
}

function drawPlayer(ctx, world) {
  const skin = skinOf(world);
  const p = world.player;
  for (const ghost of p.trail) {
    ctx.globalAlpha = ghost.life * 1.6;
    drawShip(ctx, ghost.x, ghost.y, 1, skin, false);
  }
  ctx.globalAlpha = 1;
  if (p.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  drawShip(ctx, p.x, p.y, 1, skin, true);
  ctx.globalAlpha = 1;
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(120,230,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Three distinct ship silhouettes: compact dart, long lance, wide manta.
export function drawShip(ctx, x, y, scale, skin, flame) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  if (flame) {
    const flicker = 8 + Math.random() * 6;
    ctx.fillStyle = skin.trail;
    ctx.beginPath();
    ctx.moveTo(-4, 12);
    ctx.lineTo(0, 12 + flicker);
    ctx.lineTo(4, 12);
    ctx.fill();
  }
  ctx.fillStyle = skin.hull;
  ctx.strokeStyle = skin.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (skin.shape === 'dart') {
    ctx.moveTo(0, -18);
    ctx.lineTo(7, 2);
    ctx.lineTo(16, 13);
    ctx.lineTo(6, 9);
    ctx.lineTo(0, 13);
    ctx.lineTo(-6, 9);
    ctx.lineTo(-16, 13);
    ctx.lineTo(-7, 2);
  } else if (skin.shape === 'lance') {
    ctx.moveTo(0, -26);
    ctx.lineTo(4, -4);
    ctx.lineTo(13, 8);
    ctx.lineTo(5, 7);
    ctx.lineTo(3, 14);
    ctx.lineTo(-3, 14);
    ctx.lineTo(-5, 7);
    ctx.lineTo(-13, 8);
    ctx.lineTo(-4, -4);
  } else {
    ctx.moveTo(0, -12);
    ctx.lineTo(10, -4);
    ctx.lineTo(24, 8);
    ctx.lineTo(12, 10);
    ctx.lineTo(5, 14);
    ctx.lineTo(-5, 14);
    ctx.lineTo(-12, 10);
    ctx.lineTo(-24, 8);
    ctx.lineTo(-10, -4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skin.accent;
  ctx.beginPath();
  ctx.arc(0, -4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Enemy archetypes with readable character: horned dart, ringed weaver,
// armoured tank with a glowing core, twin-core splitter.
function drawEnemy(ctx, enemy, theme) {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  const flash = enemy.flash > 0;
  if (enemy.type === 'dart') {
    ctx.fillStyle = flash ? '#ffffff' : '#ff5d7a';
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(6, 2);
    ctx.lineTo(15, -8);
    ctx.lineTo(7, -4);
    ctx.lineTo(4, -13);
    ctx.lineTo(-4, -13);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-15, -8);
    ctx.lineTo(-6, 2);
    ctx.closePath();
    ctx.fill();
    eye(ctx, 0, 2, '#2b0010');
  } else if (enemy.type === 'weaver') {
    ctx.fillStyle = flash ? '#ffffff' : '#ff9f43';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe3b3';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 17, enemy.phase, enemy.phase + 4.2);
    ctx.stroke();
    eye(ctx, -4, 1, '#331a00');
    eye(ctx, 4, 1, '#331a00');
  } else if (enemy.type === 'tank') {
    ctx.fillStyle = flash ? '#ffffff' : '#9d6bff';
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = Math.cos(a) * 22;
      const py = Math.sin(a) * 22;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, 0, 0, '#3a2400');
    hpBar(ctx, enemy, 34);
  } else {
    ctx.fillStyle = flash ? '#ffffff' : '#4dd0a6';
    ctx.beginPath();
    ctx.arc(-7, 0, 9, 0, Math.PI * 2);
    ctx.arc(7, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    eye(ctx, -7, 0, '#003325');
    eye(ctx, 7, 0, '#003325');
    hpBar(ctx, enemy, 28);
  }
  ctx.restore();
}

function eye(ctx, x, y, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function hpBar(ctx, enemy, width) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(-width / 2, -enemy.radius - 10, width, 4);
  ctx.fillStyle = '#7dff6a';
  ctx.fillRect(-width / 2, -enemy.radius - 10, width * Math.max(0, enemy.hp / enemy.maxHp), 4);
}

// The Vault Warden: armoured core with two side turrets and a crown turret;
// each part can be destroyed separately.
function drawBoss(ctx, boss, theme) {
  ctx.save();
  ctx.translate(boss.x, boss.y);
  ctx.fillStyle = '#6a4dff';
  ctx.beginPath();
  ctx.moveTo(-70, 26);
  ctx.lineTo(-52, -22);
  ctx.lineTo(52, -22);
  ctx.lineTo(70, 26);
  ctx.lineTo(34, 40);
  ctx.lineTo(-34, 40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#cdbfff';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, 4, 17, 0, Math.PI * 2);
  ctx.fill();
  eye(ctx, 0, 4, '#3a2400');
  for (const part of boss.parts) {
    if (!part.alive) continue;
    ctx.fillStyle = '#ff5d7a';
    ctx.beginPath();
    ctx.arc(part.dx, part.dy, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffc2cf';
    ctx.lineWidth = 2;
    ctx.stroke();
    eye(ctx, part.dx, part.dy, '#2b0010');
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(-90, -52, 180, 7);
  ctx.fillStyle = '#ff5d7a';
  ctx.fillRect(-90, -52, 180 * Math.max(0, boss.hp / boss.maxHp), 7);
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.font = `800 13px ${FONT}`;
  ctx.fillText('VAULT WARDEN', 0, -58);
  ctx.restore();
}

function drawTitle(ctx, world, theme) {
  drawShip(ctx, VIEW.width / 2, 168, 2.6, skinOf(world), true);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.font = `900 54px ${FONT}`;
  ctx.fillText('PRISM VAULT RUNNER', VIEW.width / 2, 268);
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = theme.glow;
  ctx.fillText('Chain-dash through the swarm. Crack the Vault Warden.', VIEW.width / 2, 296);
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = theme.text;
  ctx.fillText('Move WASD / arrows · Fire SPACE · Chain-dash SHIFT · Skin & theme below', VIEW.width / 2, 512);
  ctx.restore();
  for (const button of menuButtons(world)) drawButton(ctx, button, theme);
}

function drawButton(ctx, button, theme) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.strokeStyle = theme.glow;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 7);
}

function menuHeading(ctx, world, theme, title, subtitle) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'center';
  ctx.font = `900 38px ${FONT}`;
  ctx.fillText(title, VIEW.width / 2, 84);
  ctx.font = `700 15px ${FONT}`;
  ctx.fillStyle = theme.glow;
  ctx.fillText(subtitle, VIEW.width / 2, 112);
  ctx.restore();
}

function drawSkinMenu(ctx, world, theme) {
  menuHeading(ctx, world, theme, 'CHOOSE YOUR SHIP', 'Three skins — pick one, it flies in the next run');
  const cards = cardRects();
  SKINS.forEach((skin, i) => {
    const card = cards[i];
    const selected = i === world.skinIndex;
    ctx.fillStyle = selected ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.42)';
    ctx.strokeStyle = selected ? skin.hull : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, card.h, 14);
    ctx.fill();
    ctx.stroke();
    drawShip(ctx, card.x + card.w / 2, card.y + 92, 2.7, skin, true);
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText(skin.name, card.x + card.w / 2, card.y + 168);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = theme.glow;
    ctx.fillText(skin.tagline, card.x + card.w / 2, card.y + 190);
    if (selected) {
      ctx.fillStyle = skin.hull;
      ctx.font = `900 15px ${FONT}`;
      ctx.fillText('★ SELECTED', card.x + card.w / 2, card.y + 224);
    }
  });
  for (const button of menuButtons(world)) drawButton(ctx, button, theme);
}

function drawThemeMenu(ctx, world, theme) {
  menuHeading(ctx, world, theme, 'CHOOSE YOUR THEME', 'Three arenas — the whole vault changes colour');
  const cards = cardRects();
  THEMES.forEach((option, i) => {
    const card = cards[i];
    const selected = i === world.themeIndex;
    ctx.fillStyle = selected ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.42)';
    ctx.strokeStyle = selected ? option.glow : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = selected ? 4 : 2;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, card.h, 14);
    ctx.fill();
    ctx.stroke();
    // Mini arena preview painted with the option's own palette.
    const gradient = ctx.createLinearGradient(0, card.y + 22, 0, card.y + 132);
    gradient.addColorStop(0, option.bgTop);
    gradient.addColorStop(1, option.bgBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(card.x + 22, card.y + 22, card.w - 44, 110);
    ctx.strokeStyle = option.grid;
    for (let gx = card.x + 40; gx < card.x + card.w - 30; gx += 24) line(ctx, gx, card.y + 22, gx, card.y + 132);
    for (let gy = card.y + 40; gy < card.y + 132; gy += 24) line(ctx, card.x + 22, gy, card.x + card.w - 22, gy);
    drawShip(ctx, card.x + card.w / 2, card.y + 104, 1.5, skinOf(world), true);
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.font = `900 21px ${FONT}`;
    ctx.fillText(option.name, card.x + card.w / 2, card.y + 168);
    ctx.font = `600 13px ${FONT}`;
    ctx.fillStyle = option.glow;
    ctx.fillText(option.tagline, card.x + card.w / 2, card.y + 190);
    if (selected) {
      ctx.fillStyle = option.glow;
      ctx.font = `900 15px ${FONT}`;
      ctx.fillText('★ SELECTED', card.x + card.w / 2, card.y + 224);
    }
  });
  for (const button of menuButtons(world)) drawButton(ctx, button, theme);
}

function drawUpgrade(ctx, world, theme) {
  drawPlay(ctx, world, theme);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  menuHeading(ctx, world, theme, 'WAVE CLEAR', 'Choose one upgrade for the next wave');
  const cards = cardRects();
  world.upgradeChoices.forEach((upgrade, i) => {
    const card = cards[i];
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.strokeStyle = theme.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, 150, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = theme.text;
    ctx.textAlign = 'center';
    ctx.font = `900 21px ${FONT}`;
    ctx.fillText(upgrade.name, card.x + card.w / 2, card.y + 64);
    ctx.font = `600 14px ${FONT}`;
    ctx.fillStyle = theme.glow;
    ctx.fillText(upgrade.detail, card.x + card.w / 2, card.y + 92);
    ctx.font = `800 13px ${FONT}`;
    ctx.fillStyle = theme.text;
    ctx.fillText(`Press ${i + 1}`, card.x + card.w / 2, card.y + 122);
  });
}

function drawGameOver(ctx, world, theme) {
  drawPlay(ctx, world, theme);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#ff5d7a';
  ctx.textAlign = 'center';
  ctx.font = `900 56px ${FONT}`;
  ctx.fillText('GAME OVER', VIEW.width / 2, 210);
  ctx.fillStyle = theme.text;
  ctx.font = `800 26px ${FONT}`;
  ctx.fillText(`FINAL SCORE ${world.score}`, VIEW.width / 2, 262);
  ctx.font = `700 17px ${FONT}`;
  ctx.fillStyle = theme.glow;
  ctx.fillText(`Reached wave ${world.wave} · Best chain ×${world.bestChain}`, VIEW.width / 2, 294);
  ctx.restore();
  for (const button of menuButtons(world)) drawButton(ctx, button, theme);
}
