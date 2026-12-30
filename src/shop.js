// Shop, inventory, equipment. Pure logic (no Telegram), rng injectable.
// Character gains two fields (see ensureInventory):
//   c.items     = { potion_healing: 2, longsword: 1, ... }  (counts by key)
//   c.equipment = { weapon: 'longsword'|null, armor: 'chain_mail'|null, shield: bool }
// c.gold and c.ac are updated in place. The old free-text c.inventory list
// from character creation is left untouched.
import { CLASSES } from './data.js';
import { abilityMod } from './character.js';
import { roll } from './dice.js';

// type: 'potion' | 'weapon' | 'armor' | 'shield' | 'gear'
// armor: acBase + DEX mod capped at dexCap (null = uncapped, 0 = no DEX)
// shield: acBonus added while equipped. potion: heal dice expr, or
// cure: '<condition>' for antidote-style items.
export const SHOP_ITEMS = {
  potion_healing: {
    fa: 'معجون درمان', en: 'Potion of Healing', price: 50, type: 'potion', heal: '2d4+2',
    desc: 'با خوردنش 2d4+2 HP برمی‌گردد.',
  },
  potion_greater: {
    fa: 'معجون درمان بزرگ', en: 'Potion of Greater Healing', price: 150, type: 'potion', heal: '4d4+4',
    desc: 'با خوردنش 4d4+4 HP برمی‌گردد.',
  },
  antidote: {
    fa: 'پادزهر', en: 'Antidote', price: 50, type: 'potion', cure: 'poisoned',
    desc: 'مسمومیت (Poisoned) را برطرف می‌کند.',
  },
  dagger: {
    fa: 'خنجر', en: 'Dagger', price: 2, type: 'weapon', damage: '1d4',
    desc: 'سلاح سبک و سریع؛ قابل پرتاب هم هست.',
  },
  shortsword: {
    fa: 'شمشیر کوتاه', en: 'Shortsword', price: 10, type: 'weapon', damage: '1d6',
    desc: 'شمشیر سبک و خوش‌دست.',
  },
  longsword: {
    fa: 'شمشیر بلند', en: 'Longsword', price: 15, type: 'weapon', damage: '1d8',
    desc: 'سلاح کلاسیک شوالیه‌ها.',
  },
  greataxe: {
    fa: 'تبر بزرگ', en: 'Greataxe', price: 30, type: 'weapon', damage: '1d12',
    desc: 'تبر دو دستی سنگین با آسیب وحشتناک.',
  },
  longbow: {
    fa: 'کمان بلند', en: 'Longbow', price: 50, type: 'weapon', damage: '1d8',
    desc: 'کمان بلند برای شلیک از راه دور.',
  },
  quarterstaff: {
    fa: 'عصای جنگی', en: 'Quarterstaff', price: 2, type: 'weapon', damage: '1d6',
    desc: 'عصای چوبی محکم؛ سلاح محبوب جادوگرها.',
  },
  leather_armor: {
    fa: 'زره چرمی', en: 'Leather Armor', price: 10, type: 'armor', acBase: 11, dexCap: null,
    desc: 'AC 11 + مادفایر چابکی (بدون سقف).',
  },
  chain_shirt: {
    fa: 'زره زنجیری سبک', en: 'Chain Shirt', price: 50, type: 'armor', acBase: 13, dexCap: 2,
    desc: 'AC 13 + مادفایر چابکی (حداکثر +۲).',
  },
  chain_mail: {
    fa: 'زره زنجیری سنگین', en: 'Chain Mail', price: 75, type: 'armor', acBase: 16, dexCap: 0,
    desc: 'AC 16 ثابت؛ چابکی رویش اثری ندارد.',
  },
  shield_item: {
    fa: 'سپر', en: 'Shield', price: 10, type: 'shield', acBonus: 2,
    desc: '+۲ به AC وقتی دستت باشد.',
  },
  rope: {
    fa: 'طناب ۵۰ فوتی', en: 'Rope (50 ft)', price: 1, type: 'gear',
    desc: 'طناب کنفی محکم برای بالا رفتن و بستن.',
  },
  torch: {
    fa: 'مشعل', en: 'Torch', price: 1, type: 'gear',
    desc: 'یک ساعت نور می‌دهد.',
  },
  thieves_tools: {
    fa: 'ابزار دزدی', en: "Thieves' Tools", price: 25, type: 'gear',
    desc: 'برای باز کردن قفل و خنثی کردن تله.',
  },
  holy_symbol: {
    fa: 'نماد مقدس', en: 'Holy Symbol', price: 5, type: 'gear',
    desc: 'فوکوس جادویی کلریک‌ها.',
  },
  spellbook: {
    fa: 'کتاب جادو', en: 'Spellbook', price: 50, type: 'gear',
    desc: 'کتاب طلسم‌های جادوگر؛ بدونش جادو آماده نمی‌شود.',
  },
};

