// Curling rules that matter on screen: who counts, the free-guard
// zone, hog-line faults, hammer rotation and end scoring.

import { HOUSE, SHEET, STONE_R, dist } from './config.js';

export function distToButton(s) {
  return dist(s.x, s.y, SHEET.buttonX, SHEET.buttonY);
}

// A stone counts when any part of it touches the house.
export function inHouse(s) {
  return !s.removed && distToButton(s) <= HOUSE.twelve + STONE_R;
}

// Free-guard zone: between hog line and tee, outside the house.
export function inFreeGuardZone(s) {
  return !s.removed &&
    s.x > SHEET.hogX &&
    s.x < SHEET.teeX &&
    !inHouse(s);
}

// Score an end. Only the team with the closest stone scores, one point
// per stone closer than the opponent's best. Returns the counting
// stones too so the measure screen can ring them.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse);
  if (live.length === 0) {
    return { team: -1, points: 0, counting: [], best: [null, null] };
  }
  const sorted = [...live].sort((a, b) => distToButton(a) - distToButton(b));
  const winner = sorted[0].team;
  const oppBest = sorted.find((s) => s.team !== winner);
  const limit = oppBest ? distToButton(oppBest) : Infinity;
  const counting = sorted.filter(
    (s) => s.team === winner && distToButton(s) < limit - 0.001,
  );
  const best = [null, null];
  for (const s of sorted) {
    if (!best[s.team]) best[s.team] = s;
  }
  return { team: winner, points: counting.length, counting, best };
}

// Shot number is 1-based across both teams. The first five stones of
// an end may not remove an opponent guard from the free-guard zone.
export function freeGuardProtected(shotNumber) {
  return shotNumber <= 5;
}

// After a scored end the hammer passes to the team that did not score;
// a blank end keeps the hammer where it is.
export function nextHammer(hammer, scoredTeam) {
  if (scoredTeam === -1) return hammer;
  return scoredTeam === 0 ? 1 : 0;
}

// A delivered stone that stops short of the hog line without touching
// another stone is a fault and comes off. Stones resting beyond the
// back line are also out.
export function settleFaults(stones, delivered) {
  const removed = [];
  for (const s of stones) {
    if (s.removed) continue;
    if (s.x - STONE_R > SHEET.backX) {
      s.removed = true;
      removed.push(s);
    }
  }
  if (delivered && !delivered.removed && !delivered.touched) {
    if (delivered.x + STONE_R < SHEET.hogX) {
      delivered.removed = true;
      removed.push(delivered);
    }
  }
  return removed;
}

export function stonesLeft(thrownByTeam, perEnd) {
  return [perEnd - thrownByTeam[0], perEnd - thrownByTeam[1]];
}
