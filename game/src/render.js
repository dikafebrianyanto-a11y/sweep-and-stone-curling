// Canvas rendering: the sheet from above, house rings, stones, sweepers,
// brush trails, aim guide and on-ice banners.
import { SHEET, MATCH } from "./config.js";
import { distToButton, inHouse } from "./physics.js";

export function drawScene(ctx, state, time) {
  drawIce(ctx, time);
  drawHouse(ctx);
  drawLines(ctx);
  if (state.phase === "aim" && state.turn === "you") drawAimGuide(ctx, state);
  drawBrushTrail(ctx, state);
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, state);
  drawShotStoneMarker(ctx, state, time);
  if (state.phase === "slide" && state.activeStone && !state.activeStone.out) {
    drawSweepers(ctx, state, time);
  }
  if (state.phase === "aim") drawHackStone(ctx, state, time);
  drawBanner(ctx, state);
}

function drawIce(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, SHEET.height);
  g.addColorStop(0, "#dceefb"); g.addColorStop(0.5, "#cfe6f7"); g.addColorStop(1, "#bcd9f0");
  ctx.fillStyle = g; ctx.fillRect(0, 0, SHEET.width, SHEET.height);
  // Pebble texture: deterministic speckles so the ice has grain.
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  let seed = 12345;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 900; i++) {
    const x = SHEET.iceLeft + rand() * (SHEET.iceRight - SHEET.iceLeft);
    const y = SHEET.iceTop + rand() * (SHEET.iceBottom - SHEET.iceTop);
    ctx.fillRect(x, y, 2, 2);
  }
  // Brushed lanes where stones have travelled this end.
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(SHEET.centerX - 70, SHEET.iceTop, 140, SHEET.iceBottom - SHEET.iceTop);
  // Boards and advertising hoardings around the sheet.
  ctx.fillStyle = "#12365c";
  ctx.fillRect(0, 0, SHEET.iceLeft - 8, SHEET.height);
  ctx.fillRect(SHEET.iceRight + 8, 0, SHEET.width - SHEET.iceRight - 8, SHEET.height);
  ctx.save();
  ctx.fillStyle = "#ffd75e"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
  ctx.translate(26, SHEET.height / 2); ctx.rotate(-Math.PI / 2);
  ctx.fillText("SWEEP & STONE · GRANITE ICE CO.", 0, 5);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = "#8fc3ff"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
  ctx.translate(SHEET.width - 26, SHEET.height / 2); ctx.rotate(Math.PI / 2);
  ctx.fillText("HURRY HARD! · EST. 2026", 0, 5);
  ctx.restore();
  void time;
}

function ring(ctx, r, color) {
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
}

function drawHouse(ctx) {
  ring(ctx, SHEET.ring12, "#2f6db3");
  ring(ctx, SHEET.ring8, "#f4f9ff");
  ring(ctx, SHEET.ring4, "#d43a2f");
  ring(ctx, SHEET.button, "#f4f9ff");
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 4, 0, Math.PI * 2);
  ctx.fillStyle = "#12365c"; ctx.fill();
}

function drawLines(ctx) {
  ctx.strokeStyle = "rgba(18,54,92,0.55)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.centerX, SHEET.iceTop); ctx.lineTo(SHEET.centerX, SHEET.iceBottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.iceLeft, SHEET.teeY); ctx.lineTo(SHEET.iceRight, SHEET.teeY); ctx.stroke();
  ctx.strokeStyle = "#d43a2f"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(SHEET.iceLeft, SHEET.hogY); ctx.lineTo(SHEET.iceRight, SHEET.hogY); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.iceLeft, SHEET.backY); ctx.lineTo(SHEET.iceRight, SHEET.backY); ctx.stroke();
  ctx.fillStyle = "#12365c"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "left";
  ctx.fillText("HOG LINE", SHEET.iceLeft + 6, SHEET.hogY - 8);
  ctx.fillText("BACK LINE", SHEET.iceLeft + 6, SHEET.backY + 16);
  // The hack: rubber footholds the thrower pushes from.
  ctx.fillStyle = "#22303f";
  ctx.fillRect(SHEET.centerX - 26, SHEET.hackY + 16, 20, 9);
  ctx.fillRect(SHEET.centerX + 6, SHEET.hackY + 16, 20, 9);
}

