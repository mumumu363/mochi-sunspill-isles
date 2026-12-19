// Mochi over the Sunspill Isles: one mail sortie over a bright
// archipelago. Thread six rings, drop three parcels, land on runway
// 36. This file owns the game state, the frame step, the draw order
// and the staged screenshot scenes; flight, missions, world, painters
// and sound each live in their own module.

import { VIEW, clamp, lerp, wrapAngle } from './config.js';
import { RINGS, DROP_TARGETS, RUNWAY } from './islands-world.js';
import { createPlane, stepPlane } from './flight-model.js';
import {
  createSortie, checkRing, dropParcel, stepParcels, judgeTouchdown, crash,
} from './missions.js';
import { createInput, attachInput, readFlightInput, drainActions } from './input.js';
import { makeCamera, drawWorld } from './render-sky-terrain.js';
import { drawChasePlane, drawCockpitFrame } from './render-aircraft.js';
import { drawHud } from './render-hud.js';
import { drawScreens } from './render-screens.js';
import { createSound, startSound, updateSound, playChime } from './sound.js';

export function createGame() {
  const plane = createPlane();
  return {
    screen: 'title',
    view: 'chase',
    plane,
    sortie: createSortie(),
    input: createInput(),
    sound: createSound(),
    wind: { x: 3.2, y: -1.4 },
    camHeading: plane.heading,
    time: 0,
    lastEvent: '',
  };
}

export function resetSortie(game) {
  game.plane = createPlane();
  game.sortie = createSortie();
  game.sortie.startedAt = game.time;
  game.camHeading = game.plane.heading;
  game.view = 'chase';
  game.screen = 'play';
}

function handleActions(game) {
  for (const action of drainActions(game.input)) {
    if (action === 'confirm') {
      if (game.screen === 'title') resetSortie(game);
      else if (game.screen === 'complete' || game.screen === 'crashed') resetSortie(game);
    } else if (action === 'restart' && game.screen !== 'title') {
      resetSortie(game);
    } else if (action === 'pause') {
      if (game.screen === 'play') game.screen = 'pause';
      else if (game.screen === 'pause') game.screen = 'play';
    } else if (game.screen === 'play' && action === 'drop') {
      if (dropParcel(game.sortie, game.plane, game.time)) playChime(game.sound, 'drop');
    } else if (game.screen === 'play' && action === 'gear') {
      game.plane.gearDown = !game.plane.gearDown;
      playChime(game.sound, 'click');
    } else if (game.screen === 'play' && action === 'flaps') {
      game.plane.flaps = !game.plane.flaps;
      playChime(game.sound, 'click');
    } else if (action === 'camera' && game.screen === 'play') {
      game.view = game.view === 'chase' ? 'cockpit' : 'chase';
      playChime(game.sound, 'click');
    }
  }
}

// Gentle autopilot for the title backdrop: hold altitude, circle the
// harbour, look inviting.
function attractInput(game) {
  const plane = game.plane;
  const toHarbour = Math.atan2(0 - plane.x, 0 - plane.y);
  const err = wrapAngle(toHarbour - plane.heading);
  return {
    pitch: clamp((450 - plane.z) / 160, -0.6, 0.6),
    roll: clamp(err * 1.4, -0.75, 0.75),
    throttleDelta: plane.throttle < 0.6 ? 0.4 : 0,
  };
}

export function stepGame(game, dt) {
  game.time += dt;
  handleActions(game);
  const sortie = game.sortie;
  if (sortie.flash > 0) sortie.flash = Math.max(0, sortie.flash - dt * 1.8);

  if (game.screen === 'title') {
    stepPlane(game.plane, attractInput(game), dt, game.wind);
  } else if (game.screen === 'play') {
    const prev = { x: game.plane.x, y: game.plane.y, z: game.plane.z };
    const contact = stepPlane(game.plane, readFlightInput(game.input), dt, game.wind);
    const ringEvent = checkRing(sortie, game.plane, prev, game.time);
    if (ringEvent === 'through') playChime(game.sound, 'ring');
    if (ringEvent === 'centre') playChime(game.sound, 'centre');
    const mailBefore = sortie.mailScore;
    stepParcels(sortie, dt, game.wind, game.time);
    if (sortie.mailScore > mailBefore) playChime(game.sound, 'delivered');
    if (contact) {
      const outcome = judgeTouchdown(sortie, game.plane, contact, game.time);
      game.lastEvent = outcome;
      if (outcome === 'landed') {
        game.screen = 'complete';
        playChime(game.sound, 'landed');
      } else if (outcome === 'crashed') {
        game.screen = 'crashed';
        playChime(game.sound, 'crash');
      }
    }
    if (game.plane.hull <= 0 && game.screen === 'play') {
      crash(sortie, 'The little plane has taken one knock too many.', game.time);
      game.screen = 'crashed';
      playChime(game.sound, 'crash');
    }
    if (game.plane.fuel <= 0 && game.screen === 'play' && sortie.phase !== 'landing') {
      sortie.message = 'Fuel dry! Glide for runway 36 on Runway Isle.';
      sortie.messageUntil = game.time + 4;
      sortie.phase = 'landing';
    }
  } else if (game.screen === 'complete' || game.screen === 'crashed') {
    // Roll to a stop / settle while the debrief is up.
    game.plane.speed = lerp(game.plane.speed, 0, clamp(dt * 0.8, 0, 1));
    game.plane.propAngle += dt * game.plane.speed * 0.12;
    game.plane.x += Math.sin(game.plane.heading) * game.plane.speed * 0.3 * dt;
    game.plane.y += Math.cos(game.plane.heading) * game.plane.speed * 0.3 * dt;
  }

  // Camera heading lags the nose a little so turns feel flown.
  const lag = game.view === 'cockpit' ? 1 : clamp(dt * 3.2, 0, 1);
  game.camHeading += wrapAngle(game.plane.heading - game.camHeading) * lag;
  updateSound(game.sound, game.plane, game.screen === 'play' || game.screen === 'title');
}

