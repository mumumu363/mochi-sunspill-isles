// Arcade flight model with real discipline: throttle sets the speed
// you settle at, pitch trades speed for height, bank turns you at a
// rate the speed allows, and slow flight stalls. Fuel and hull turn
// every sortie into a budget the pilot has to manage.

import { FLIGHT, clamp, lerp, wrapAngle } from './config.js';
import { terrainHeight, onRunway } from './islands-world.js';

export function createPlane() {
  return {
    x: 0,
    y: 350,
    z: 430,               // altitude, feet-ish metres above the sea
    heading: 0,           // radians, 0 = north, clockwise
    pitch: 0,             // -1 dive .. 1 climb, pilot's held input
    bank: 0,              // radians of roll, positive = right wing down
    speed: 112,           // knots
    throttle: FLIGHT.cruiseThrottle,
    verticalSpeed: 0,     // feet per second
    gearDown: false,
    flaps: false,
    fuel: 100,
    hull: 100,
    propAngle: 0,
    stalled: false,
    grounded: false,
    trail: [],
  };
}

// input: { pitch, roll, throttleDelta } each -1..1 held this frame.
export function stepPlane(plane, input, dt, wind) {
  plane.throttle = clamp(plane.throttle + input.throttleDelta * dt * 0.55, 0, 1);

  // Roll answers at every speed; a touch slower when very fast.
  const rollAuthority = plane.speed > 140 ? 0.78 : 1;
  const targetBank = input.roll * FLIGHT.maxBank;
  plane.bank = lerp(plane.bank, targetBank, clamp(dt * 3.4 * rollAuthority, 0, 1));

  // Pitch eases toward the held input; the stall drops the nose for you.
  plane.stalled = plane.speed < FLIGHT.stallSpeed && !plane.grounded;
  const pitchTarget = plane.stalled ? -0.55 : input.pitch;
  plane.pitch = lerp(plane.pitch, pitchTarget, clamp(dt * 2.6, 0, 1));

  // Speed settles where throttle, drag and the climb balance out.
  const flapDrag = plane.flaps ? 16 : 0;
  const gearDrag = plane.gearDown ? 9 : 0;
  const settle = 38 + plane.throttle * 128 - flapDrag - gearDrag - plane.pitch * 34;
  plane.speed = lerp(plane.speed, clamp(settle, 24, FLIGHT.maxSpeed), clamp(dt * 0.55, 0, 1));

  // Turn: bank does the work, speed widens the circle.
  const turn = Math.sin(plane.bank) * FLIGHT.turnRate * (105 / Math.max(60, plane.speed));
  plane.heading = wrapAngle(plane.heading + turn * dt);

  // Climb needs speed; below the stall the wing stops holding you up.
  const lift = clamp((plane.speed - 34) / 46, 0, 1.15);
  plane.verticalSpeed = plane.pitch * FLIGHT.maxClimb * lift -
    (plane.stalled ? 15 : 0) - Math.abs(Math.sin(plane.bank)) * 2.2;
  // Ground effect: close to the surface with gear down, the wing
  // cushions the sink so a flare settles instead of slamming.
  const radioAlt = plane.z - terrainHeight(plane.x, plane.y);
  if (plane.gearDown && radioAlt < 30 && plane.pitch > -0.72) {
    plane.verticalSpeed = Math.max(plane.verticalSpeed, -8.5);
  }
  plane.z += plane.verticalSpeed * dt;

  const metresPerSecond = plane.speed * 0.62;
  plane.x += Math.sin(plane.heading) * metresPerSecond * dt + wind.x * dt;
  plane.y += Math.cos(plane.heading) * metresPerSecond * dt + wind.y * dt;

  // Soft world edge: a gentle headwind of common sense pushes you back.
  const range = Math.hypot(plane.x, plane.y);
  if (range > FLIGHT.worldRadius) {
    const push = (range - FLIGHT.worldRadius) * 0.4 * dt;
    plane.x -= (plane.x / range) * push;
    plane.y -= (plane.y / range) * push;
  }

  plane.fuel = clamp(plane.fuel - plane.throttle * FLIGHT.fuelBurn * dt, 0, 100);
  if (plane.fuel <= 0) plane.throttle = 0;
  plane.propAngle += dt * (6 + plane.throttle * 46);

  // Wingtip vapour trail, kept short and cheap.
  plane.trail.push({ x: plane.x, y: plane.y, z: plane.z, age: 0 });
  for (const puff of plane.trail) puff.age += dt;
  while (plane.trail.length > 42) plane.trail.shift();

  return groundContact(plane);
}

// Returns null in free flight, or a contact report the mission layer
// turns into a landing grade, a bounce, or a readable crash.
export function groundContact(plane) {
  const ground = terrainHeight(plane.x, plane.y);
  if (plane.z > ground + 4) {
    plane.grounded = false;
    return null;
  }
  const sink = -plane.verticalSpeed;
  const report = {
    onRunway: onRunway(plane.x, plane.y),
    overSea: ground === 0,
    sink,
    speed: plane.speed,
    bank: Math.abs(plane.bank),
    headingError: Math.abs(wrapAngle(plane.heading)),
    gearDown: plane.gearDown,
  };
  plane.z = ground + 4;
  plane.grounded = true;
  return report;
}

export function radioAltitude(plane) {
  return Math.max(0, plane.z - terrainHeight(plane.x, plane.y));
}