function drawAimGuide(ctx, state) {
  const pts = state.guidePoints || [];
  if (pts.length < 2) return;
  const show = state.guideFraction ?? 1;
  const n = Math.max(2, Math.floor(pts.length * show));
  ctx.strokeStyle = "rgba(18,54,92,0.75)"; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke(); ctx.setLineDash([]);
  if (show >= 1) {
    const rest = pts[pts.length - 1];
    ctx.beginPath(); ctx.arc(rest.x, rest.y, SHEET.stoneR, 0, Math.PI * 2);
    ctx.strokeStyle = "#d43a2f"; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(rest.x, rest.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#d43a2f"; ctx.fill();
  }
  // Broom target the skip holds at the far end.
  const tx = SHEET.centerX + Math.sin(state.aimAngle) * 470;
  ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(tx, SHEET.houseY + 26); ctx.lineTo(tx, SHEET.houseY - 34); ctx.stroke();
  ctx.fillStyle = "#e8b13c"; ctx.fillRect(tx - 13, SHEET.houseY - 44, 26, 12);
}

export function drawStone(ctx, s, state) {
  const r = SHEET.stoneR;
  ctx.beginPath(); ctx.ellipse(s.x + 3, s.y + 5, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(18,54,92,0.28)"; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, r);
  g.addColorStop(0, "#f2f6fa"); g.addColorStop(0.65, "#aebfcc"); g.addColorStop(1, "#66798c");
  ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill();
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.66, 0, Math.PI * 2);
  ctx.fillStyle = s.team === "you" ? MATCH.playerColor : MATCH.rivalColor; ctx.fill();
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = "#e8eef4"; ctx.fill();
  // Handle, rotated by travel so the curl reads on screen.
  const ang = s.moving ? Math.atan2(s.vy, s.vx) : (s.restAngle ?? -Math.PI / 2);
  ctx.strokeStyle = "#33424f"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(s.x - Math.cos(ang) * 7, s.y - Math.sin(ang) * 7);
  ctx.lineTo(s.x + Math.cos(ang) * 7, s.y + Math.sin(ang) * 7);
  ctx.stroke();
  if (state && inHouse(s)) {
    ctx.beginPath(); ctx.arc(s.x, s.y, r + 3, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(255,215,94,0.0)"; ctx.stroke();
  }
  void distToButton;
}

function drawShotStoneMarker(ctx, state, time) {
  const live = state.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length || state.phase === "slide") return;
  const shot = live[0];
  const pulse = 3 + Math.sin(time * 5) * 1.6;
  ctx.beginPath(); ctx.arc(shot.x, shot.y, SHEET.stoneR + 5 + pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#12365c"; ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
  ctx.fillText("SHOT", shot.x, shot.y - SHEET.stoneR - 12);
}

function drawHackStone(ctx, state, time) {
  const bob = Math.sin(time * 3) * 1.5;
  drawStone(ctx, { team: state.turn, x: SHEET.centerX, y: SHEET.hackY + bob, moving: false }, state);
  ctx.fillStyle = "#12365c"; ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(state.turn === "you" ? "YOUR THROW" : "RIVAL THROW", SHEET.centerX, SHEET.hackY + 48);
}

// Two sweepers skating ahead of the stone, brushes down, with spray.
function drawSweepers(ctx, state, time) {
  const s = state.activeStone;
  const speed = Math.hypot(s.vx, s.vy) || 1;
  const ux = s.vx / speed, uy = s.vy / speed;
  const sweeping = state.sweeping > 0.05;
  for (const side of [-1, 1]) {
    const px = s.x + ux * 34 - uy * side * 20;
    const py = s.y + uy * 34 + ux * side * 20;
    const stride = Math.sin(time * 14 + side * 2) * 5;
    ctx.strokeStyle = "#22303f"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(px, py + 8); ctx.lineTo(px - 7 + stride, py + 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(px, py + 8); ctx.lineTo(px + 7 - stride, py + 24); ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py - 6, 10, 0, Math.PI * 2);
    ctx.fillStyle = s.team === "you" ? MATCH.playerColor : MATCH.rivalColor; ctx.fill();
    ctx.beginPath(); ctx.arc(px, py - 17, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = "#f2c9a0"; ctx.fill();
    ctx.fillStyle = "#12365c"; ctx.fillRect(px - 7, py - 25, 14, 6);
    // Brush from hands down to the ice in front of the stone.
    const bx = s.x + ux * 22 - uy * side * 8, by = s.y + uy * 22 + ux * side * 8;
    const scrub = sweeping ? Math.sin(time * 30 + side) * 7 : 0;
    ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx + scrub, by); ctx.stroke();
    ctx.fillStyle = sweeping ? "#ffd75e" : "#e8b13c";
    ctx.fillRect(bx + scrub - 11, by - 4, 22, 8);
  }
  if (sweeping) {
    ctx.fillStyle = "#12365c"; ctx.font = "bold 15px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("HURRY HARD!", s.x, s.y - 46);
  }
}

function drawBrushTrail(ctx, state) {
  for (const p of state.brushTrail) {
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${p.alpha})`; ctx.fill();
  }
}

function drawBanner(ctx, state) {
  if (!state.banner) return;
  const { title, sub } = state.banner;
  ctx.fillStyle = "rgba(10,26,44,0.88)";
  const w = 400, h = sub ? 96 : 68, x = (SHEET.width - w) / 2, y = 268;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#ffe9a8"; ctx.font = "bold 27px sans-serif"; ctx.textAlign = "center";
  ctx.fillText(title, SHEET.width / 2, y + 42);
  if (sub) {
    ctx.fillStyle = "#cfe6f7"; ctx.font = "16px sans-serif";
    ctx.fillText(sub, SHEET.width / 2, y + 72);
  }
}
