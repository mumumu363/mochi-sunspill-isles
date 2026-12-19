// One sortie, three different jobs: thread six rings, drop three
// mail parcels on the isles, then bring the little plane home to the
// runway and land it well. Each phase scores, and the debrief grades
// the whole flight S to C.

import { SCORE, clamp } from './config.js';
import { RINGS, DROP_TARGETS, RUNWAY, distanceTo, bearingTo } from './islands-world.js';

export const PHASES = ['rings', 'mail', 'landing', 'complete', 'crashed'];

export function createSortie() {
  return {
    phase: 'rings',
    ringIndex: 0,
    ringsFlown: 0,
    combo: 1,
    bestCombo: 1,
    lastRingAt: 0,
    dropIndex: 0,
    dropsHit: 0,
    parcels: [],
    score: 0,
    ringScore: 0,
    mailScore: 0,
    landingScore: 0,
    landingGrade: '',
    message: 'Thread the glowing rings!',
    messageUntil: 6,
    flash: 0,
    startedAt: 0,
    finishedAt: 0,
    crashReason: '',
  };
}

export function currentTarget(sortie, plane) {
  if (sortie.phase === 'rings') {
    const ring = RINGS[sortie.ringIndex];
    return { x: ring.x, y: ring.y, z: ring.z, label: 'RING ' + (sortie.ringIndex + 1) + '/' + RINGS.length };
  }
  if (sortie.phase === 'mail') {
    const drop = DROP_TARGETS[sortie.dropIndex];
    return { x: drop.x, y: drop.y, z: 0, label: 'DROP: ' + drop.name.toUpperCase() };
  }
  if (sortie.phase === 'landing') {
    return { x: RUNWAY.cx, y: RUNWAY.cy - RUNWAY.length / 2, z: 0, label: 'LAND ON RUNWAY 36' };
  }
  return { x: plane.x, y: plane.y, z: plane.z, label: '' };
}

export function targetInfo(sortie, plane) {
  const target = currentTarget(sortie, plane);
  const dist = distanceTo(plane.x, plane.y, target.x, target.y);
  const bearing = bearingTo(plane.x, plane.y, target.x, target.y);
  return { ...target, dist, bearing };
}

function say(sortie, text, now, seconds = 3.2) {
  sortie.message = text;
  sortie.messageUntil = now + seconds;
}

// Ring threading: crossing the ring's plane inside its hoop scores,
// dead centre pays more and keeps the combo climbing.
export function checkRing(sortie, plane, prev, now) {
  if (sortie.phase !== 'rings') return null;
  const ring = RINGS[sortie.ringIndex];
  const before = (prev.x - ring.x) * ring.nx + (prev.y - ring.y) * ring.ny;
  const after = (plane.x - ring.x) * ring.nx + (plane.y - ring.y) * ring.ny;
  if (before === 0 || Math.sign(before) === Math.sign(after)) return null;
  const miss = Math.hypot(plane.x - ring.x, plane.y - ring.y, (plane.z - ring.z) * 0.9);
  if (miss > ring.r) {
    sortie.combo = 1;
    say(sortie, 'Missed the hoop - circle back!', now);
    return 'miss';
  }
  const centred = miss < ring.r * 0.38;
  const quick = now - sortie.lastRingAt < 26 && sortie.ringsFlown > 0;
  sortie.combo = clamp(sortie.combo + (centred || quick ? 1 : 0), 1, 5);
  sortie.bestCombo = Math.max(sortie.bestCombo, sortie.combo);
  const gained = SCORE.ringBase + (centred ? SCORE.ringCentreBonus : 0) +
    (sortie.combo - 1) * 100;
  sortie.score += gained;
  sortie.ringScore += gained;
  sortie.ringsFlown += 1;
  sortie.ringIndex += 1;
  sortie.lastRingAt = now;
  sortie.flash = 1;
  plane.fuel = clamp(plane.fuel + SCORE.ringFuelGift, 0, 100);
  if (sortie.ringIndex >= RINGS.length) {
    sortie.phase = 'mail';
    say(sortie, 'All rings! Now drop the mail - SPACE over each target.', now, 5);
  } else {
    say(sortie, (centred ? 'Dead centre! +' : 'Through! +') + gained, now);
  }
  return centred ? 'centre' : 'through';
}

