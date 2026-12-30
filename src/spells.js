// Spellcasting: catalog, spell slots, casting, rests.
// Pure logic (no Telegram) so it can be unit-tested with a seeded rng.
// Character shape: { cls, level, abilities, hp, maxHp, ac, ... } — see
// src/character.js. Casting state lives on the character itself:
//   c.spellSlotsUsed = [used1st, used2nd, used3rd]
//   c.hitDiceUsed    = number of hit dice spent
//   c.tempAc         = temporary AC bonus (Shield spell)
//   c.conditions     = { poisoned: roundsLeft, stunned: roundsLeft, ... }
import { CLASSES } from './data.js';
import { abilityMod } from './character.js';
import { roll } from './dice.js';
import { esc } from './format.js';
import { spellMissLine } from './flavor.js';

// Who can cast, and with which ability. Wizard/Cleric are full casters,
// Ranger is a half caster (slots from level 2). Everyone else: no spells.
// Note: Ranger's casting ability is WIS even though its class primary in
// data.js is DEX (used for weapon attacks).
export const CASTING_ABILITY = { wizard: 'int', cleric: 'wis', ranger: 'wis', bard: 'cha', paladin: 'cha', warlock: 'cha', druid: 'wis', pyromancer: 'cha', astrologer: 'int', flame_cleric: 'wis' };
export const FULL_CASTERS = ['wizard', 'cleric', 'bard', 'warlock', 'druid', 'pyromancer', 'astrologer', 'flame_cleric'];
export const HALF_CASTERS = ['ranger', 'paladin'];
export const isCaster = (cls) => cls in CASTING_ABILITY;

