// Juice layer: pooled particles, floating score text, screen shake, hit flash.
export function createEffects(rng) {
  return { particles: [], texts: [], shake: 0, flash: 0, rng };
}

export function burst(fx, x, y, color, count, speed = 220, life = 0.5, size = 3) {
  for (let i = 0; i < count; i++) {
    if (fx.particles.length > 420) break;
    const a = fx.rng.range(0, Math.PI * 2);
    const s = fx.rng.range(speed * 0.25, speed);
    fx.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: fx.rng.range(life * 0.5, life), maxLife: life,
      size: fx.rng.range(size * 0.5, size * 1.4), color,
    });
  }
}

export function ring(fx, x, y, color) {
  fx.particles.push({ x, y, vx: 0, vy: 0, life: 0.32, maxLife: 0.32, size: 4, color, ring: true });
}

export function floatText(fx, x, y, text, color, big = false) {
  fx.texts.push({ x, y, text, color, life: big ? 1.1 : 0.8, maxLife: big ? 1.1 : 0.8, big });
}

export function addShake(fx, amount) {
  fx.shake = Math.min(14, fx.shake + amount);
}

export function consumeEvents(fx, events) {
  for (const e of events) {
    if (e.type === 'core') {
      burst(fx, e.x, e.y, e.shard ? '#ff8a3d' : '#37e6ff', e.shard ? 16 : 10, 200, 0.45, 3);
      ring(fx, e.x, e.y, '#37e6ff');
      floatText(fx, e.x, e.y - 16, `+${e.gain}`, e.mult >= 5 ? '#ffc93c' : '#eaf6ff', e.mult >= 5);
    } else if (e.type === 'split') {
      burst(fx, e.x, e.y, '#ff8a3d', 30, 320, 0.6, 4);
      ring(fx, e.x, e.y, '#ffc93c');
      floatText(fx, e.x, e.y - 24, e.chain ? 'SPLIT! DASH READY' : 'SPLIT!', '#ffc93c', true);
      addShake(fx, 4);
    } else if (e.type === 'hurt') {
      burst(fx, e.x, e.y, '#ff4655', 26, 300, 0.55, 4);
      fx.flash = 0.35;
      addShake(fx, 9);
    } else if (e.type === 'dash') {
      burst(fx, e.x, e.y, '#37e6ff', 6, 120, 0.3, 2.5);
    } else if (e.type === 'shot' || e.type === 'lunge') {
      burst(fx, e.x, e.y, '#ff8a3d', 5, 140, 0.25, 2.5);
    } else if (e.type === 'burst') {
      ring(fx, e.x, e.y, '#ff3d8a');
      addShake(fx, 3);
    } else if (e.type === 'bossDrain') {
      burst(fx, e.x, e.y, '#9b5cff', 8, 180, 0.4, 3);
    } else if (e.type === 'bossDown') {
      burst(fx, e.x, e.y, '#ffc93c', 60, 420, 0.9, 5);
      burst(fx, e.x, e.y, '#ff3d8a', 40, 320, 0.8, 4);
      floatText(fx, e.x, e.y - 40, '+5000 WARDEN DOWN', '#ffc93c', true);
      addShake(fx, 12);
    } else if (e.type === 'boss') {
      addShake(fx, 6);
    } else if (e.type === 'over') {
      burst(fx, e.x, e.y, '#ff4655', 50, 380, 0.9, 5);
      addShake(fx, 12);
    }
  }
}

export function updateEffects(fx, dt) {
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.92; p.vy *= 0.92;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const t of fx.texts) { t.life -= dt; t.y -= 44 * dt; }
  fx.texts = fx.texts.filter((t) => t.life > 0);
  fx.shake = Math.max(0, fx.shake - dt * 46);
  fx.flash = Math.max(0, fx.flash - dt * 1.6);
}

export function drawEffects(ctx, fx) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of fx.particles) {
    const k = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = k;
    if (p.ring) {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (1 - k) * 46 + 6, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * k + 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  for (const t of fx.texts) {
    const k = Math.max(0, t.life / t.maxLife);
    ctx.globalAlpha = Math.min(1, k * 1.6);
    ctx.font = t.big ? '900 26px "Arial Black", Arial, sans-serif' : '800 17px Arial, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(2,6,20,0.9)';
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}
