// Dynamic narration flavor: short, vivid, present-tense Persian lines the
// DM-bot sprinkles over mechanics (combat, checks, traps, loot, entrances)
// so no two fights read the same. Pure text + pickers, no mechanics here.
//
// Pickers rotate through their table (counter-based, random start offset)
// so lines don't repeat back-to-back; pass an rng to pick with it instead
// (e.g. a seeded run rng) — rotation is the default and consumes no rng,
// so combat/check dice sequences are never perturbed by flavor.

const counters = new Map();

function rotate(id, table, rng) {
  if (!table?.length) return '';
  if (typeof rng === 'function') {
    return table[Math.min(table.length - 1, Math.floor(rng() * table.length))];
  }
  if (!counters.has(id)) counters.set(id, Math.floor(Math.random() * table.length));
  const i = counters.get(id);
  counters.set(id, i + 1);
  return table[i % table.length];
}

export const FLAVOR = {
  // Verb phrases, subject = attacker: «**کریم** ضربه را محکم می‌نشاند ← هدف»
  hitVerbs: [
    'ضربه را محکم می‌نشاند',
    'بی‌رحمانه می‌کوبد',
    'زخم تازه‌ای باز می‌کند',
    'دقیق و بی‌خطا می‌زند',
    'با تمام توان حمله می‌کند',
    'ضربه را به قلب هدف می‌نشاند',
    'سریع‌تر از چشم می‌زند',
    'حمله‌اش راهش را پیدا می‌کند',
  ],
  critVerbs: [
    'ضربه‌ای افسانه‌ای می‌نشاند',
    'درست نقطه‌ی ضعف را می‌زند',
    'با ضربه‌ای وحشتناک می‌کوبد',
    'زخمی عمیق و خونین باز می‌کند',
    'ضربه‌اش میدان را ساکت می‌کند',
  ],
  // Predicate after «**مهاجم** ← هدف: …»
  missLines: [
    'ضربه فقط هوا را می‌شکافد',
    'هدف در آخرین لحظه جاخالی می‌دهد',
    'ضربه روی زره سُر می‌خورد و جرقه می‌زند',
    'ضربه به سنگ می‌نشیند و خاک بلند می‌کند',
    'فقط سایه‌ی هدف را می‌بُرد',
    'هدف عقب می‌پرد؛ ضربه به هیچ می‌رسد',
    'ضربه یک وجب آن‌طرف‌تر فرود می‌آید',
  ],
  // Subject = attacker, natural 1.
  fumbleLines: [
    'پایش سُر می‌خورد و نزدیک است خودش بیفتد!',
    'سلاح در دستش می‌چرخد؛ ضربه کاملاً گم می‌شود!',
    'چشم از هدف برمی‌دارد و به هوا می‌زند!',
    'تعادلش به هم می‌خورد؛ حمله به خنده می‌رسد!',
    'ضربه‌اش به در و دیوار می‌خورد، جز هدف!',
  ],
  // Suffix when a monster dies / a player drops.
  killLines: [
    '☠️ روی زمین می‌افتد و دیگر بلند نمی‌شود',
    '☠️ آخرین نفسش را می‌کشد و خاموش می‌شود',
    '☠️ نقش زمین می‌شود؛ تمام شد',
    '☠️ با صدای خشکی فرو می‌ریزد',
    '☠️ چشم‌هایش خیره می‌ماند؛ دیگر خطری نیست',
  ],
  downLines: [
    '🆘 می‌افتد؛ نفسش به شماره افتاده!',
    '🆘 نقش زمین می‌شود؛ هنوز نفس می‌کشد…',
    '🆘 زانو می‌زند و می‌افتد؛ کمک لازم دارد!',
  ],
  // Subject = the spell: «جادو …»
  spellMissLines: [
    'فقط هوا را می‌شکافد و خاموش می‌شود',
    'از کنار هدف رد می‌شود و به دیوار می‌نشیند',
    'هدف جاخالی می‌دهد؛ شعله در تاریکی گم می‌شود',
    'روی زره می‌لغزد و بی‌اثر خاموش می‌شود',
  ],
  checkSuccess: [
    'دستش نمی‌لرزد؛ تمیز و دقیق انجامش می‌دهد.',
    'انگار برای همین لحظه ساخته شده.',
    'با اعتمادبه‌نفس رد می‌شود؛ حتی پلک نمی‌زند.',
    'سرنوشت این بار طرف اوست.',
    'بی‌صدا و بی‌خطا؛ مثل سایه.',
  ],
  checkFail: [
    'یک لحظه دیر می‌جنبد و فرصت از دست می‌رود.',
    'صدای خش‌خش بلندی بلند می‌شود؛ اوضاع خراب شد.',
    'نزدیک بود… ولی نزدیک کافی نیست.',
    'تاس‌ها امشب با او لج کرده‌اند.',
    'پایش می‌لغزد و همه‌چیز به هم می‌ریزد.',
  ],
  lootLines: [
    'زیر گرد و خاک، چیزی برق می‌زند…',
    'درِ صندوقچه با صدای خشکی باز می‌شود:',
    'چشم‌تان به چیزی می‌افتد که نباید اینجا باشد:',
    'از دل تاریکی، گنج کوچکی بیرون می‌آید:',
    'کیسه‌ای سنگین پیدا می‌کنید؛ داخلش صدای سکه می‌آید:',
    'پشت سنگ لق، مخفیگاه کوچکی پنهان شده:',
  ],
  trapSuccess: [
    'در آخرین لحظه می‌بیندش و پارتی را نگه می‌دارد!',
    'صدای کلیک را می‌شنود و همه را عقب می‌کشد!',
    'چشم تیزش جان پارتی را نجات می‌دهد!',
    'دستش را بالا می‌آورد: «وایسید!» تله زیر پا خنثی می‌شود.',
  ],
  trapFail: [
    'تله زودتر از او می‌جنبد!',
    'زیر پایش خالی می‌شود؛ دیر شده!',
    'صدای کلیک… و بعد درد!',
    'همه‌چیز در یک چشم‌به‌هم‌زدن اتفاق می‌افتد!',
  ],
  victoryLines: [
    'سکوت برمی‌گردد؛ فقط صدای نفس‌های خسته می‌ماند.',
    'گرد و خاک می‌نشیند و پارتی سرپا مانده است.',
    'امشب مرگ دست خالی برمی‌گردد.',
    'سلاح‌ها پایین می‌آیند؛ میدان مال شماست.',
    'آخرین دشمن می‌افتد و راه دوباره باز می‌شود.',
  ],
  defeatLines: [
    'تاریکی جلو می‌آید و چشم‌ها بسته می‌شوند…',
    'آخرین چیزی که می‌شنوید، صدای خنده‌ی دشمن است…',
    'پارتی می‌افتد؛ ولی قصه هنوز تمام نشده…',
    'زمین سرد است و صداها دور و دورتر می‌شوند…',
  ],
};

