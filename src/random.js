// Anti-repetition engine: seeded per-run randomness, random events between
// campaign scenes, monster variants, randomized loot. Pure logic, testable.
import { LOOT_TABLE, MONSTERS, NPC_NAMES } from './data.js';
import { dominantFaction, entranceLine } from './flavor.js';

// Deterministic PRNG (mulberry32). Same seed -> same sequence, so a run is
// reproducible; a new run gets a new seed, so replays differ.
export function seededRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newSeed(rng = Math.random) {
  return Math.floor(rng() * 2 ** 31);
}

// RNG for the n-th random moment of a run. game.randomCounter is bumped by
// the caller and persisted, so restarts don't replay the same events.
export function runRng(game) {
  const seed = (game?.seed ?? 1) ^ Math.imul((game?.randomCounter ?? 0) + 1, 0x9E3779B9);
  return seededRng(seed);
}

export const pick = (arr, rng = Math.random) => arr[Math.floor(rng() * arr.length)];

export function shuffle(arr, rng = Math.random) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Small deterministic hash for per-choice DC jitter.
export function hashCode(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

// DC varies by -1/0/+1 between runs (same within a run).
export function jitterDc(dc, seed, sceneId, choiceId) {
  const r = seededRng((seed ?? 1) ^ hashCode(`${sceneId}:${choiceId}`))();
  return Math.max(5, dc + (r < 0.33 ? -1 : r < 0.66 ? 0 : 1));
}

// ---------- monster variants ----------
const VARIANT_PREFIX = [
  { fa: 'زخمی', hpMul: 0.7, xpMul: 0.8 },
  { fa: 'خشمگین', hpMul: 1.1, atk: 1, xpMul: 1.2 },
  { fa: 'پیر و باتجربه', hpMul: 1.25, ac: 1, xpMul: 1.3 },
  { fa: 'جوان و تند', hpMul: 0.85, ac: 1, xpMul: 1 },
  { fa: 'غول‌پیکر', hpMul: 1.5, ac: -1, atk: 1, xpMul: 1.5 },
  { fa: 'گرسنه', hpMul: 1, atk: 1, xpMul: 1.1 },
  { fa: 'زره‌پوش', hpMul: 1.15, ac: 2, xpMul: 1.3 },
];
const VARIANT_SUFFIX = ['ی یک‌چشم', 'ی دندان‌شکسته', 'ی خال‌خالی', 'ی بدبو', 'ی لنگ', 'ی پرسر و صدا'];

// Returns a variant spec for a monster key, or null for plain (bosses and
// named NPC-monsters mostly stay themselves). Spec feeds startCombat.
export function monsterVariant(key, rng = Math.random) {
  const base = MONSTERS[key];
  if (!base) return null;
  const isBoss = base.xp >= 700;
  if (rng() < (isBoss ? 0.85 : 0.45)) return null; // often plain
  const v = pick(VARIANT_PREFIX, rng);
  let suffix = rng() < 0.35 ? pick(VARIANT_SUFFIX, rng) : '';
  // Ezafe joining: گرسنه‌ی یک‌چشم / زخمی یک‌چشم / خشمگینی یک‌چشم.
  if (suffix && v.fa.endsWith('ه')) suffix = `\u200c${suffix}`;
  else if (suffix && v.fa.endsWith('ی')) suffix = suffix.slice(1);
  const hpJitter = 0.9 + rng() * 0.2;
  return {
    key,
    name: `${base.fa} ${v.fa}${suffix}`,
    // Epithet alone, so combat can build «گابلین خشمگین «پشمک»» (variant
    // flavor + personal name, never a number).
    epithet: `${v.fa}${suffix}`,
    hp: Math.max(1, Math.round(base.hp * v.hpMul * hpJitter)),
    ac: Math.max(5, base.ac + (v.ac || 0)),
    attackBonus: base.attackBonus + (v.atk || 0),
    damage: base.damage,
    xp: Math.round(base.xp * v.xpMul),
    dex: base.dex,
  };
}

// ---------- randomized loot ----------
export function randomLoot(rng = Math.random, partyLevel = 1) {
  const item = pick(LOOT_TABLE, rng);
  const goldJitter = 0.6 + rng() * 0.9; // 0.6x..1.5x
  const bonusGold = Math.floor(rng() * 15) * Math.max(1, partyLevel);
  return {
    fa: item.fa,
    value: Math.max(5, Math.round(item.value * goldJitter)) + bonusGold,
    extraPotion: rng() < 0.25,
  };
}

// ---------- random events between scenes ----------
// Wandering monster pools by party level band.
const WANDERING = [
  { maxLevel: 2, keys: ['goblin', 'wolf', 'giant_rat', 'bandit', 'skeleton', 'cultist'] },
  { maxLevel: 4, keys: ['orc', 'hobgoblin', 'zombie', 'giant_spider', 'bugbear', 'harpy', 'ghoul'] },
  { maxLevel: 99, keys: ['ogre', 'owlbear', 'wight', 'mimic', 'bugbear', 'ghoul'] },
];

export function wanderingMonsters(partyLevel = 1, partySize = 1, rng = Math.random) {
  const pool = WANDERING.find((w) => partyLevel <= w.maxLevel).keys;
  const count = Math.max(1, Math.min(4, partySize + (rng() < 0.4 ? 1 : 0) - (partyLevel >= 5 ? 1 : 0)));
  return Array.from({ length: count }, () => pick(pool, rng));
}

const TRAPS = [
  { text: '🪤 کلیک! تیغه‌ای از دیوار بیرون می‌جهد و هوا را می‌شکافد — درست جلوی صورتتان!', skill: 'dex', dc: 12, damage: '1d8' },
  { text: '🕳 سنگ زیر پا لق می‌زند و کف راهرو فرو می‌ریزد؛ زیرتان چاله‌ای پر از خار دهان باز می‌کند!', skill: 'dex', dc: 13, damage: '1d10' },
  { text: '☠️ از سوراخ‌های دیوار، گاز سبزی بیرون می‌خزد؛ بوی تخم‌مرغ گندیده گلویتان را می‌سوزاند.', skill: 'con', dc: 12, damage: '1d6', condition: 'poisoned' },
  { text: '🔔 پایتان به سیمی نامرئی گیر می‌کند… زنگ خطر به صدا درمی‌آید و چیزی در تاریکی بیدار می‌شود.', skill: 'wis', dc: 12, damage: '1d6' },
  { text: '🪨 سقف می‌لرزد و سنگی بزرگ جدا می‌شود؛ غلتان و غرنده به سمتتان می‌آید!', skill: 'dex', dc: 13, damage: '2d6' },
  { text: '🏹 از میان آجرها، تیرهای کوچکی شلیک می‌شود؛ دیوار دارد به شما تیر می‌اندازد!', skill: 'dex', dc: 12, damage: '1d8' },
];

const OMENS = [
  '🌫 مه غلیظی راه را می‌بلعد و از دوردست، زوزه‌ی گرگ‌ها می‌آید. پارتی بی‌اختیار ساکت‌تر قدم برمی‌دارد.',
  '🌠 ستاره‌ای دنباله‌دار آسمان را می‌شکافد. پیرزن‌های روستا می‌گویند یعنی بخت با مسافران است.',
  '🦉 جغدی روی شاخه می‌نشیند و سه بار هوهو می‌کند. هیچ‌کس نمی‌داند نشانه‌ی خوبی است یا بد.',
  '🌧 باران ریزی شروع می‌شود و بوی خاک خیس همه‌جا می‌پیچد. مشعل‌ها چرق‌چرق می‌کنند و شعله‌ها می‌لرزند.',
  '🍄 کنار راه، حلقه‌ای از قارچ‌های نورانی می‌درخشد؛ می‌گویند جای رقص پری‌هاست. کسی جرئت نمی‌کند پا تویش بگذارد.',
  '🐈‍⬛ گربه‌ی سیاهی از جلوی پارتی رد می‌شود، می‌ایستد، نگاهتان می‌کند و با بی‌اعتنایی می‌رود. گربه‌ها همین‌اند.',
  '🌈 باران کوتاه تمام می‌شود و رنگین‌کمانی دوتایی آسمان را می‌گیرد. روحیه‌ی پارتی بالا می‌رود.',
  '🔥 در دوردست، دود اردوگاهی بالا می‌رود؛ شاید مسافران دیگری هم این اطراف‌اند… یا چیز دیگری.',
  '🪶 پر سفیدی از آسمان می‌افتد و جلوی پایتان می‌نشیند. از هیچ پرنده‌ای خبری نیست.',
  '🌙 ماه پشت ابر می‌رود و تاریکی یک‌باره غلیظ‌تر می‌شود؛ صدای قدم‌های خودتان بلندتر به گوش می‌رسد.',
];

const NPC_SCENES = [
  (name) => `🧑‍🌾 سر راه به **${name}** برمی‌خورید که کنار آتش کوچکی نشسته است. با دیدن پارتی لبخند می‌زند، نان و پنیر تعارف می‌کند و از راه پیش رو می‌گوید.`,
  (name) => `🎒 **${name}** با کوله‌ای سنگین از روبه‌رو می‌آید، راه را نشان می‌دهد و هشدار می‌دهد: «جلوتر مواظب باشید؛ این روزها جاده امن نیست.»`,
  (name) => `🩹 **${name}** زخمی کنار راه افتاده است؛ زخم‌هایش را می‌بندید و او از سر سپاس، کیسه‌ی کوچکی به شما می‌دهد.`,
  (name) => `🎶 صدای ساز از پشت تپه می‌آید؛ **${name}** است که برای خودش می‌خواند. آهنگش خستگی راه را از تنتان بیرون می‌کند.`,
  (name) => `🗺 **${name}** نقشه‌ی پاره‌ای را روی سنگ پهن کرده و با خودش غر می‌زند. راه درست را نشانتان می‌دهد و برایتان آرزوی شانس می‌کند.`,
  (name) => `🍲 بوی آش داغ از کنار راه می‌آید؛ **${name}** دیگ کوچکی بار گذاشته و بی‌تعارف، برای همه کاسه می‌کشد.`,
];

// Decide a random event for a scene transition. Returns null (no event) or
// { type: 'combat'|'trap'|'treasure'|'npc'|'omen', ... }.
export function rollRandomEvent({ partyLevel = 1, partySize = 1, rng = Math.random, chance = 0.45 } = {}) {
  if (rng() >= chance) return null;
  const roll = rng();
  if (roll < 0.34) {
    const monsters = wanderingMonsters(partyLevel, partySize, rng);
    // Name what is coming, vividly: «دو فرقه‌گرا و یک گرگ». Personal
    // names are assigned at startCombat and show in the status list.
    const counts = new Map();
    for (const k of monsters) counts.set(k, (counts.get(k) || 0) + 1);
    const countFa = ['یک', 'دو', 'سه', 'چهار', 'پنج', 'شش'];
    const named = [...counts.entries()].map(([k, n]) =>
      n > 1 ? `${countFa[n - 1] || n} ${MONSTERS[k].fa}` : MONSTERS[k].fa);
    return {
      type: 'combat', monsters,
      text: `⚔️ **برخورد ناگهانی!**\n${entranceLine(named, dominantFaction(monsters), rng)}`,
    };
  }
  if (roll < 0.52) {
    const trap = pick(TRAPS, rng);
    return { type: 'trap', ...trap, dc: trap.dc + Math.floor(partyLevel / 3) };
  }
  if (roll < 0.68) {
    return {
      type: 'treasure',
      text: pick([
        '🎁 پشت سنگی کنار راه، خاک تازه‌ای می‌بینید؛ صندوقچه‌ی کوچکی نیمه‌دفن است، انگار صاحبش عجله داشته و برنگشته.',
        '💰 کنار اسکلت ماجراجویی که قبل از شما این راه را رفته، کیسه‌ای دست‌نخورده مانده است. روحش شاد؛ گنجش مال شما.',
        '✨ بین خرابه‌ها چیزی برق می‌زند و چشم‌تان را می‌گیرد؛ گنج کوچکی در انتظار صاحب تازه نشسته است.',
        '🗝 زیر تخته‌سنگی لق، حفره‌ای پنهان شده؛ داخلش بوی سکه و گرد و خاک می‌آید.',
        '🎒 کوله‌ی رهاشده‌ای کنار راه افتاده؛ صاحبش نیست، ولی وسایلش هنوز اینجاست.',
      ], rng),
      loot: randomLoot(rng, partyLevel),
    };
  }
  if (roll < 0.86) {
    const name = pick(NPC_NAMES, rng);
    return {
      type: 'npc', name, text: pick(NPC_SCENES, rng)(name),
      heal: 2 + Math.floor(rng() * 6) + partyLevel,
      gold: Math.floor(rng() * 30),
      potion: rng() < 0.4,
    };
  }
  return { type: 'omen', text: pick(OMENS, rng), heal: rng() < 0.5 ? 1 + Math.floor(rng() * 4) : 0 };
}
