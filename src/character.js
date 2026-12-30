import { ABILITIES, ABILITY_FA, CLASSES, RACES } from './data.js';
import { rollAbilityScore, rollDie } from './dice.js';
import { esc, hpBar } from './format.js';
import { maxFlasksFor } from './souls.js';

export function abilityMod(score) {
  return Math.floor((score - 10) / 2);
}

export function createCharacter({ userId, name, race, cls, rng = Math.random }) {
  const raceData = RACES[race];
  const classData = CLASSES[cls];
  if (!raceData) throw new Error(`نژاد نامعتبر: ${race}`);
  if (!classData) throw new Error(`کلاس نامعتبر: ${cls}`);
  if (!name || !String(name).trim()) throw new Error('اسم کاراکتر خالی است');
  const abilities = {};
  const rolls = {};
  for (const ab of ABILITIES) {
    const r = rollAbilityScore(rng);
    rolls[ab] = r;
    abilities[ab] = r.score + (raceData.bonuses[ab] || 0);
  }
  const conMod = abilityMod(abilities.con);
  const maxHp = Math.max(1, classData.hitDie + conMod);
  return {
    id: `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
    userId, name: String(name).trim().slice(0, 40), race, cls,
    level: 1, xp: 0, abilities, rolls,
    maxHp, hp: maxHp,
    ac: classData.acBase + Math.max(0, Math.min(2, abilityMod(abilities.dex))),
    inventory: ['کوله‌پشتی ماجراجویی', 'مشعل ×۲', 'جیره‌ی سفر ×۳', ...(classData.gear || [])],
    flasks: maxFlasksFor(1), maxFlasks: maxFlasksFor(1),
    items: {}, equipment: { weapon: null, armor: null, shield: false },
    spellSlotsUsed: [0, 0, 0], hitDiceUsed: 0, conditions: {},
    gold: 10,
    createdAt: Date.now(),
  };
}

export const XP_THRESHOLDS = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000];

export function levelForXp(xp) {
  let level = 1;
  for (let i = 0; i < XP_THRESHOLDS.length; i++) if (xp >= XP_THRESHOLDS[i]) level = i + 1;
  return level;
}

// Returns { leveledUp, newLevel, hpGained }
export function awardXp(character, amount, rng = Math.random) {
  character.xp += Math.max(0, amount);
  const newLevel = levelForXp(character.xp);
  let hpGained = 0;
  while (character.level < newLevel) {
    character.level += 1;
    const gain = Math.max(1, rollDie(CLASSES[character.cls].hitDie, rng) + abilityMod(character.abilities.con));
    hpGained += gain;
    character.maxHp += gain;
    character.hp += gain;
  }
  return { leveledUp: hpGained > 0, newLevel: character.level, hpGained };
}

export function proficiencyBonus(character) {
  return 2 + Math.floor(((character.level || 1) - 1) / 4);
}

export function attackBonus(character) {
  const primary = CLASSES[character.cls].primary;
  return proficiencyBonus(character) + abilityMod(character.abilities[primary]);
}

export function formatSheet(c) {
  const race = RACES[c.race]; const cls = CLASSES[c.cls];
  const ab = (k) => { const m = abilityMod(c.abilities[k]); return `${k.toUpperCase()} ${c.abilities[k]} (${m >= 0 ? '+' : ''}${m})`; };
  const items = c.items ? Object.entries(c.items).filter(([, n]) => n > 0) : [];
  const equip = [c.equipment?.weapon, c.equipment?.armor, c.equipment?.shield ? 'سپر' : null].filter(Boolean);
  return [
    `🧙 **${esc(c.name)}** — ${race.fa} ${cls.fa} · سطح ${c.level}`,
    `❤️ ${hpBar(c.hp, c.maxHp)} ${c.hp}/${c.maxHp}  🛡 AC ${c.ac}  ✨ XP ${c.xp}  🪙 ${c.gold}`,
    `⚔️ ${cls.weapon.fa} (${cls.weapon.damage}) · حمله +${attackBonus(c)}${c.maxFlasks ? `  🧪 فلاسک ${c.flasks ?? c.maxFlasks}/${c.maxFlasks}` : ''}`,
    `${ab('str')} · ${ab('dex')} · ${ab('con')}`,
    `${ab('int')} · ${ab('wis')} · ${ab('cha')}`,
    ...(c.inventory?.length ? [`🎒 ${c.inventory.map(esc).join('، ')}`] : []),
    ...(items.length ? [`🧪 ${items.map(([k, n]) => `${k} ×${n}`).join('، ')}`] : []),
    ...(equip.length ? [`🛡 تجهیزات: ${equip.join('، ')}`] : []),
  ].join('\n');
}