// Spell catalog. level 0 = cantrip (free, no slot).
//   kind: 'damage' | 'heal' | 'utility'
//   attack: true  -> spell attack roll vs target.ac (nat 20 crits, nat 1 misses)
//   autoHit: true -> always hits (Magic Missile)
//   save: { ability } -> target rolls d20 + (target.saveBonus || 0) vs spell DC;
//         on success damage is halved if halfOnSave, else negated;
//         condition (if any) applies only on a failed save.
//   condition / conditionRounds: applied to target.conditions on hit / failed save.
export const SPELLS = {
  // ---- Cantrips (level 0) ----
  fire_bolt: {
    fa: 'تیر آتشین', en: 'Fire Bolt', level: 0, classes: ['wizard', 'pyromancer'],
    kind: 'damage', damage: '1d10', attack: true,
    desc: 'یک شعله‌ی آتش به سمت هدف پرتاب می‌کنی.',
  },
  ray_of_frost: {
    fa: 'پرتو یخ', en: 'Ray of Frost', level: 0, classes: ['wizard', 'astrologer'],
    kind: 'damage', damage: '1d8', attack: true,
    desc: 'پرتو یخی که هدف را کند می‌کند (سرعتش کم می‌شود).',
  },
  poison_spray: {
    fa: 'اسپری سم', en: 'Poison Spray', level: 0, classes: ['wizard'],
    kind: 'damage', damage: '1d12', save: { ability: 'con' },
    condition: 'poisoned', conditionRounds: 1,
    desc: 'ابری از گاز سمی؛ هدف در صورت شکست در سیو مسموم می‌شود.',
  },
  sacred_flame: {
    fa: 'شعله‌ی مقدس', en: 'Sacred Flame', level: 0, classes: ['cleric', 'flame_cleric'],
    kind: 'damage', damage: '1d8', save: { ability: 'dex' },
    desc: 'نور مقدسی از آسمان روی هدف فرود می‌آید.',
  },
  guidance: {
    fa: 'هدایت', en: 'Guidance', level: 0, classes: ['cleric', 'druid', 'flame_cleric'],
    kind: 'utility',
    desc: 'به یک چک توانایی بعدی +1d4 اضافه می‌کند.',
  },

  // ---- Level 1 ----
  magic_missile: {
    fa: 'موشک جادویی', en: 'Magic Missile', level: 1, classes: ['wizard', 'astrologer'],
    kind: 'damage', damage: '3d4+3', autoHit: true,
    desc: 'سه موشک نیرویی که همیشه به هدف می‌خورند.',
  },
  shield: {
    fa: 'سپر جادویی', en: 'Shield', level: 1, classes: ['wizard', 'astrologer'],
    kind: 'utility',
    desc: 'تا شروع نوبت بعدی‌ات +۵ به AC اضافه می‌شود.',
  },
  cure_wounds: {
    fa: 'درمان زخم‌ها', en: 'Cure Wounds', level: 1, classes: ['cleric', 'ranger', 'bard', 'paladin', 'druid', 'flame_cleric'],
    kind: 'heal', heal: '1d8',
    desc: 'با لمس، زخم‌ها را درمان می‌کنی (1d8 + مادفایر توانایی جادویی).',
  },
  healing_word: {
    fa: 'کلمه‌ی درمان', en: 'Healing Word', level: 1, classes: ['cleric', 'bard', 'druid', 'flame_cleric'],
    kind: 'heal', heal: '1d4',
    desc: 'با یک کلمه از راه دور درمان می‌کنی (1d4 + مادفایر).',
  },
  guiding_bolt: {
    fa: 'تیر راهنما', en: 'Guiding Bolt', level: 1, classes: ['cleric', 'flame_cleric'],
    kind: 'damage', damage: '4d6', attack: true,
    desc: 'تیر نورانی؛ حمله‌ی بعدی به این هدف Advantage دارد.',
  },
  hunters_mark: {
    fa: 'نشان شکارچی', en: "Hunter's Mark", level: 1, classes: ['ranger'],
    kind: 'utility',
    desc: 'هدفت را نشان می‌کنی؛ حمله‌هایت به او +1d6 آسیب اضافه می‌زنند.',
  },
  entangle: {
    fa: 'درهم‌تنیدگی', en: 'Entangle', level: 1, classes: ['ranger', 'druid'],
    kind: 'utility', save: { ability: 'str' },
    condition: 'prone', conditionRounds: 1,
    desc: 'پیچک‌ها از زمین بیرون می‌زنند و هدف را زمین می‌زنند (Prone).',
  },

  // ---- Level 2 ----
  scorching_ray: {
    fa: 'پرتو سوزان', en: 'Scorching Ray', level: 2, classes: ['wizard', 'pyromancer'],
    kind: 'damage', damage: '6d6', attack: true,
    desc: 'سه پرتو آتش (در این بات ساده‌سازی شده: یک رول حمله، 6d6 آسیب).',
  },
  hold_person: {
    fa: 'نگه‌داشتن شخص', en: 'Hold Person', level: 2, classes: ['wizard', 'cleric', 'bard', 'warlock', 'druid', 'astrologer', 'flame_cleric'],
    kind: 'utility', save: { ability: 'wis' },
    condition: 'stunned', conditionRounds: 3,
    desc: 'هدف فلج می‌شود (Stunned) مگر در سیو خرد موفق شود.',
  },
  prayer_of_healing: {
    fa: 'دعای درمان', en: 'Prayer of Healing', level: 2, classes: ['cleric', 'flame_cleric'],
    kind: 'heal', heal: '2d8',
    desc: 'دعایی آرام که زخم‌ها را می‌بندد (2d8 + مادفایر).',
  },

  // ---- Level 3 ----
  fireball: {
    fa: 'گلوله‌ی آتش', en: 'Fireball', level: 3, classes: ['wizard', 'pyromancer'],
    kind: 'damage', damage: '8d6', save: { ability: 'dex' }, halfOnSave: true,
    desc: 'انفجار آتش؛ سیو چابکی برای نصف آسیب.',
  },
  lightning_bolt: {
    fa: 'تیر آذرخش', en: 'Lightning Bolt', level: 3, classes: ['wizard', 'astrologer'],
    kind: 'damage', damage: '8d6', save: { ability: 'dex' }, halfOnSave: true,
    desc: 'خطی از آذرخش؛ سیو چابکی برای نصف آسیب.',
  },
  spirit_guardians: {
    fa: 'نگهبانان روح', en: 'Spirit Guardians', level: 3, classes: ['cleric', 'flame_cleric'],
    kind: 'damage', damage: '3d8', save: { ability: 'wis' }, halfOnSave: true,
    desc: 'ارواح نگهبان دور تو می‌چرخند و به دشمن آسیب می‌زنند (ساده‌سازی شده).',
  },
  mass_healing_word: {
    fa: 'کلمه‌ی درمان جمعی', en: 'Mass Healing Word', level: 3, classes: ['cleric', 'bard', 'flame_cleric'],
    kind: 'heal', heal: '2d4',
    desc: 'موجی از درمان برای هم‌رزمان (در این بات روی یک هدف).',
  },

  // ---- Bard / Warlock / Druid / Paladin additions ----
  vicious_mockery: {
    fa: 'تمسخر گزنده', en: 'Vicious Mockery', level: 0, classes: ['bard'],
    kind: 'damage', damage: '1d4', save: { ability: 'wis' },
    desc: 'یه تیکه‌ی چنان سنگین می‌اندازی که هدف از خجالت آسیب می‌خورد.',
  },
  eldritch_blast: {
    fa: 'انفجار ماورایی', en: 'Eldritch Blast', level: 0, classes: ['warlock'],
    kind: 'damage', damage: '1d10', attack: true,
    desc: 'پرتو نیروی تاریک از پیمان وارلاک.',
  },
  thorn_whip: {
    fa: 'شلاق خار', en: 'Thorn Whip', level: 0, classes: ['druid'],
    kind: 'damage', damage: '1d6', attack: true,
    desc: 'پیچک خاردار به سمت هدف شلاق می‌زند.',
  },
  produce_flame: {
    fa: 'شعله‌ی طبیعت', en: 'Produce Flame', level: 0, classes: ['druid'],
    kind: 'damage', damage: '1d8', attack: true,
    desc: 'شعله‌ای در کف دستت می‌سازی و پرتابش می‌کنی.',
  },
  divine_smite: {
    fa: 'ضربه‌ی مقدس', en: 'Divine Smite', level: 1, classes: ['paladin'],
    kind: 'damage', damage: '2d8', attack: true,
    desc: 'سلاحت با نور مقدس می‌درخشد و ضربه‌ای آسمانی می‌زند.',
  },
  hellish_rebuke: {
    fa: 'سرزنش جهنمی', en: 'Hellish Rebuke', level: 1, classes: ['warlock'],
    kind: 'damage', damage: '2d10', save: { ability: 'dex' }, halfOnSave: true,
    desc: 'شعله‌های جهنمی دور کسی که اذیتت کرده حلقه می‌زنند.',
  },
  dissonant_whispers: {
    fa: 'زمزمه‌های ناهنجار', en: 'Dissonant Whispers', level: 1, classes: ['bard'],
    kind: 'damage', damage: '3d6', save: { ability: 'wis' }, halfOnSave: true,
    desc: 'ملودی وحشتناکی که فقط هدف می‌شنود و از درد فرار می‌کند.',
  },
  moonbeam: {
    fa: 'پرتو ماه', en: 'Moonbeam', level: 2, classes: ['druid'],
    kind: 'damage', damage: '2d10', save: { ability: 'con' }, halfOnSave: true,
    desc: 'ستونی از نور ماه روی هدف فرود می‌آید.',
  },
  shatter: {
    fa: 'خردکننده', en: 'Shatter', level: 2, classes: ['bard', 'warlock', 'wizard'],
    kind: 'damage', damage: '3d8', save: { ability: 'con' }, halfOnSave: true,
    desc: 'صدای مهیب جادویی که استخوان و شیشه را می‌لرزاند.',
  },
  aid: {
    fa: 'یاری', en: 'Aid', level: 2, classes: ['paladin', 'cleric'],
    kind: 'heal', heal: '2d6',
    desc: 'موجی از نیروی مقدس که هم‌رزمان را سرپا نگه می‌دارد.',
  },
  branding_smite: {
    fa: 'ضربه‌ی داغ‌گذار', en: 'Branding Smite', level: 2, classes: ['paladin'],
    kind: 'damage', damage: '2d6', attack: true,
    desc: 'سلاحت با نور سوزان می‌درخشد و هدف را نشان می‌کند.',
  },
  hypnotic_pattern: {
    fa: 'نقش هیپنوتیزمی', en: 'Hypnotic Pattern', level: 3, classes: ['bard', 'warlock', 'wizard'],
    kind: 'utility', save: { ability: 'wis' },
    condition: 'stunned', conditionRounds: 2,
    desc: 'رنگ‌های چرخان ذهن هدف را قفل می‌کنند (Stunned).',
  },
  // ---- Souls-like additions ----
  ash_ember: {
    fa: 'اخگر خاکستر', en: 'Ash Ember', level: 0, classes: ['pyromancer'],
    kind: 'damage', damage: '1d8', attack: true,
    desc: 'اخگری از خاکستر مردگان پرتاب می‌کنی.',
  },
  star_shard: {
    fa: 'ترکش ستاره', en: 'Star Shard', level: 0, classes: ['astrologer'],
    kind: 'damage', damage: '1d8', attack: true,
    desc: 'تکه‌ای از نور ستاره‌ی خاموش، تیز مثل تیغ.',
  },
  flame_lash: {
    fa: 'شلاق شعله', en: 'Flame Lash', level: 1, classes: ['pyromancer', 'flame_cleric'],
    kind: 'damage', damage: '2d6', save: { ability: 'dex' }, halfOnSave: true,
    desc: 'شلاقی از آتش مقدس؛ سیو چابکی برای نصف آسیب.',
  },
  ember_storm: {
    fa: 'طوفان اخگر', en: 'Ember Storm', level: 2, classes: ['pyromancer'],
    kind: 'damage', damage: '4d6', save: { ability: 'dex' }, halfOnSave: true,
    desc: 'گردبادی از اخگرهای سوزان دور هدف می‌چرخد.',
  },
  starfall: {
    fa: 'سقوط ستاره', en: 'Starfall', level: 3, classes: ['astrologer'],
    kind: 'damage', damage: '6d6', save: { ability: 'dex' }, halfOnSave: true,
    desc: 'ستاره‌ای خاموش را روی سر دشمن می‌اندازی.',
  },
};