export const hitVerb = (rng) => rotate('hit', FLAVOR.hitVerbs, rng);
export const critVerb = (rng) => rotate('crit', FLAVOR.critVerbs, rng);
export const missLine = (rng) => rotate('miss', FLAVOR.missLines, rng);
export const fumbleLine = (rng) => rotate('fumble', FLAVOR.fumbleLines, rng);
export const killLine = (rng) => rotate('kill', FLAVOR.killLines, rng);
export const downLine = (rng) => rotate('down', FLAVOR.downLines, rng);
export const spellMissLine = (rng) => rotate('spellMiss', FLAVOR.spellMissLines, rng);
export const checkFlavor = (success, rng) =>
  rotate(success ? 'checkOk' : 'checkFail', success ? FLAVOR.checkSuccess : FLAVOR.checkFail, rng);
export const lootFlavor = (rng) => rotate('loot', FLAVOR.lootLines, rng);
export const trapFlavor = (success, rng) =>
  rotate(success ? 'trapOk' : 'trapFail', success ? FLAVOR.trapSuccess : FLAVOR.trapFail, rng);
export const victoryLine = (rng) => rotate('victory', FLAVOR.victoryLines, rng);
export const defeatLine = (rng) => rotate('defeat', FLAVOR.defeatLines, rng);

// ---------- monster factions, entrances, personal names ----------
// Every enemy instance gets a personal name (فرقه‌گرا «کریمِ خنجر») instead
// of a number. Bosses / named bosses keep their proper name as-is.

const FACTION_BY_KEY = {
  cultist: 'cult', dark_priest: 'cult',
  goblin: 'goblin', hobgoblin: 'goblin',
  skeleton: 'undead', zombie: 'undead', ghoul: 'undead', wight: 'undead',
  wolf: 'beast', giant_rat: 'beast', giant_spider: 'beast',
  owlbear: 'beast', harpy: 'beast',
  orc: 'brute', ogre: 'brute', bugbear: 'brute', bandit: 'brute',
  rival_adventurer: 'brute',
  drunken_dwarf: 'locals', tavern_thug: 'locals', angry_cook: 'locals',
  rude_parrot: 'locals', jealous_bard: 'locals', brothel_bouncer: 'locals',
  jealous_noble: 'locals', rival_suitor: 'locals', brothel_guard: 'locals',
  drunk_uncle: 'locals',
  hollow_knight: 'souls', ash_hound: 'souls', swamp_wretch: 'souls',
  cathedral_guardian: 'souls',
  young_red_dragon: 'dragon',
  mimic: 'weird', animated_pants: 'weird',
};

