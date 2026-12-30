// AI companion NPCs for solo play. They join the party as pseudo-characters
// (negative userIds, stored on the game, not in the character store) and
// auto-act in combat so one player isn't outnumbered.
import { CLASSES } from './data.js';
import { abilityMod } from './character.js';
import { pick, shuffle } from './random.js';

export const COMPANION_POOL = [
  { name: 'گروک تبرزن', race: 'half_orc', cls: 'barbarian', abilities: { str: 16, dex: 12, con: 15, int: 8, wis: 11, cha: 10 }, healer: false, quip: 'گروک می‌زند. گروک توضیح نمی‌دهد.', quips: ['گروک گرسنه است. دشمن خوشمزه نیست، ولی می‌زند.', 'تبر حرف می‌زند. گروک گوش می‌دهد.'] },
  { name: 'سارا کماندار', race: 'elf', cls: 'ranger', abilities: { str: 11, dex: 16, con: 12, int: 12, wis: 14, cha: 10 }, healer: false, quip: 'یه تیر، یه هدف. معمولاً.', quips: ['باد را حس می‌کنم؛ تیر خودش راه را پیدا می‌کند.', 'از دور می‌زنم، از نزدیک هم بلدم.'] },
  { name: 'برادر توماس', race: 'human', cls: 'cleric', abilities: { str: 12, dex: 10, con: 13, int: 11, wis: 16, cha: 13 }, healer: true, quip: 'نور راهتان را روشن کند، فرزندانم.', quips: ['زخم‌ها بسته می‌شوند، اگر دل‌ها باز باشند.', 'دعا می‌کنم؛ شما شمشیر بزنید.'] },
  { name: 'نینای خنجرپوش', race: 'halfling', cls: 'rogue', abilities: { str: 9, dex: 17, con: 12, int: 13, wis: 12, cha: 14 }, healer: false, quip: 'من نبودم. هیچ‌وقت نبودم. 😏', quips: ['کیسه‌ی طلایت سنگین بود، سبکش کردم. خواهش می‌کنم.', 'سایه‌ها بهترین دوستان من‌اند.'] },
  { name: 'پروفسور پاپیون', race: 'gnome', cls: 'wizard', abilities: { str: 8, dex: 13, con: 12, int: 17, wis: 12, cha: 11 }, healer: false, quip: 'طبق محاسباتم، احتمال انفجار فقط ۱۲٪ است!', quips: ['یادداشت کردم: دشمن‌ها به انفجار حساس‌اند!', 'علم می‌گوید جلو برویم. علم گاهی اشتباه می‌کند.'] },
  { name: 'زَک آوازخوان', race: 'human', cls: 'bard', abilities: { str: 10, dex: 14, con: 12, int: 12, wis: 11, cha: 16 }, healer: true, quip: 'یه آهنگ برای هر زخم، یه زخم برای هر آهنگ 🎶', quips: ['این نبرد یک ترجیع‌بند کم دارد… پیداش می‌کنم.', 'اگر مُردیم، حداقل آهنگ خوبی بود.'] },
  { name: 'دیمیتری سایه', race: 'tiefling', cls: 'warlock', abilities: { str: 10, dex: 13, con: 13, int: 12, wis: 11, cha: 16 }, healer: false, quip: 'پیمانم با تاریکی است، ولی قهوه‌ام را روشن می‌خورم.', quips: ['تاریکی قرض می‌دهد، ولی بهره‌اش سنگین است.', 'من از سایه‌ها نمی‌ترسم؛ آن‌ها از من می‌ترسند.'] },
  { name: 'خاله مریم', race: 'human', cls: 'druid', abilities: { str: 11, dex: 12, con: 14, int: 12, wis: 16, cha: 12 }, healer: true, quip: 'طبیعت صبر دارد؛ من کمتر.', quips: ['بخور این گیاه را؛ سؤال نپرس.', 'جنگل همه‌چیز را می‌بیند، عزیزم.'] },
];

// Build `count` companions scaled to the player's level. Deterministic given rng.
export function makeCompanions(count, playerLevel = 1, rng = Math.random) {
  const level = Math.max(1, Math.min(10, playerLevel || 1));
  return shuffle(COMPANION_POOL, rng).slice(0, Math.max(0, Math.min(2, count))).map((base, i) => {
    const cls = CLASSES[base.cls];
    const conMod = abilityMod(base.abilities.con);
    const maxHp = Math.max(1, cls.hitDie + conMod + (level - 1) * (Math.floor(cls.hitDie / 2) + 1 + conMod));
    return {
      id: `companion-${i + 1}`,
      userId: -(i + 1), // never a real Telegram user
      isCompanion: true,
      healer: base.healer,
      quip: pick([base.quip, ...(base.quips || [])], rng),
      name: base.name, race: base.race, cls: base.cls,
      level, xp: 0,
      abilities: { ...base.abilities },
      maxHp, hp: maxHp,
      ac: cls.acBase + Math.max(0, Math.min(2, abilityMod(base.abilities.dex))),
      inventory: [], items: {}, equipment: { weapon: null, armor: null, shield: false },
      spellSlotsUsed: [0, 0, 0], hitDiceUsed: 0, conditions: {}, gold: 0,
    };
  });
}

// Re-scale companions to party level at combat start (keeps HP fraction).
export function scaleCompanions(companions, playerLevel) {
  for (const c of companions || []) {
    if (c.level === playerLevel) continue;
    const fresh = makeCompanions(0, playerLevel); // (unused, keeps shape honest)
    void fresh;
    const cls = CLASSES[c.cls];
    const conMod = abilityMod(c.abilities.con);
    const frac = c.maxHp > 0 ? c.hp / c.maxHp : 1;
    c.level = playerLevel;
    c.maxHp = Math.max(1, cls.hitDie + conMod + (playerLevel - 1) * (Math.floor(cls.hitDie / 2) + 1 + conMod));
    c.hp = Math.max(c.hp > 0 ? 1 : 0, Math.round(c.maxHp * frac));
  }
  return companions;
}

// Decide a companion's combat action. Pure: returns
// { action:'heal', targetId, amount } | { action:'attack', targetId } | { action:'idle' }
export function chooseCompanionAction(combat, turn, rng = Math.random) {
  const allies = combat.combatants.filter((c) => c.kind === 'player' && !c.dead);
  const monsters = combat.combatants.filter((c) => c.kind === 'monster' && c.hp > 0);
  if (!monsters.length) return { action: 'idle' };
  if (turn.healer) {
    const hurt = allies
      .filter((a) => a.hp <= Math.max(0, a.maxHp * 0.4))
      .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (hurt) {
      return { action: 'heal', targetId: hurt.userId, amount: 3 + Math.floor(rng() * 6) + Math.max(1, turn.level || 1) };
    }
  }
  // Prefer the weakest monster most of the time; sometimes random.
  const target = rng() < 0.7
    ? [...monsters].sort((a, b) => a.hp - b.hp)[0]
    : pick(monsters, rng);
  return { action: 'attack', targetId: target.id };
}
