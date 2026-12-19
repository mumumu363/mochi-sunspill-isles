// Flight HUD and lit instrument panel, sized to stay readable when
// the cover screenshot shrinks to a thumbnail: huge ALT and SPD
// numerals with tapes, a compass strip with the heading, mission
// banner, score and combo, and a panel of working gauges below.

import { VIEW, PALETTE, clamp, headingDegrees, compassLabel, wrapAngle } from './config.js';
import { radioAltitude } from './flight-model.js';
import { targetInfo } from './missions.js';

const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = '#ffffff', align = 'center', weight = 800) {
  ctx.fillStyle = colour;
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function drawCompass(ctx, game) {
  const deg = headingDegrees(game.plane.heading);
  panel(ctx, 440, 14, 400, 74);
  // Tape of compass points sliding under the lubber line.
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(452, 20, 376, 62, 12);
  ctx.clip();
  for (let h = Math.floor((deg - 90) / 15) * 15; h <= deg + 90; h += 15) {
    const heading = ((h % 360) + 360) % 360;
    const d = h - deg;
    const x = 640 + d * 2.05;
    const major = heading % 45 === 0;
    ctx.strokeStyle = major ? PALETTE.amber : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = major ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(x, 26);
    ctx.lineTo(x, major ? 44 : 38);
    ctx.stroke();
    if (major) text(ctx, compassLabel(heading), x, 60, 21, '#ffffff');
  }
  ctx.restore();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(640, 88);
  ctx.lineTo(628, 70);
  ctx.lineTo(652, 70);
  ctx.closePath();
  ctx.fill();
  panel(ctx, 862, 14, 118, 74);
  text(ctx, 'HDG', 921, 36, 19, PALETTE.panelEdge);
  text(ctx, String(deg).padStart(3, '0'), 921, 66, 38, '#ffffff');
}

function drawTape(ctx, x, label, value, unit, step, colour, warn) {
  panel(ctx, x, 118, 158, 300);
  text(ctx, label, x + 79, 146, 24, PALETTE.panelEdge);
  const centreY = 272;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x + 8, 166, 142, 212, 10);
  ctx.clip();
  const base = Math.round(value / step) * step;
  for (let i = -4; i <= 4; i++) {
    const v = base + i * step;
    if (v < 0) continue;
    const y = centreY - (v - value) * (52 / step);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 18, y);
    ctx.lineTo(x + 46, y);
    ctx.stroke();
    text(ctx, String(v), x + 102, y, 25, 'rgba(255,255,255,0.9)');
  }
  ctx.restore();
  // Current value in a bold window over the tape.
  ctx.fillStyle = warn ? PALETTE.coral : colour;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x + 14, centreY - 30, 130, 60, 12);
  ctx.fill();
  ctx.stroke();
  text(ctx, String(Math.round(value)), x + 79, centreY + 2, 42, '#ffffff');
  text(ctx, unit, x + 79, 398, 18, 'rgba(255,255,255,0.85)');
}

