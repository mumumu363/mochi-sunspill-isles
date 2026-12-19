// Chase-camera projection and the painted archipelago: sky, sea,
// island coastlines, harbour town, lighthouse, windmills, bridge,
// boats, clouds, rings, drop targets and the runway. Everything is
// projected from world metres each frame and painted far to near.

import { VIEW, PALETTE, clamp, seededRandom } from './config.js';
import { ISLANDS, TOWN, TREES, CLOUDS, LANDMARKS, RINGS, DROP_TARGETS, runwayCorners } from './islands-world.js';

export function makeCamera(game) {
  const plane = game.plane;
  const heading = game.camHeading;
  const fx = Math.sin(heading);
  const fy = Math.cos(heading);
  const back = game.view === 'cockpit' ? 0 : 74;
  const lift = game.view === 'cockpit' ? 7 : 17;
  return {
    x: plane.x - fx * back,
    y: plane.y - fy * back,
    z: plane.z + lift,
    fx, fy,
    rx: fy, ry: -fx,
    horizon: VIEW.horizon + plane.pitch * 96,
    roll: plane.bank * 0.42,
  };
}

export function project(cam, x, y, z) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  const depth = dx * cam.fx + dy * cam.fy;
  const right = dx * cam.rx + dy * cam.ry;
  const up = z - cam.z;
  if (depth < 6) return null;
  let sx = VIEW.width / 2 + (right / depth) * VIEW.focal;
  let sy = cam.horizon - (up / depth) * VIEW.focal;
  if (cam.roll !== 0) {
    const cx = VIEW.width / 2;
    const cy = VIEW.height / 2;
    const cos = Math.cos(cam.roll);
    const sin = Math.sin(cam.roll);
    const px = sx - cx;
    const py = sy - cy;
    sx = cx + px * cos - py * sin;
    sy = cy + px * sin + py * cos;
  }
  return { x: sx, y: sy, depth, scale: VIEW.focal / depth };
}

function camSpace(cam, x, y, z) {
  const dx = x - cam.x;
  const dy = y - cam.y;
  return {
    r: dx * cam.rx + dy * cam.ry,
    u: z - cam.z,
    d: dx * cam.fx + dy * cam.fy,
  };
}

// Clip a ground polygon against the near plane, then project it, so
// coastlines sweep past the camera instead of popping.
function projectPolygon(cam, points, z) {
  let poly = points.map((p) => camSpace(cam, p.x, p.y, z));
  const clipped = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const aIn = a.d >= 12;
    const bIn = b.d >= 12;
    if (aIn) clipped.push(a);
    if (aIn !== bIn) {
      const t = (12 - a.d) / (b.d - a.d);
      clipped.push({ r: a.r + (b.r - a.r) * t, u: a.u + (b.u - a.u) * t, d: 12 });
    }
  }
  poly = clipped;
  if (poly.length < 3) return null;
  return poly.map((p) => {
    let sx = VIEW.width / 2 + (p.r / p.d) * VIEW.focal;
    let sy = cam.horizon - (p.u / p.d) * VIEW.focal;
    if (cam.roll !== 0) {
      const cos = Math.cos(cam.roll);
      const sin = Math.sin(cam.roll);
      const px = sx - VIEW.width / 2;
      const py = sy - VIEW.height / 2;
      sx = VIEW.width / 2 + px * cos - py * sin;
      sy = VIEW.height / 2 + px * sin + py * cos;
    }
    return { x: sx, y: sy };
  });
}

function fillPolygon(ctx, points, colour) {
  if (!points) return;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.fill();
}

function strokePolygon(ctx, points, colour, width) {
  if (!points) return;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
  ctx.stroke();
}

export function drawSkyAndSea(ctx, game, cam) {
  const sky = ctx.createLinearGradient(0, 0, 0, cam.horizon + 60);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.62, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun with a warm halo, fixed to the north-east sky.
  const sun = project(cam, cam.x + 2600, cam.y + 3400, cam.z + 1500);
  if (sun && sun.x > -160 && sun.x < VIEW.width + 160) {
    const halo = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 190);
    halo.addColorStop(0, 'rgba(255,214,110,0.95)');
    halo.addColorStop(0.32, 'rgba(255,190,80,0.45)');
    halo.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 190, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(sun.x, sun.y, 46, 0, Math.PI * 2);
    ctx.fill();
  }

  const sea = ctx.createLinearGradient(0, cam.horizon, 0, VIEW.height);
  sea.addColorStop(0, PALETTE.seaMid);
  sea.addColorStop(0.35, '#1ba7b4');
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, cam.horizon, VIEW.width, VIEW.height - cam.horizon);

  // Sun glitter: short foam dashes on a world grid, drifting slowly.
  ctx.strokeStyle = 'rgba(220,255,248,0.5)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const rand = seededRandom(99);
  for (let i = 0; i < 90; i++) {
    const gx = Math.floor(cam.x / 260) * 260 + (rand() - 0.5) * 5200;
    const gy = Math.floor(cam.y / 260) * 260 + (rand() - 0.5) * 5200;
    const p = project(cam, gx, gy, 0);
    if (!p || p.y < cam.horizon + 4 || p.y > VIEW.height) continue;
    const len = clamp(26 * p.scale, 4, 46);
    ctx.beginPath();
    ctx.moveTo(p.x - len / 2, p.y);
    ctx.lineTo(p.x + len / 2, p.y);
    ctx.stroke();
  }
}