const TYPE_FA = {
  potion: '🧪 معجون‌ها',
  weapon: '⚔️ سلاح‌ها',
  armor: '🛡 زره‌ها',
  shield: '🛡 سپر',
  gear: '🎒 وسایل',
};

// Idempotent: safe to call on every character load / shop action.
export function ensureInventory(c) {
  if (!c || typeof c !== 'object') return c;
  if (!c.items || typeof c.items !== 'object' || Array.isArray(c.items)) c.items = {};
  for (const [key, n] of Object.entries(c.items)) {
    const count = Math.max(0, Math.floor(n) || 0);
    if (count === 0) delete c.items[key];
    else c.items[key] = count;
  }
  if (!c.equipment || typeof c.equipment !== 'object') {
    c.equipment = { weapon: null, armor: null, shield: false };
  }
  if (!('weapon' in c.equipment)) c.equipment.weapon = null;
  if (!('armor' in c.equipment)) c.equipment.armor = null;
  c.equipment.shield = Boolean(c.equipment.shield);
  if (!Number.isFinite(c.gold)) c.gold = 0;
  return c;
}

// Recompute c.ac from equipment. With armor: acBase + DEX mod capped at
// dexCap (null = uncapped; 0 = heavy armor, DEX ignored entirely).
// Without armor: class acBase + DEX mod clamped to [0, 2] (same formula as
// createCharacter). +2 while a shield is equipped. Note: the Shield spell's
// c.tempAc is separate and not folded in here.
export function recomputeAc(c) {
  ensureInventory(c);
  const dexMod = abilityMod(c.abilities?.dex ?? 10);
  const armor = c.equipment.armor ? SHOP_ITEMS[c.equipment.armor] : null;
  let ac;
  if (armor && armor.type === 'armor') {
    const dexPart = armor.dexCap === 0 ? 0 : Math.min(armor.dexCap ?? Infinity, dexMod);
    ac = armor.acBase + dexPart;
  } else {
    const classBase = CLASSES[c.cls]?.acBase ?? 10;
    ac = classBase + Math.max(0, Math.min(2, dexMod));
  }
  if (c.equipment.shield) ac += SHOP_ITEMS.shield_item.acBonus;
  c.ac = ac;
  return ac;
}

export function buyItem(c, key) {
  if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.' };
  const item = SHOP_ITEMS[key];
  if (!item) return { ok: false, reason: `چنین کالایی در فروشگاه نیست: ${key}` };
  ensureInventory(c);
  if (c.gold < item.price) {
    return { ok: false, reason: `طلایت کافی نیست: «${item.fa}» ${item.price} طلا می‌خواهد و تو ${c.gold} طلا داری.` };
  }
  c.gold -= item.price;
  c.items[key] = (c.items[key] || 0) + 1;
  return {
    ok: true, item: { key, ...item }, gold: c.gold, count: c.items[key],
    text: `🛒 «${item.fa}» را به ${item.price} طلا خریدی. (طلا: ${c.gold}، تعداد: ${c.items[key]})`,
  };
}

export function sellItem(c, key) {
  if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.' };
  const item = SHOP_ITEMS[key];
  if (!item) return { ok: false, reason: `چنین کالایی در فروشگاه نیست: ${key}` };
  ensureInventory(c);
  if (!c.items[key]) return { ok: false, reason: `«${item.fa}» نداری که بفروشی.` };
  const gained = Math.floor(item.price / 2);
  c.items[key] -= 1;
  if (c.items[key] === 0) delete c.items[key];
  c.gold += gained;
  // Selling the last copy of something equipped unequips it.
  let unequipped = false;
  if (!c.items[key]) {
    if (c.equipment.weapon === key) { c.equipment.weapon = null; unequipped = true; }
    if (c.equipment.armor === key) { c.equipment.armor = null; unequipped = true; }
    if (item.type === 'shield' && c.equipment.shield) { c.equipment.shield = false; unequipped = true; }
    if (unequipped) recomputeAc(c);
  }
  return {
    ok: true, item: { key, ...item }, gained, gold: c.gold, unequipped, ac: c.ac,
    text: `💰 «${item.fa}» را به ${gained} طلا فروختی.${unequipped ? ' (از تنت درآمد)' : ''} (طلا: ${c.gold})`,
  };
}

