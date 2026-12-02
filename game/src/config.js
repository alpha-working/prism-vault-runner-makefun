// Prism Vault Runner: every tuning number lives here so the rest of the
// game reads as rules, not magic constants.
export const VIEW = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 31,
  speed: 380,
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
  radius: 41,
  patrolSpeed: 122,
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
  coreRadius: 23,
  goldenRadius: 28,
  coreTargetBase: 10,
  coreTargetPerWave: 1,
  coreTargetMax: 20,
  margin: 70,
};

// Every fifth wave the Vault Warden arrives: a boss whose health is
// drained by the cores you bank, so the scoring rule and the boss fight
// are the same rule.
export const BOSS = {
  everyWaves: 5,
  radius: 76,
  hpBase: 12,
  hpPerBoss: 6,
  patrolSpeed: 82,
  telegraphSeconds: 1.25,
  dashSpeed: 620,
  dashSeconds: 0.72,
  cooldownSeconds: 2.3,
  triggerRange: 520,
  orbEverySeconds: 2.6,
  defeatPoints: 5000,
};

// Weaver: circles the runner at arm's length, then dives across the ring.
export const WEAVER = {
  radius: 35,
  orbitRadius: 240,
  orbitSpeed: 2.1,
  approachSpeed: 170,
  telegraphSeconds: 0.7,
  diveSpeed: 700,
  diveSeconds: 0.42,
  cooldownSeconds: 1.8,
  fromWave: 3,
};

// Turret: a rooted sentry that lobs slow pulse orbs you must step around.
export const TURRET = {
  radius: 37,
  orbSpeed: 215,
  orbRadius: 16,
  fireEverySeconds: 2.4,
  aimSeconds: 0.55,
  fromWave: 4,
};

// Splitter: a slow prism brute. Dash through it to crack it into two
// fast shards; touch it any other way and it crushes you. The dash
// stops being only an escape and becomes a risky scoring weapon.
export const SPLITTER = {
  radius: 44,
  shardRadius: 20,
  driftSpeed: 74,
  shardSpeed: 248,
  fromWave: 2,
  splitPoints: 250,
  shardPoints: 100,
};

export const UPGRADES = [
  { id: 'life', name: 'EXTRA LIFE', detail: '+1 life now', icon: '♥' },
  { id: 'boots', name: 'SWIFT BOOTS', detail: '+12% move speed', icon: '»' },
  { id: 'dash', name: 'DASH CHARGE', detail: 'dash recharges 30% faster', icon: '⚡' },
  { id: 'magnet', name: 'WIDE MAGNET', detail: 'grab cores from farther', icon: '◎' },
  { id: 'window', name: 'LONG WINDOW', detail: 'streak window +0.8s', icon: '◷' },
];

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
  weaver: '#ff9f1c',
  weaverDark: '#7a3c00',
  turret: '#b388ff',
  turretDark: '#3d1a78',
  orb: '#d8b4fe',
  splitter: '#c44dff',
  splitterDark: '#3a0a5e',
  shard: '#ff6ee7',
  boss: '#ff2e88',
  bossDark: '#5c0a2e',
  telegraph: '#ff5d5d',
  text: '#f4f7ff',
  dimText: '#9db2e8',
  good: '#3dff8e',
};
