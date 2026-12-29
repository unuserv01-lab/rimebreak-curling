// Rimebreak Curling — match flow.
// Phases: menu -> aim -> slide -> (next throw | measure) -> next end
// or result. The AI plans through ai.js and delivers on a timer so
// its shot call is readable before the stone moves.

import {
  DIFFICULTIES, MODES, PHYS, RINKS, SHEET, STONES_PER_END, TEAMS,
  clamp,
} from './config.js';
import {
  anyMoving, launch, makeStone, powerForDistance, previewPath,
  speedOf, stepStones,
} from './physics.js';
import {
  freeGuardProtected, inFreeGuardZone, nextHammer, scoreEnd,
  settleFaults,
} from './rules.js';
import { applyError, planShot } from './ai.js';
import {
  drawAim, drawBackdrop, drawParticles, drawSheet, drawStone,
  drawSweepers, drawTrail,
} from './render.js';
import {
  drawBanner, drawControlBar, drawHelp, drawMeasure, drawMenu,
  drawPause, drawScoreboard,
} from './hud.js';
import { attachInput, powerFromBar } from './input.js';
import * as sfx from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const state = {
  phase: 'menu',
  mode: 'ai',
  difficulty: 'elite',
  rink: RINKS[0],
  labels: ['YOU', 'AI'],
  modeTag: 'VS AI',
  stones: [],
  particles: [],
  buttons: [],
  score: [0, 0],
  end: 1,
  totalEnds: 4,
  extraEnd: false,
  hammer: 0,
  turn: 0,
  thrown: [0, 0],
  perEnd: STONES_PER_END,
  shotType: 'draw',
  aimAngle: 0,
  aimTarget: null,
  power: 0.62,
  curlDir: -1,
  activeStone: null,
  sweeping: false,
  sweepHeld: false,
  sweepEnergy: 1,
  aiTimer: 0,
  aiPlan: null,
  fastForward: false,
  endResult: null,
  matchOver: false,
  circuitLeg: 0,
  banner: null,
  barMessage: '',
  showHelp: false,
  paused: false,
  muted: false,
  time: 0,
  snapshotBefore: null,
  rng: Math.random,
};

function difficulty() {
  return DIFFICULTIES.find((d) => d.id === state.difficulty);
}

function isAiTurn() {
  return state.mode !== 'local' && state.turn === 1;
}

function banner(text, sub, colour) {
  state.banner = { text, sub, colour, until: state.time + 1900 };
}

function spawnSparks(x, y, strength, colour = '#ffffff') {
  const count = Math.round(6 + strength * 22);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 40 + Math.random() * 190 * (0.4 + strength);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30,
      r: 1.5 + Math.random() * 3,
      life: 0.45 + Math.random() * 0.4,
      maxLife: 0.85,
      colour,
    });
  }
}

function startMatch() {
  const mode = MODES.find((m) => m.id === state.mode);
  state.totalEnds = mode.ends;
  state.score = [0, 0];
  state.end = 1;
  state.extraEnd = false;
  state.hammer = 0;
  state.circuitLeg = state.mode === 'circuit' ? 1 : 0;
  state.labels = state.mode === 'local' ? ['P1', 'P2'] : ['YOU', 'AI'];
  state.modeTag = state.mode === 'local'
    ? 'LOCAL 2P'
    : state.mode === 'circuit'
      ? `NORTH CIRCUIT · LEG ${state.circuitLeg}/3`
      : `${difficulty().name}`;
  startEnd();
  banner(
    state.mode === 'circuit' ? `LEG ${state.circuitLeg}` : 'END 1',
    `${TEAMS[state.hammer].name} hold the hammer`,
  );
}

function startEnd() {
  state.stones = [];
  state.thrown = [0, 0];
  state.endResult = null;
  state.matchOver = false;
  // The team without the hammer throws first.
  state.turn = state.hammer === 0 ? 1 : 0;
  beginThrow();
}

