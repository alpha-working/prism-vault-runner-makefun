// Central tuning: arena size, palette, wave table and upgrade definitions.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ARENA = { x: 24, y: 108, w: 1232, h: 588 };

export const PALETTE = {
  ink: '#eaf6ff',
  dim: '#8fb4d8',
  gold: '#ffc93c',
  cyan: '#37e6ff',
  magenta: '#ff3d8a',
  violet: '#9b5cff',
  green: '#3dff8e',
  orange: '#ff8a3d',
  red: '#ff4655',
  panel: 'rgba(10, 18, 44, 0.82)',
  panelEdge: '#2e6bff',
};

export const PLAYER = {
  radius: 15,
  speed: 265,
  dashSpeed: 720,
  dashTime: 0.16,
  dashCooldown: 0.55,
  lives: 3,
  invulnTime: 1.4,
};

export const STREAK = {
  window: 2.6,
  maxMult: 8,
  coreBase: 100,
  shardBase: 250,
};

// cores needed per wave, enemy mix per wave, boss every fifth wave.
export function wavePlan(wave) {
  const boss = wave % 5 === 0;
  return {
    wave,
    boss,
    cores: 7 + wave * 2,
    hunters: boss ? 2 : Math.min(2 + wave, 9),
    weavers: wave >= 2 ? Math.min(wave, 6) : 0,
    turrets: wave >= 3 ? Math.min(1 + Math.floor(wave / 2), 4) : 0,
    splitters: wave >= 2 ? Math.min(1 + Math.floor(wave / 2), 4) : 0,
    speedScale: 1 + (wave - 1) * 0.06,
  };
}

export const UPGRADES = [
  { id: 'boots', name: 'SWIFT BOOTS', desc: '+12% move speed', color: '#ffc93c' },
  { id: 'magnet', name: 'WIDE MAGNET', desc: 'grab cores from farther', color: '#37e6ff' },
  { id: 'window', name: 'LONG WINDOW', desc: 'streak window +0.8s', color: '#3dff8e' },
  { id: 'dash', name: 'QUICK DASH', desc: 'dash recharges faster', color: '#ff8a3d' },
  { id: 'hull', name: 'EXTRA HULL', desc: '+1 life', color: '#ff3d8a' },
  { id: 'greed', name: 'GREED CORE', desc: 'cores worth +50%', color: '#9b5cff' },
];
