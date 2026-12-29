// Stone physics: friction, curl, sweeping effect and stone collisions.
import { SHEET, PHYSICS } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, id: Math.random() };
}

export function releaseSpeedForDistance(distance, arrivalSpeed = 0) {
  return Math.sqrt(arrivalSpeed * arrivalSpeed + 2 * PHYSICS.friction * distance);
}

// Advance every moving stone by dt seconds. `sweep` is 0..1 for the stone
// currently being swept (the one just thrown); it cuts friction and curl.
export function stepStones(stones, dt, sweep, sweepPower) {
  let anyMoving = false;
  for (const s of stones) {
    if (!s.moving || s.out) continue;
    anyMoving = true;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed < PHYSICS.stopSpeed) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
    const ux = s.vx / speed, uy = s.vy / speed;
    const swept = s.swept ? sweep : 0;
    const friction = PHYSICS.friction * (1 - PHYSICS.sweepFrictionCut * sweepPower * swept);
    // Curl: sideways acceleration perpendicular to travel, stronger as the
    // stone slows — the classic late break toward the button.
    const slowFactor = Math.min(1.6, 190 / Math.max(speed, 60));
    const curl = PHYSICS.curlAccel * s.spin * slowFactor *
      (1 - PHYSICS.sweepCurlCut * sweepPower * swept);
    s.vx += (-uy * curl - ux * friction) * dt;
    s.vy += (ux * curl - uy * friction) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < SHEET.iceLeft - 6 || s.x > SHEET.iceRight + 6 || s.y < SHEET.backY - 26) {
      s.out = true; s.moving = false; s.vx = 0; s.vy = 0;
    }
  }
  resolveCollisions(stones);
  return anyMoving;
}

// Elastic-ish collisions between equal-mass stones: exchange the velocity
// component along the line of centres, keep a little energy loss.
export function resolveCollisions(stones) {
  const minDist = SHEET.stoneR * 2;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * PHYSICS.restitution;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = Math.hypot(a.vx, a.vy) >= PHYSICS.stopSpeed;
      b.moving = Math.hypot(b.vx, b.vy) >= PHYSICS.stopSpeed;
      a.struck = true; b.struck = true;
    }
  }
}

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
}

export function inHouse(s) {
  return !s.out && distToButton(s) <= SHEET.ring12 + SHEET.stoneR * 0.4;
}

// Curling scoring: only the team with the closest stone scores, one point
// per stone closer than the opponent's best.
export function scoreEnd(stones) {
  const live = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: null, points: 0, shot: null };
  const winner = live[0].team;
  const bestOther = live.find((s) => s.team !== winner);
  const limit = bestOther ? distToButton(bestOther) : Infinity;
  const points = live.filter((s) => s.team === winner && distToButton(s) < limit).length;
  return { team: winner, points, shot: live[0] };
}

// Simulate a throw without touching the real stones: used for the aim guide
// and by the AI to pick a line. Returns sampled points and the rest spot.
export function simulateThrow(angle, speed, spin, stones) {
  const ghost = makeStone("ghost", SHEET.centerX, SHEET.hackY);
  ghost.vx = Math.sin(angle) * speed;
  ghost.vy = -Math.cos(angle) * speed;
  ghost.spin = spin; ghost.moving = true;
  const others = stones.filter((s) => !s.out).map((s) => ({ ...s, moving: false, vx: 0, vy: 0 }));
  const world = [ghost, ...others];
  const points = [{ x: ghost.x, y: ghost.y }];
  for (let t = 0; t < 900 && ghost.moving && !ghost.out; t++) {
    stepStones(world, 1 / 60, 0, 1);
    if (t % 6 === 0) points.push({ x: ghost.x, y: ghost.y });
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, rest: { x: ghost.x, y: ghost.y }, out: ghost.out };
}