function beginThrow() {
  state.phase = 'aim';
  state.activeStone = null;
  state.sweepEnergy = 1;
  state.sweeping = false;
  state.fastForward = false;
  setShotCall(state.shotType, true);
  if (isAiTurn()) {
    state.aiPlan = applyError(planShot(state), difficulty(), state.rng);
    state.shotType = state.aiPlan.type;
    state.aimAngle = state.aiPlan.angle;
    state.power = state.aiPlan.power;
    state.curlDir = state.aiPlan.curlDir;
    state.aimTarget = state.aiPlan.target;
    state.aiTimer = difficulty().thinkMs;
    state.barMessage = `${TEAMS[1].name} skip is reading the ice…`;
  }
}

function setShotCall(type, keepAngle = false) {
  state.shotType = type;
  const live = state.stones.filter((s) => !s.removed);
  const theirBest = live
    .filter((s) => s.team !== state.turn)
    .sort((a, b) =>
      Math.hypot(a.x - SHEET.buttonX, a.y - SHEET.buttonY) -
      Math.hypot(b.x - SHEET.buttonX, b.y - SHEET.buttonY))[0];

  if (type === 'takeout' && theirBest) {
    state.aimTarget = { x: theirBest.x, y: theirBest.y };
    state.power = clamp(powerForDistance(theirBest.x, state.rink) + 0.24, 0, 1);
  } else if (type === 'guard') {
    state.aimTarget = { x: SHEET.teeX - 300, y: SHEET.centreY };
    state.power = clamp(powerForDistance(SHEET.teeX - 300, state.rink) - 0.01, 0, 1);
  } else {
    state.shotType = type === 'takeout' ? 'draw' : type;
    state.aimTarget = { x: SHEET.buttonX, y: SHEET.buttonY };
    state.power = clamp(powerForDistance(SHEET.buttonX, state.rink), 0, 1);
  }
  if (!keepAngle || state.aimTarget) {
    const aimY = state.aimTarget.y - state.curlDir * 46;
    state.aimAngle = Math.atan2(aimY - SHEET.centreY, state.aimTarget.x - SHEET.hackX);
  }
}

function deliver() {
  const stone = makeStone(state.turn, SHEET.hackX, SHEET.centreY);
  stone.touched = false;
  launch(stone, state.aimAngle, state.power, state.curlDir);
  state.stones.push(stone);
  state.activeStone = stone;
  state.thrown[state.turn]++;
  state.phase = 'slide';
  state.sweepEnergy = 1;
  // Snapshot for the free-guard ruling.
  state.snapshotBefore = state.stones
    .filter((s) => s !== stone)
    .map((s) => ({ id: s.id, x: s.x, y: s.y, removed: s.removed }));
  sfx.deliverWhoosh();
}

function finishThrow() {
  const stone = state.activeStone;
  sfx.stopSlide();

  // Free-guard ruling: removing an opponent guard with one of the
  // first five stones restores the sheet and wastes the throw.
  const shotNumber = state.thrown[0] + state.thrown[1];
  if (freeGuardProtected(shotNumber) && state.snapshotBefore) {
    const violated = state.snapshotBefore.some((before) => {
      const now = state.stones.find((s) => s.id === before.id);
      if (!now || now.team === state.turn) return false;
      const wasGuard = inFreeGuardZone({ ...now, x: before.x, y: before.y, removed: before.removed });
      return wasGuard && (now.removed || !inFreeGuardZone(now));
    });
    if (violated) {
      for (const before of state.snapshotBefore) {
        const now = state.stones.find((s) => s.id === before.id);
        if (now) {
          now.x = before.x;
          now.y = before.y;
          now.removed = before.removed;
          now.vx = 0;
          now.vy = 0;
          now.moving = false;
        }
      }
      if (stone) stone.removed = true;
      sfx.faultBuzz();
      banner('FREE GUARD!', 'Guard restored — throw wasted', '#ff8a5c');
      advanceTurn();
      return;
    }
  }

  const faults = settleFaults(state.stones, stone);
  if (faults.includes(stone)) {
    sfx.faultBuzz();
    banner('HOG LINE', 'Stone never crossed — removed', '#ff8a5c');
  }
  advanceTurn();
}