// Derived: { wizard: ['fire_bolt', ...], cleric: [...], ranger: [...] }
export const CLASS_SPELLS = {};
for (const [key, spell] of Object.entries(SPELLS)) {
  for (const cls of spell.classes) {
    (CLASS_SPELLS[cls] ||= []).push(key);
  }
}

// Max spell slots per spell level 1..3 (index 0 = 1st level), by character
// level 1..10. This bot caps at 3rd-level slots, so higher real slots are
// simply not granted.
const FULL_CASTER_SLOTS = [
  [2, 0, 0], // 1
  [3, 0, 0], // 2
  [4, 2, 0], // 3
  [4, 3, 0], // 4
  [4, 3, 2], // 5
  [4, 3, 3], // 6
  [4, 3, 3], // 7
  [4, 3, 3], // 8
  [4, 3, 3], // 9
  [4, 3, 3], // 10
];
const HALF_CASTER_SLOTS = [
  [0, 0, 0], // 1
  [2, 0, 0], // 2
  [3, 0, 0], // 3
  [3, 0, 0], // 4
  [4, 2, 0], // 5
  [4, 2, 0], // 6
  [4, 3, 0], // 7
  [4, 3, 0], // 8
  [4, 3, 2], // 9
  [4, 3, 2], // 10
];