export function drawMissionBanner(ctx, game) {
  const sortie = game.sortie;
  const info = targetInfo(sortie, game.plane);
  panel(ctx, 352, 98, 576, 66);
  text(ctx, info.label, 640, 124, info.label.length > 18 ? 27 : 31, PALETTE.amber);
  const km = (info.dist / 1000).toFixed(1);
  text(ctx, km + ' km', 640, 150, 19, '#ffffff');
  // Direction arrow relative to the nose.
  const rel = wrapAngle(info.bearing - game.plane.heading);
  ctx.save();
  ctx.translate(392, 131);
  ctx.rotate(rel);
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(0, -21);
  ctx.lineTo(13, 14);
  ctx.lineTo(0, 6);
  ctx.lineTo(-13, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  if (sortie.combo > 1 && sortie.phase === 'rings') {
    text(ctx, 'COMBO x' + sortie.combo, 848, 131, 23, PALETTE.amber);
  }
  // Score, top right, always in view.
  panel(ctx, 1046, 14, 220, 74);
  text(ctx, 'SCORE', 1156, 36, 19, PALETTE.panelEdge);
  text(ctx, String(sortie.score).padStart(6, '0'), 1156, 66, 36, '#ffffff');
  // Sortie clock, top left.
  const elapsed = Math.max(0, (sortie.finishedAt || game.time) - sortie.startedAt);
  const mm = Math.floor(elapsed / 60);
  const ss = Math.floor(elapsed % 60);
  panel(ctx, 14, 14, 150, 74);
  text(ctx, 'TIME', 89, 36, 19, PALETTE.panelEdge);
  text(ctx, mm + ':' + String(ss).padStart(2, '0'), 89, 66, 36, '#ffffff');
}

function gauge(ctx, cx, cy, r, label, drawFace) {
  ctx.fillStyle = '#0b2e38';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
  ctx.clip();
  drawFace();
  ctx.restore();
  text(ctx, label, cx, cy + r + 13, 15, PALETTE.panelEdge);
}

function drawArtificialHorizon(ctx, game, cx, cy, r) {
  const plane = game.plane;
  gauge(ctx, cx, cy, r, 'HORIZON', () => {
    ctx.translate(cx, cy);
    ctx.rotate(-plane.bank);
    const pitchPx = plane.pitch * 26;
    ctx.fillStyle = '#3fa9d9';
    ctx.fillRect(-r * 1.5, -r * 1.5 + pitchPx, r * 3, r * 1.5);
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-r * 1.5, pitchPx, r * 3, r * 1.5);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r, pitchPx);
    ctx.lineTo(r, pitchPx);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (const dy of [-22, 22]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, pitchPx + dy);
      ctx.lineTo(r * 0.42, pitchPx + dy);
      ctx.stroke();
    }
  });
  // Fixed aircraft symbol over the moving horizon.
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy);
  ctx.lineTo(cx - r * 0.2, cy);
  ctx.lineTo(cx - r * 0.2, cy + 9);
  ctx.moveTo(cx + r * 0.62, cy);
  ctx.lineTo(cx + r * 0.2, cy);
  ctx.lineTo(cx + r * 0.2, cy + 9);
  ctx.stroke();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBarGauge(ctx, x, y, w, label, fraction, colour, valueText) {
  text(ctx, label, x, y, 17, PALETTE.panelEdge, 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x + 74, y - 11, w, 22, 8);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x + 74, y - 11, Math.max(10, w * clamp(fraction, 0, 1)), 22, 8);
  ctx.fill();
  text(ctx, valueText, x + 84 + w, y, 19, '#ffffff', 'left');
}

function lamp(ctx, x, y, label, on, colour) {
  ctx.fillStyle = on ? colour : 'rgba(255,255,255,0.16)';
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, 104, 34, 9);
  ctx.fill();
  ctx.stroke();
  text(ctx, label, x + 52, y + 18, 17, on ? PALETTE.ink : 'rgba(255,255,255,0.65)');
}

