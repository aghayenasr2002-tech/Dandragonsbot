// Character editing (pure logic, unit-tested): rename, change race/class,
// reroll abilities, reset. Level/XP/gold/inventory survive race/class
// changes; HP/AC/spell slots are recomputed from the new race/class.
import { ABILITIES, CLASSES, RACES } from './data.js';
import { abilityMod } from './character.js';
import { rollAbilityScore } from './dice.js';
import { ensureFlask, maxFlasksFor } from './souls.js';

export function maxHpFor(cls, level, conMod) {
  const hitDie = CLASSES[cls].hitDie;
  const perLevel = Math.max(1, Math.floor(hitDie / 2) + 1 + conMod);
  return Math.max(1, hitDie + conMod + (Math.max(1, level) - 1) * perLevel);
}

export function acFor(cls, dexScore) {
  return CLASSES[cls].acBase + Math.max(0, Math.min(2, abilityMod(dexScore)));
}

// Recompute maxHp/AC from current race+class+abilities, keeping HP fraction.
export function recomputeDerived(c) {
  const frac = c.maxHp > 0 ? c.hp / c.maxHp : 1;
  c.maxHp = maxHpFor(c.cls, c.level || 1, abilityMod(c.abilities.con));
  c.hp = Math.max(c.hp > 0 ? 1 : 0, Math.min(c.maxHp, Math.round(c.maxHp * frac)));
  c.ac = acFor(c.cls, c.abilities.dex);
  c.maxFlasks = maxFlasksFor(c.level);
  ensureFlask(c);
  return c;
}

export function renameCharacter(c, name) {
  const clean = String(name ?? '').replace(/[*_`[\]]/g, '').trim().slice(0, 40);
  if (!clean) return { ok: false, reason: 'اسم خالی نمی‌شه.' };
  c.name = clean;
  return { ok: true, name: clean };
}

export function changeRace(c, race) {
  if (!RACES[race]) return { ok: false, reason: 'نژاد نامعتبره.' };
  const old = RACES[c.race]?.bonuses || {};
  const next = RACES[race].bonuses || {};
  for (const ab of ABILITIES) {
    c.abilities[ab] = c.abilities[ab] - (old[ab] || 0) + (next[ab] || 0);
  }
  c.race = race;
  recomputeDerived(c);
  return { ok: true };
}

export function changeClass(c, cls) {
  if (!CLASSES[cls]) return { ok: false, reason: 'کلاس نامعتبره.' };
  c.cls = cls;
  c.spellSlotsUsed = [0, 0, 0];
  c.hitDiceUsed = 0;
  delete c.tempAc;
  delete c.huntersMark;
  recomputeDerived(c);
  return { ok: true };
}

export function rerollAbilities(c, rng = Math.random) {
  const bonuses = RACES[c.race]?.bonuses || {};
  c.rolls = {};
  for (const ab of ABILITIES) {
    const r = rollAbilityScore(rng);
    c.rolls[ab] = r;
    c.abilities[ab] = r.score + (bonuses[ab] || 0);
  }
  recomputeDerived(c);
  return { ok: true };
}

// Full reset: back to level 1 with starter gear. Name/race/class/id stay.
export function resetCharacter(c) {
  c.level = 1;
  c.xp = 0;
  c.gold = 10;
  c.inventory = ['کوله‌پشتی ماجراجویی', 'مشعل ×۲', 'جیره‌ی سفر ×۳', ...(CLASSES[c.cls].gear || [])];
  c.items = {};
  c.equipment = { weapon: null, armor: null, shield: false };
  c.spellSlotsUsed = [0, 0, 0];
  c.hitDiceUsed = 0;
  c.conditions = {};
  delete c.tempAc;
  delete c.huntersMark;
  c.maxHp = maxHpFor(c.cls, 1, abilityMod(c.abilities.con));
  c.hp = c.maxHp;
  c.ac = acFor(c.cls, c.abilities.dex);
  c.maxFlasks = maxFlasksFor(1);
  c.flasks = c.maxFlasks;
  return { ok: true };
}
