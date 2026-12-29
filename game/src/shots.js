// Preset scenes for the entry screenshots (?shot=1..4): real game states
// rendered by the same code, arranged to show a full end at its best.
import { SHEET } from "./config.js";
import { makeStone } from "./physics.js";

function placed(team, x, y, angle) {
  const s = makeStone(team, x, y);
  s.restAngle = angle;
  return s;
}

export function applyShotScene(game, n) {
  const s = game.state;
  s.end = 3;
  s.hammer = "you";
  s.endScores = [{ you: 2, rival: 0 }, { you: 0, rival: 1 }];
  s.score = { you: 2, rival: 1 };
  s.thrown = { you: 4, rival: 4 };
  s.turn = "you";
  s.stones = [
    placed("rival", SHEET.houseX + 12, SHEET.houseY + 6, 0.6),
    placed("you", SHEET.houseX - 40, SHEET.houseY - 24, -0.4),
    placed("rival", SHEET.houseX + 62, SHEET.houseY - 44, 1.2),
    placed("you", SHEET.houseX - 66, SHEET.houseY + 34, 2.1),
    placed("you", SHEET.centerX - 26, SHEET.houseY + 138, -1.1), // guard
    placed("rival", SHEET.centerX + 44, SHEET.houseY + 104, 0.2), // guard
    placed("rival", SHEET.houseX - 8, SHEET.houseY - 74, -2.4),
    placed("you", SHEET.houseX + 88, SHEET.houseY + 52, 1.7),
  ];
  // A fading brush trail up the sheet from the last swept stone.
  s.brushTrail = [];
  for (let i = 0; i < 46; i++) {
    const t = i / 46;
    s.brushTrail.push({
      x: SHEET.centerX + Math.sin(t * 5.2) * 26 - 8,
      y: SHEET.hackY - t * 400,
      r: 7 + (i % 5), alpha: 0.12 + t * 0.4,
    });
  }
  game.save.coins = 260;
  game.save.upgrades = { brush: 2, polish: 1, scout: 2 };

  if (n === 1) {
    s.phase = "aim";
    s.callText = "End 3, hammer yours. Rival sits shot — draw inside or take it out.";
    game.aimAngle = -0.045; game.weight = 254; game.curl = 1; game.shotType = "draw";
  } else if (n === 2) {
    s.phase = "slide";
    const stone = makeStone("you", SHEET.centerX - 18, 392);
    stone.vx = 26; stone.vy = -168; stone.spin = 1; stone.moving = true; stone.swept = true;
    s.stones.push(stone);
    s.activeStone = stone;
    s.sweeping = 1;
    s.callText = "Sweeping! Hold SPACE — brush bends the line and carries the weight.";
  } else if (n === 3) {
    s.phase = "slide";
    const stone = makeStone("you", SHEET.houseX - 58, SHEET.houseY + 86);
    stone.vx = 96; stone.vy = -150; stone.spin = -1; stone.moving = true; stone.swept = true;
    s.stones.push(stone);
    s.activeStone = stone;
    s.sweeping = 0;
    s.callText = "Take-out weight! Your stone is about to clear the house.";
    s.banner = { title: "TAKE-OUT!", sub: "Clearing the rival shot stone" };
  } else if (n === 4) {
    s.phase = "aim";
    s.end = 4;
    s.hammer = "rival";
    s.endScores = [{ you: 2, rival: 0 }, { you: 0, rival: 1 }, { you: 3, rival: 0 }];
    s.score = { you: 5, rival: 1 };
    s.banner = { title: "YOU SCORE 3", sub: "End 3 · Hammer passes to the rival" };
    s.callText = "Big end! Spend coins on upgrades, then defend the lead in End 4.";
    game.aimAngle = 0.03; game.weight = 252; game.curl = -1; game.shotType = "draw";
  }
  game.refreshGuide();
  game.renderPanels();
}