function drawIsland(ctx, cam, isle) {
  fillPolygon(ctx, projectPolygon(cam, isle.coast, 2), PALETTE.seaFoam);
  fillPolygon(ctx, projectPolygon(cam, isle.beach, 5), PALETTE.sand);
  fillPolygon(ctx, projectPolygon(cam, isle.grass, 10), PALETTE.grass);
  fillPolygon(ctx, projectPolygon(cam, isle.hill, 26), PALETTE.hill);
  strokePolygon(ctx, projectPolygon(cam, isle.beach, 6), 'rgba(255,255,255,0.75)', 3);
}

function drawHouse(ctx, cam, house) {
  const hw = house.w / 2;
  const hd = house.d / 2;
  const corners = [
    { x: house.x - hw, y: house.y - hd },
    { x: house.x + hw, y: house.y - hd },
    { x: house.x + hw, y: house.y + hd },
    { x: house.x - hw, y: house.y + hd },
  ];
  const base = corners.map((c) => project(cam, c.x, c.y, 12));
  const top = corners.map((c) => project(cam, c.x, c.y, 12 + house.h));
  if (base.some((p) => !p) || top.some((p) => !p)) return;
  const faces = [0, 1, 2, 3].map((i) => {
    const j = (i + 1) % 4;
    return { i, j, depth: (base[i].depth + base[j].depth) / 2 };
  }).sort((a, b) => b.depth - a.depth);
  for (const face of faces) {
    ctx.fillStyle = face.i % 2 === 0 ? house.wall : shade(house.wall, 0.86);
    ctx.beginPath();
    ctx.moveTo(base[face.i].x, base[face.i].y);
    ctx.lineTo(base[face.j].x, base[face.j].y);
    ctx.lineTo(top[face.j].x, top[face.j].y);
    ctx.lineTo(top[face.i].x, top[face.i].y);
    ctx.closePath();
    ctx.fill();
  }
  // Hip roof: ridge line raised above the eaves.
  const ridgeA = project(cam, house.x - hw * 0.55, house.y, 12 + house.h + house.w * 0.34);
  const ridgeB = project(cam, house.x + hw * 0.55, house.y, 12 + house.h + house.w * 0.34);
  if (!ridgeA || !ridgeB) return;
  ctx.fillStyle = house.roof;
  for (const [a, b, ridge] of [[top[0], top[1], ridgeB], [top[1], top[2], ridgeB],
                               [top[2], top[3], ridgeA], [top[3], top[0], ridgeA]]) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(ridge.x, ridge.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(18,51,61,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ridgeA.x, ridgeA.y);
  ctx.lineTo(ridgeB.x, ridgeB.y);
  ctx.stroke();
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function drawTree(ctx, cam, tree) {
  const base = project(cam, tree.x, tree.y, 12);
  const top = project(cam, tree.x, tree.y, 12 + tree.h);
  if (!base || !top) return;
  const r = clamp(30 * base.scale, 2, 42);
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = clamp(5 * base.scale, 1, 7);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y + r * 0.4);
  ctx.stroke();
  ctx.fillStyle = tree.tone > 0.5 ? '#2f9e57' : '#43b968';
  ctx.beginPath();
  ctx.arc(top.x, top.y, r, 0, Math.PI * 2);
  ctx.arc(top.x - r * 0.55, top.y + r * 0.35, r * 0.66, 0, Math.PI * 2);
  ctx.arc(top.x + r * 0.55, top.y + r * 0.35, r * 0.66, 0, Math.PI * 2);
  ctx.fill();
}

function drawLighthouse(ctx, cam, time) {
  const { x, y, h } = LANDMARKS.lighthouse;
  const baseW = 52;
  const bands = 5;
  for (let i = 0; i < bands; i++) {
    const z0 = 8 + (h / bands) * i;
    const z1 = 8 + (h / bands) * (i + 1);
    const w0 = baseW * (1 - i * 0.11);
    const w1 = baseW * (1 - (i + 1) * 0.11);
    const quad = [
      project(cam, x - w0, y, z0), project(cam, x + w0, y, z0),
      project(cam, x + w1, y, z1), project(cam, x - w1, y, z1),
    ];
    if (quad.some((p) => !p)) return;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.coral : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(quad[0].x, quad[0].y);
    for (let k = 1; k < 4; k++) ctx.lineTo(quad[k].x, quad[k].y);
    ctx.closePath();
    ctx.fill();
  }
  const lamp = project(cam, x, y, 8 + h + 26);
  if (!lamp) return;
  const glow = 26 + Math.sin(time * 2.4) * 7;
  const halo = ctx.createRadialGradient(lamp.x, lamp.y, 2, lamp.x, lamp.y, glow * 2.4);
  halo.addColorStop(0, 'rgba(255,220,120,0.95)');
  halo.addColorStop(1, 'rgba(255,220,120,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, glow * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.tealDark;
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, clamp(15 * lamp.scale, 3, 20), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(lamp.x, lamp.y, clamp(9 * lamp.scale, 2, 12), 0, Math.PI * 2);
  ctx.fill();
}

function drawWindmill(ctx, cam, mill, time) {
  const base = project(cam, mill.x, mill.y, 10);
  const top = project(cam, mill.x, mill.y, 10 + mill.h);
  if (!base || !top) return;
  const w = clamp(34 * base.scale, 2, 44);
  ctx.fillStyle = '#fff3da';
  ctx.beginPath();
  ctx.moveTo(base.x - w, base.y);
  ctx.lineTo(base.x + w, base.y);
  ctx.lineTo(top.x + w * 0.45, top.y);
  ctx.lineTo(top.x - w * 0.45, top.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(top.x - w * 0.62, top.y);
  ctx.lineTo(top.x + w * 0.62, top.y);
  ctx.lineTo(top.x, top.y - w * 0.85);
  ctx.closePath();
  ctx.fill();
  const hub = { x: top.x, y: top.y + w * 0.25 };
  const blade = clamp(mill.h * 0.52 * base.scale, 4, 120);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = clamp(7 * base.scale, 1.5, 9);
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = time * 0.9 + mill.phase + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(hub.x, hub.y);
    ctx.lineTo(hub.x + Math.cos(a) * blade, hub.y + Math.sin(a) * blade);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(hub.x, hub.y, clamp(8 * base.scale, 2, 10), 0, Math.PI * 2);
  ctx.fill();
}

function drawBridge(ctx, cam) {
  const b = LANDMARKS.bridge;
  const deck = [
    { x: b.x1 - 26, y: b.y1 + 18 }, { x: b.x1 + 26, y: b.y1 - 18 },
    { x: b.x2 + 26, y: b.y2 - 18 }, { x: b.x2 - 26, y: b.y2 + 18 },
  ];
  fillPolygon(ctx, projectPolygon(cam, deck, b.h), '#e8dcc4');
  strokePolygon(ctx, projectPolygon(cam, deck, b.h), PALETTE.coral, 3);
  for (let i = 1; i < 5; i++) {
    const t = i / 5;
    const x = b.x1 + (b.x2 - b.x1) * t;
    const y = b.y1 + (b.y2 - b.y1) * t;
    const top = project(cam, x, y, b.h);
    const foot = project(cam, x, y, 0);
    if (!top || !foot) continue;
    ctx.strokeStyle = '#b8a888';
    ctx.lineWidth = clamp(10 * top.scale, 1.5, 12);
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(foot.x, foot.y);
    ctx.stroke();
  }
}

function drawBoat(ctx, cam, boat, time) {
  const bob = Math.sin(time * 1.3 + boat.x * 0.01) * 3;
  const p = project(cam, boat.x, boat.y, 6 + bob);
  if (!p) return;
  const s = clamp(p.scale, 0.02, 1.1);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.lineTo(52, 0);
  ctx.lineTo(34, 20);
  ctx.lineTo(-34, 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -96);
  ctx.stroke();
  ctx.fillStyle = boat.sail;
  ctx.beginPath();
  ctx.moveTo(4, -94);
  ctx.lineTo(4, -8);
  ctx.lineTo(48, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-4, -88);
  ctx.lineTo(-4, -10);
  ctx.lineTo(-38, -10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCloud(ctx, cam, cloud) {
  const p = project(cam, cloud.x, cloud.y, cloud.z);
  if (!p || p.depth < 160) return;
  const r = Math.min(cloud.r * p.scale, 138);
  if (r < 6 || p.x < -r * 2.4 || p.x > VIEW.width + r * 2.4) return;
  const rand = seededRandom(cloud.seed);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  for (let i = 0; i < cloud.puffs; i++) {
    const px = p.x + (i - (cloud.puffs - 1) / 2) * r * 0.62;
    const py = p.y + (rand() - 0.5) * r * 0.34;
    const pr = r * (0.42 + rand() * 0.3);
    ctx.moveTo(px + pr, py);
    ctx.arc(px, py, pr, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(190,228,244,0.55)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.3, r * 1.25, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawRunway(ctx, cam, game) {
  const corners = runwayCorners();
  fillPolygon(ctx, projectPolygon(cam, corners, 7), '#3d4a52');
  strokePolygon(ctx, projectPolygon(cam, corners, 7), '#ffffff', 4);
  const cx = (corners[0].x + corners[2].x) / 2;
  const south = corners[0].y;
  const north = corners[2].y;
  // Threshold piano keys at the landing end.
  for (let i = 0; i < 6; i++) {
    const x = corners[0].x + 12 + i * 19;
    const bar = [
      { x, y: south + 16 }, { x: x + 11, y: south + 16 },
      { x: x + 11, y: south + 96 }, { x, y: south + 96 },
    ];
    fillPolygon(ctx, projectPolygon(cam, bar, 8), '#ffffff');
  }
  // Centreline dashes marching north.
  for (let y = south + 170; y < north - 80; y += 130) {
    const dash = [
      { x: cx - 5, y }, { x: cx + 5, y },
      { x: cx + 5, y: y + 66 }, { x: cx - 5, y: y + 66 },
    ];
    fillPolygon(ctx, projectPolygon(cam, dash, 8), '#ffe9a8');
  }
  // Edge lights and PAPI-style glide lights beside the threshold.
  for (let y = south; y <= north; y += 144) {
    for (const side of [-1, 1]) {
      const p = project(cam, cx + side * 72, y, 12);
      if (!p) continue;
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, clamp(6 * p.scale, 1.6, 7), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const plane = game.plane;
  const glide = plane.z - 6 - Math.max(0, (south - plane.y)) * 0.085;
  for (let i = 0; i < 4; i++) {
    const p = project(cam, cx - 104 - i * 26, south + 150, 14);
    if (!p) continue;
    ctx.fillStyle = glide > (i - 1.5) * 16 ? '#ffffff' : '#ff5040';
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp(9 * p.scale, 2, 10), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRing(ctx, cam, ring, state, time) {
  const segments = 36;
  const points = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const sideX = ring.ny;
    const sideY = -ring.nx;
    const x = ring.x + Math.cos(a) * ring.r * sideX;
    const y = ring.y + Math.cos(a) * ring.r * sideY;
    const z = ring.z + Math.sin(a) * ring.r;
    points.push(project(cam, x, y, z));
  }
  if (points.some((p) => !p)) return;
  const depth = points[0].depth;
  const width = clamp(15 * points[0].scale, 2.5, 26);
  if (state === 'next') {
    ctx.strokeStyle = 'rgba(255,181,46,' + (0.34 + Math.sin(time * 4) * 0.13) + ')';
    ctx.lineWidth = width * 2.5;
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
  for (let i = 0; i < segments; i++) {
    ctx.strokeStyle = state === 'done' ? 'rgba(160,220,200,0.55)'
      : i % 2 === 0 ? PALETTE.coral : '#ffffff';
    ctx.lineWidth = width;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(points[i].x, points[i].y);
    ctx.lineTo(points[i + 1].x, points[i + 1].y);
    ctx.stroke();
  }
  if (state === 'next' && depth < 2600) {
    const centre = project(cam, ring.x, ring.y, ring.z);
    if (centre) {
      ctx.fillStyle = PALETTE.amber;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      const r = clamp(13 * centre.scale, 4, 20);
      ctx.beginPath();
      ctx.arc(centre.x, centre.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function drawDropTarget(ctx, cam, target, state, time) {
  const points = [];
  const pulse = state === 'next' ? 1 + Math.sin(time * 3.4) * 0.05 : 1;
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2;
    points.push({ x: target.x + Math.cos(a) * target.r * pulse, y: target.y + Math.sin(a) * target.r * pulse });
  }
  const poly = projectPolygon(cam, points, 16);
  if (!poly) return;
  ctx.fillStyle = state === 'next' ? 'rgba(255,181,46,0.30)' : 'rgba(255,255,255,0.16)';
  fillPolygon(ctx, poly, ctx.fillStyle);
  strokePolygon(ctx, poly, state === 'next' ? PALETTE.amber : 'rgba(255,255,255,0.7)', state === 'next' ? 6 : 3);
  const centre = project(cam, target.x, target.y, 16);
  if (centre && state === 'next') {
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.arc(centre.x, centre.y, clamp(14 * centre.scale, 3, 16), 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawParcel(ctx, cam, parcel) {
  const p = project(cam, parcel.x, parcel.y, parcel.z);
  if (!p) return;
  const s = clamp(p.scale, 0.05, 1.6);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(s, s);
  if (!parcel.landed) {
    ctx.fillStyle = PALETTE.coral;
    ctx.beginPath();
    ctx.arc(0, -34, 34, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -34, 19, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-32, -34); ctx.lineTo(-11, -4);
    ctx.moveTo(32, -34); ctx.lineTo(11, -4);
    ctx.stroke();
  }
  ctx.fillStyle = '#c98d4e';
  ctx.fillRect(-14, -4, 28, 24);
  ctx.strokeStyle = '#8a5a28';
  ctx.lineWidth = 3;
  ctx.strokeRect(-14, -4, 28, 24);
  ctx.beginPath();
  ctx.moveTo(-14, 8); ctx.lineTo(14, 8);
  ctx.stroke();
  ctx.restore();
}

// Paint the whole world in depth order.
export function drawWorld(ctx, game, cam) {
  drawSkyAndSea(ctx, game, cam);
  const sortie = game.sortie;

  const islands = [...ISLANDS].sort((a, b) => {
    const da = Math.hypot(a.cx - cam.x, a.cy - cam.y);
    const db = Math.hypot(b.cx - cam.x, b.cy - cam.y);
    return db - da;
  });
  for (const isle of islands) drawIsland(ctx, cam, isle);
  drawRunway(ctx, cam, game);
  drawBridge(ctx, cam);

  if (sortie.phase === 'mail') {
    DROP_TARGETS.forEach((target, i) => {
      drawDropTarget(ctx, cam, target, i === sortie.dropIndex ? 'next' : i < sortie.dropIndex ? 'done' : 'later', game.time);
    });
  }

  // Standing objects share one far-to-near pass.
  const standing = [];
  for (const house of TOWN) standing.push({ x: house.x, y: house.y, draw: () => drawHouse(ctx, cam, house) });
  for (const tree of TREES) standing.push({ x: tree.x, y: tree.y, draw: () => drawTree(ctx, cam, tree) });
  for (const mill of LANDMARKS.windmills) standing.push({ x: mill.x, y: mill.y, draw: () => drawWindmill(ctx, cam, mill, game.time) });
  standing.push({ x: LANDMARKS.lighthouse.x, y: LANDMARKS.lighthouse.y, draw: () => drawLighthouse(ctx, cam, game.time) });
  for (const boat of LANDMARKS.boats) standing.push({ x: boat.x, y: boat.y, draw: () => drawBoat(ctx, cam, boat, game.time) });
  standing.sort((a, b) => Math.hypot(b.x - cam.x, b.y - cam.y) - Math.hypot(a.x - cam.x, a.y - cam.y));
  for (const item of standing) {
    if (Math.hypot(item.x - cam.x, item.y - cam.y) < 4600) item.draw();
  }

  if (sortie.phase === 'rings') {
    const order = RINGS.map((ring, i) => ({ ring, i }))
      .sort((a, b) => Math.hypot(b.ring.x - cam.x, b.ring.y - cam.y) - Math.hypot(a.ring.x - cam.x, a.ring.y - cam.y));
    for (const { ring, i } of order) {
      drawRing(ctx, cam, ring, i === sortie.ringIndex ? 'next' : i < sortie.ringIndex ? 'done' : 'later', game.time);
    }
  }
  for (const parcel of sortie.parcels) drawParcel(ctx, cam, parcel);

  // Wingtip vapour.
  for (const puff of game.plane.trail) {
    if (puff.age < 0.25) continue;
    const p = project(cam, puff.x, puff.y, puff.z);
    if (!p) continue;
    ctx.fillStyle = 'rgba(255,255,255,' + clamp(0.4 - puff.age * 0.16, 0, 0.4) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, clamp((8 + puff.age * 22) * p.scale, 1, 30), 0, Math.PI * 2);
    ctx.fill();
  }

  const clouds = [...CLOUDS].sort((a, b) =>
    Math.hypot(b.x - cam.x, b.y - cam.y) - Math.hypot(a.x - cam.x, a.y - cam.y));
  for (const cloud of clouds) drawCloud(ctx, cam, cloud);
}
