// The AI skip reads the house the way a player does: if the opponent
// counts, take it out; if we count, guard it; otherwise draw to the
// button. Difficulty is honest error added to aim and weight.

import { SHEET, clamp } from './config.js';
import { powerForDistance } from './physics.js';
import { distToButton, inHouse, scoreEnd } from './rules.js';

function aimAt(fromX, fromY, tx, ty) {
  return Math.atan2(ty - fromY, tx - fromX);
}

export function planShot(state) {
  const team = state.turn;
  const stones = state.stones.filter((s) => !s.removed);
  const mine = stones.filter((s) => s.team === team);
  const theirs = stones.filter((s) => s.team !== team);
  const counting = scoreEnd(stones);
  const thrown = state.thrown[0] + state.thrown[1];
  const lastStone = state.thrown[team] === state.perEnd - 1;

  let type = 'draw';
  let target = { x: SHEET.buttonX, y: SHEET.buttonY };
  let powerBoost = 0;

  const theirBest = theirs
    .filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine
    .filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];

  if (theirBest && (!myBest || distToButton(theirBest) < distToButton(myBest))) {
    // They count: remove the shot stone, harder on the last rock.
    type = 'takeout';
    target = { x: theirBest.x, y: theirBest.y };
    powerBoost = lastStone ? 0.3 : 0.24;
  } else if (myBest && thrown >= 4 && !lastStone) {
    // We count: park a guard on the centre line in front of the house.
    type = 'guard';
    target = { x: SHEET.teeX - 300, y: SHEET.centreY + (myBest.y > SHEET.centreY ? -34 : 34) };
    powerBoost = -0.02;
  } else if (theirBest && myBest) {
    // Both in the house and we are shot: draw a second counter beside it.
    type = 'draw';
    target = {
      x: SHEET.buttonX - 40,
      y: SHEET.buttonY + (myBest.y > SHEET.buttonY ? -72 : 72),
    };
  }

  // Curl bends the stone late; aim a touch wide so it falls back in.
  const curlDir = target.y >= SHEET.centreY ? -1 : 1;
  const aimY = target.y - curlDir * 46;
  const angle = aimAt(SHEET.hackX, SHEET.centreY, target.x, aimY);
  const basePower = powerForDistance(target.x, state.rink);
  const power = clamp(basePower + powerBoost, 0.05, 1);

  return { type, target, angle, power, curlDir };
}

// Apply difficulty error. A seeded rng keeps demo screenshots stable.
export function applyError(plan, difficulty, rng) {
  const gauss = () => (rng() + rng() + rng()) / 1.5 - 1;
  return {
    ...plan,
    angle: plan.angle + gauss() * difficulty.aimErr,
    power: clamp(plan.power + gauss() * difficulty.powerErr, 0.05, 1),
  };
}