export function spellSlotsFor(cls, level) {
  const lvl = Math.max(1, Math.min(10, Math.floor(level) || 1));
  if (FULL_CASTERS.includes(cls)) return [...FULL_CASTER_SLOTS[lvl - 1]];
  if (HALF_CASTERS.includes(cls)) return [...HALF_CASTER_SLOTS[lvl - 1]];
  return [0, 0, 0];
}

// Highest spell level the character has slots for (0 = cantrips only / none).
export function maxSpellLevelFor(cls, level) {
  const slots = spellSlotsFor(cls, level);
  let max = 0;
  slots.forEach((n, i) => { if (n > 0) max = i + 1; });
  return max;
}

export function proficiencyBonus(level) {
  return 2 + Math.floor(((Math.max(1, Math.floor(level) || 1)) - 1) / 4);
}

// Idempotent: safe to call on every character load / cast.
export function ensureSpellState(c) {
  if (!c || typeof c !== 'object') return c;
  if (!Array.isArray(c.spellSlotsUsed) || c.spellSlotsUsed.length !== 3) {
    c.spellSlotsUsed = [0, 0, 0];
  }
  c.spellSlotsUsed = c.spellSlotsUsed.map((n) => Math.max(0, Math.floor(n) || 0));
  if (!Number.isFinite(c.hitDiceUsed) || c.hitDiceUsed < 0) c.hitDiceUsed = 0;
  if (!c.conditions || typeof c.conditions !== 'object') c.conditions = {};
  return c;
}