export const monsterFaction = (key) => FACTION_BY_KEY[key] || 'generic';

// Named bosses keep their proper name: explicit boss flag or *_boss keys
// (مادام رُزی، ارباب خاکستر، مادرزن آینده…).
export const isNamedBoss = (key, monster) =>
  Boolean(monster?.boss || String(key || '').endsWith('_boss'));

const NAME_POOLS = {
  cult: {
    names: ['کریم', 'جعفر', 'مراد', 'سلیم', 'حبیب', 'ناصر', 'قاسم', 'ولی', 'اکبر', 'صادق', 'رحیم', 'تقی'],
    epithets: ['خنجر', 'شمع‌به‌دست', 'زمزمه‌خوان', 'شب‌بیدار', 'رداپوش', 'دعاخوان', 'سایه‌پرست', 'چشم‌بسته'],
  },
  goblin: {
    names: ['پشمک', 'فندق', 'نخود', 'جقجقه', 'زردآلو', 'قیچی', 'موش‌موشک', 'دم‌پایی', 'چقندر', 'بادکنک'],
    epithets: ['گوش‌دراز', 'دندان‌تیز', 'جیب‌بر', 'تندرو', 'بدبو', 'خنده‌رو', 'پا‌برهنه', 'دماغ‌گنده'],
  },
  undead: {
    names: ['حاجی‌استخوان', 'عمو کفن', 'مشدی قبر', 'ننه خاک', 'بابا مرده', 'خاله روح', 'استخوان‌خان', 'کفن‌پوش'],
    epithets: ['بی‌خواب', 'دندان‌لق', 'خاک‌خورده', 'شب‌گرد', 'فراموش‌شده', 'بی‌صدا', 'قبرستان'],
  },
  beast: {
    names: ['آقا گرگه', 'مش پنجه', 'خاله چنگال', 'دندان‌تیز', 'زوزه‌کش', 'چشم‌برقی', 'دم‌کلفت', 'پنجه‌طلایی', 'گرسنه‌خان', 'شب‌رو'],
    epithets: ['گرسنه', 'وحشی', 'تیزپا', 'بی‌رحم', 'خون‌خوار', 'سایه‌رو'],
  },
  brute: {
    names: ['زورخان', 'مشت‌سنگ', 'کله‌خر', 'بازوکلفت', 'دندان‌شکسته', 'غول‌خان', 'چماق‌دار', 'سرسخت', 'پهلوان', 'خشمگین'],
    epithets: ['بی‌رحم', 'کوه‌پیکر', 'عربده‌کش', 'استخوان‌شکن', 'بی‌مغز', 'زورگو'],
  },
  locals: {
    names: ['مشدی', 'حاجی', 'آقا رضا', 'عمو حسن', 'داش‌علی', 'کاکا', 'پهلوان', 'میرزا', 'آقا جمال', 'داش‌ممد'],
    epithets: ['عربده‌کش', 'چاقوکش', 'دل‌شکسته', 'غیرتی', 'بی‌ادب', 'مست', 'قلدر', 'عاشق‌پیشه'],
  },
  souls: {
    names: ['خاکستر', 'سوخته', 'خاموش', 'بی‌چهره', 'فراموش‌شده', 'سوگوار', 'بی‌نام', 'خاک‌خورده'],
    epithets: ['ابدی', 'بی‌خواب', 'سوگوار', 'خاموش', 'بی‌روح', 'سرگردان'],
  },
  dragon: {
    names: ['شعله‌خان', 'آتش‌خوار', 'دودخان', 'سرخ‌خان'],
    epithets: ['مغرور', 'گنج‌دوست', 'آسمان‌سوز', 'بی‌رحم'],
  },
  weird: {
    names: ['آقا عجیبه', 'خانم غریبه', 'چیزخان', 'ناشناس'],
    epithets: ['بی‌صاحب', 'گرسنه', 'خاموش', 'منتظر'],
  },
  generic: {
    names: ['سایه', 'ناشناس', 'سرگردان', 'بی‌نام', 'تاریک‌خان', 'راهزن', 'شکارچی', 'خاموش'],
    epithets: ['بی‌رحم', 'شب‌گرد', 'ساکت', 'خطرناک', 'گرسنه', 'سرسخت'],
  },
};