export function drawInstrumentPanel(ctx, game) {
  const plane = game.plane;
  const top = game.view === 'cockpit' ? 548 : 584;
  ctx.fillStyle = 'rgba(8,63,74,0.94)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(96, top, 1088, VIEW.height - top + 24, 22);
  ctx.fill();
  ctx.stroke();
  const cy = top + 52;
  drawArtificialHorizon(ctx, game, 196, cy, 44);

  // Throttle quadrant with a moving lever.
  text(ctx, 'THR', 292, top + 20, 16, PALETTE.panelEdge);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(278, top + 32, 28, 74, 9);
  ctx.fill();
  const leverY = top + 32 + (1 - plane.throttle) * 74;
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.roundRect(266, leverY - 10, 52, 20, 8);
  ctx.fill();
  text(ctx, Math.round(plane.throttle * 100) + '%', 292, top + 122, 17, '#ffffff');

  drawBarGauge(ctx, 356, top + 34, 190, 'FUEL', plane.fuel / 100,
    plane.fuel < 22 ? PALETTE.coral : PALETTE.amber, Math.round(plane.fuel) + '%');
  drawBarGauge(ctx, 356, top + 74, 190, 'HULL', plane.hull / 100,
    plane.hull < 35 ? PALETTE.coral : '#2ee66b', Math.round(plane.hull) + '%');
  const vs = Math.round(plane.verticalSpeed * 60);
  text(ctx, 'V/S ' + (vs >= 0 ? '+' : '') + vs, 356, top + 112, 19, '#ffffff', 'left');
  text(ctx, 'RADIO ALT ' + Math.round(radioAltitude(plane)) + ' FT', 520, top + 112, 19, '#ffffff', 'left');

  lamp(ctx, 736, top + 24, 'GEAR', plane.gearDown, '#2ee66b');
  lamp(ctx, 736, top + 68, 'FLAPS', plane.flaps, PALETTE.amber);
  lamp(ctx, 856, top + 24, 'STALL', plane.stalled, '#ff5040');
  lamp(ctx, 856, top + 68, 'MAIL', game.sortie.phase === 'mail', PALETTE.amber);

  // Wind sock readout: direction the air pushes parcels.
  const windDeg = headingDegrees(Math.atan2(game.wind.x, game.wind.y));
  text(ctx, 'WIND', 1036, top + 26, 16, PALETTE.panelEdge);
  ctx.save();
  ctx.translate(1036, top + 62);
  ctx.rotate(wrapAngle(Math.atan2(game.wind.x, game.wind.y) - plane.heading));
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(11, 14);
  ctx.lineTo(0, 6);
  ctx.lineTo(-11, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, String(windDeg).padStart(3, '0') + ' / ' + Math.round(Math.hypot(game.wind.x, game.wind.y) * 2) + ' KT',
    1036, top + 106, 17, '#ffffff');
}

export function drawHud(ctx, game) {
  const plane = game.plane;
  drawCompass(ctx, game);
  drawTape(ctx, 14, 'ALT', plane.z, 'FEET', 100, PALETTE.teal, radioAltitude(plane) < 90);
  drawTape(ctx, VIEW.width - 172, 'SPD', plane.speed, 'KNOTS', 20, PALETTE.coral, plane.stalled);
  drawMissionBanner(ctx, game);
  drawInstrumentPanel(ctx, game);

  // Phase progress pips under the banner.
  const sortie = game.sortie;
  const total = sortie.phase === 'rings' ? 6 : sortie.phase === 'mail' ? 3 : 1;
  const done = sortie.phase === 'rings' ? sortie.ringsFlown
    : sortie.phase === 'mail' ? sortie.dropIndex
    : sortie.phase === 'complete' ? 1 : 0;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < done ? PALETTE.amber : 'rgba(255,255,255,0.85)';
    ctx.strokeStyle = PALETTE.tealDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(640 + (i - (total - 1) / 2) * 34, 188, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (game.time < sortie.messageUntil && sortie.message) {
    panel(ctx, 340, 206, 600, 52);
    text(ctx, sortie.message, 640, 233, 25, '#ffffff');
  }
  if (plane.stalled && game.screen === 'play') {
    const blink = Math.sin(game.time * 9) > -0.2;
    if (blink) {
      ctx.fillStyle = 'rgba(224,60,45,0.92)';
      ctx.beginPath();
      ctx.roundRect(520, 272, 240, 56, 14);
      ctx.fill();
      text(ctx, 'STALL!', 640, 301, 36, '#ffffff');
    }
  }
  if (sortie.flash > 0) {
    ctx.fillStyle = 'rgba(255,205,80,' + sortie.flash * 0.16 + ')';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
