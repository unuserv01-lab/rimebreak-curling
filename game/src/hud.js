// Scoreboard, bottom control bar, menu / measure / help overlays.
// Buttons register their rectangles into state.buttons so input.js can
// hit-test clicks against exactly what was drawn.

import {
  DIFFICULTIES, H, MODES, RINKS, SHOT_TYPES, TEAMS, W, clamp,
} from './config.js';
import { font, roundRect } from './render.js';

function panel(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

export function drawLogo(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // Speed lines into a stone glyph.
  ctx.strokeStyle = '#ffd23c';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-58, -34 + i * 11);
    ctx.lineTo(-26 - i * 6, -34 + i * 11);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -26, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#e8eef2';
  ctx.fill();
  ctx.fillStyle = '#e33b2e';
  roundRect(ctx, -11, -31, 22, 9, 4);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(40, 900, true);
  ctx.fillText('RIMEBREAK', -62, 22);
  ctx.fillStyle = '#ffd23c';
  ctx.font = font(21, 800);
  ctx.fillText('C U R L I N G', -60, 48);
  ctx.restore();
}

function teamCard(ctx, state, teamId, x, alignRight) {
  const team = TEAMS[teamId];
  const w = 330;
  const y = 14;
  const h = 92;
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, team.dark);
  grad.addColorStop(0.55, team.main);
  grad.addColorStop(1, team.dark);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + (alignRight ? 26 : 0), y);
  ctx.lineTo(x + w - (alignRight ? 0 : 26), y);
  ctx.lineTo(x + w - (alignRight ? 26 : 0), y + h);
  ctx.lineTo(x + (alignRight ? 0 : 26), y + h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.stroke();
  ctx.restore();

  const label = state.labels[teamId];
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = alignRight ? 'right' : 'left';
  const nameX = alignRight ? x + w - 108 : x + 108;
  ctx.font = font(38, 900, true);
  ctx.fillText(team.name, nameX, y + 44);
  ctx.font = font(17, 800);
  ctx.globalAlpha = 0.9;
  ctx.fillText(label, nameX, y + 68);
  ctx.globalAlpha = 1;

  // Big score at the inner edge.
  ctx.textAlign = 'center';
  ctx.font = font(62, 900, true);
  const scoreX = alignRight ? x + 52 : x + w - 52;
  ctx.fillText(String(state.score[teamId]), scoreX, y + 68);

  // Stones remaining as pips.
  const left = state.perEnd - state.thrown[teamId];
  for (let i = 0; i < state.perEnd; i++) {
    const px = alignRight
      ? x + w - 118 - i * 17
      : x + 118 + i * 17;
    ctx.beginPath();
    ctx.arc(px, y + 82, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < left ? '#ffffff' : 'rgba(255,255,255,0.25)';
    ctx.fill();
  }
  ctx.font = font(16, 800);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = alignRight ? 'left' : 'right';
  ctx.fillText(`${left}/${state.perEnd}`, alignRight ? x + 92 : x + w - 92, y + 88);

  if (state.hammer === teamId) {
    ctx.fillStyle = '#ffd23c';
    ctx.font = font(15, 900);
    ctx.textAlign = 'center';
    ctx.fillText('HAMMER', alignRight ? x + 52 : x + w - 52, y + 90);
  }
  drawMascot(ctx, teamId, alignRight ? x + w - 44 : x + 44, y + 46);
}

// Simple geometric mascots: fox head and orca head.
function drawMascot(ctx, teamId, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (teamId === 0) {
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath();
    ctx.moveTo(-22, -26);
    ctx.lineTo(-8, -8);
    ctx.lineTo(8, -8);
    ctx.lineTo(22, -26);
    ctx.lineTo(16, 12);
    ctx.lineTo(0, 28);
    ctx.lineTo(-16, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.lineTo(14, 8);
    ctx.lineTo(0, 28);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#14273a';
    ctx.beginPath();
    ctx.arc(-8, -2, 3, 0, Math.PI * 2);
    ctx.arc(8, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 20, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#10283c';
    ctx.beginPath();
    ctx.ellipse(0, 0, 27, 19, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(20, -8);
    ctx.lineTo(34, -24);
    ctx.lineTo(30, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-6, 8, 17, 9, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(4, -8, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.beginPath();
    ctx.arc(-14, -3, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawScoreboard(ctx, state) {
  drawLogo(ctx, 84, 58, 0.72);
  teamCard(ctx, state, 0, 218, false);
  teamCard(ctx, state, 1, 732, true);

  // End indicator in the middle.
  panel(ctx, 556, 14, 168, 92, 'rgba(6,24,42,0.92)', 'rgba(255,255,255,0.5)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = font(19, 900);
  ctx.fillText(state.extraEnd ? 'EXTRA END' : 'END', 640, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = font(52, 900, true);
  ctx.fillText(
    `${String(state.end).padStart(2, '0')} / ${state.totalEnds}`,
    640, 90,
  );

  // Mode tag and icon buttons.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = font(18, 800);
  ctx.fillText(state.modeTag, 1264, 128);
  const icons = [
    { id: 'mute', glyph: state.muted ? '🔇' : '🔊', x: 1096 },
    { id: 'help', glyph: '?', x: 1158 },
    { id: 'pause', glyph: '❚❚', x: 1220 },
  ];
  for (const icon of icons) {
    panel(ctx, icon.x, 16, 48, 48, 'rgba(6,24,42,0.88)', 'rgba(255,255,255,0.45)');
    ctx.fillStyle = '#ffffff';
    ctx.font = font(24, 900);
    ctx.textAlign = 'center';
    ctx.fillText(icon.glyph, icon.x + 24, 49);
    state.buttons.push({ id: icon.id, x: icon.x, y: 16, w: 48, h: 48 });
  }
}

function optionButton(ctx, state, id, x, y, w, h, label, active, sub) {
  panel(
    ctx, x, y, w, h,
    active ? '#ffd23c' : 'rgba(10,34,56,0.92)',
    active ? '#fff3b0' : 'rgba(255,255,255,0.35)',
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = active ? '#14273a' : '#ffffff';
  ctx.font = font(sub ? 24 : 27, 900, true);
  ctx.fillText(label, x + w / 2, y + (sub ? 32 : h / 2 + 10));
  if (sub) {
    ctx.font = font(16, 700);
    ctx.globalAlpha = 0.85;
    ctx.fillText(sub, x + w / 2, y + 56);
    ctx.globalAlpha = 1;
  }
  state.buttons.push({ id, x, y, w, h });
}

export function drawControlBar(ctx, state) {
  ctx.fillStyle = '#071c30';
  ctx.fillRect(0, 626, W, H - 626);
  ctx.fillStyle = TEAMS[state.turn].main;
  ctx.fillRect(0, 626, W, 4);

  if (state.phase === 'aim') {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fd8ff';
    ctx.font = font(16, 800);
    ctx.fillText('SHOT CALL', 22, 652);
    SHOT_TYPES.forEach((shot, i) => {
      optionButton(
        ctx, state, `shot:${shot.id}`,
        22 + i * 168, 660, 156, 48,
        shot.name, state.shotType === shot.id,
      );
    });

    ctx.fillStyle = '#9fd8ff';
    ctx.font = font(16, 800);
    ctx.fillText('CURL', 548, 652);
    optionButton(ctx, state, 'curl:-1', 548, 660, 62, 48, '↩', state.curlDir === -1);
    optionButton(ctx, state, 'curl:1', 618, 660, 62, 48, '↪', state.curlDir === 1);

    ctx.fillStyle = '#9fd8ff';
    ctx.font = font(16, 800);
    ctx.fillText('POWER', 706, 652);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(26, 900, true);
    ctx.fillText(`${Math.round(state.power * 100)}%`, 1018, 654);
    // Power track.
    panel(ctx, 706, 664, 312, 30, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.3)');
    const grad = ctx.createLinearGradient(706, 0, 1018, 0);
    grad.addColorStop(0, '#19b8a6');
    grad.addColorStop(0.55, '#ffd23c');
    grad.addColorStop(1, '#e33b2e');
    ctx.fillStyle = grad;
    roundRect(ctx, 709, 667, 306 * clamp(state.power, 0, 1), 24, 8);
    ctx.fill();
    state.buttons.push({ id: 'power', x: 706, y: 660, w: 312, h: 40 });

    optionButton(ctx, state, 'deliver', 1042, 652, 216, 58, 'DELIVER', true, 'SPACE');
  } else if (state.phase === 'slide') {
    const team = TEAMS[state.turn];
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(20, 800);
    ctx.fillText(
      `${team.name} / STONE ${state.thrown[state.turn]}`,
      96, 660,
    );
    ctx.font = font(34, 900, true);
    ctx.fillText(state.shotType.toUpperCase(), 96, 700);
    ctx.fillStyle = '#9fd8ff';
    ctx.font = font(16, 800);
    ctx.fillText('POWER', 330, 660);
    ctx.fillText('CURL', 450, 660);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(30, 900, true);
    ctx.fillText(`${Math.round(state.power * 100)}%`, 330, 698);
    ctx.fillText(state.curlDir < 0 ? 'LEFT' : 'RIGHT', 450, 698);

    const sweeping = state.sweeping && state.sweepEnergy > 0;
    panel(
      ctx, 580, 646, 330, 58,
      sweeping ? '#ffd23c' : 'rgba(255,255,255,0.10)',
      'rgba(255,255,255,0.4)',
    );
    ctx.textAlign = 'center';
    ctx.fillStyle = sweeping ? '#14273a' : '#ffffff';
    ctx.font = font(36, 900, true);
    ctx.fillText(sweeping ? '/// SWEEPING!' : 'HOLD TO SWEEP', 745, 686);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#9fd8ff';
    ctx.font = font(16, 800);
    ctx.fillText('SWEEP ENERGY', 940, 660);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd23c';
    ctx.fillText('HOLD SPACE', 1258, 660);
    panel(ctx, 940, 668, 318, 26, 'rgba(255,255,255,0.12)', 'rgba(255,255,255,0.3)');
    ctx.fillStyle = '#57d7ff';
    roundRect(ctx, 943, 671, 312 * clamp(state.sweepEnergy, 0, 1), 20, 7);
    ctx.fill();
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(28, 900, true);
    ctx.fillText(state.barMessage || '', W / 2, 682);
  }
}

export function drawBanner(ctx, text, sub, colour = '#ffd23c') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = font(64, 900, true);
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(6,24,42,0.85)';
  ctx.strokeText(text, W / 2, 330);
  ctx.fillStyle = colour;
  ctx.fillText(text, W / 2, 330);
  if (sub) {
    ctx.font = font(26, 800);
    ctx.lineWidth = 6;
    ctx.strokeText(sub, W / 2, 372);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, W / 2, 372);
  }
  ctx.restore();
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  drawLogo(ctx, W / 2, 120, 1.5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(25, 700);
  ctx.fillText(
    'Draw it, guard it, smash it out — then sweep like your life depends on it.',
    W / 2, 232,
  );

  ctx.fillStyle = '#9fd8ff';
  ctx.font = font(18, 900);
  ctx.fillText('MODE  (G)', W / 2, 282);
  MODES.forEach((mode, i) => {
    optionButton(
      ctx, state, `mode:${mode.id}`,
      W / 2 - 372 + i * 256, 294, 240, 64,
      mode.name, state.mode === mode.id,
      mode.id === 'circuit' ? '3 matches · 2 ends each' : `${mode.ends} ends · 8 stones`,
    );
  });

  ctx.fillStyle = '#9fd8ff';
  ctx.font = font(18, 900);
  ctx.fillText('OPPONENT  (D)', W / 2, 396);
  DIFFICULTIES.forEach((diff, i) => {
    optionButton(
      ctx, state, `diff:${diff.id}`,
      W / 2 - 372 + i * 256, 408, 240, 56,
      diff.name, state.difficulty === diff.id,
    );
  });

  ctx.fillStyle = '#9fd8ff';
  ctx.font = font(18, 900);
  ctx.fillText('RINK  (R)', W / 2, 500);
  RINKS.forEach((rink, i) => {
    optionButton(
      ctx, state, `rink:${rink.id}`,
      W / 2 - 372 + i * 256, 512, 240, 64,
      rink.name, state.rink.id === rink.id,
      rink.id === 'polar' ? 'True ice · honest curl'
        : rink.id === 'cinder' ? 'Fast ice · big bend'
          : 'Heavy ice · holds its line',
    );
  });

  optionButton(ctx, state, 'start', W / 2 - 190, 606, 380, 72, '▶  START MATCH', true, 'ENTER');
}

export function drawMeasure(ctx, state) {
  const result = state.endResult;
  if (!result) return;
  panel(ctx, 330, 470, 620, 132, 'rgba(6,24,42,0.94)', '#ffd23c');
  ctx.textAlign = 'center';
  if (result.team === -1) {
    ctx.fillStyle = '#ffffff';
    ctx.font = font(42, 900, true);
    ctx.fillText('BLANK END — NO SCORE', W / 2, 528);
    ctx.font = font(21, 700);
    ctx.fillStyle = '#9fd8ff';
    ctx.fillText('Hammer stays put. The house decides nothing this time.', W / 2, 562);
  } else {
    const team = TEAMS[result.team];
    ctx.fillStyle = team.light;
    ctx.font = font(46, 900, true);
    ctx.fillText(
      `${team.name} SCORE ${result.points}`,
      W / 2, 530,
    );
    ctx.font = font(21, 700);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(
      result.points === 1
        ? 'One counting stone, measured to the button.'
        : `${result.points} counting stones inside their best.`,
      W / 2, 564,
    );
  }
  optionButton(
    ctx, state, 'next',
    W / 2 - 150, 618, 300, 54,
    state.matchOver ? 'SEE RESULT' : 'NEXT END', true, 'ENTER',
  );
}

export function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(4,18,34,0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 300, 90, 680, 540, 'rgba(8,30,52,0.98)', 'rgba(255,255,255,0.4)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23c';
  ctx.font = font(40, 900, true);
  ctx.fillText('HOW TO PLAY', 348, 152);
  const rows = [
    ['1 / 2 / 3', 'Shot call: Draw, Take-out, Guard'],
    ['Click ice', 'Aim — the dotted line previews the curl'],
    ['← →', 'Power (Shift for fine steps)'],
    ['Q / E', 'Curl left / right'],
    ['SPACE', 'Deliver the stone'],
    ['Hold SPACE', 'Sweep: less friction, less bend, longer slide'],
    ['F', 'Fast-forward the AI delivery'],
    ['M · H · P', 'Mute · Help · Pause'],
    ['', ''],
    ['Scoring', 'Closest stone scores; one point per stone'],
    ['', 'inside the opponent\u2019s best. Hammer throws last.'],
    ['Free guard', 'First five stones may not remove a guard'],
    ['', 'parked in front of the house.'],
  ];
  ctx.font = font(23, 700);
  rows.forEach(([key, text], i) => {
    const y = 204 + i * 34;
    ctx.fillStyle = '#ffd23c';
    ctx.fillText(key, 348, y);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, 520, y);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8ff';
  ctx.font = font(20, 800);
  ctx.fillText('Press H or click anywhere to close', W / 2, 606);
}

export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(4,18,34,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(64, 900, true);
  ctx.fillText('PAUSED', W / 2, 300);
  optionButton(ctx, state, 'resume', W / 2 - 170, 340, 340, 60, 'RESUME', true, 'P / ESC');
  optionButton(ctx, state, 'quit', W / 2 - 170, 420, 340, 60, 'QUIT TO MENU', false, 'X');
}