// A few monsters deserve their own joke.
const NAME_OVERRIDES = {
  rude_parrot: { names: ['میرزا فحش‌خان', 'طوطی‌خان', 'بلبل بی‌ادب'], epithets: ['فحش‌خور', 'پررو', 'بلندگو'] },
  animated_pants: { names: ['آقا شلواره', 'شلوارخان', 'پاچه‌خان'], epithets: ['بی‌صاحب', 'سرگردان', 'پا‌دراز'] },
  mimic: { names: ['صندوقچه‌خان', 'گنج‌خوار', 'درِ گرسنه'], epithets: ['گرسنه', 'دندان‌دار', 'منتظر'] },
  angry_cook: { names: ['استاد آشپز', 'حاجی قابلمه', 'مشدی ملاقه'], epithets: ['عصبانی', 'چاقوکش', 'بی‌نمک'] },
  drunk_uncle: { names: ['عمو حسن', 'عمو جمال', 'عمو رضا'], epithets: ['رقصان', 'آوازخوان', 'بی‌خیال'] },
  harpy: { names: ['خانم جیغ‌جیغو', 'بلبل خانم', 'جیغ‌خانم'], epithets: ['خوش‌صدا', 'چنگال‌تیز', 'آسمان‌رو'] },
  giant_spider: { names: ['خاله عنکبوته', 'تارخانم', 'هشت‌پا خانم'], epithets: ['تارتن', 'منتظر', 'بی‌صدا'] },
  wolf: { names: ['آقا گرگه', 'گرگ‌خان', 'زوزه‌کش'], epithets: ['گرسنه', 'ماه‌پرست', 'تیزپا'] },
  giant_rat: { names: ['مش موشه', 'موش‌خان', 'دم‌دراز'], epithets: ['فاضلاب‌رو', 'گرسنه', 'تیزدندان'] },
  dark_priest: { names: ['حاجی تاریکی', 'پدر سایه', 'کاهن‌خان'], epithets: ['زمزمه‌خوان', 'شمع‌خاموش‌کن', 'بی‌چشم'] },
};

// Persian ezafe: «کریمِ خنجر» but «آقا گرگه‌ی گرسنه» (after ه, use ـی).
const withEpithet = (base, epithet) =>
  base.endsWith('ه') ? `${base}\u200cی ${epithet}` : `${base}ِ ${epithet}`;

const EXTRA_EPITHETS = ['سایه‌نشین', 'کوچک', 'بزرگ', 'پیر', 'جوان', 'سرگردان'];

// One unique personal name for an enemy instance. `used` is a Set shared by
// the whole combat; the chosen name is added to it. Deterministic given rng.
// Uniqueness never falls back to numbering: name × epithet combos first,
// then a second epithet.
export function personalName(key, rng = Math.random, used = new Set()) {
  const pool = NAME_OVERRIDES[key] || NAME_POOLS[monsterFaction(key)] || NAME_POOLS.generic;
  const pickFrom = (arr) => arr[Math.min(arr.length - 1, Math.floor(rng() * arr.length))];
  const claim = (name) => { if (used.has(name)) return null; used.add(name); return name; };

  for (let i = 0; i < 40; i++) {
    const base = pickFrom(pool.names);
    const name = pool.epithets.length && rng() < 0.8
      ? withEpithet(base, pickFrom(pool.epithets)) : base;
    const got = claim(name);
    if (got) return got;
  }
  // Systematic sweep of every combo (pool exhausted by chance, not size).
  for (const base of pool.names) {
    const got = claim(base);
    if (got) return got;
    for (const ep of pool.epithets) {
      const withEp = claim(withEpithet(base, ep));
      if (withEp) return withEp;
    }
  }
  for (const base of pool.names) {
    for (const ep of pool.epithets) {
      for (const extra of EXTRA_EPITHETS) {
        const got = claim(withEpithet(withEpithet(base, ep), extra));
        if (got) return got;
      }
    }
  }
  // Practically unreachable; still no numbers.
  let name = withEpithet(pool.names[0], pool.epithets[0] || 'سایه');
  while (used.has(name)) name = withEpithet(name, 'سایه');
  used.add(name);
  return name;
}