function advanceTurn() {
  state.activeStone = null;
  const done = state.thrown[0] >= state.perEnd &&
    state.thrown[1] >= state.perEnd;
  if (done) {
    finishEnd();
    return;
  }
  state.turn = state.turn === 0 ? 1 : 0;
  beginThrow();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  state.endResult = result;
  if (result.team !== -1) {
    state.score[result.team] += result.points;
    sfx.scoreChime(result.points);
  }
  state.hammer = nextHammer(state.hammer, result.team);
  state.phase = 'measure';
  const lastEnd = state.end >= state.totalEnds;
  state.matchOver = lastEnd && state.score[0] !== state.score[1];
  if (lastEnd && !state.matchOver) state.extraEnd = true;
  state.barMessage = '';
}

function nextEndOrResult() {
  if (state.matchOver) {
    if (state.mode === 'circuit' && state.score[0] > state.score[1] &&
        state.circuitLeg < 3) {
      state.circuitLeg++;
      const idx = RINKS.findIndex((r) => r.id === state.rink.id);
      state.rink = RINKS[(idx + 1) % RINKS.length];
      state.score = [0, 0];
      state.end = 1;
      state.extraEnd = false;
      state.modeTag = `NORTH CIRCUIT · LEG ${state.circuitLeg}/3`;
      startEnd();
      banner(`LEG ${state.circuitLeg}`, `${state.rink.name} — win to advance`);
      return;
    }
    state.phase = 'result';
    const won = state.score[0] > state.score[1];
    banner(
      state.mode === 'circuit'
        ? (state.circuitLeg === 3 && won ? 'CIRCUIT CHAMPIONS!' : 'CIRCUIT OVER')
        : (won ? 'FOXES WIN!' : 'ORCAS WIN!'),
      `Final ${state.score[0]} — ${state.score[1]} · Enter for menu`,
      won ? '#ffd23c' : '#6fc3ff',
    );
    state.banner.until = state.time + 60000;
    return;
  }
  state.end++;
  startEnd();
  banner(
    state.extraEnd ? 'EXTRA END' : `END ${state.end}`,
    `${TEAMS[state.hammer].name} hold the hammer`,
  );
}

function update(dtMs) {
  state.time += dtMs;
  // Particles always drift.
  for (const p of state.particles) {
    p.life -= dtMs / 1000;
    p.x += p.vx * dtMs / 1000;
    p.y += p.vy * dtMs / 1000;
    p.vy += 260 * dtMs / 1000;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.paused || state.showHelp) return;

  if (state.phase === 'aim' && isAiTurn()) {
    state.aiTimer -= dtMs * (state.fastForward ? 6 : 1);
    if (state.aiTimer <= 0) deliver();
    return;
  }

  if (state.phase !== 'slide') return;
  const stone = state.activeStone;
  state.sweeping = state.sweepHeld && state.sweepEnergy > 0 && !isAiTurn();
  if (isAiTurn() && stone && speedOf(stone) > 60) {
    // The AI sweeps its own stone when it looks light.
    state.sweeping = state.sweepEnergy > 0.25;
  }
  if (state.sweeping) {
    state.sweepEnergy = Math.max(0, state.sweepEnergy - dtMs / 1900);
  }

  const steps = state.fastForward ? 16 : 4;
  for (let i = 0; i < steps; i++) {
    const events = stepStones(state.stones, PHYS.step * 4, {
      rink: state.rink,
      activeId: stone ? stone.id : -1,
      sweeping: state.sweeping,
      sweepEnergy: state.sweepEnergy,
    });
    for (const e of events) {
      if (e.type === 'hit') {
        if (stone && (e.a === stone || e.b === stone)) stone.touched = true;
        sfx.stoneClick(e.strength);
        spawnSparks(e.x, e.y, e.strength, '#dff4ff');
      }
    }
  }

  if (stone) {
    sfx.setSlide(
      clamp(speedOf(stone) / PHYS.maxPowerSpeed, 0, 1),
      state.sweeping,
    );
  }
  if (!anyMoving(state.stones)) finishThrow();
}

