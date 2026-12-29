// Stone physics: constant-deceleration friction, speed-dependent curl,
// elastic stone-stone collisions, and sweeping that cuts both friction
// and curl while the brush is down. Fixed-step integration keeps the
// aim preview and the real delivery on the same rails.

import { PHYS, SHEET, STONE_R, clamp } from './config.js';

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: Math.random() * Math.PI * 2,
    spin: 0,          // -1 curls up-screen, +1 curls down-screen
    moving: false,
    delivered: false, // has crossed the hog line at least once
    removed: false,
    trail: [],
  };
}

export function speedOf(s) {
  return Math.hypot(s.vx, s.vy);
}

export function launch(stone, angle, power01, curlDir) {
  // Eased mapping: a draw to the button sits near the middle of the
  // meter, with fine control below it and take-out weight above.
  const eased = Math.pow(clamp(power01, 0, 1), 0.8);
  const speed = PHYS.minPowerSpeed +
    (PHYS.maxPowerSpeed - PHYS.minPowerSpeed) * eased;
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = curlDir;
  stone.moving = true;
  stone.trail.length = 0;
  return speed;
}

// Advance every stone by dt. `sweeping` applies to the delivered stone
// only (the one the thrower is brushing for). Returns collision events
// so the caller can play sounds and spawn impact particles.
export function stepStones(stones, dt, opts) {
  const events = [];
  const rink = opts.rink;
  const activeId = opts.activeId;
  const sweeping = opts.sweeping && opts.sweepEnergy > 0;

  for (const s of stones) {
    if (s.removed || !s.moving) continue;
    const speed = speedOf(s);
    if (speed <= 0) {
      s.moving = false;
      continue;
    }
    const isActive = s.id === activeId;
    let friction = PHYS.friction * rink.frictionMul;
    let curl = PHYS.curlAccel * rink.curlMul;
    if (isActive && sweeping) {
      friction *= PHYS.sweepFrictionMul;
      curl *= PHYS.sweepCurlMul;
    }

    // Curl: sideways acceleration perpendicular to travel, stronger as
    // the stone slows — that late bend is the soul of the sport.
    if (s.spin !== 0 && speed > 1) {
      const bend = curl * (1.6 - clamp(speed / PHYS.maxPowerSpeed, 0, 1));
      const px = -s.vy / speed;
      const py = s.vx / speed;
      s.vx += px * bend * s.spin * dt;
      s.vy += py * bend * s.spin * dt;
    }

    // Friction along the direction of travel.
    const after = Math.max(0, speed - friction * dt);
    if (after <= PHYS.stopSpeed * 0.4) {
      s.vx = 0;
      s.vy = 0;
      s.moving = false;
    } else {
      const k = after / speed;
      s.vx *= k;
      s.vy *= k;
    }

    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * clamp(speed / 300, 0, 1.4);

    if (isActive) {
      s.trail.push({ x: s.x, y: s.y, sweep: sweeping });
      if (s.trail.length > 260) s.trail.shift();
    }

    // Side boards: stones that touch them are out of play in real
    // curling; here they die against the board so the sheet stays fair.
    if (s.y < SHEET.top + STONE_R || s.y > SHEET.bottom - STONE_R) {
      s.y = clamp(s.y, SHEET.top + STONE_R, SHEET.bottom - STONE_R);
      s.vy = 0;
      s.vx *= 0.35;
      if (speedOf(s) < 30) {
        s.moving = false;
        s.removed = true;
        events.push({ type: 'board', stone: s });
      }
    }
    if (s.x > SHEET.right - STONE_R + 30) {
      s.moving = false;
      s.removed = true;
      events.push({ type: 'through', stone: s });
    }
  }

  // Stone-stone collisions: equal masses, exchange the normal component
  // of velocity scaled by restitution, split overlap evenly.
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i];
    if (a.removed) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j];
      if (b.removed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d2 = dx * dx + dy * dy;
      const minD = STONE_R * 2;
      if (d2 >= minD * minD || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const ny = dy / d;
      const overlap = (minD - d) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;

      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const along = rvx * nx + rvy * ny;
      if (along < 0) {
        const impulse = -(1 + PHYS.restitution) * along / 2;
        a.vx -= impulse * nx;
        a.vy -= impulse * ny;
        b.vx += impulse * nx;
        b.vy += impulse * ny;
        a.moving = speedOf(a) > PHYS.stopSpeed;
        b.moving = speedOf(b) > PHYS.stopSpeed;
        // A struck stone inherits a whisper of the striker's turn.
        if (b.spin === 0) b.spin = a.spin * 0.4;
        events.push({
          type: 'hit',
          x: (a.x + b.x) / 2,
          y: (a.y + b.y) / 2,
          strength: clamp(-along / 420, 0, 1),
          a,
          b,
        });
      }
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.moving && !s.removed);
}

// Simulate a delivery on cloned stones for the aim preview. Stops at
// the first contact so the dotted line reads as "you will hit here".
export function previewPath(stones, angle, power01, curlDir, rink, sweep) {
  const ghost = makeStone(-1, SHEET.hackX, SHEET.centreY);
  launch(ghost, angle, power01, curlDir);
  const clones = stones
    .filter((s) => !s.removed)
    .map((s) => ({ ...s, vx: 0, vy: 0, moving: false, trail: [] }));
  const all = [ghost, ...clones];
  const points = [{ x: ghost.x, y: ghost.y }];
  let contact = null;
  let guard = 0;
  while (ghost.moving && guard++ < 240 * 14) {
    const events = stepStones(all, PHYS.step, {
      rink,
      activeId: ghost.id,
      sweeping: sweep,
      sweepEnergy: sweep ? 1 : 0,
    });
    if (guard % 9 === 0) points.push({ x: ghost.x, y: ghost.y });
    const hit = events.find((e) => e.type === 'hit');
    if (hit) {
      contact = { x: hit.x, y: hit.y };
      points.push({ x: ghost.x, y: ghost.y });
      break;
    }
    if (ghost.removed) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, contact, rest: { x: ghost.x, y: ghost.y } };
}

// Power (0..1) whose unswept draw stops near targetX on this rink.
// Solved by bisection against the real integrator, so the shot-call
// buttons always agree with the physics the player feels.
export function powerForDistance(targetX, rink) {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 22; i++) {
    const mid = (lo + hi) / 2;
    const ghost = makeStone(-1, SHEET.hackX, SHEET.centreY);
    launch(ghost, 0, mid, 0);
    let guard = 0;
    while (ghost.moving && guard++ < 240 * 14) {
      stepStones([ghost], PHYS.step, {
        rink, activeId: ghost.id, sweeping: false, sweepEnergy: 0,
      });
    }
    if (ghost.x < targetX) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