// ---------- monster entrances ----------
// Fragment-style templates; {names} is replaced with the bolded name list.
export const ENTRANCES = {
  cult: [
    '🕯 زمزمه‌ی دعایی از تاریکی بلند می‌شود: {names} — شمع‌ها می‌لرزند و خنجرها برق می‌زنند!',
    '🕯 رداهای تیره از سایه جدا می‌شوند: {names} راه را بسته‌اند و زیر لب زمزمه می‌کنند…',
    '🕯 بوی شمع و خون می‌آید: {names} از تاریکی بیرون می‌آیند!',
  ],
  goblin: [
    '👺 خنده‌های ریز از تاریکی می‌آید: {names} — چشم‌های براق و دندان‌های تیز!',
    '👺 از پشت سنگ‌ها بیرون می‌جهند: {names} — جیغ و داد، ولی خنجرها واقعی‌اند!',
    '👺 سایه‌های کوچک و تند: {names} دورتان حلقه زده‌اند!',
  ],
  undead: [
    '🦴 بوی خاک قبر می‌آید… {names} — چشم‌های خالی به شما دوخته شده است.',
    '🦴 خاک تکان می‌خورد و چیزی بلند می‌شود: {names} — مرده‌ها امشب خواب ندارند.',
    '🦴 صدای استخوان روی سنگ: {names} از تاریکی بیرون می‌خزند.',
  ],
  beast: [
    '🐺 غرشی کوتاه، بعد سکوت: {names} — دندان‌ها برق می‌زند و هوا بوی خون می‌گیرد.',
    '🐺 چشم‌هایی در تاریکی روشن می‌شود: {names} کمین کرده‌اند!',
    '🐺 بو می‌کشند، غرغر می‌کنند، جلو می‌آیند: {names}!',
  ],
  brute: [
    '💪 زمین زیر قدم‌های سنگین می‌لرزد: {names} جلو می‌آیند.',
    '💪 عربده‌ای بلند می‌شود: {names} راهتان را بسته‌اند!',
    '💪 سایه‌های گنده از پیچ راه بیرون می‌آیند: {names}!',
  ],
  locals: [
    '🍺 صندلی‌ها کنار می‌روند و هوا سنگین می‌شود: {names} — دعوا شروع شده!',
    '🍻 بوی شراب و خشم: {names} راه در را بسته‌اند.',
    '🍺 لیوانی روی زمین می‌شکند و همه ساکت می‌شوند: {names} جلو می‌آیند!',
  ],
  souls: [
    '🌫 خاکستر در هوا می‌چرخد… {names} — سکوتی سنگین، بعد صدای تیغ.',
    '🌫 از مه خاکستری بیرون می‌آیند: {names} — چشم‌ها خاموش، تیغ‌ها آماده.',
    '🌫 زنگ دوردستی می‌نوازد و {names} سر برمی‌گردانند… به سمت شما.',
  ],
  dragon: [
    '🐉 گرمای نفسش صورتتان را می‌سوزاند: {names} بال باز می‌کند!',
    '🐉 سایه‌ی بال‌هایش آسمان را می‌پوشاند: {names} فرود می‌آید!',
  ],
  weird: [
    '👀 چیزی که نباید حرکت کند، حرکت می‌کند: {names}!',
    '👀 یک لحظه فکر می‌کنید خیالاتی شده‌اید… نه: {names} واقعاً جلو می‌آیند!',
  ],
  boss: [
    '👑 همه‌ی صداها خفه می‌شوند… {names} وارد میدان می‌شود.',
    '👑 هوا سنگین می‌شود و زمین می‌لرزد: {names} اینجاست.',
  ],
  generic: [
    '⚔️ سایه‌ها از هم باز می‌شوند: {names} — راه برگشت بسته است!',
    '⚔️ از تاریکی بیرون می‌جهند: {names}!',
    '⚔️ صدای قدم‌ها نزدیک می‌شود… {names} راهتان را بسته‌اند!',
  ],
};

// Most common faction among monster keys (for choosing an entrance tone
// that matches the group, not whoever won initiative).
export function dominantFaction(keys) {
  const counts = new Map();
  for (const k of keys || []) {
    const f = monsterFaction(k);
    counts.set(f, (counts.get(f) || 0) + 1);
  }
  let best = 'generic'; let bestN = 0;
  for (const [f, n] of counts) if (n > bestN) { best = f; bestN = n; }
  return best;
}

// One entrance line naming the enemies. `names` are display names (already
// escaped by the caller if needed); they are bolded here.
export function entranceLine(names, faction = 'generic', rng) {
  const list = (Array.isArray(names) ? names : [names]).filter(Boolean);
  if (!list.length) return '';
  const bold = list.map((n) => `**${n}**`);
  const joined = bold.length > 1
    ? `${bold.slice(0, -1).join('، ')} و ${bold[bold.length - 1]}`
    : bold[0];
  const table = ENTRANCES[faction] || ENTRANCES.generic;
  return rotate(`entrance:${faction}`, table, rng).replace('{names}', joined);
}