function draw() {
  state.buttons = [];
  drawBackdrop(ctx, state.rink, state.time);
  drawSheet(ctx, state.rink);

  if (state.phase === 'aim' && !isAiTurn()) {
    const preview = previewPath(
      state.stones, state.aimAngle, state.power, state.curlDir,
      state.rink, false,
    );
    drawAim(ctx, preview, state.aimTarget, TEAMS[state.turn].light);
    // The stone waiting in the hack.
    const waiting = makeStone(state.turn, SHEET.hackX, SHEET.centreY);
    waiting.id = 99999;
    drawStone(ctx, waiting);
  }
  if (state.phase === 'aim' && isAiTurn()) {
    const preview = previewPath(
      state.stones, state.aimAngle, state.power, state.curlDir,
      state.rink, false,
    );
    drawAim(ctx, preview, state.aimTarget, TEAMS[1].light);
  }

  drawTrail(ctx, state.activeStone);
  const countingIds = new Set(
    state.phase === 'measure' && state.endResult
      ? state.endResult.counting.map((s) => s.id)
      : [],
  );
  for (const s of state.stones) {
    if (s.removed) continue;
    drawStone(ctx, s, countingIds.has(s.id) ? { ring: '#ffd23c' } : {});
  }
  drawSweepers(ctx, state.activeStone, state.sweeping, state.time);
  drawParticles(ctx, state.particles);

  drawScoreboard(ctx, state);
  if (state.phase === 'menu') drawMenu(ctx, state);
  else drawControlBar(ctx, state);
  if (state.phase === 'measure') drawMeasure(ctx, state);
  if (state.banner && state.time < state.banner.until &&
      state.phase !== 'menu') {
    drawBanner(ctx, state.banner.text, state.banner.sub, state.banner.colour);
  }
  if (state.phase === 'aim' && !isAiTurn()) {
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(6,24,42,0.85)';
    const label = `YOUR TURN / ${TEAMS[state.turn].name}`;
    ctx.font = '800 19px "Arial Narrow", Arial, sans-serif';
    const w = ctx.measureText(label).width + 36;
    ctx.beginPath();
    ctx.roundRect(22, 176, w, 36, 18);
    ctx.fill();
    ctx.fillStyle = '#ffd23c';
    ctx.fillText(label, 40, 201);
  }
  if (state.showHelp) drawHelp(ctx);
  if (state.paused) drawPause(ctx, state);
}

// ---- actions from input.js ----

