// The Sunspill Isles themselves: a fixed, hand-placed archipelago.
// World units are metres. x runs east, y runs north, z is altitude.
// Every island is a blobby polygon so the coastline reads at a glance
// from the chase camera; towns, the lighthouse, windmills, a bridge
// and boats give each island a silhouette of its own.

import { seededRandom } from './config.js';

function islandBlob(cx, cy, radius, seed, squash = 0.78) {
  const rand = seededRandom(seed);
  const points = [];
  const steps = 26;
  const wobble = [];
  for (let i = 0; i < steps; i++) wobble.push(0.78 + rand() * 0.42);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = radius * (wobble[i] * 0.6 + wobble[(i + 1) % steps] * 0.4);
    points.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * squash });
  }
  return points;
}

function scaled(points, cx, cy, factor) {
  return points.map((p) => ({ x: cx + (p.x - cx) * factor, y: cy + (p.y - cy) * factor }));
}

function makeIsland(name, cx, cy, radius, seed, squash) {
  const coast = islandBlob(cx, cy, radius, seed, squash);
  return {
    name,
    cx,
    cy,
    radius,
    coast,
    beach: scaled(coast, cx, cy, 0.93),
    grass: scaled(coast, cx, cy, 0.84),
    hill: scaled(coast, cx, cy, 0.5),
  };
}

export const ISLANDS = [
  makeIsland('Harbour Isle', 0, 0, 980, 1101, 0.8),
  makeIsland('Runway Isle', 1750, 1250, 760, 2202, 0.72),
  makeIsland('Lighthouse Rock', -1550, 1050, 430, 3303, 0.9),
  makeIsland('Windmill Isle', -1250, -1150, 680, 4404, 0.8),
  makeIsland('Palm Cay', 1450, -1050, 560, 5505, 0.85),
  makeIsland('Twin Sisters', -300, 2150, 620, 6606, 0.7),
  makeIsland('Far Cay', 2650, -250, 420, 7707, 0.9),
  makeIsland('West Reef', -2650, 150, 500, 8808, 0.75),
];

// Coral-roofed harbour town on the south shore of Harbour Isle.
function makeTown() {
  const rand = seededRandom(4242);
  const houses = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 9; col++) {
      if (rand() < 0.16) continue;
      houses.push({
        x: -560 + col * 135 + (rand() - 0.5) * 40,
        y: -520 + row * 150 + (rand() - 0.5) * 36,
        w: 74 + rand() * 42,
        d: 70 + rand() * 36,
        h: 46 + rand() * 58,
        roof: ['#ff6f61', '#ff8a5c', '#e04f43', '#ffb52e'][Math.floor(rand() * 4)],
        wall: ['#fff3da', '#ffe3c2', '#fffaf0', '#ffd9d2'][Math.floor(rand() * 4)],
      });
    }
  }
  return houses;
}

export const TOWN = makeTown();

export const LANDMARKS = {
  lighthouse: { x: -1550, y: 1050, h: 210 },
  windmills: [
    { x: -1420, y: -980, h: 150, phase: 0.4 },
    { x: -1080, y: -1330, h: 128, phase: 2.1 },
    { x: -1250, y: -1150, h: 168, phase: 4.0 },
  ],
  // A causeway bridge from Harbour Isle toward Palm Cay.
  bridge: { x1: 760, y1: -560, x2: 1120, y2: -820, h: 34 },
  boats: [
    { x: 420, y: -980, heading: 0.7, sail: '#ffffff' },
    { x: -880, y: 520, heading: -0.4, sail: '#ffd9d2' },
    { x: 1150, y: 420, heading: 1.9, sail: '#ffffff' },
    { x: -420, y: 1420, heading: 2.6, sail: '#fff3da' },
    { x: 2050, y: 350, heading: -1.2, sail: '#ffffff' },
    { x: -1980, y: -420, heading: 0.2, sail: '#d8f4f7' },
  ],
};

function makeTrees() {
  const rand = seededRandom(777);
  const trees = [];
  for (const isle of ISLANDS) {
    const count = Math.round(isle.radius / 26);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = isle.radius * (0.25 + rand() * 0.52);
      const x = isle.cx + Math.cos(a) * r;
      const y = isle.cy + Math.sin(a) * r * 0.78;
      if (Math.hypot(x - 1750, y - 1250) < 620 && isle.name === 'Runway Isle') continue;
      if (y > -640 && y < 60 && x > -700 && x < 700 && isle.name === 'Harbour Isle') continue;
      trees.push({ x, y, h: 34 + rand() * 30, tone: rand() });
    }
  }
  return trees;
}

export const TREES = makeTrees();

function makeClouds() {
  const rand = seededRandom(20261219);
  const clouds = [];
  for (let i = 0; i < 46; i++) {
    clouds.push({
      x: (rand() - 0.5) * 7600,
      y: (rand() - 0.5) * 7600,
      z: 620 + rand() * 520,
      r: 130 + rand() * 230,
      puffs: 4 + Math.floor(rand() * 4),
      seed: Math.floor(rand() * 100000),
    });
  }
  return clouds;
}

export const CLOUDS = makeClouds();

// Six rings threaded over the isles: climbs, descents and turns, so
// throttle and bank discipline both matter. normal = flight direction.
export const RINGS = [
  { x: 0, y: 1500, z: 430, r: 120, nx: 0, ny: 1 },
  { x: -950, y: 1750, z: 560, r: 115, nx: -0.85, ny: 0.53 },
  { x: -1750, y: 650, z: 380, r: 115, nx: -0.45, ny: -0.89 },
  { x: -1050, y: -450, z: 520, r: 110, nx: 0.55, ny: -0.84 },
  { x: 250, y: -1250, z: 350, r: 110, nx: 0.94, ny: -0.34 },
  { x: 1250, y: -450, z: 500, r: 105, nx: 0.62, ny: 0.79 },
];

// Three mail drops: harbour square, lighthouse dock, windmill green.
export const DROP_TARGETS = [
  { x: -60, y: -330, name: 'Harbour Square', r: 150 },
  { x: -1450, y: 880, name: 'Lighthouse Dock', r: 140 },
  { x: -1180, y: -1080, name: 'Windmill Green', r: 150 },
];

// Runway on Runway Isle, heading north (36). Threshold at the south end.
export const RUNWAY = {
  cx: 1750,
  cy: 1250,
  length: 1150,
  width: 120,
  heading: 0, // radians, 0 = north
};

export function runwayCorners() {
  const { cx, cy, length, width } = RUNWAY;
  const hl = length / 2;
  const hw = width / 2;
  return [
    { x: cx - hw, y: cy - hl },
    { x: cx + hw, y: cy - hl },
    { x: cx + hw, y: cy + hl },
    { x: cx - hw, y: cy + hl },
  ];
}

export function onRunway(x, y) {
  return Math.abs(x - RUNWAY.cx) <= RUNWAY.width / 2 + 14 &&
    Math.abs(y - RUNWAY.cy) <= RUNWAY.length / 2 + 30;
}

// Rough terrain height for collision and the radio altimeter.
export function terrainHeight(x, y) {
  if (onRunway(x, y)) return 6;
  let best = 0;
  for (const isle of ISLANDS) {
    const d = Math.hypot(x - isle.cx, (y - isle.cy) / 0.8);
    if (d < isle.radius * 0.86) {
      const h = 14 + 66 * Math.max(0, 1 - d / (isle.radius * 0.8));
      if (h > best) best = h;
    }
  }
  return best;
}

export function distanceTo(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function bearingTo(fromX, fromY, toX, toY) {
  return Math.atan2(toX - fromX, toY - fromY);
}
