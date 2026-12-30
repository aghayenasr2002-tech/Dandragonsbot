// Souls-like mechanics for the «سرزمین خاکستر» campaign (inspired by
// Elden Ring / Dark Souls, all names and text original):
//   • «روح» currency earned from kills, carried on the character.
//   • On death all carried souls drop at a bloodstain (لکه‌ی خون) in the
//     scene where you died. Return there to retrieve them; die again
//     before retrieving and they are lost forever.
//   • Bonfires (آتش مقدس) restore HP + flasks but respawn regular enemies.
//   • Estus-like flask charges, refilled only at bonfires.
//   • Bosses get a name banner, a health bar and a phase 2 at half HP.
// Pure logic, no Telegram, unit-tested in tests/souls.test.js.
import { MONSTERS } from './data.js';
import { roll } from './dice.js';

export function ensureSouls(game) {
  if (!game.souls || typeof game.souls !== 'object') {
    game.souls = { balances: {}, bloodstains: {}, lastBonfire: null, deaths: 0, respawns: 0 };
  }
  game.souls.balances ||= {};
  game.souls.bloodstains ||= {};
  game.souls.deaths = Number(game.souls.deaths) || 0;
  game.souls.respawns = Number(game.souls.respawns) || 0;
  return game.souls;
}

export const soulsBalance = (game, userId) => ensureSouls(game).balances[String(userId)] || 0;

export function awardSouls(game, userId, amount) {
  const s = ensureSouls(game);
  const key = String(userId);
  s.balances[key] = Math.max(0, (s.balances[key] || 0) + Math.max(0, Math.floor(amount) || 0));
  return s.balances[key];
}

// Souls earned per player for a combat: roughly half the XP value.
export const soulsForXp = (xp) => Math.max(5, Math.floor((Number(xp) || 0) / 2));

// Death: carried souls drop at a bloodstain in `sceneId`. Any previous
// un-retrieved bloodstain is lost forever (classic souls rule).
// Returns { dropped, lost }.
export function dropSoulsOnDeath(game, userId, sceneId) {
  const s = ensureSouls(game);
  const key = String(userId);
  const lost = s.bloodstains[key]?.amount || 0;
  const dropped = s.balances[key] || 0;
  s.balances[key] = 0;
  if (dropped > 0) s.bloodstains[key] = { amount: dropped, sceneId };
  else delete s.bloodstains[key];
  return { dropped, lost };
}

// Entering the bloodstain's scene retrieves the souls. Returns amount (0 if none here).
export function retrieveBloodstain(game, userId, sceneId) {
  const s = ensureSouls(game);
  const key = String(userId);
  const stain = s.bloodstains[key];
  if (!stain || stain.sceneId !== sceneId) return 0;
  delete s.bloodstains[key];
  s.balances[key] = (s.balances[key] || 0) + stain.amount;
  return stain.amount;
}

export const bloodstainOf = (game, userId) => ensureSouls(game).bloodstains[String(userId)] || null;

// ---- Flask (Estus-like) ----
export const maxFlasksFor = (level = 1) => Math.min(5, 3 + Math.floor((Math.max(1, level) - 1) / 3));

export function ensureFlask(c) {
  if (!c || typeof c !== 'object') return c;
  c.maxFlasks = Math.max(1, Number(c.maxFlasks) || maxFlasksFor(c.level));
  if (!Number.isFinite(c.flasks)) c.flasks = c.maxFlasks;
  c.flasks = Math.max(0, Math.min(c.maxFlasks, Math.floor(c.flasks)));
  return c;
}

export function refillFlasks(c) {
  ensureFlask(c);
  c.flasks = c.maxFlasks;
  return c.flasks;
}

// Drink one charge: heal 2d4 + level. Returns { ok, healed, left, reason? }.
export function useFlask(c, rng = Math.random) {
  ensureFlask(c);
  if (c.flasks <= 0) return { ok: false, healed: 0, left: 0, reason: 'فلاسکت خالیه و فقط صدای خشکی می‌ده! باید به آتش مقدس برگردی 🔥' };
  if (c.hp >= c.maxHp) return { ok: false, healed: 0, left: c.flasks, reason: 'HP‌ات پره؛ فلاسک رو برای وقتی نگه دار که خونت روی خاکه.' };
  c.flasks -= 1;
  const rolled = roll('2d4', { rng }).total + Math.max(1, c.level || 1);
  const before = c.hp;
  c.hp = Math.min(c.maxHp, c.hp + rolled);
  return { ok: true, healed: c.hp - before, left: c.flasks };
}

// ---- Bonfire ----
export function restAtBonfire(game, characters, sceneId) {
  const s = ensureSouls(game);
  s.lastBonfire = sceneId;
  s.respawns += 1; // regular enemies return
  for (const c of characters) {
    c.hp = c.maxHp;
    c.conditions = {};
    refillFlasks(c);
  }
  return { sceneId, respawns: s.respawns };
}

// ---- Boss phases ----
export const isBoss = (combatant) => Boolean(combatant?.boss || MONSTERS[combatant?.key]?.boss);

// If a boss just crossed half HP, enter phase 2: stronger attacks.
// Returns true exactly once (the transition), false otherwise.
export function checkBossPhase(combatant) {
  if (!combatant || combatant.kind !== 'monster' || !isBoss(combatant)) return false;
  if (combatant.phase2 || combatant.hp <= 0) return false;
  if (combatant.hp > combatant.maxHp / 2) return false;
  const phase2 = MONSTERS[combatant.key]?.phase2 || {};
  combatant.phase2 = true;
  combatant.attackBonus = (combatant.attackBonus ?? MONSTERS[combatant.key].attackBonus) + (phase2.attackBonus ?? 2);
  if (phase2.damage) combatant.damage = phase2.damage;
  return true;
}