export function dropParcel(sortie, plane, now) {
  if (sortie.phase !== 'mail') return false;
  if (sortie.parcels.some((p) => !p.landed)) return false;
  sortie.parcels.push({
    x: plane.x, y: plane.y, z: plane.z - 8,
    vx: Math.sin(plane.heading) * plane.speed * 0.15,
    vy: Math.cos(plane.heading) * plane.speed * 0.15,
    vz: -4,
    landed: false,
    scored: 0,
  });
  say(sortie, 'Parcel away!', now, 1.6);
  return true;
}

// Parcels drift with the wind under a little parachute; where they
// settle against the target circle decides the mail score.
export function stepParcels(sortie, dt, wind, now) {
  for (const parcel of sortie.parcels) {
    if (parcel.landed) continue;
    parcel.vz = Math.max(parcel.vz - 30 * dt, -21);
    parcel.vx += (wind.x * 1.6 - parcel.vx) * dt * 1.5;
    parcel.vy += (wind.y * 1.6 - parcel.vy) * dt * 1.5;
    parcel.x += parcel.vx * dt;
    parcel.y += parcel.vy * dt;
    parcel.z += parcel.vz * dt;
    if (parcel.z <= 6) {
      parcel.z = 6;
      parcel.landed = true;
      const target = DROP_TARGETS[sortie.dropIndex];
      const miss = distanceTo(parcel.x, parcel.y, target.x, target.y);
      let gained = 0;
      if (miss < target.r * 0.45) gained = SCORE.mailBullseye;
      else if (miss < target.r) gained = SCORE.mailNear;
      else if (miss < target.r * 1.9) gained = SCORE.mailFar;
      parcel.scored = gained;
      sortie.score += gained;
      sortie.mailScore += gained;
      if (gained > 0) sortie.dropsHit += 1;
      sortie.flash = gained > 0 ? 1 : 0.3;
      sortie.dropIndex += 1;
      if (sortie.dropIndex >= DROP_TARGETS.length) {
        sortie.phase = 'landing';
        say(sortie, 'Mail delivered! Gear G, flaps F, land on runway 36.', now, 5.5);
      } else {
        say(sortie, gained >= SCORE.mailBullseye ? 'Bullseye delivery! +' + gained
          : gained > 0 ? 'Delivered! +' + gained
          : 'Splash... that one missed. Next drop!', now, 3.4);
      }
    }
  }
}

// Touchdown judgement: gentle, aligned, gear down and not too fast
// earns the S. Anything violent reads clearly as what happened.
export function judgeTouchdown(sortie, plane, contact, now) {
  if (sortie.phase !== 'landing' || !contact.onRunway) {
    if (contact.overSea) return crash(sortie, 'Ditched in the sea. The mail is soggy, Mochi is fine.', now);
    if (contact.sink > 13 || contact.bank > 0.65) {
      return crash(sortie, 'Clipped the island hard. Hull crumpled, pride dented.', now);
    }
    plane.hull = clamp(plane.hull - 22, 0, 100);
    plane.z += 46;
    plane.speed = Math.max(plane.speed, 74);
    say(sortie, 'Bounced off the grass! Climb away and use the runway.', now, 3.6);
    return 'bounce';
  }
  if (!contact.gearDown) return crash(sortie, 'Belly landing! Gear was still up (G).', now);
  if (contact.sink > 16) return crash(sortie, 'Slammed in too hard. Flare earlier, sink slower.', now);
  if (contact.bank > 0.7) return crash(sortie, 'Wingtip strike on touchdown. Wings level!', now);

  let points = 100;
  if (contact.sink < 4) points += 34; else if (contact.sink < 7) points += 24; else if (contact.sink < 11) points += 12;
  if (contact.speed >= 62 && contact.speed <= 88) points += 33;
  else if (contact.speed <= 104) points += 18;
  if (contact.headingError < 0.12) points += 33; else if (contact.headingError < 0.3) points += 18;
  const grade = points >= 185 ? 'S' : points >= 158 ? 'A' : points >= 132 ? 'B' : 'C';
  sortie.landingGrade = grade;
  sortie.landingScore = SCORE['landing' + grade];
  sortie.score += sortie.landingScore;
  sortie.phase = 'complete';
  sortie.finishedAt = now;
  say(sortie, 'Touchdown! Landing grade ' + grade, now, 6);
  return 'landed';
}

export function crash(sortie, reason, now) {
  sortie.phase = 'crashed';
  sortie.crashReason = reason;
  sortie.finishedAt = now;
  return 'crashed';
}

export function sortieGrade(sortie) {
  if (sortie.phase === 'crashed') return '-';
  const total = sortie.score;
  if (total >= 5200) return 'S';
  if (total >= 4200) return 'A';
  if (total >= 3000) return 'B';
  return 'C';
}
