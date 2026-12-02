// Prism Vault Runner — configuration: ship skins, visual themes, tuning constants.
// A skin changes the player ship's silhouette, colours and engine trail.
// A theme changes the whole arena palette, background pattern and glow colour.

export const VIEW = { width: 960, height: 540 };

export const SKINS = [
  {
    id: 'prism-dart',
    name: 'Prism Dart',
    tagline: 'Balanced interceptor',
    hull: '#37e6ff',
    accent: '#b8fbff',
    trail: '#37e6ff',
    shape: 'dart',
  },
  {
    id: 'solar-lance',
    name: 'Solar Lance',
    tagline: 'Long-nose striker',
    hull: '#ffb03a',
    accent: '#fff3c4',
    trail: '#ff7a3a',
    shape: 'lance',
  },
  {
    id: 'void-manta',
    name: 'Void Manta',
    tagline: 'Wide-wing drifter',
    hull: '#c86bff',
    accent: '#f2d8ff',
    trail: '#8a5cff',
    shape: 'manta',
  },
];

export const THEMES = [
  {
    id: 'neon-vault',
    name: 'Neon Vault',
    tagline: 'Deep blue grid vault',
    bgTop: '#04122e',
    bgBottom: '#0a2a5e',
    grid: 'rgba(80,180,255,0.16)',
    star: '#bfe9ff',
    glow: '#37e6ff',
    text: '#eaf7ff',
    pattern: 'grid',
  },
  {
    id: 'ember-rift',
    name: 'Ember Rift',
    tagline: 'Molten rift canyon',
    bgTop: '#2b0703',
    bgBottom: '#5e1503',
    grid: 'rgba(255,140,60,0.15)',
    star: '#ffd9a8',
    glow: '#ff8a3a',
    text: '#fff1e0',
    pattern: 'cracks',
  },
  {
    id: 'verdant-circuit',
    name: 'Verdant Circuit',
    tagline: 'Bio-circuit jungle',
    bgTop: '#03240f',
    bgBottom: '#0a4a22',
    grid: 'rgba(110,255,170,0.15)',
    star: '#d8ffe6',
    glow: '#4dff9d',
    text: '#eafff1',
    pattern: 'circuit',
  },
];

export const TUNING = {
  playerSpeed: 340,
  playerRadius: 13,
  fireInterval: 0.14,
  bulletSpeed: 620,
  dashSpeed: 980,
  dashTime: 0.16,
  dashCooldown: 0.55,
  startLives: 3,
  waveBaseCount: 14,
  waveGrowth: 5,
  bossEveryWaves: 3,
};

export const UPGRADES = [
  { id: 'rapid', name: 'Rapid Coil', detail: 'Fire 35% faster' },
  { id: 'twin', name: 'Twin Prism', detail: 'Add a second cannon' },
  { id: 'aegis', name: 'Aegis Loop', detail: 'Gain a shield charge' },
];
