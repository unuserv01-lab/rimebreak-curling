// Canvas painting: night-sky backdrop with aurora, pine ridge and
// cabins, a scratched ice sheet with the house, granite stones with
// team handles, sweepers, brush trails and impact sparks.

import { H, HOUSE, SHEET, STONE_R, TEAMS, W, clamp } from './config.js';

const FONT = '"Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif';

export function font(size, weight = 700, italic = false) {
  return `${italic ? 'italic ' : ''}${weight} ${size}px ${FONT}`;
}

// Deterministic pseudo-random so the ice scratches never shimmer.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx, rink, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, SHEET.top + 30);
  sky.addColorStop(0, rink.sky[0]);
  sky.addColorStop(0.6, rink.sky[1]);
  sky.addColorStop(1, rink.sky[2]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, SHEET.top + 34);

  // Aurora ribbons drifting slowly.
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    const baseY = 26 + band * 22;
    for (let x = -40; x <= W + 40; x += 40) {
      const y = baseY + Math.sin(x / 260 + time / 2600 + band * 1.7) * 16;
      if (x === -40) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 26 - band * 6;
    ctx.strokeStyle = rink.aurora;
    ctx.stroke();
  }
  ctx.restore();

  // Stars.
  const rnd = seeded(1234);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * 110;
    const tw = 0.5 + 0.5 * Math.sin(time / 700 + i * 2.3);
    ctx.globalAlpha = 0.25 + tw * 0.6;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  if (rink.sun) {
    const sun = ctx.createRadialGradient(190, 128, 8, 190, 128, 90);
    sun.addColorStop(0, 'rgba(255,240,200,0.95)');
    sun.addColorStop(0.35, rink.sun);
    sun.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(190, 128, 90, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRidge(ctx, 0.55, '#0d2f45', 96, 7);
  drawRidge(ctx, 1, '#082238', 122, 13);
  drawCabins(ctx);
}

function drawRidge(ctx, scale, colour, baseY, seed) {
  const rnd = seeded(seed * 977);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, SHEET.top + 34);
  let x = 0;
  while (x < W) {
    const peakW = 60 + rnd() * 130;
    const peakH = (26 + rnd() * 54) * scale;
    ctx.lineTo(x + peakW / 2, baseY - peakH + 40);
    ctx.lineTo(x + peakW, baseY + 30);
    x += peakW;
  }
  ctx.lineTo(W, SHEET.top + 34);
  ctx.closePath();
  ctx.fill();

  // Pine silhouettes along the ridge foot.
  ctx.fillStyle = 'rgba(4,26,38,0.9)';
  const pines = seeded(seed * 331);
  for (let i = 0; i < 70; i++) {
    const px = pines() * W;
    const ph = 14 + pines() * 26;
    const py = SHEET.top + 30;
    ctx.beginPath();
    ctx.moveTo(px, py - ph);
    ctx.lineTo(px - ph * 0.32, py);
    ctx.lineTo(px + ph * 0.32, py);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCabins(ctx) {
  const cabins = [
    { x: 118, y: 132, s: 1 },
    { x: 1096, y: 136, s: 0.85 },
    { x: 640, y: 140, s: 0.7 },
  ];
  for (const c of cabins) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.scale(c.s, c.s);
    ctx.fillStyle = '#10283c';
    ctx.fillRect(-26, -16, 52, 22);
    ctx.beginPath();
    ctx.moveTo(-32, -16);
    ctx.lineTo(0, -34);
    ctx.lineTo(32, -16);
    ctx.closePath();
    ctx.fillStyle = '#0a1e30';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,205,110,0.95)';
    ctx.fillRect(-16, -10, 9, 9);
    ctx.fillRect(6, -10, 9, 9);
    ctx.restore();
  }
}

export function drawSheet(ctx, rink) {
  const ice = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  ice.addColorStop(0, rink.ice[0]);
  ice.addColorStop(0.5, rink.ice[1]);
  ice.addColorStop(1, rink.ice[2]);
  ctx.fillStyle = ice;
  ctx.fillRect(0, SHEET.top, W, SHEET.bottom - SHEET.top);

  // Pebble texture: faint speckle baked from a seeded pattern.
  const rnd = seeded(4242);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W;
    const y = SHEET.top + rnd() * (SHEET.bottom - SHEET.top);
    ctx.fillRect(x, y, 2, 1);
  }
  // Skate scratches.
  ctx.strokeStyle = 'rgba(140,180,205,0.28)';
  ctx.lineWidth = 1;
  const scr = seeded(777);
  for (let i = 0; i < 64; i++) {
    const x = scr() * W;
    const y = SHEET.top + scr() * (SHEET.bottom - SHEET.top);
    const len = 30 + scr() * 150;
    const ang = (scr() - 0.5) * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // Club watermark on the empty ice.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#2c5a78';
  ctx.textAlign = 'center';
  ctx.font = font(30, 800);
  const words = rink.club.split(' ');
  ctx.fillText(words.slice(0, -2).join(' '), 188, SHEET.centreY - 6);
  ctx.font = font(17, 700);
  ctx.fillText(words.slice(-2).join(' '), 178, SHEET.centreY + 24);
  ctx.beginPath();
  ctx.moveTo(118, SHEET.centreY - 74);
  ctx.lineTo(150, SHEET.centreY - 108);
  ctx.lineTo(176, SHEET.centreY - 84);
  ctx.lineTo(196, SHEET.centreY - 104);
  ctx.lineTo(222, SHEET.centreY - 74);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#2c5a78';
  ctx.stroke();
  ctx.restore();

  drawHouse(ctx);
  drawLines(ctx);

  // Boards top and bottom with sponsor ticks.
  for (const y of [SHEET.top - 8, SHEET.bottom]) {
    ctx.fillStyle = '#0d2c46';
    ctx.fillRect(0, y, W, 8);
    ctx.fillStyle = rink.accent;
    for (let x = 24; x < W; x += 128) ctx.fillRect(x, y, 26, 8);
  }
}

