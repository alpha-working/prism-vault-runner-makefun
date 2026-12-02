// Prism Vault Runner: every tuning number lives here so the rest of the
// game reads as rules, not magic constants.
export const VIEW = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 24,
  speed: 360,
  dashSpeed: 860,
  dashTime: 0.18,
  dashCooldown: 1.1,
  startLives: 3,
  maxLives: 5,
  invulnerableTime: 1.6,
};

export const STREAK = {
  windowSeconds: 3.4,
  maxMultiplier: 8,
  corePoints: 100,
  goldenPoints: 300,
  goldenEverySeconds: 7,
};

export const HUNTER = {
  radius: 32,
  patrolSpeed: 118,
  patrolSpeedPerWave: 9,
  telegraphSeconds: 0.95,
  dashSpeed: 760,
  dashSeconds: 0.5,
  cooldownSeconds: 1.5,
  triggerRange: 430,
};

export const WAVE = {
  coresForFirstWave: 9,
  coresPerExtraWave: 2,
  huntersForFirstWave: 2,
  maxHunters: 6,
  bannerSeconds: 1.6,
  extraLifeEveryWaves: 3,
};

export const FIELD = {
  coreRadius: 17,
  goldenRadius: 21,
  coreTargetBase: 12,
  coreTargetPerWave: 2,
  coreTargetMax: 28,
  margin: 70,
};

export const COLORS = {
  background: '#0a1026',
  floor: '#111a3d',
  grid: '#1d2a5e',
  gate: '#3d5bff',
  gateGlow: '#7ea0ff',
  player: '#ffd23f',
  playerCore: '#fff3b0',
  core: '#2ee6ff',
  golden: '#ffb703',
  hunter: '#ff3860',
  hunterDark: '#8f1030',
  telegraph: '#ff5d5d',
  text: '#f4f7ff',
  dimText: '#9db2e8',
  good: '#3dff8e',
};