// Keys of spells this character can cast right now: on their class list and
// not above the highest spell level they have unlocked (cantrips included
// for casters). Non-casters know nothing.
export function knownSpells(c) {
  if (!c || !isCaster(c.cls)) return [];
  const maxLevel = maxSpellLevelFor(c.cls, c.level);
  return (CLASS_SPELLS[c.cls] || [])
    .filter((key) => SPELLS[key].level <= maxLevel)
    .sort((a, b) => SPELLS[a].level - SPELLS[b].level);
}

function castingMod(c) {
  const ability = CASTING_ABILITY[c?.cls] || CLASSES[c?.cls]?.primary || 'int';
  return abilityMod(c?.abilities?.[ability] ?? 10);
}

export function spellSaveDc(c) {
  return 8 + proficiencyBonus(c?.level) + castingMod(c);
}

export function spellAttackBonus(c) {
  return proficiencyBonus(c?.level) + castingMod(c);
}

// Remaining slots per spell level 1..3.
export function remainingSlots(c) {
  ensureSpellState(c);
  const max = spellSlotsFor(c.cls, c.level);
  return max.map((n, i) => Math.max(0, n - c.spellSlotsUsed[i]));
}

function applyCondition(target, spell) {
  if (!spell.condition) return null;
  if (!target.conditions || typeof target.conditions !== 'object') target.conditions = {};
  const rounds = spell.conditionRounds || 1;
  target.conditions[spell.condition] = Math.max(target.conditions[spell.condition] || 0, rounds);
  return spell.condition;
}

const CONDITION_FA = { poisoned: 'مسموم (Poisoned)', stunned: 'گیج/فلج (Stunned)', prone: 'زمین‌خورده (Prone)' };