function ring(ctx, r, fill) {
  ctx.beginPath();
  ctx.arc(SHEET.buttonX, SHEET.buttonY, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawHouse(ctx) {
  ctx.save();
  ctx.shadowColor = 'rgba(30,80,120,0.35)';
  ctx.shadowBlur = 18;
  ring(ctx, HOUSE.twelve, '#1c5fc4');
  ctx.restore();
  ring(ctx, HOUSE.eight, '#f4f9fc');
  ring(ctx, HOUSE.four, '#d92b20');
  ring(ctx, HOUSE.button, '#f4f9fc');
  // Ring outlines and a scuffed sheen.
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(20,60,100,0.35)';
  for (const r of [HOUSE.twelve, HOUSE.eight, HOUSE.four, HOUSE.button]) {
    ctx.beginPath();
    ctx.arc(SHEET.buttonX, SHEET.buttonY, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  const sheen = ctx.createRadialGradient(
    SHEET.buttonX - 90, SHEET.buttonY - 110, 30,
    SHEET.buttonX, SHEET.buttonY, HOUSE.twelve,
  );
  sheen.addColorStop(0, 'rgba(255,255,255,0.30)');
  sheen.addColorStop(0.6, 'rgba(255,255,255,0)');
  ring(ctx, HOUSE.twelve, sheen);
}

function drawLines(ctx) {
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(40,90,130,0.45)';
  // Centre line.
  ctx.beginPath();
  ctx.moveTo(0, SHEET.centreY);
  ctx.lineTo(W, SHEET.centreY);
  ctx.stroke();
  // Tee line and back line.
  for (const x of [SHEET.teeX, SHEET.backX]) {
    ctx.beginPath();
    ctx.moveTo(x, SHEET.top);
    ctx.lineTo(x, SHEET.bottom);
    ctx.stroke();
  }
  // Hog line, loud red with a label.
  ctx.fillStyle = '#d92b20';
  ctx.fillRect(SHEET.hogX - 3, SHEET.top, 6, SHEET.bottom - SHEET.top);
  ctx.save();
  ctx.translate(SHEET.hogX - 12, SHEET.bottom - 66);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = 'rgba(190,40,30,0.75)';
  ctx.font = font(17, 800);
  ctx.textAlign = 'left';
  ctx.fillText('HOG LINE', 0, 0);
  ctx.restore();
  // Hacks.
  ctx.fillStyle = '#274b63';
  roundRect(ctx, 34, SHEET.centreY - 52, 16, 34, 4);
  ctx.fill();
  roundRect(ctx, 34, SHEET.centreY + 18, 16, 34, 4);
  ctx.fill();
}

export function drawStone(ctx, s, opts = {}) {
  const team = TEAMS[s.team];
  ctx.save();
  ctx.translate(s.x, s.y);
  // Contact shadow.
  ctx.beginPath();
  ctx.ellipse(3, 6, STONE_R + 3, STONE_R * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,50,80,0.30)';
  ctx.fill();
  // Granite body.
  const body = ctx.createRadialGradient(-7, -8, 4, 0, 0, STONE_R + 2);
  body.addColorStop(0, '#f2f5f7');
  body.addColorStop(0.55, '#c3ccd4');
  body.addColorStop(0.85, '#7e8b96');
  body.addColorStop(1, '#57636d');
  ctx.beginPath();
  ctx.arc(0, 0, STONE_R, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(40,55,68,0.65)';
  ctx.stroke();
  // Speckle.
  const rnd = seeded(s.id * 131);
  ctx.fillStyle = 'rgba(70,85,98,0.5)';
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 12 + rnd() * 7;
    ctx.fillRect(Math.cos(a) * r, Math.sin(a) * r, 2, 2);
  }
  // Team handle: a glossy capsule that turns with the stone.
  ctx.rotate(s.angle);
  const handle = ctx.createLinearGradient(0, -9, 0, 9);
  handle.addColorStop(0, team.light);
  handle.addColorStop(0.45, team.main);
  handle.addColorStop(1, team.dark);
  ctx.fillStyle = handle;
  roundRect(ctx, -15, -8, 30, 16, 8);
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, -12, -6, 18, 5, 2.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = '#eef3f6';
  ctx.fill();
  ctx.restore();

  if (opts.ring) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(s.x, s.y, STONE_R + 7, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = opts.ring;
    ctx.setLineDash([7, 6]);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawTrail(ctx, stone) {
  if (!stone || stone.trail.length < 2) return;
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < stone.trail.length; i++) {
    const a = stone.trail[i - 1];
    const b = stone.trail[i];
    const t = i / stone.trail.length;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineWidth = 3 + t * 13;
    ctx.strokeStyle = b.sweep
      ? `rgba(120,225,255,${0.10 + t * 0.4})`
      : `${team.glow}${0.05 + t * 0.3})`;
    ctx.stroke();
  }
  ctx.restore();
}

// Two little sweepers skating ahead of the stone, brushes down. The
// brush trail is a fan of pale streaks on the ice.
export function drawSweepers(ctx, stone, sweeping, time) {
  if (!stone || !stone.moving) return;
  const team = TEAMS[stone.team];
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 12) return;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  const px = -uy;
  const py = ux;

  if (sweeping) {
    ctx.save();
    for (let i = 0; i < 9; i++) {
      const spread = (i - 4) * 7;
      const wob = Math.sin(time / 40 + i * 1.9) * 5;
      ctx.beginPath();
      ctx.moveTo(stone.x + ux * 26 + px * spread, stone.y + uy * 26 + py * spread);
      ctx.lineTo(
        stone.x + ux * 96 + px * (spread * 1.7 + wob),
        stone.y + uy * 96 + py * (spread * 1.7 + wob),
      );
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(170,235,255,${0.5 - Math.abs(i - 4) * 0.07})`;
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 62 + px * side * 40;
    const by = stone.y + uy * 62 + py * side * 40;
    const bob = Math.sin(time / 90 + side * 2) * (sweeping ? 3.5 : 1.5);
    ctx.save();
    ctx.translate(bx, by + bob);
    ctx.rotate(Math.atan2(uy, ux) + side * 0.5);
    // Shadow.
    ctx.beginPath();
    ctx.ellipse(2, 16, 20, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,50,80,0.28)';
    ctx.fill();
    // Legs in a skating stride.
    ctx.strokeStyle = '#14273a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    const stride = Math.sin(time / 110 + side) * 9;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-12 - stride, 18);
    ctx.moveTo(0, 4);
    ctx.lineTo(10 + stride, 18);
    ctx.stroke();
    // Jacket.
    const jacket = ctx.createLinearGradient(0, -22, 0, 8);
    jacket.addColorStop(0, team.light);
    jacket.addColorStop(1, team.dark);
    ctx.fillStyle = jacket;
    roundRect(ctx, -13, -24, 26, 32, 10);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-13, -8, 26, 5);
    // Head with team cap.
    ctx.beginPath();
    ctx.arc(3, -32, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f2c49b';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(3, -35, 10, Math.PI, Math.PI * 2);
    ctx.fillStyle = team.main;
    ctx.fill();
    ctx.fillRect(8, -37, 12, 4);
    // Arms to the brush, brush head on the ice toward the stone.
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(-16, 8);
    ctx.stroke();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(-34, 20);
    ctx.stroke();
    ctx.fillStyle = '#ffd23c';
    roundRect(ctx, -48, 16, 26, 9, 3);
    ctx.fill();
    ctx.restore();
  }
}

export function drawAim(ctx, preview, target, colour) {
  if (!preview) return;
  ctx.save();
  ctx.lineCap = 'round';
  const pts = preview.points;
  for (let i = 1; i < pts.length; i++) {
    ctx.beginPath();
    ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
    ctx.lineTo(pts[i].x, pts[i].y);
    ctx.lineWidth = 4;
    ctx.strokeStyle = i % 2 ? 'rgba(20,40,60,0.75)' : 'rgba(255,255,255,0.9)';
    ctx.setLineDash([1, 0]);
    ctx.stroke();
  }
  // Rest marker / contact burst.
  const mark = preview.contact || preview.rest;
  ctx.beginPath();
  ctx.arc(mark.x, mark.y, 15, 0, Math.PI * 2);
  ctx.lineWidth = 3;
  ctx.strokeStyle = colour;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mark.x - 22, mark.y);
  ctx.lineTo(mark.x + 22, mark.y);
  ctx.moveTo(mark.x, mark.y - 22);
  ctx.lineTo(mark.x, mark.y + 22);
  ctx.lineWidth = 2;
  ctx.stroke();
  if (target) {
    ctx.beginPath();
    ctx.arc(target.x, target.y, STONE_R + 5, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ffd23c';
    ctx.setLineDash([8, 6]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  ctx.save();
  for (const p of particles) {
    const t = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = t;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * t + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export { roundRect };
