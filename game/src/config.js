// Rimebreak Curling — shared constants.
// The sheet is drawn in a fixed 1280x720 design space and scaled to fit
// the window, so physics coordinates and pixels are the same thing.

export const W = 1280;
export const H = 720;

// Sheet geometry (design pixels).
export const SHEET = {
  left: 0,
  right: 1280,
  top: 150,          // top edge of the ice
  bottom: 618,       // bottom edge of the ice
  centreY: 384,      // centre line
  hackX: 74,         // where stones are delivered from
  hogX: 300,         // far hog line
  teeX: 1006,        // tee line through the button
  buttonX: 1006,
  buttonY: 384,
  backX: 1186,       // back line
};

export const HOUSE = {
  twelve: 196,       // outer (blue) ring radius
  eight: 128,        // white ring
  four: 64,          // red ring
  button: 22,        // centre circle
};

export const STONE_R = 21;
export const STONES_PER_END = 8;

// Physics tuning. Friction is a constant deceleration (px/s^2) like real
// ice; curl is a sideways acceleration that grows as the stone slows.
export const PHYS = {
  friction: 62,
  sweepFrictionMul: 0.52,
  curlAccel: 26,
  sweepCurlMul: 0.35,
  restitution: 0.92,
  stopSpeed: 4,
  step: 1 / 240,
  minPowerSpeed: 120,
  maxPowerSpeed: 820,
};

export const TEAMS = [
  {
    id: 0,
    name: 'FOXES',
    short: 'FOX',
    main: '#e33b2e',
    dark: '#8f1d14',
    light: '#ff8a5c',
    glow: 'rgba(255,92,60,',
  },
  {
    id: 1,
    name: 'ORCAS',
    short: 'ORC',
    main: '#1c6fd9',
    dark: '#0d3f7d',
    light: '#6fc3ff',
    glow: 'rgba(70,150,255,',
  },
];

// Three rinks: same geometry, different ice character and backdrop.
// frictionMul / curlMul make the choice a real playing decision.
export const RINKS = [
  {
    id: 'polar',
    name: 'POLAR SOUND',
    club: 'POLAR SOUND CURLING CLUB',
    frictionMul: 1.0,
    curlMul: 1.0,
    sky: ['#0b2a4a', '#155e7a', '#7fd4c9'],
    aurora: 'rgba(90,255,190,0.35)',
    ice: ['#eaf6fb', '#cfe9f4', '#b9dcee'],
    accent: '#19b8a6',
    sun: null,
  },
  {
    id: 'cinder',
    name: 'CINDER BAY',
    club: 'CINDER BAY CURLING CLUB',
    frictionMul: 0.9,
    curlMul: 1.18,
    sky: ['#2a1a4e', '#8a3b6e', '#ff9a5c'],
    aurora: 'rgba(255,170,90,0.28)',
    ice: ['#fdf3e7', '#f3e2cf', '#e8d3ba'],
    accent: '#ff7a3c',
    sun: '#ffd27a',
  },
  {
    id: 'midnight',
    name: 'MIDNIGHT FJORD',
    club: 'MIDNIGHT FJORD CURLING CLUB',
    frictionMul: 1.12,
    curlMul: 0.82,
    sky: ['#050b26', '#12275e', '#2c5f8a'],
    aurora: 'rgba(140,120,255,0.32)',
    ice: ['#e6eefc', '#c9d9f2', '#aec6e6'],
    accent: '#7a6cff',
    sun: null,
  },
];

export const DIFFICULTIES = [
  { id: 'rookie', name: 'ROOKIE AI', aimErr: 0.045, powerErr: 0.09, thinkMs: 700 },
  { id: 'club', name: 'CLUB AI', aimErr: 0.022, powerErr: 0.05, thinkMs: 900 },
  { id: 'elite', name: 'ELITE AI', aimErr: 0.009, powerErr: 0.024, thinkMs: 1100 },
];

export const MODES = [
  { id: 'ai', name: 'VS AI', ends: 4 },
  { id: 'local', name: 'LOCAL 2P', ends: 4 },
  { id: 'circuit', name: 'NORTH CIRCUIT', ends: 2 },
];

export const SHOT_TYPES = [
  { id: 'draw', name: 'DRAW', hint: 'Slide into the house and stay' },
  { id: 'takeout', name: 'TAKE-OUT', hint: 'Smash their counting stone out' },
  { id: 'guard', name: 'GUARD', hint: 'Park a shield in front of the house' },
];

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.hypot(dx, dy);
}
