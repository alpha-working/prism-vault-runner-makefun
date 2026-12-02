// Sprite art: layered canvas ships and creatures with bold silhouettes.
// Every archetype reads at thumbnail size: thick outline, glowing core, moving parts.
const TAU = Math.PI * 2;

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function glowDot(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.6);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, TAU);
  ctx.fill();
}

function threatRing(ctx, x, y, r, t, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55 + Math.sin(t * 8) * 0.25;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.lineDashOffset = -t * 30;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

export function drawPlayer(ctx, p, time) {
  ctx.save();
  // dash afterimages
  for (const t of p.trail) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, t.life) * 1.6;
    ctx.translate(t.x, t.y);
    ctx.rotate(t.angle);
    ctx.fillStyle = '#37e6ff';
    poly(ctx, [[20, 0], [-12, 11], [-7, 0], [-12, -11]]);
    ctx.fill();
    ctx.restore();
  }
  ctx.translate(p.x, p.y);
  const blink = p.invuln > 0 && Math.floor(time * 14) % 2 === 0;
  ctx.globalAlpha = blink ? 0.35 : 1;
  ctx.rotate(p.angle);
  // engine flame
  const flame = 12 + Math.sin(time * 30) * 4 + (p.dashT > 0 ? 14 : 0);
  const fg = ctx.createLinearGradient(-10, 0, -10 - flame - 10, 0);
  fg.addColorStop(0, '#ffffff');
  fg.addColorStop(0.35, '#37e6ff');
  fg.addColorStop(1, 'rgba(55,230,255,0)');
  ctx.fillStyle = fg;
  poly(ctx, [[-10, 5], [-10 - flame - 10, 0], [-10, -5]]);
  ctx.fill();
  // wings
  const wing = ctx.createLinearGradient(0, -20, 0, 20);
  wing.addColorStop(0, '#2e6bff');
  wing.addColorStop(1, '#123a8f');
  ctx.fillStyle = wing;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#bfe9ff';
  poly(ctx, [[-2, -6], [-16, -21], [-20, -8], [-8, -2]]);
  ctx.fill(); ctx.stroke();
  poly(ctx, [[-2, 6], [-16, 21], [-20, 8], [-8, 2]]);
  ctx.fill(); ctx.stroke();
  // hull
  const hull = ctx.createLinearGradient(-14, 0, 24, 0);
  hull.addColorStop(0, '#ffd34d');
  hull.addColorStop(0.55, '#ffb02e');
  hull.addColorStop(1, '#fff3c4');
  ctx.fillStyle = hull;
  poly(ctx, [[24, 0], [4, 9], [-13, 7], [-9, 0], [-13, -7], [4, -9]]);
  ctx.fill(); ctx.stroke();
  // cockpit
  const cg = ctx.createRadialGradient(9, 0, 0, 9, 0, 8);
  cg.addColorStop(0, '#ffffff');
  cg.addColorStop(0.5, '#37e6ff');
  cg.addColorStop(1, '#0a4d8f');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.ellipse(9, 0, 7.5, 4.6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  if (p.invuln > 0) threatRing(ctx, p.x, p.y, 26, time, '#37e6ff');
}

export function drawCore(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y + Math.sin(c.bob) * 2.5);
  ctx.rotate(c.spin);
  const shard = c.kind === 'shard';
  glowDot(ctx, 0, 0, shard ? 8 : 9, shard ? 'rgba(255,138,61,0.85)' : 'rgba(55,230,255,0.85)');
  const g = ctx.createLinearGradient(-10, -10, 10, 10);
  if (shard) { g.addColorStop(0, '#ffe29a'); g.addColorStop(1, '#ff7a1f'); }
  else { g.addColorStop(0, '#d8fbff'); g.addColorStop(1, '#12b5e5'); }
  ctx.fillStyle = g;
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  poly(ctx, [[0, -13], [8, 0], [0, 13], [-8, 0]]);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  poly(ctx, [[0, -13], [8, 0], [0, 0]]);
  ctx.fill();
  ctx.restore();
}

