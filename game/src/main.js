// Sweep & Stone — a curling campaign: call the shot, set the weight, pick
// the curl, release, then sweep it home. Four ends a match, hammer to the
// team that did not score, five clubs to beat on the ladder.
import { SHEET, MATCH, SHOT_WEIGHTS, CLUBS, UPGRADES } from "./config.js";
import { makeStone, stepStones, scoreEnd, simulateThrow, inHouse, distToButton } from "./physics.js";
import { callShot, planThrow } from "./ai.js";
import { loadSave, currentClub, buyUpgrade, upgradeCost, settleMatch } from "./campaign.js";
import { drawScene } from "./render.js";
import { attachInput } from "./input.js";
import { applyShotScene } from "./shots.js";
import { sfx } from "./audio.js";

const canvas = document.getElementById("sheet");
const ctx = canvas.getContext("2d");
const leftPanel = document.getElementById("leftpanel");
const rightPanel = document.getElementById("rightpanel");
const matchline = document.getElementById("matchline");
const coinsEl = document.getElementById("coins");

const game = {
  save: loadSave(),
  aimAngle: 0, weight: SHOT_WEIGHTS.draw, curl: 1, shotType: "draw",
  sweepHeld: false,
  state: null,

  newMatch() {
    this.state = {
      phase: "aim", end: 1, hammer: "you", turn: "rival",
      stones: [], thrown: { you: 0, rival: 0 },
      score: { you: 0, rival: 0 }, endScores: [],
      activeStone: null, sweeping: 0, brushTrail: [],
      banner: null, bannerUntil: 0, waitUntil: 0,
      callText: "First end. Rival throws first — you hold the hammer (last stone).",
      guidePoints: [], guideFraction: 1,
    };
    this.nextTurn();
  },

  // The hammer team throws last each end, so the other team leads off.
  nextTurn() {
    const s = this.state;
    const total = MATCH.stonesPerEnd * 2;
    const thrownTotal = s.thrown.you + s.thrown.rival;
    if (thrownTotal >= total) { this.finishEnd(); return; }
    const lead = s.hammer === "you" ? "rival" : "you";
    s.turn = thrownTotal % 2 === 0 ? lead : (lead === "you" ? "rival" : "you");
    s.phase = "aim";
    s.activeStone = null;
    if (s.turn === "you") {
      s.callText = this.playerCall();
      this.refreshGuide();
    } else {
      s.callText = `${currentClub(this.save).name} to throw…`;
      s.waitUntil = performance.now() + 900;
    }
    this.renderPanels();
  },

  playerCall() {
    const s = this.state;
    const live = s.stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
    const left = MATCH.stonesPerEnd - s.thrown.you;
    if (!live.length) return `House is empty. Draw to the button — ${left} stones left this end.`;
    if (live[0].team === "rival") return `Rival sits shot. Take it out or draw inside — ${left} stones left.`;
    return `You sit shot. Guard it or add another counter — ${left} stones left.`;
  },

  aimAt(x, y) {
    if (this.state.phase !== "aim" || this.state.turn !== "you") return;
    const dx = x - SHEET.centerX, dy = SHEET.hackY - y;
    if (dy < 60) return;
    this.aimAngle = Math.max(-0.22, Math.min(0.22, Math.atan2(dx, dy)));
    this.refreshGuide();
  },
  adjustAim(d) { this.aimAngle = Math.max(-0.22, Math.min(0.22, this.aimAngle + d)); this.refreshGuide(); },
  adjustWeight(d) {
    this.weight = Math.max(180, Math.min(420, this.weight + d));
    this.refreshGuide(); this.renderPanels();
  },
  setCurl(c) { this.curl = c; this.refreshGuide(); this.renderPanels(); },
  callShotType(type) {
    this.shotType = type;
    this.weight = SHOT_WEIGHTS[type];
    this.refreshGuide(); this.renderPanels();
  },
  setSweepHeld(held) { this.sweepHeld = held; },
  spacePressed() {
    if (this.state.phase === "aim" && this.state.turn === "you") this.throwStone("you");
    else if (this.state.phase === "matchover") this.newMatch();
  },

  refreshGuide() {
    const s = this.state;
    if (!s) return;
    const sim = simulateThrow(this.aimAngle, this.weight, this.curl, s.stones);
    s.guidePoints = sim.points;
    s.guideFraction = [0.45, 0.65, 0.85, 1][this.save.upgrades.scout] ?? 0.45;
  },

  throwStone(team, plan) {
    const s = this.state;
    const stone = makeStone(team, SHEET.centerX, SHEET.hackY);
    const angle = plan ? plan.angle : this.aimAngle;
    const speed = plan ? plan.speed : this.weight;
    const spin = plan ? plan.spin : this.curl;
    stone.vx = Math.sin(angle) * speed;
    stone.vy = -Math.cos(angle) * speed;
    stone.spin = spin; stone.moving = true; stone.swept = true;
    s.stones.push(stone);
    s.thrown[team] += 1;
    s.activeStone = stone;
    s.phase = "slide";
    s.banner = null;
    s.callText = team === "you"
      ? "Stone away! Hold SPACE / mouse to sweep — brushing carries it farther and straightens the curl."
      : "Rival stone away…";
    sfx.release();
    this.renderPanels();
  },

  rivalThrow() {
    const s = this.state;
    const shot = callShot(s);
    const plan = planThrow(s, shot, currentClub(this.save).skill);
    s.callText = `Rival calls: ${shot.call}`;
    this.throwStone("rival", plan);
  },

  finishEnd() {
    const s = this.state;
    const result = scoreEnd(s.stones);
    const row = { you: 0, rival: 0 };
    if (result.team) {
      row[result.team] = result.points;
      s.score[result.team] += result.points;
      s.hammer = result.team === "you" ? "rival" : "you";
    }
    s.endScores.push(row);
    const title = result.team
      ? `${result.team === "you" ? "YOU SCORE" : "RIVAL SCORES"} ${result.points}`
      : "BLANK END";
    s.banner = { title, sub: `End ${s.end} · Hammer: ${s.hammer === "you" ? "You" : "Rival"}` };
    if (result.team === "you") sfx.score();
    s.phase = "endbreak";
    s.waitUntil = performance.now() + 2600;
    this.renderPanels();
  },

  finishMatch() {
    const s = this.state;
    const settled = settleMatch(this.save, s.score.you, s.score.rival);
    s.phase = "matchover";
    s.banner = {
      title: settled.won ? "MATCH WON!" : s.score.you === s.score.rival ? "MATCH DRAWN" : "MATCH LOST",
      sub: `Grade ${settled.grade} · +${settled.coins} coins${this.save.champion ? " · CHAMPION!" : ""}`,
    };
    s.callText = settled.won
      ? `You beat ${CLUBS[Math.min(this.save.club - (this.save.champion ? 0 : 1), CLUBS.length - 1)].name}. Next club awaits — upgrade, then throw.`
      : "The club holds its ice. Upgrade your kit and run it back.";
    if (settled.won) sfx.win();
    this.renderPanels();
  },

  update(now, dt) {
    const s = this.state;
    if (s.phase === "aim" && s.turn === "rival" && now >= s.waitUntil) this.rivalThrow();
    if (s.phase === "endbreak" && now >= s.waitUntil) {
      s.banner = null;
      if (s.end >= MATCH.ends) this.finishMatch();
      else {
        s.end += 1; s.stones = []; s.thrown = { you: 0, rival: 0 }; s.brushTrail = [];
        this.nextTurn();
      }
    }
    if (s.phase === "slide") {
      const wantSweep = (s.activeStone.team === "you" && this.sweepHeld) ||
        (s.activeStone.team === "rival" && Math.random() < 0.7);
      s.sweeping += ((wantSweep ? 1 : 0) - s.sweeping) * Math.min(1, dt * 7);
      if (s.sweeping > 0.4 && Math.random() < 0.35) sfx.sweep();
      const brushPower = 1 + this.save.upgrades.brush * 0.22;
      const wasStruck = s.stones.some((st) => st.struck);
      const moving = stepStones(s.stones, dt, s.sweeping, brushPower);
      if (!wasStruck && s.stones.some((st) => st.struck)) sfx.clack(1);
      for (const st of s.stones) st.struck = false;
      // Brush trail: pale scrubbed ice ahead of the travelling stone.
      const a = s.activeStone;
      if (a && !a.out && s.sweeping > 0.25) {
        s.brushTrail.push({ x: a.x + (Math.random() * 22 - 11), y: a.y - 26, r: 6 + Math.random() * 6, alpha: 0.55 });
        if (s.brushTrail.length > 130) s.brushTrail.shift();
      }
      for (const p of s.brushTrail) p.alpha *= 0.995;
      if (!moving) {
        for (const st of s.stones) if (!st.out) st.restAngle = Math.atan2(st.vy, st.vx);
        // Hog-line rule: a stone that never crosses is removed (unless it hit).
        if (a && !a.out && a.y > SHEET.hogY) {
          a.out = true;
          s.callText = "Hogged! The stone never crossed the hog line and comes off.";
        }
        s.sweeping = 0;
        this.nextTurn();
      }
    }
  },

  renderPanels() {
    const s = this.state, save = this.save, club = currentClub(save);
    matchline.textContent = `End ${s.end} of ${MATCH.ends} · Hammer: ${s.hammer === "you" ? "You" : club.name}`;
    coinsEl.textContent = `Coins ${save.coins}`;
    const endHead = Array.from({ length: MATCH.ends }, (_, i) => `<th>${i + 1}</th>`).join("");
    const rowFor = (team, label, color) => {
      const cells = Array.from({ length: MATCH.ends }, (_, i) =>
        `<td>${s.endScores[i] ? s.endScores[i][team] : "–"}</td>`).join("");
      const hammer = s.hammer === team ? ' <span class="hammer">⚒ hammer</span>' : "";
      return `<tr><td class="team"><span class="dot ${color}"></span>${label}${hammer}</td>${cells}<td><b>${s.score[team]}</b></td></tr>`;
    };
    const ladder = CLUBS.map((c, i) => {
      const cls = i < save.club || save.champion ? "done" : i === save.club ? "now" : "";
      const mark = i < save.club || save.champion ? "✓ beaten" : i === save.club ? "▶ now" : "locked";
      return `<div class="club-row ${cls}"><span>${c.name}</span><span>${mark}</span></div>`;
    }).join("");
    leftPanel.innerHTML = `
      <h2>SCOREBOARD</h2>
      <table class="score"><tr><th></th>${endHead}<th>Total</th></tr>
      ${rowFor("you", "You", "red")}${rowFor("rival", club.name, "yellow")}</table>
      <h2>STONES THIS END</h2>
      <div class="stones-left">
        <span class="dot red"></span>You: ${MATCH.stonesPerEnd - s.thrown.you} to throw<br>
        <span class="dot yellow"></span>${club.name}: ${MATCH.stonesPerEnd - s.thrown.rival} to throw
      </div>
      <h2>THE CALL</h2>
      <div class="big-call">${s.callText}</div>
      <h2>CLUB LADDER</h2>${ladder}
      <div class="stones-left" style="margin-top:6px">Season: ${save.wins}W–${save.losses}L · ${save.seasonPoints} pts</div>`;

    const weightPct = Math.round((this.weight - 200) / (400 - 200) * 100);
    const shotBtn = (type, label) =>
      `<button data-shot="${type}" class="${this.shotType === type ? "sel" : ""}">${label}</button>`;
    const upgrades = UPGRADES.map((u) => {
      const level = save.upgrades[u.id], cost = upgradeCost(save, u.id);
      const pips = "●".repeat(level) + "○".repeat(u.max - level);
      return `<div class="upgrade"><span><b>${u.name}</b> <span class="pips">${pips}</span><br><small>${u.desc}</small></span>
        <button data-upgrade="${u.id}" ${cost === null || save.coins < cost ? "disabled" : ""}>${cost === null ? "MAX" : cost + "c"}</button></div>`;
    }).join("");
    rightPanel.innerHTML = `
      <h2>SHOT CALL</h2>
      <div class="btn-row">${shotBtn("guard", "1 Guard")}${shotBtn("draw", "2 Draw")}${shotBtn("takeout", "3 Take-out")}</div>
      <h2>WEIGHT</h2>
      <div class="meter"><div style="width:${weightPct}%"></div></div>
      <div class="meter-label"><span>guard</span><span>draw</span><span>take-out</span></div>
      <h2>CURL</h2>
      <div class="btn-row">
        <button data-curl="-1" class="${this.curl === -1 ? "sel" : ""}">Q ⟲ in-turn</button>
        <button data-curl="1" class="${this.curl === 1 ? "sel" : ""}">E ⟳ out-turn</button>
      </div>
      <button id="throw" class="primary" ${s.phase === "aim" && s.turn === "you" ? "" : "disabled"}>
        ${s.phase === "matchover" ? "NEXT MATCH (SPACE)" : "THROW STONE (SPACE)"}</button>
      <h2>SWEEPING</h2>
      <div class="big-call">Hold <b>SPACE</b> or mouse while your stone slides.
      Brushing <b>carries it farther</b> and <b>straightens the curl</b> — sweep to save a light draw, lay off to let it bend in.</div>
      <h2>UPGRADES</h2>${upgrades}`;
    rightPanel.querySelectorAll("[data-shot]").forEach((b) =>
      b.addEventListener("click", () => { sfx.click(); this.callShotType(b.dataset.shot); }));
    rightPanel.querySelectorAll("[data-curl]").forEach((b) =>
      b.addEventListener("click", () => { sfx.click(); this.setCurl(Number(b.dataset.curl)); }));
    rightPanel.querySelectorAll("[data-upgrade]").forEach((b) =>
      b.addEventListener("click", () => { if (buyUpgrade(this.save, b.dataset.upgrade)) { sfx.score(); this.refreshGuide(); this.renderPanels(); } }));
    const throwBtn = document.getElementById("throw");
    if (throwBtn) throwBtn.addEventListener("click", () => this.spacePressed());
  },
};

game.newMatch();
attachInput(canvas, game);

const shotParam = new URLSearchParams(location.search).get("shot");
if (shotParam) applyShotScene(game, Number(shotParam));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shotParam) game.update(now, dt);
  drawScene(ctx, game.state, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
