// The little Sunspill mail plane, painted big in chase view: cream
// fuselage, coral wings with teal tips, a spinning prop disc, lit
// navigation lamps and Mochi the rice-cake pilot in the open cockpit.
// Cockpit view swaps the body for the cowl, prop and canopy frame.

import { VIEW, PALETTE, clamp } from './config.js';

function wingShape(ctx, side, droop) {
  ctx.beginPath();
  ctx.moveTo(side * 34, -6);
  ctx.quadraticCurveTo(side * 190, -26 - droop, side * 308, -2 - droop * 1.6);
  ctx.quadraticCurveTo(side * 322, 8 - droop * 1.6, side * 306, 22 - droop * 1.4);
  ctx.quadraticCurveTo(side * 180, 34, side * 40, 30);
  ctx.closePath();
}

export function drawChasePlane(ctx, game) {
  const plane = game.plane;
  const bob = Math.sin(game.time * 2.1) * 4 - plane.pitch * 26;
  const cx = VIEW.width / 2;
  const cy = 512 + bob;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.58);
  const squash = 1 - Math.abs(plane.pitch) * 0.1;
  ctx.scale(1, squash);

  // Soft shadow of the airframe on the sea far below is skipped here;
  // the vapour trail already grounds the plane in the world.

  // Main wings, coral with cream leading edge and teal tips.
  for (const side of [-1, 1]) {
    wingShape(ctx, side, side * Math.sin(plane.bank) * 10);
    ctx.fillStyle = PALETTE.coral;
    ctx.fill();
    ctx.strokeStyle = PALETTE.coralDark;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.save();
    wingShape(ctx, side, side * Math.sin(plane.bank) * 10);
    ctx.clip();
    ctx.fillStyle = PALETTE.teal;
    ctx.fillRect(side > 0 ? 252 : -330, -60, 80, 110);
    ctx.fillStyle = 'rgba(255,247,230,0.9)';
    ctx.fillRect(side > 0 ? 40 : -330, -34, 290, 13);
    // Aileron hinge line.
    ctx.strokeStyle = 'rgba(18,51,61,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side * 120, 16);
    ctx.lineTo(side * 296, 8 - side * Math.sin(plane.bank) * 14);
    ctx.stroke();
    ctx.restore();
    // Navigation lamp: red left, green right, always lit.
    ctx.fillStyle = side < 0 ? '#ff4040' : '#2ee66b';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(side * 312, 8 - side * Math.sin(plane.bank) * 15, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Tailplane and fin, close to the camera and chunky.
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.teal;
    ctx.beginPath();
    ctx.moveTo(side * 16, 108);
    ctx.quadraticCurveTo(side * 96, 92, side * 138, 112);
    ctx.quadraticCurveTo(side * 140, 130, side * 120, 134);
    ctx.quadraticCurveTo(side * 60, 140, side * 18, 132);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.tealDark;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.moveTo(-13, 132);
  ctx.quadraticCurveTo(-16, 52, 0, 30);
  ctx.quadraticCurveTo(16, 52, 13, 132);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.coralDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  // Sun mark on the fin.
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, 86, 11, 0, Math.PI * 2);
  ctx.fill();

  // Fuselage: a plump cream teardrop from tail to cowl.
  const body = ctx.createLinearGradient(-52, 0, 52, 0);
  body.addColorStop(0, '#f3dfC2');
  body.addColorStop(0.42, PALETTE.cream);
  body.addColorStop(1, '#e8cfA8');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.quadraticCurveTo(50, -96, 52, -30);
  ctx.quadraticCurveTo(52, 52, 30, 118);
  ctx.quadraticCurveTo(14, 146, 0, 146);
  ctx.quadraticCurveTo(-14, 146, -30, 118);
  ctx.quadraticCurveTo(-52, 52, -52, -30);
  ctx.quadraticCurveTo(-50, -96, 0, -118);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,51,61,0.45)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Coral cheatline along the spine.
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.ellipse(0, 58, 17, 62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Open cockpit with Mochi at the stick, scarf streaming.
  ctx.fillStyle = PALETTE.tealDark;
  ctx.beginPath();
  ctx.ellipse(0, -34, 37, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  const scarfWave = Math.sin(game.time * 7) * 7;
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.moveTo(8, -18);
  ctx.quadraticCurveTo(52, -2 + scarfWave, 84, 22 + scarfWave);
  ctx.quadraticCurveTo(48, 22, 12, 8);
  ctx.closePath();
  ctx.fill();
  // Mochi: white round head, tiny flight cap and goggles pushed up.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -42, 31, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18,51,61,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.beginPath();
  ctx.arc(0, -56, 30, Math.PI * 1.08, Math.PI * 1.92);
  ctx.quadraticCurveTo(0, -78, -29, -52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 14, -62, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(160,225,245,0.75)';
    ctx.beginPath();
    ctx.arc(side * 14, -62, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ink;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(side * 11, -40, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -30, 8, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,150,150,0.75)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 21, -31, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Windscreen glint ahead of the cockpit.
  ctx.fillStyle = 'rgba(170,230,250,0.55)';
  ctx.beginPath();
  ctx.ellipse(0, -88, 30, 17, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Engine cowl and the blurred prop disc beyond it.
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.ellipse(0, -112, 40, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 4;
  ctx.stroke();
  const blur = clamp(0.16 + plane.throttle * 0.2, 0.16, 0.38);
  ctx.fillStyle = 'rgba(240,248,255,' + blur + ')';
  ctx.beginPath();
  ctx.ellipse(0, -128, 118, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, -128, 118, 30, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = plane.propAngle + i * Math.PI;
    ctx.strokeStyle = 'rgba(90,60,35,0.85)';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 14, -128 + Math.sin(a) * 4);
    ctx.lineTo(Math.cos(a) * 112, -128 + Math.sin(a) * 27);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(0, -128, 13, 0, Math.PI * 2);
  ctx.fill();

  // Fixed gear legs and wheels when the gear is down.
  if (plane.gearDown) {
    for (const side of [-1, 1]) {
      ctx.strokeStyle = PALETTE.tealDark;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(side * 58, 26);
      ctx.lineTo(side * 76, 82);
      ctx.stroke();
      ctx.fillStyle = '#26313a';
      ctx.beginPath();
      ctx.ellipse(side * 78, 96, 15, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.arc(side * 78, 96, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Flap hint: a darker trailing edge strip when flaps are out.
  if (plane.flaps) {
    ctx.fillStyle = 'rgba(10,79,92,0.75)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 52, 30);
      ctx.lineTo(side * 210, 36);
      ctx.lineTo(side * 210, 48);
      ctx.lineTo(side * 52, 44);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCockpitFrame(ctx, game) {
  const plane = game.plane;
  const cx = VIEW.width / 2;
  // Cowl nose low in the middle, prop disc turning beyond it.
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(cx - 150, VIEW.height);
  ctx.quadraticCurveTo(cx - 128, 520, cx - 58, 486);
  ctx.quadraticCurveTo(cx, 468, cx + 58, 486);
  ctx.quadraticCurveTo(cx + 128, 520, cx + 150, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath();
  ctx.ellipse(cx, 528, 30, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.amber;
  ctx.beginPath();
  ctx.arc(cx, 470, 17, 0, Math.PI * 2);
  ctx.fill();
  const blur = clamp(0.12 + plane.throttle * 0.16, 0.12, 0.3);
  ctx.fillStyle = 'rgba(240,248,255,' + blur + ')';
  ctx.beginPath();
  ctx.ellipse(cx, 470, 265, 265, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(cx, 470, 265, 265, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 2; i++) {
    const a = plane.propAngle + i * Math.PI;
    ctx.strokeStyle = 'rgba(90,60,35,0.55)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 24, 470 + Math.sin(a) * 24);
    ctx.lineTo(cx + Math.cos(a) * 252, 470 + Math.sin(a) * 252);
    ctx.stroke();
  }
  // Canopy frame arcs at the edges of vision.
  ctx.strokeStyle = PALETTE.tealDark;
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(6, VIEW.height);
  ctx.quadraticCurveTo(26, 300, 210, 96);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(VIEW.width - 6, VIEW.height);
  ctx.quadraticCurveTo(VIEW.width - 26, 300, VIEW.width - 210, 96);
  ctx.stroke();
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(210, 96);
  ctx.quadraticCurveTo(cx, 34, VIEW.width - 210, 96);
  ctx.stroke();
  // Gunsight-style mail reticle: where a parcel would leave from.
  ctx.strokeStyle = 'rgba(255,181,46,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, 352, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 52, 352); ctx.lineTo(cx - 40, 352);
  ctx.moveTo(cx + 40, 352); ctx.lineTo(cx + 52, 352);
  ctx.moveTo(cx, 300); ctx.lineTo(cx, 312);
  ctx.stroke();
}