const game = {
  state,
  unlockAudio() {
    sfx.initAudio();
    sfx.resumeAudio();
  },
  hitButton(x, y) {
    return [...state.buttons].reverse().find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h,
    );
  },
  setPowerFromX(x, bar) {
    if (state.phase === 'aim' && !isAiTurn()) {
      state.power = powerFromBar(x, bar);
    }
  },
  setSweepHeld(held) {
    state.sweepHeld = held;
  },
  aimAt(x, y) {
    if (state.phase !== 'aim' || isAiTurn()) return;
    state.aimTarget = { x, y };
    const aimY = y - state.curlDir * 46;
    state.aimAngle = Math.atan2(aimY - SHEET.centreY, x - SHEET.hackX);
  },
  press(id) {
    sfx.uiClick();
    if (id === 'mute') {
      state.muted = sfx.setMuted(!state.muted);
      return;
    }
    if (id === 'help') {
      state.showHelp = !state.showHelp;
      return;
    }
    if (id === 'pause') {
      if (state.phase !== 'menu') state.paused = !state.paused;
      return;
    }
    if (id === 'resume') state.paused = false;
    else if (id === 'quit') {
      state.paused = false;
      state.phase = 'menu';
      state.banner = null;
    } else if (id === 'start') startMatch();
    else if (id === 'next') nextEndOrResult();
    else if (id === 'deliver') {
      if (state.phase === 'aim' && !isAiTurn()) deliver();
    } else if (id.startsWith('shot:')) {
      if (state.phase === 'aim' && !isAiTurn()) setShotCall(id.slice(5));
    } else if (id.startsWith('curl:')) {
      state.curlDir = Number(id.slice(5));
      if (state.aimTarget) game.aimAt(state.aimTarget.x, state.aimTarget.y);
    } else if (id.startsWith('mode:')) state.mode = id.slice(5);
    else if (id.startsWith('diff:')) state.difficulty = id.slice(5);
    else if (id.startsWith('rink:')) {
      state.rink = RINKS.find((r) => r.id === id.slice(5)) || RINKS[0];
    }
  },
  key(key, shift, down) {
    if (!down) {
      if (key === ' ') state.sweepHeld = false;
      return;
    }
    if (key === 'm') return game.press('mute');
    if (key === 'h') return game.press('help');
    if (key === 'p' || key === 'escape') return game.press('pause');
    if (state.paused) {
      if (key === 'x') game.press('quit');
      return;
    }
    if (state.phase === 'menu') {
      if (key === 'enter' || key === ' ') startMatch();
      else if (key === 'g') cycle('mode', MODES.map((m) => m.id));
      else if (key === 'd') cycle('difficulty', DIFFICULTIES.map((d) => d.id));
      else if (key === 'r') {
        const idx = RINKS.findIndex((r) => r.id === state.rink.id);
        state.rink = RINKS[(idx + 1) % RINKS.length];
      }
      return;
    }
    if (state.phase === 'result') {
      if (key === 'enter' || key === ' ') {
        state.phase = 'menu';
        state.banner = null;
      }
      return;
    }
    if (state.phase === 'measure') {
      if (key === 'enter' || key === ' ') nextEndOrResult();
      return;
    }
    if (key === 'f') {
      state.fastForward = true;
      return;
    }
    if (state.phase === 'slide') {
      if (key === ' ') state.sweepHeld = true;
      return;
    }
    if (state.phase !== 'aim' || isAiTurn()) return;
    const step = shift ? 0.004 : 0.02;
    if (key === '1') setShotCall('draw');
    else if (key === '2') setShotCall('takeout');
    else if (key === '3') setShotCall('guard');
    else if (key === 'q') game.press('curl:-1');
    else if (key === 'e') game.press('curl:1');
    else if (key === 'arrowleft') state.power = clamp(state.power - step, 0.02, 1);
    else if (key === 'arrowright') state.power = clamp(state.power + step, 0.02, 1);
    else if (key === 'arrowup') state.aimAngle -= 0.004;
    else if (key === 'arrowdown') state.aimAngle += 0.004;
    else if (key === ' ' || key === 'enter') deliver();
  },
};

function cycle(field, values) {
  const idx = values.indexOf(state[field]);
  state[field] = values[(idx + 1) % values.length];
}

// ---- demo scenes for screenshots (real game state, posed) ----

function poseStone(team, x, y, angle = 0.4) {
  const s = makeStone(team, x, y);
  s.angle = angle;
  s.delivered = true;
  state.stones.push(s);
  return s;
}