// Equip a weapon / armor / shield you own; recomputes AC.
export function equipItem(c, key) {
  if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.' };
  const item = SHOP_ITEMS[key];
  if (!item) return { ok: false, reason: `چنین کالایی در فروشگاه نیست: ${key}` };
  ensureInventory(c);
  if (!c.items[key]) return { ok: false, reason: `«${item.fa}» را نداری؛ اول از فروشگاه بخرش.` };
  if (item.type === 'weapon') c.equipment.weapon = key;
  else if (item.type === 'armor') c.equipment.armor = key;
  else if (item.type === 'shield') c.equipment.shield = true;
  else return { ok: false, reason: `«${item.fa}» پوشیدنی نیست.` };
  const ac = recomputeAc(c);
  return {
    ok: true, item: { key, ...item }, ac,
    text: item.type === 'weapon'
      ? `⚔️ «${item.fa}» را دست گرفتی (آسیب: ${item.damage}).`
      : `🛡 «${item.fa}» را پوشیدی؛ AC تو حالا ${ac} است.`,
  };
}

// The weapon attacks should use: equipped shop weapon, else class weapon.
export function equippedWeapon(c) {
  if (c && typeof c === 'object') {
    ensureInventory(c);
    const key = c.equipment.weapon;
    const item = key ? SHOP_ITEMS[key] : null;
    if (item && item.type === 'weapon' && c.items[key]) {
      return { key, fa: item.fa, en: item.en, damage: item.damage };
    }
  }
  const classWeapon = CLASSES[c?.cls]?.weapon;
  if (classWeapon) return { key: null, fa: classWeapon.fa, en: classWeapon.fa, damage: classWeapon.damage };
  return { key: null, fa: 'مشت', en: 'Unarmed', damage: '1d4' };
}

// Drink a potion / use an antidote. Does not consume the item when it
// would do nothing (full HP, not poisoned). rng: function or { rng }.
export function useItem(c, key, rngOrOpts = Math.random) {
  const rng = typeof rngOrOpts === 'function' ? rngOrOpts : (rngOrOpts?.rng || Math.random);
  if (!c || typeof c !== 'object') return { ok: false, reason: 'کاراکتری وجود ندارد.' };
  const item = SHOP_ITEMS[key];
  if (!item) return { ok: false, reason: `چنین کالایی در فروشگاه نیست: ${key}` };
  ensureInventory(c);
  if (!c.items[key]) return { ok: false, reason: `«${item.fa}» نداری.` };
  if (item.type !== 'potion') {
    return { ok: false, reason: `«${item.fa}» خوردنی نیست${['weapon', 'armor', 'shield'].includes(item.type) ? '؛ بپوشش (equip)' : ''}.` };
  }

  if (item.cure) {
    if (!c.conditions?.[item.cure]) {
      return { ok: false, reason: `مسموم نیستی؛ «${item.fa}» لازم نیست.` };
    }
    delete c.conditions[item.cure];
    c.items[key] -= 1;
    if (c.items[key] === 0) delete c.items[key];
    return {
      ok: true, item: { key, ...item }, cured: item.cure,
      text: `🧪 «${item.fa}» را خوردی و مسمومیتت برطرف شد.`,
    };
  }

  if (typeof c.hp !== 'number' || typeof c.maxHp !== 'number') {
    return { ok: false, reason: 'کاراکتر معتبر نیست (HP ندارد).' };
  }
  if (c.hp >= c.maxHp) {
    return { ok: false, reason: 'HP‌ات پر است؛ معجون را نگه دار برای وقتی لازم شد.' };
  }
  const rolled = roll(item.heal, { rng }).total;
  const before = c.hp;
  c.hp = Math.min(c.maxHp, c.hp + rolled);
  const healed = c.hp - before;
  c.items[key] -= 1;
  if (c.items[key] === 0) delete c.items[key];
  return {
    ok: true, item: { key, ...item }, healed, rolledHealing: rolled,
    revived: before === 0 && c.hp > 0,
    text: `🧪 «${item.fa}» را خوردی و ${healed} HP درمان شدی (HP: ${c.hp}/${c.maxHp}).`,
  };
}

// Persian shop listing, grouped by type, with the /buy key for each item.
export function formatShop() {
  const lines = ['🏪 **فروشگاه ماجراجوها**', 'برای خرید: `/buy کلید` — مثلاً `/buy potion_healing`', ''];
  for (const type of ['potion', 'weapon', 'armor', 'shield', 'gear']) {
    const entries = Object.entries(SHOP_ITEMS).filter(([, item]) => item.type === type);
    if (!entries.length) continue;
    lines.push(TYPE_FA[type]);
    for (const [key, item] of entries) {
      const stat = item.damage ? `آسیب ${item.damage}`
        : item.heal ? `درمان ${item.heal}`
        : item.acBase ? `AC ${item.acBase}${item.dexCap === null ? '+DEX' : item.dexCap ? `+DEX (حداکثر ${item.dexCap})` : ''}`
        : item.acBonus ? `+${item.acBonus} AC`
        : '';
      lines.push(`• ${item.fa} (${item.en}) — ${item.price} طلا${stat ? ` — ${stat}` : ''} — \`/buy ${key}\``);
    }
    lines.push('');
  }
  lines.push('فروش به نصف قیمت: `/sell کلید`');
  return lines.join('\n');
}
