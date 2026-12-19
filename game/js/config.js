// Sunspill Isles flight tuning and palette.
// One bright daytime style shared by sky, islands, aircraft and HUD:
// coral, teal and amber on cream, drawn with thick friendly outlines.

export const VIEW = { width: 1280, height: 720, focal: 920, horizon: 318 };

export const PALETTE = {
  skyTop: '#4fb6e8',
  skyMid: '#8fd8f2',
  skyLow: '#d8f4f7',
  seaDeep: '#1593a8',
  seaMid: '#22b3bd',
  seaFoam: '#bff3ec',
  sand: '#ffe9b8',
  grass: '#63c96f',
  grassDark: '#3da457',
  hill: '#8fdc7d',
  coral: '#ff6f61',
  coralDark: '#e04f43',
  teal: '#0e7c86',
  tealDark: '#0a4f5c',
  amber: '#ffb52e',
  cream: '#fff7e6',
  ink: '#12333d',
  panel: 'rgba(8,63,74,0.88)',
  panelEdge: '#7fe3d4',
};

export const FLIGHT = {
  minSpeed: 42,          // knots, below this the wing lets go
  stallSpeed: 58,
  maxSpeed: 168,
  cruiseThrottle: 0.62,
  maxClimb: 21,          // feet per second at full pitch and speed
  maxBank: 1.05,         // radians of roll the pilot can hold
  turnRate: 0.62,        // radians per second at full bank, cruise speed
  fuelBurn: 0.3,         // percent per second at full throttle
  worldRadius: 5200,     // soft edge of the archipelago, metres
};

export const SCORE = {
  ringBase: 300,
  ringCentreBonus: 250,
  ringFuelGift: 4,
  mailBullseye: 600,
  mailNear: 350,
  mailFar: 150,
  landingS: 1200,
  landingA: 900,
  landingB: 600,
  landingC: 300,
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

export function headingDegrees(headingRad) {
  const deg = Math.round(((headingRad * 180) / Math.PI) % 360);
  return (deg + 360) % 360;
}

export function compassLabel(deg) {
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return points[Math.round(deg / 45) % 8];
}

// Deterministic pseudo-random stream so the archipelago, clouds and
// screenshot scenes are identical on every load and every machine.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
