// Season campaign: a five-club ladder, coins, upgrades and match grades.
import { CLUBS, UPGRADES } from "./config.js";

const SAVE_KEY = "sweep-and-stone-save-v1";

export function freshSave() {
  return { club: 0, coins: 40, upgrades: { brush: 0, polish: 0, scout: 0 },
    wins: 0, losses: 0, seasonPoints: 0, champion: false };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return { ...freshSave(), ...JSON.parse(raw) };
  } catch (e) { /* private mode: play unsaved */ }
  return freshSave();
}

export function storeSave(save) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
}

export function currentClub(save) {
  return CLUBS[Math.min(save.club, CLUBS.length - 1)];
}

export function upgradeCost(save, id) {
  const def = UPGRADES.find((u) => u.id === id);
  const level = save.upgrades[id];
  return level >= def.max ? null : def.cost[level];
}

export function buyUpgrade(save, id) {
  const cost = upgradeCost(save, id);
  if (cost === null || save.coins < cost) return false;
  save.coins -= cost;
  save.upgrades[id] += 1;
  storeSave(save);
  return true;
}

// Rewards after a match: coins for points and the win, season points for
// the ladder, and a letter grade for the performance.
export function settleMatch(save, youScore, rivalScore) {
  const won = youScore > rivalScore;
  const margin = youScore - rivalScore;
  const coins = 30 + youScore * 8 + (won ? 70 + margin * 10 : 0);
  save.coins += coins;
  save.seasonPoints += won ? 3 : youScore === rivalScore ? 1 : 0;
  if (won) {
    save.wins += 1;
    if (save.club >= CLUBS.length - 1) save.champion = true;
    else save.club += 1;
  } else if (youScore < rivalScore) {
    save.losses += 1;
  }
  const grade = margin >= 5 ? "S" : margin >= 3 ? "A" : margin >= 1 ? "B" : margin === 0 ? "C" : "D";
  storeSave(save);
  return { won, coins, grade };
}