function demoScene(name) {
  state.rng = () => 0.5;
  if (name === 'menu') return;
  startMatch();
  state.banner = null;
  if (name === 'sweep') {
    state.mode = 'local';
    state.labels = ['P1', 'P2'];
    state.modeTag = 'LOCAL 2P';
    state.score = [3, 2];
    state.end = 3;
    state.hammer = 0;
    state.thrown = [4, 4];
    state.turn = 0;
    poseStone(0, 872, 262, 0.9);
    poseStone(1, 806, 348, 2.1);
    poseStone(0, 958, 306, 1.4);
    poseStone(1, 1044, 414, 0.2);
    poseStone(1, 1118, 362, 2.8);
    poseStone(0, 1078, 492, 1.1);
    poseStone(1, 918, 506, 0.6);
    const active = poseStone(0, 612, 408, 0.3);
    active.vx = 300;
    active.vy = -26;
    active.spin = -1;
    active.moving = true;
    active.touched = true;
    for (let i = 0; i < 46; i++) {
      const t = i / 46;
      active.trail.push({
        x: 300 + t * 312,
        y: 430 - Math.sin(t * 2.4) * 26 - t * 22,
        sweep: t > 0.45,
      });
    }
    state.activeStone = active;
    state.phase = 'slide';
    state.shotType = 'draw';
    state.power = 0.67;
    state.curlDir = -1;
    state.sweepHeld = true;
    state.sweeping = true;
    state.sweepEnergy = 0.73;
    state.thrown = [4, 4];
  } else if (name === 'takeout') {
    state.rink = RINKS[1];
    state.score = [0, 0];
    state.end = 1;
    state.hammer = 0;
    state.thrown = [4, 3];
    state.turn = 0;
    poseStone(1, 820, 276, 1.2);
    poseStone(0, 946, 292, 2.4);
    poseStone(1, 1012, 398, 0.5);
    poseStone(1, 1066, 438, 1.8);
    poseStone(0, 1096, 500, 0.9);
    poseStone(1, 1196, 330, 2.9);
    state.phase = 'aim';
    setShotCall('takeout');
  } else if (name === 'measure') {
    state.rink = RINKS[2];
    state.score = [4, 3];
    state.end = 4;
    state.hammer = 1;
    state.thrown = [8, 8];
    state.turn = 0;
    poseStone(0, 986, 366, 0.7);
    poseStone(0, 1038, 420, 1.9);
    poseStone(0, 940, 438, 2.6);
    poseStone(1, 1088, 352, 0.3);
    poseStone(1, 902, 318, 1.5);
    poseStone(1, 1128, 452, 2.2);
    poseStone(0, 846, 392, 1.1);
    poseStone(1, 764, 470, 0.8);
    state.phase = 'measure';
    state.barMessage = '';
    state.endResult = scoreEnd(state.stones);
    state.score[0] += state.endResult.points;
    state.matchOver = true;
  } else if (name === 'circuit') {
    state.mode = 'circuit';
    state.circuitLeg = 2;
    state.modeTag = 'NORTH CIRCUIT · LEG 2/3';
    state.rink = RINKS[1];
    state.score = [2, 2];
    state.end = 2;
    state.totalEnds = 2;
    state.hammer = 1;
    state.thrown = [7, 7];
    state.turn = 0;
    poseStone(1, 1006, 384, 1.3);
    poseStone(0, 956, 340, 0.4);
    poseStone(0, 1052, 430, 2.7);
    poseStone(1, 884, 300, 1.6);
    poseStone(0, 706, 384, 0.2);
    poseStone(1, 1140, 300, 2.0);
    state.phase = 'aim';
    setShotCall('guard');
  }
}

const demo = new URLSearchParams(location.search).get('demo');
if (demo) demoScene(demo);
else {
  // A lively sheet behind the menu.
  state.phase = 'menu';
  poseStone(0, 966, 344, 0.8);
  poseStone(1, 1042, 420, 2.2);
  poseStone(0, 884, 452, 1.7);
  poseStone(1, 1108, 318, 0.5);
}

attachInput(canvas, game);
window.__rimebreak = { state, game, startMatch, deliver };

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  if (!demo) update(dt);
  else {
    state.time += dt;
    if (state.phase === 'slide') state.sweeping = true;
  }
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