// Cast a spell. Never throws on bad input; returns { ok:false, reason }.
// A slot is deducted only once the cast actually goes through (an attack
// that misses still spends the slot, as in D&D; a rejected cast does not).
// target: combatant/character-like { name, hp, maxHp, ac, saveBonus? }.
// Heal spells default to self; utility spells need no target except the
// save-or-condition ones (entangle, hold_person).
export function castSpell(c, key, { target = null, rng = Math.random } = {}) {
  try {
    if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.' };
    const spell = SPELLS[key];
    if (!spell) return { ok: false, reason: `جادوی نامعتبر: ${key}` };
    if (!isCaster(c.cls)) return { ok: false, reason: `${CLASSES[c.cls]?.fa || c.cls} نمی‌تواند جادو بزند.` };
    if (!knownSpells(c).includes(key)) {
      return { ok: false, reason: `«${spell.fa}» را هنوز یاد نگرفته‌ای (سطح یا کلاس کافی نیست).` };
    }
    ensureSpellState(c);

    const needsTarget = spell.kind === 'damage'
      || (spell.kind === 'utility' && spell.save);
    if (needsTarget && (!target || typeof target !== 'object')) {
      return { ok: false, reason: `برای «${spell.fa}» باید یک هدف انتخاب کنی.` };
    }
    if (spell.kind === 'damage' && typeof target.hp !== 'number') {
      return { ok: false, reason: 'هدف معتبر نیست (HP ندارد).' };
    }
    const healTarget = spell.kind === 'heal' ? (target || c) : null;
    if (spell.kind === 'heal' && (typeof healTarget.hp !== 'number' || typeof healTarget.maxHp !== 'number')) {
      return { ok: false, reason: 'هدف درمان معتبر نیست.' };
    }

    if (spell.level > 0) {
      const max = spellSlotsFor(c.cls, c.level)[spell.level - 1];
      if (c.spellSlotsUsed[spell.level - 1] >= max) {
        return { ok: false, reason: `اسلات سطح ${spell.level} نداری؛ استراحت طولانی لازم است.` };
      }
    }

    // All validation passed — the cast happens, so spend the slot.
    if (spell.level > 0) c.spellSlotsUsed[spell.level - 1] += 1;

    const spellOut = { key, ...spell };
    const casterName = esc(c.name || 'جادوگر');
    const targetName = esc(target?.name || 'هدف');

    if (spell.kind === 'heal') {
      const rolled = Math.max(1, roll(spell.heal, { rng }).total + castingMod(c));
      const before = healTarget.hp;
      healTarget.hp = Math.min(healTarget.maxHp, healTarget.hp + rolled);
      const healing = healTarget.hp - before;
      const revived = before === 0 && healTarget.hp > 0;
      return {
        ok: true, spell: spellOut, healing, rolledHealing: rolled, revived,
        text: `💚 ${casterName} ← ${esc(healTarget.name || casterName)}: **+${healing} HP**${revived ? ' و به هوش آمد!' : ''} (${healTarget.hp}/${healTarget.maxHp})`,
      };
    }

    if (spell.kind === 'damage') {
      let hit = true;
      let crit = false;
      let damage = 0;
      let condition = null;
      let detail = '';

      if (spell.attack) {
        const atk = roll('1d20', { rng });
        const natural = atk.rolls[0];
        crit = natural === 20;
        const total = atk.total + spellAttackBonus(c);
        hit = crit || (natural !== 1 && total >= (target.ac ?? 10));
        detail = `رول حمله ${total} در برابر AC ${target.ac ?? 10}`;
        if (hit) {
          damage = roll(spell.damage, { rng }).total;
          if (crit) damage += roll(spell.damage, { rng }).kept.reduce((a, b) => a + b, 0);
          condition = applyCondition(target, spell);
        }
      } else if (spell.save) {
        const dc = spellSaveDc(c);
        const saveRoll = roll('1d20', { rng }).total + (target.saveBonus || 0);
        const saved = saveRoll >= dc;
        damage = roll(spell.damage, { rng }).total;
        if (saved) damage = spell.halfOnSave ? Math.floor(damage / 2) : 0;
        else condition = applyCondition(target, spell);
        hit = damage > 0;
        detail = `سیو ${saveRoll} در برابر DC ${dc} — ${saved ? 'موفق' : 'ناموفق'}`;
      } else { // autoHit
        damage = roll(spell.damage, { rng }).total;
        condition = applyCondition(target, spell);
        detail = 'بدون رول حمله، حتماً می‌خورد';
      }

      damage = Math.max(0, damage);
      target.hp = Math.max(0, target.hp - damage);
      const condText = condition ? ` و ${CONDITION_FA[condition] || condition} شد` : '';
      return {
        ok: true, spell: spellOut, hit, crit, damage, condition,
        text: hit || damage > 0
          ? `🔮 ${casterName} «${spell.fa}» را رها می‌کند (${detail})${crit ? ' — 💥 کریتیکال!' : ''} ${targetName} **-${damage}** آسیب می‌خورد${condText}. (HP: ${target.hp}/${target.maxHp ?? '?'})`
          : `🔮 ${casterName} «${spell.fa}» را رها می‌کند (${detail}) ولی جادو ${spellMissLine()}؛ به ${targetName} نمی‌خورد.`,
      };
    }

    // Utility
    if (key === 'shield') {
      c.tempAc = 5;
      return { ok: true, spell: spellOut, text: `🛡 ${casterName} «${spell.fa}» زد؛ تا نوبت بعدی +۵ به AC (AC مؤثر: ${(c.ac || 0) + 5}).` };
    }
    if (key === 'guidance') {
      return { ok: true, spell: spellOut, text: `🧭 ${casterName} «${spell.fa}» زد؛ چک توانایی بعدی +1d4 می‌گیرد.` };
    }
    if (key === 'hunters_mark') {
      c.huntersMark = target?.name || true;
      return { ok: true, spell: spellOut, text: `🎯 ${casterName} «${spell.fa}» روی ${targetName} گذاشت؛ حمله‌هایش به او +1d6 آسیب می‌زنند.` };
    }
    if (spell.save && target) { // entangle, hold_person
      const dc = spellSaveDc(c);
      const saveRoll = roll('1d20', { rng }).total + (target.saveBonus || 0);
      const saved = saveRoll >= dc;
      const condition = saved ? null : applyCondition(target, spell);
      return {
        ok: true, spell: spellOut, hit: !saved, condition,
        text: saved
          ? `🔮 ${casterName} «${spell.fa}» را رها می‌کند ولی ${targetName} مقاومت می‌کند (سیو ${saveRoll}، DC ${dc})؛ جادو ${spellMissLine()}.`
          : `🔮 ${casterName} «${spell.fa}» را رها می‌کند؛ ${targetName} در سیو شکست می‌خورد (${saveRoll} در برابر DC ${dc}) و ${CONDITION_FA[condition] || condition} می‌شود.`,
      };
    }
    return { ok: true, spell: spellOut, text: `🔮 ${casterName} «${spell.fa}» زد. ${spell.desc}` };
  } catch (err) {
    return { ok: false, reason: `خطا در اجرای جادو: ${err.message}` };
  }
}