export function drawGame(ctx, game) {
  const cam = makeCamera(game);
  drawWorld(ctx, game, cam);
  if (game.view === 'chase') drawChasePlane(ctx, game);
  else drawCockpitFrame(ctx, game);
  drawHud(ctx, game);
  drawScreens(ctx, game);
}

// Deterministic scenes for the four screenshots, staged through the
// same state the game itself uses, then drawn by drawGame.
export function stageShot(game, scene, time) {
  game.time = time;
  const plane = game.plane;
  const sortie = game.sortie;
  sortie.startedAt = time - 96;
  if (scene === 'cover') {
    // Ring 3 of 6 over Lighthouse Rock, banked toward the hoop, the
    // harbour town and runway isle spread out beyond.
    game.screen = 'play';
    game.view = 'chase';
    sortie.phase = 'rings';
    sortie.ringIndex = 2;
    sortie.ringsFlown = 2;
    sortie.combo = 3;
    sortie.score = 2450;
    sortie.message = '';
    sortie.messageUntil = 0;
    const ring = RINGS[2];
    plane.x = ring.x - ring.nx * 560 + 215;
    plane.y = ring.y - ring.ny * 560 - 95;
    plane.z = ring.z + 36;
    plane.heading = Math.atan2(ring.nx, ring.ny) + 0.1;
    plane.bank = -0.34;
    plane.pitch = 0.08;
    plane.speed = 118;
    plane.throttle = 0.68;
    plane.fuel = 82;
    plane.hull = 100;
    plane.verticalSpeed = 6;
    plane.propAngle = 0.7;
  } else if (scene === 'cockpit') {
    // Final approach to runway 36, gear and flaps out, checklist lit.
    game.screen = 'play';
    game.view = 'cockpit';
    sortie.phase = 'landing';
    sortie.ringsFlown = 6;
    sortie.dropIndex = 3;
    sortie.dropsHit = 3;
    sortie.score = 4680;
    sortie.message = '';
    sortie.messageUntil = 0;
    plane.x = RUNWAY.cx - 24;
    plane.y = RUNWAY.cy - RUNWAY.length / 2 - 540;
    plane.z = 112;
    plane.heading = 0.02;
    plane.bank = 0.03;
    plane.pitch = -0.12;
    plane.speed = 76;
    plane.throttle = 0.34;
    plane.gearDown = true;
    plane.flaps = true;
    plane.fuel = 41;
    plane.hull = 88;
    plane.verticalSpeed = -7;
    plane.propAngle = 0.35;
  } else if (scene === 'mail') {
    // Low over the harbour town, parcel under its parachute, target
    // circle glowing on the square below.
    game.screen = 'play';
    game.view = 'chase';
    sortie.phase = 'mail';
    sortie.ringIndex = 6;
    sortie.ringsFlown = 6;
    sortie.dropIndex = 0;
    sortie.score = 3620;
    sortie.message = 'Parcel away!';
    sortie.messageUntil = time + 3;
    const target = DROP_TARGETS[0];
    plane.x = target.x - 440;
    plane.y = target.y - 1150;
    plane.z = 332;
    plane.heading = 0.2;
    plane.bank = 0.38;
    plane.pitch = 0.05;
    plane.speed = 96;
    plane.throttle = 0.55;
    plane.fuel = 63;
    plane.hull = 100;
    plane.verticalSpeed = 2;
    plane.propAngle = 2.6;
    sortie.parcels = [{
      x: target.x - 430, y: target.y - 640, z: 288,
      vx: 8, vy: 10, vz: -15, landed: false, scored: 0,
    }];
  } else if (scene === 'debrief') {
    // Parked on runway 36 under the sortie debrief, instruments lit.
    game.screen = 'complete';
    game.view = 'chase';
    sortie.phase = 'complete';
    sortie.ringsFlown = 6;
    sortie.bestCombo = 4;
    sortie.dropIndex = 3;
    sortie.dropsHit = 3;
    sortie.ringScore = 3350;
    sortie.mailScore = 1500;
    sortie.landingScore = 1200;
    sortie.landingGrade = 'S';
    sortie.score = 6050;
    sortie.finishedAt = time;
    sortie.message = '';
    sortie.messageUntil = 0;
    plane.x = RUNWAY.cx;
    plane.y = RUNWAY.cy + 60;
    plane.z = 12;
    plane.heading = 0;
    plane.bank = 0;
    plane.pitch = 0;
    plane.speed = 0;
    plane.throttle = 0.08;
    plane.gearDown = true;
    plane.flaps = true;
    plane.fuel = 34;
    plane.hull = 92;
    plane.verticalSpeed = 0;
    plane.propAngle = 0.4;
  }
  game.camHeading = plane.heading;
  return game;
}

// Browser boot. Guarded so Node can import the game for screenshots
// and headless play tests without a DOM.
if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game');
  if (canvas) {
    const game = createGame();
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    if (shot) stageShot(game, shot, 2.4);
    attachInput(game.input, canvas, () => startSound(game.sound));
    const ctx = canvas.getContext('2d');
    function resize() {
      const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
      canvas.width = VIEW.width;
      canvas.height = VIEW.height;
      canvas.style.width = Math.floor(VIEW.width * scale) + 'px';
      canvas.style.height = Math.floor(VIEW.height * scale) + 'px';
    }
    window.addEventListener('resize', resize);
    resize();
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!shot) stepGame(game, dt);
      drawGame(ctx, game);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
}