export function drawHunter(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.state === 'telegraph') threatRing(ctx, 0, 0, 30, time, '#ff4655');
  ctx.rotate(e.angle);
  const flash = e.state === 'telegraph' && Math.floor(time * 16) % 2 === 0;
  // swept blades
  ctx.fillStyle = flash ? '#ffffff' : '#8f1230';
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#ffb3c0';
  poly(ctx, [[-4, -5], [-22, -18], [-14, -3]]);
  ctx.fill(); ctx.stroke();
  poly(ctx, [[-4, 5], [-22, 18], [-14, 3]]);
  ctx.fill(); ctx.stroke();
  // body: armored dart with layered plates
  const g = ctx.createLinearGradient(-16, 0, 24, 0);
  g.addColorStop(0, '#ff4655');
  g.addColorStop(0.6, '#c9184a');
  g.addColorStop(1, '#ff8fa3');
  ctx.fillStyle = flash ? '#ffffff' : g;
  poly(ctx, [[26, 0], [6, 11], [-15, 8], [-19, 0], [-15, -8], [6, -11]]);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(60,4,20,0.55)';
  poly(ctx, [[8, 0], [-6, 6], [-12, 0], [-6, -6]]);
  ctx.fill();
  // eye core tracks the player
  glowDot(ctx, 10, 0, 5.5, 'rgba(255,70,85,0.95)');
  ctx.restore();
  if (e.state === 'telegraph') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,70,85,0.5)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.aim) * 150, e.y + Math.sin(e.aim) * 150);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawWeaver(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  // ribbon body: trailing segments that ripple
  for (let i = 4; i >= 1; i--) {
    const bx = -Math.cos(e.angle) * i * 11;
    const by = -Math.sin(e.angle) * i * 11 + Math.sin(e.phase - i * 0.9) * 5;
    ctx.fillStyle = `rgba(155,92,255,${0.75 - i * 0.13})`;
    ctx.beginPath();
    ctx.arc(bx, by, 11 - i * 1.6, 0, TAU);
    ctx.fill();
  }
  // orbiting blades
  for (let i = 0; i < 3; i++) {
    const a = time * 5 + (i / 3) * TAU;
    const bx = Math.cos(a) * 24, by = Math.sin(a) * 24;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#d9c2ff';
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#ffffff';
    poly(ctx, [[0, -9], [4.5, 5], [-4.5, 5]]);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // head orb with crown spikes
  const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
  g.addColorStop(0, '#f3e8ff');
  g.addColorStop(0.45, '#9b5cff');
  g.addColorStop(1, '#4c1d95');
  ctx.fillStyle = g;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#e9d5ff';
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, TAU);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7c3aed';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5 + Math.sin(time * 3) * 0.08;
    poly(ctx, [[Math.cos(a - 0.16) * 13, Math.sin(a - 0.16) * 13], [Math.cos(a) * 22, Math.sin(a) * 22], [Math.cos(a + 0.16) * 13, Math.sin(a + 0.16) * 13]]);
    ctx.fill();
  }
  glowDot(ctx, Math.cos(e.angle) * 5, Math.sin(e.angle) * 5, 5, 'rgba(255,61,138,0.95)');
  ctx.restore();
}

export function drawTurret(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const charging = e.state === 'telegraph';
  if (charging) threatRing(ctx, 0, 0, 32, time, '#ff8a3d');
  // armored base: plated fortress
  const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, 24);
  g.addColorStop(0, '#ffe9c9');
  g.addColorStop(0.4, '#ff8a3d');
  g.addColorStop(1, '#9a3412');
  ctx.fillStyle = g;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fff1d6';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    const r = i % 2 === 0 ? 23 : 18;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // corner rivets
  ctx.fillStyle = '#7c2d12';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 15, Math.sin(a) * 15, 2.6, 0, TAU);
    ctx.fill();
  }
  // rotating barrel
  ctx.rotate(e.angle);
  ctx.fillStyle = '#431407';
  ctx.fillRect(8, -4.5, 22, 9);
  ctx.fillStyle = charging ? '#ffffff' : '#ff8a3d';
  ctx.fillRect(26, -3, 5, 6);
  ctx.restore();
  ctx.save();
  ctx.translate(e.x, e.y);
  glowDot(ctx, 0, 0, charging ? 8 + Math.sin(time * 24) * 2 : 6, 'rgba(255,138,61,0.95)');
  ctx.restore();
}

