// Rival skip AI: reads the house, calls a shot, and throws with an error
// scaled by club skill. It uses the same physics simulation as the player.
import { SHEET, SHOT_WEIGHTS } from "./config.js";
import { distToButton, inHouse, simulateThrow } from "./physics.js";

function bestStone(stones, team) {
  const live = stones.filter((s) => s.team === team && inHouse(s));
  return live.sort((a, b) => distToButton(a) - distToButton(b))[0] || null;
}

function guards(stones, team) {
  return stones.filter((s) => s.team === team && !s.out &&
    s.y > SHEET.houseY + 40 && s.y < SHEET.hogY && Math.abs(s.x - SHEET.centerX) < 90);
}

// Decide the called shot: take out a counting player stone, guard a lead,
// or draw to the button.
export function callShot(state) {
  const stones = state.stones;
  const playerBest = bestStone(stones, "you");
  const rivalBest = bestStone(stones, "rival");
  const rivalCounting = rivalBest && (!playerBest || distToButton(rivalBest) < distToButton(playerBest));
  if (playerBest && !rivalCounting && Math.random() < 0.75) {
    return { type: "takeout", target: playerBest, call: "Take-out on your shot stone!" };
  }
  if (rivalCounting && guards(stones, "rival").length === 0 && Math.random() < 0.65) {
    return { type: "guard", target: null, call: "Guard up in front of the house." };
  }
  return { type: "draw", target: null, call: "Draw to the button." };
}

// Turn a called shot into angle / speed / spin by searching simulated lines.
export function planThrow(state, shot, skill) {
  const target = shot.type === "takeout" && shot.target
    ? { x: shot.target.x, y: shot.target.y }
    : shot.type === "guard"
      ? { x: SHEET.centerX + (Math.random() * 60 - 30), y: SHEET.houseY + 150 }
      : { x: SHEET.houseX + (Math.random() * 36 - 18), y: SHEET.houseY + (Math.random() * 30 - 10) };
  const baseSpeed = SHOT_WEIGHTS[shot.type] * (shot.type === "guard" ? 1.04 : 1);
  let best = null;
  for (const spin of [-1, 1]) {
    for (let a = -0.14; a <= 0.14; a += 0.008) {
      for (const speedMul of [0.96, 0.99, 1.02]) {
        const sim = simulateThrow(a, baseSpeed * speedMul, spin, state.stones);
        const err = Math.hypot(sim.rest.x - target.x, sim.rest.y - target.y) + (sim.out ? 400 : 0);
        if (!best || err < best.err) best = { angle: a, speed: baseSpeed * speedMul, spin, err };
      }
    }
  }
  // Skill error: weaker clubs spray the line and the weight.
  const spray = 1 - skill;
  best.angle += (Math.random() - 0.5) * 0.055 * spray;
  best.speed *= 1 + (Math.random() - 0.5) * 0.11 * spray;
  return best;
}
