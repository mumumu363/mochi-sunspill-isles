// Title, pause, debrief and crash screens, painted over the living
// archipelago so the game never stops looking like a flight game.

import { VIEW, PALETTE } from './config.js';
import { sortieGrade } from './missions.js';

const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';

function text(ctx, value, x, y, size, colour = '#ffffff', align = 'center', weight = 800) {
  ctx.fillStyle = colour;
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

function card(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,63,74,0.92)';
  ctx.strokeStyle = PALETTE.amber;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 26);
  ctx.fill();
  ctx.stroke();
}

export function drawTitle(ctx, game) {
  card(ctx, 290, 92, 700, 392);
  text(ctx, 'MOCHI OVER THE', 640, 152, 40, PALETTE.panelEdge);
  text(ctx, 'SUNSPILL ISLES', 640, 212, 74, '#ffffff');
  text(ctx, 'Thread the rings - drop the mail - land her home', 640, 264, 25, PALETTE.amber);
  const lines = [
    'W / S throttle      Arrows pitch and roll      Mouse drag steers',
    'SPACE drop parcel   G gear   F flaps   C cockpit view',
    'Slow flight stalls. Fuel and hull are your budget.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 322 + i * 38, 23, 'rgba(255,255,255,0.92)', 'center', 600));
  const pulse = 0.72 + Math.sin(game.time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO FLY', 640, 448, 30, PALETTE.amber);
  ctx.globalAlpha = 1;
}

export function drawPause(ctx) {
  card(ctx, 440, 250, 400, 190);
  text(ctx, 'PAUSED', 640, 308, 52, '#ffffff');
  text(ctx, 'P to resume - R to restart the sortie', 640, 372, 23, PALETTE.amber);
}

function scoreRow(ctx, label, value, y) {
  text(ctx, label, 436, y, 26, 'rgba(255,255,255,0.92)', 'left', 700);
  text(ctx, String(value), 844, y, 29, '#ffffff', 'right');
}

export function drawDebrief(ctx, game) {
  const sortie = game.sortie;
  card(ctx, 300, 96, 680, 478);
  text(ctx, 'SORTIE COMPLETE', 640, 150, 52, '#ffffff');
  text(ctx, 'The mail is delivered and Mochi is home for tea.', 640, 194, 21, PALETTE.panelEdge, 'center', 600);
  scoreRow(ctx, 'Rings ' + sortie.ringsFlown + '/6, combo x' + sortie.bestCombo, sortie.ringScore, 244);
  scoreRow(ctx, 'Mail drops ' + sortie.dropsHit + '/3', sortie.mailScore, 288);
  scoreRow(ctx, 'Landing grade ' + (sortie.landingGrade || '-'), sortie.landingScore, 332);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(436, 366);
  ctx.lineTo(844, 366);
  ctx.stroke();
  scoreRow(ctx, 'TOTAL', sortie.score, 400);
  // Big grade medallion.
  ctx.fillStyle = PALETTE.amber;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(640, 468, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, sortieGrade(sortie), 640, 470, 50, PALETTE.ink);
  text(ctx, 'ENTER to fly again', 640, 540, 23, 'rgba(255,255,255,0.9)');
}

export function drawCrash(ctx, game) {
  const sortie = game.sortie;
  card(ctx, 320, 170, 640, 330);
  text(ctx, 'SORTIE OVER', 640, 232, 54, PALETTE.coral);
  // Wrap the reason by hand into two readable lines.
  const words = sortie.crashReason.split(' ');
  const lines = [''];
  for (const word of words) {
    if ((lines[lines.length - 1] + ' ' + word).length > 42) lines.push(word);
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + word).trim();
  }
  lines.forEach((line, i) => text(ctx, line, 640, 292 + i * 36, 26, '#ffffff', 'center', 600));
  text(ctx, 'Score banked: ' + sortie.score, 640, 292 + lines.length * 36 + 26, 27, PALETTE.amber);
  text(ctx, 'ENTER to try the sortie again', 640, 452, 25, 'rgba(255,255,255,0.9)');
}

export function drawLandingChecklist(ctx, game) {
  if (game.sortie.phase !== 'landing' || game.screen !== 'play') return;
  const plane = game.plane;
  const rows = [
    ['GEAR DOWN (G)', plane.gearDown],
    ['FLAPS SET (F)', plane.flaps],
    ['SPEED 62-88 KT', plane.speed >= 62 && plane.speed <= 88],
    ['RUNWAY 36 AHEAD', Math.abs(((plane.heading * 180) / Math.PI + 360) % 360) < 24 ||
      Math.abs(((plane.heading * 180) / Math.PI + 360) % 360 - 360) < 24],
  ];
  ctx.fillStyle = 'rgba(8,63,74,0.9)';
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(196, 388, 300, 150, 18);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'LANDING CHECK', 346, 412, 21, PALETTE.amber);
  rows.forEach(([label, ok], i) => {
    const y = 446 + i * 25;
    ctx.fillStyle = ok ? '#2ee66b' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(228, y, 9, 0, Math.PI * 2);
    ctx.fill();
    if (ok) {
      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(223, y);
      ctx.lineTo(227, y + 4);
      ctx.lineTo(234, y - 5);
      ctx.stroke();
    }
    text(ctx, label, 248, y, 20, ok ? '#ffffff' : 'rgba(255,255,255,0.75)', 'left', 700);
  });
}

export function drawScreens(ctx, game) {
  if (game.screen === 'title') drawTitle(ctx, game);
  else if (game.screen === 'pause') drawPause(ctx);
  else if (game.screen === 'complete') drawDebrief(ctx, game);
  else if (game.screen === 'crashed') drawCrash(ctx, game);
  drawLandingChecklist(ctx, game);
}