// Long rest: full HP, all slots back, hit dice back, temp AC and
// conditions cleared.
export function longRest(c) {
  if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.' };
  ensureSpellState(c);
  c.hp = c.maxHp;
  c.spellSlotsUsed = [0, 0, 0];
  c.hitDiceUsed = 0;
  delete c.tempAc;
  delete c.huntersMark;
  c.conditions = {};
  return {
    ok: true, hp: c.hp, maxHp: c.maxHp,
    spellSlots: spellSlotsFor(c.cls, c.level),
    hitDiceLeft: Math.max(1, Math.floor(c.level) || 1),
    text: `🌙 ${c.name || 'قهرمان'} استراحت طولانی کرد؛ HP کامل شد (${c.hp}/${c.maxHp}) و همه‌ی اسلات‌های جادو برگشتند.`,
  };
}

// Short rest: spend one hit die (total = character level) to heal
// max(1, hitDie roll + CON mod), capped at maxHp. Does not spend the die
// if HP is already full or no dice are left. rng: function or { rng }.
export function shortRest(c, rngOrOpts = Math.random) {
  const rng = typeof rngOrOpts === 'function' ? rngOrOpts : (rngOrOpts?.rng || Math.random);
  if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.', healed: 0, hitDiceLeft: 0 };
  ensureSpellState(c);
  const totalDice = Math.max(1, Math.floor(c.level) || 1);
  const hitDiceLeft = Math.max(0, totalDice - c.hitDiceUsed);
  if (hitDiceLeft <= 0) {
    return { ok: false, reason: 'تاس استراحت (Hit Die) نداری؛ استراحت طولانی لازم است.', healed: 0, hitDiceLeft: 0 };
  }
  if (c.hp >= c.maxHp) {
    return { ok: false, reason: 'HP‌ات پر است؛ نیازی به استراحت کوتاه نیست.', healed: 0, hitDiceLeft };
  }
  const hitDie = CLASSES[c.cls]?.hitDie || 8;
  const rolled = Math.max(1, roll(`1d${hitDie}`, { rng }).total + abilityMod(c.abilities?.con ?? 10));
  const before = c.hp;
  c.hp = Math.min(c.maxHp, c.hp + rolled);
  c.hitDiceUsed += 1;
  const healed = c.hp - before;
  return {
    ok: true, healed, rolledHealing: rolled,
    hitDiceLeft: hitDiceLeft - 1, hp: c.hp, maxHp: c.maxHp,
    text: `🍞 ${c.name || 'قهرمان'} استراحت کوتاه کرد و ${healed} HP درمان شد (HP: ${c.hp}/${c.maxHp}، تاس استراحت باقی‌مانده: ${hitDiceLeft - 1}).`,
  };
}