export function drawSplitter(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  threatRing(ctx, 0, 0, 30, time, '#ffc93c');
  ctx.rotate(e.angle);
  // crystal cluster: five shards around a hot core, pulsing apart
  const pulse = 1 + Math.sin(time * 5) * 0.07;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    const d = 11 * pulse;
    ctx.save();
    ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
    ctx.rotate(a);
    const g = ctx.createLinearGradient(-6, 0, 12, 0);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(1, '#ff7a1f');
    ctx.fillStyle = g;
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    poly(ctx, [[13, 0], [-4, 6], [-8, 0], [-4, -6]]);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  glowDot(ctx, 0, 0, 7, 'rgba(255,201,60,0.95)');
  ctx.restore();
}

export function drawBolt(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy, b.vx));
  glowDot(ctx, 0, 0, 6, 'rgba(255,70,85,0.9)');
  ctx.fillStyle = '#ffd6dd';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 3.6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawBoss(ctx, b, time) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const flash = b.hitFlash > 0;
  const p2 = b.phase === 2;
  if (b.telegraph) threatRing(ctx, 0, 0, 84, time, '#ff3d8a');
  // orbiting shield drones
  for (let i = 0; i < 2; i++) {
    const a = time * (p2 ? 2.4 : 1.6) + i * Math.PI;
    const dx = Math.cos(a) * 76, dy = Math.sin(a) * 76;
    ctx.save();
    ctx.translate(dx, dy);
    ctx.rotate(a);
    ctx.fillStyle = p2 ? '#ff3d8a' : '#9b5cff';
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffff';
    poly(ctx, [[14, 0], [-6, 8], [-10, 0], [-6, -8]]);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // rotating armor ring: segmented plates, cracks glow in phase 2
  ctx.save();
  ctx.rotate(b.angle);
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * TAU;
    ctx.fillStyle = flash ? '#ffffff' : (i % 2 === 0 ? '#5b21b6' : '#3b0764');
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = p2 ? '#ff8fb8' : '#c4b5fd';
    ctx.beginPath();
    ctx.arc(0, 0, 56, a0 + 0.06, a0 + TAU / 8 - 0.06);
    ctx.arc(0, 0, 42, a0 + TAU / 8 - 0.06, a0 + 0.06, true);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  // inner body
  const g = ctx.createRadialGradient(-10, -12, 4, 0, 0, 44);
  g.addColorStop(0, flash ? '#ffffff' : '#f5d0fe');
  g.addColorStop(0.4, p2 ? '#e11d78' : '#a21caf');
  g.addColorStop(1, '#2e1065');
  ctx.fillStyle = g;
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#fae8ff';
  ctx.beginPath();
  ctx.arc(0, 0, 40, 0, TAU);
  ctx.fill(); ctx.stroke();
  // crown spikes
  ctx.fillStyle = p2 ? '#ff3d8a' : '#7c3aed';
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42;
    poly(ctx, [[Math.cos(a - 0.13) * 36, Math.sin(a - 0.13) * 36], [Math.cos(a) * 52, Math.sin(a) * 52], [Math.cos(a + 0.13) * 36, Math.sin(a + 0.13) * 36]]);
    ctx.fill();
  }
  // the eye: big, angry, tracks nothing but sees everything
  glowDot(ctx, 0, 0, 15, p2 ? 'rgba(255,61,138,0.95)' : 'rgba(255,201,60,0.95)');
  ctx.fillStyle = '#1e1b4b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 5, 9, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawEnemy(ctx, e, time) {
  if (e.kind === 'hunter') drawHunter(ctx, e, time);
  else if (e.kind === 'weaver') drawWeaver(ctx, e, time);
  else if (e.kind === 'turret') drawTurret(ctx, e, time);
  else if (e.kind === 'splitter') drawSplitter(ctx, e, time);
}
