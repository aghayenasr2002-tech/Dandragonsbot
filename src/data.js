// Static game data: races, classes, monsters, starter campaign.
export const RACES = {
  human: { fa: 'انسان', en: 'Human', bonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 } },
  elf: { fa: 'الف', en: 'Elf', bonuses: { dex: 2, int: 1 } },
  dwarf: { fa: 'دورف', en: 'Dwarf', bonuses: { con: 2, str: 1 } },
  halfling: { fa: 'هافلینگ', en: 'Halfling', bonuses: { dex: 2, cha: 1 } },
  tiefling: { fa: 'تیفلینگ', en: 'Tiefling', bonuses: { cha: 2, int: 1 } },
  dragonborn: { fa: 'دراگون‌بورن', en: 'Dragonborn', bonuses: { str: 2, cha: 1 } },
  gnome: { fa: 'گنوم', en: 'Gnome', bonuses: { int: 2, dex: 1 } },
  half_orc: { fa: 'نیمه‌اورک', en: 'Half-Orc', bonuses: { str: 2, con: 1 } },
  aasimar: { fa: 'آسیمار', en: 'Aasimar', bonuses: { cha: 2, wis: 1 } },
};

export const CLASSES = {
  fighter: { fa: 'جنگجو', en: 'Fighter', hitDie: 10, primary: 'str', acBase: 16, weapon: { fa: 'شمشیر بلند', damage: '1d8' } },
  wizard: { fa: 'جادوگر', en: 'Wizard', hitDie: 6, primary: 'int', acBase: 12, weapon: { fa: 'Fire Bolt', damage: '1d10' } },
  rogue: { fa: 'روگ', en: 'Rogue', hitDie: 8, primary: 'dex', acBase: 14, weapon: { fa: 'خنجر', damage: '1d6' } },
  cleric: { fa: 'کلریک', en: 'Cleric', hitDie: 8, primary: 'wis', acBase: 15, weapon: { fa: 'گرز', damage: '1d6' } },
  ranger: { fa: 'رنجر', en: 'Ranger', hitDie: 10, primary: 'dex', acBase: 14, weapon: { fa: 'کمان بلند', damage: '1d8' } },
  barbarian: { fa: 'بربر', en: 'Barbarian', hitDie: 12, primary: 'str', acBase: 14, weapon: { fa: 'تبر بزرگ', damage: '1d12' } },
  bard: { fa: 'بارد', en: 'Bard', hitDie: 8, primary: 'cha', acBase: 13, weapon: { fa: 'راپیر', damage: '1d8' } },
  paladin: { fa: 'پالادین', en: 'Paladin', hitDie: 10, primary: 'str', acBase: 16, weapon: { fa: 'شمشیر بلند', damage: '1d8' } },
  warlock: { fa: 'وارلاک', en: 'Warlock', hitDie: 8, primary: 'cha', acBase: 13, weapon: { fa: 'Eldritch Blast', damage: '1d10' } },
  druid: { fa: 'دروید', en: 'Druid', hitDie: 8, primary: 'wis', acBase: 14, weapon: { fa: 'عصای چوبی', damage: '1d6' } },
  // Souls-like archetypes (inspired by Elden Ring / Dark Souls, original)
  exiled_knight: { fa: 'شوالیه‌ی تبعیدی', en: 'Exiled Knight', hitDie: 10, primary: 'str', acBase: 16, weapon: { fa: 'شمشیر شکسته‌ی شوالیه', damage: '1d8' }, desc: 'شوالیه‌ای بی‌سرزمین با زره سنگین و شمشیری کهنه.', gear: ['سپر خاکستری', 'شنل پاره'] },
  pyromancer: { fa: 'آتش‌افروز', en: 'Pyromancer', hitDie: 8, primary: 'cha', acBase: 13, weapon: { fa: 'شعله‌ی خاکستر', damage: '1d8' }, desc: 'آتش را از خاکستر مردگان صدا می‌زند.', gear: ['دستکش آتش‌افروزی', 'کیسه‌ی خاکستر'] },
  astrologer: { fa: 'جادوگر ستاره‌ای', en: 'Astrologer', hitDie: 6, primary: 'int', acBase: 12, weapon: { fa: 'تیغ ستاره‌ای', damage: '1d8' }, desc: 'از ستاره‌های خاموش جادو می‌خواند.', gear: ['عصای ستاره‌ای', 'نقشه‌ی آسمان مرده'] },
  ronin: { fa: 'سامورایی بی‌ارباب', en: 'Ronin', hitDie: 10, primary: 'dex', acBase: 15, weapon: { fa: 'کاتانای بلند', damage: '1d10' }, desc: 'شمشیرزن سرگردان؛ یک ضربه، یک پایان.', gear: ['غلاف چوبی کاتانا', 'کلاه حصیری'] },
  grave_robber: { fa: 'دزد مقبره', en: 'Grave Robber', hitDie: 8, primary: 'dex', acBase: 14, weapon: { fa: 'بیل تیز مقبره', damage: '1d6' }, desc: 'از مرده‌ها نمی‌ترسد؛ از زنده‌ها چرا.', gear: ['فانوس مقبره', 'طناب و قلاب'] },
  flame_cleric: { fa: 'کشیش شعله', en: 'Flame Cleric', hitDie: 8, primary: 'wis', acBase: 15, weapon: { fa: 'گرز شعله‌ور', damage: '1d8' }, desc: 'دعاهایش بوی دود و آتش مقدس می‌دهد.', gear: ['کتاب دعای سوخته', 'شمع ابدی'] },
};

export const ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
export const ABILITY_FA = { str: 'قدرت (STR)', dex: 'چابکی (DEX)', con: 'بنیه (CON)', int: 'هوش (INT)', wis: 'خرد (WIS)', cha: 'کاریزما (CHA)' };

// Skill -> ability used for checks in MVP.
export const SKILLS = {
  stealth: { fa: 'مخفی‌کاری', ability: 'dex' },
  perception: { fa: 'ادراک', ability: 'wis' },
  athletics: { fa: 'ورزشکاری', ability: 'str' },
  arcana: { fa: 'دانش جادو', ability: 'int' },
  persuasion: { fa: 'متقاعدسازی', ability: 'cha' },
  investigation: { fa: 'تحقیق', ability: 'int' },
  deception: { fa: 'فریب‌کاری', ability: 'cha' },
  performance: { fa: 'اجرا و نمایش', ability: 'cha' },
  intimidation: { fa: 'ترساندن', ability: 'cha' },
  survival: { fa: 'بقا', ability: 'wis' },
  animal_handling: { fa: 'رام‌کردن حیوان', ability: 'wis' },
  sleight: { fa: 'تردستی', ability: 'dex' },
};

export const MONSTERS = {
  goblin: { fa: 'گابلین', en: 'Goblin', hp: 7, ac: 15, attackBonus: 4, damage: '1d6+2', xp: 50, dex: 14 },
  skeleton: { fa: 'اسکلت', en: 'Skeleton', hp: 13, ac: 13, attackBonus: 4, damage: '1d6+2', xp: 50, dex: 14 },
  wolf: { fa: 'گرگ', en: 'Wolf', hp: 11, ac: 13, attackBonus: 4, damage: '2d4+2', xp: 50, dex: 15 },
  orc: { fa: 'اورک', en: 'Orc', hp: 15, ac: 13, attackBonus: 5, damage: '1d12+3', xp: 100, dex: 12 },
  cultist: { fa: 'فرقه‌گرا', en: 'Cultist', hp: 9, ac: 12, attackBonus: 3, damage: '1d6+1', xp: 25, dex: 12 },
  ogre: { fa: 'اوگر', en: 'Ogre', hp: 59, ac: 11, attackBonus: 6, damage: '2d8+4', xp: 450, dex: 8 },
  giant_spider: { fa: 'عنکبوت غول‌پیکر', en: 'Giant Spider', hp: 26, ac: 14, attackBonus: 5, damage: '1d8+3', xp: 200, dex: 14 },
  zombie: { fa: 'زامبی', en: 'Zombie', hp: 22, ac: 8, attackBonus: 3, damage: '1d6+1', xp: 50, dex: 6 },
  mimic: { fa: 'میمیک', en: 'Mimic', hp: 45, ac: 12, attackBonus: 5, damage: '1d8+3', xp: 450, dex: 12 },
  // Boss of «معبد گمشده‌ی ماه»: a fallen priest of the moon goddess.
  dark_priest: { fa: 'کاهن تاریکی', en: 'Dark Priest', hp: 65, ac: 15, attackBonus: 6, damage: '2d8+3', xp: 1100, dex: 12 },
  bandit: { fa: 'راهزن', en: 'Bandit', hp: 11, ac: 12, attackBonus: 3, damage: '1d6+1', xp: 25, dex: 12 },
  giant_rat: { fa: 'موش غول‌پیکر', en: 'Giant Rat', hp: 7, ac: 12, attackBonus: 4, damage: '1d4+2', xp: 25, dex: 15 },
  hobgoblin: { fa: 'هاب‌گابلین', en: 'Hobgoblin', hp: 11, ac: 18, attackBonus: 3, damage: '1d8+1', xp: 100, dex: 12 },
  bugbear: { fa: 'باگ‌بر', en: 'Bugbear', hp: 27, ac: 16, attackBonus: 4, damage: '2d8+2', xp: 200, dex: 14 },
  ghoul: { fa: 'غول قبرستان', en: 'Ghoul', hp: 22, ac: 12, attackBonus: 4, damage: '2d4+2', xp: 200, dex: 15 },
  wight: { fa: 'وایت', en: 'Wight', hp: 45, ac: 14, attackBonus: 4, damage: '1d8+2', xp: 700, dex: 14 },
  owlbear: { fa: 'جغدخرس', en: 'Owlbear', hp: 59, ac: 13, attackBonus: 7, damage: '2d8+5', xp: 700, dex: 12 },
  harpy: { fa: 'هارپی', en: 'Harpy', hp: 38, ac: 11, attackBonus: 3, damage: '2d4+1', xp: 200, dex: 13 },
  young_red_dragon: { fa: 'اژدهای سرخ جوان', en: 'Young Red Dragon', hp: 85, ac: 17, attackBonus: 7, damage: '2d10+4', xp: 1800, dex: 10 },
  // Cheeky-campaign locals (all adults, all ridiculous)
  drunken_dwarf: { fa: 'دورف مست', en: 'Drunken Dwarf', hp: 18, ac: 11, attackBonus: 4, damage: '1d6+2', xp: 50, dex: 9 },
  tavern_thug: { fa: 'قلدر میخانه', en: 'Tavern Thug', hp: 16, ac: 12, attackBonus: 4, damage: '1d6+2', xp: 50, dex: 11 },
  angry_cook: { fa: 'آشپز عصبانی', en: 'Angry Cook', hp: 20, ac: 12, attackBonus: 5, damage: '1d8+2', xp: 100, dex: 13 },
  rude_parrot: { fa: 'طوطی بی‌ادب', en: 'Rude Parrot', hp: 8, ac: 14, attackBonus: 4, damage: '1d4+2', xp: 50, dex: 16 },
  animated_pants: { fa: 'شلوار تسخیرشده', en: 'Animated Pants', hp: 24, ac: 13, attackBonus: 5, damage: '1d8+3', xp: 200, dex: 16 },
  jealous_bard: { fa: 'بارد حسود', en: 'Jealous Bard', hp: 28, ac: 13, attackBonus: 5, damage: '1d8+3', xp: 200, dex: 15 },
  tavern_keeper_boss: { fa: 'مادام رُزی، صاحب میخانه', en: 'Madame Rozi', hp: 55, ac: 14, attackBonus: 6, damage: '2d6+3', xp: 700, dex: 13 },
  // Brothel-quarter campaign locals (all adults, all ridiculous)
  brothel_bouncer: { fa: 'قلدر دمِ در', en: 'Brothel Bouncer', hp: 26, ac: 13, attackBonus: 5, damage: '1d8+3', xp: 150, dex: 11 },
  jealous_noble: { fa: 'اشراف‌زاده‌ی حسود', en: 'Jealous Noble', hp: 24, ac: 14, attackBonus: 5, damage: '1d8+3', xp: 200, dex: 14 },
  rival_suitor: { fa: 'خواستگار رقیب', en: 'Rival Suitor', hp: 22, ac: 13, attackBonus: 5, damage: '1d8+2', xp: 150, dex: 15 },
  brothel_guard: { fa: 'نگهبان مادام', en: 'Madame\'s Guard', hp: 32, ac: 15, attackBonus: 6, damage: '1d10+3', xp: 250, dex: 13 },
  madame_boss: { fa: 'مادام فیروزه، رئیس محله', en: 'Madame Firouzeh', hp: 60, ac: 15, attackBonus: 7, damage: '2d6+4', xp: 900, dex: 14 },
  // Wedding / pub-crawl / guild-tournament locals
  drunk_uncle: { fa: 'عموی مست داماد', en: 'Drunk Uncle', hp: 22, ac: 11, attackBonus: 4, damage: '1d8+2', xp: 100, dex: 10 },
  mother_in_law_boss: { fa: 'مادرزن آینده', en: 'Mother-in-Law', hp: 58, ac: 15, attackBonus: 7, damage: '2d6+4', xp: 900, dex: 13 },
  pub_champion_boss: { fa: 'گروک تبرزن، افسانه‌ی میخانه‌ها', en: 'Grok the Legend', hp: 62, ac: 14, attackBonus: 7, damage: '2d8+4', xp: 1000, dex: 12 },
  rival_adventurer: { fa: 'ماجراجوی رقیب', en: 'Rival Adventurer', hp: 26, ac: 14, attackBonus: 5, damage: '1d8+3', xp: 200, dex: 14 },
  guild_champion_boss: { fa: 'سارا کماندار، قهرمان صنف', en: 'Sara the Champion', hp: 60, ac: 16, attackBonus: 7, damage: '2d6+4', xp: 1000, dex: 16 },
  // «سرزمین خاکستر» locals (souls-like, original)
  hollow_knight: { fa: 'شوالیه‌ی توخالی', en: 'Hollow Knight', hp: 24, ac: 15, attackBonus: 5, damage: '1d8+3', xp: 200, dex: 10 },
  ash_hound: { fa: 'سگ خاکستر', en: 'Ash Hound', hp: 14, ac: 13, attackBonus: 5, damage: '1d6+3', xp: 100, dex: 15 },
  swamp_wretch: { fa: 'مرداب‌نشین پوسیده', en: 'Swamp Wretch', hp: 20, ac: 11, attackBonus: 4, damage: '1d6+2', xp: 150, dex: 9 },
  cathedral_guardian: { fa: 'نگهبان کلیسا', en: 'Cathedral Guardian', hp: 48, ac: 16, attackBonus: 6, damage: '2d6+3', xp: 700, dex: 10 },
  ash_dragon: { fa: 'اژدهای خاکستر', en: 'Ash Dragon', hp: 80, ac: 16, attackBonus: 7, damage: '2d10+4', xp: 1600, dex: 10, boss: true, phase2: { attackBonus: 2, damage: '3d8+4' } },
  ash_lord: { fa: 'ارباب خاکستر، پادشاه سوخته', en: 'Lord of Ashes', hp: 110, ac: 17, attackBonus: 8, damage: '2d10+5', xp: 2500, dex: 12, boss: true, phase2: { attackBonus: 2, damage: '3d10+5' } },
};

export const NPC_NAMES = [
  'پیرمرد نانوا، حاجی بربری', 'سارا، شکارچی جایزه‌بگیر', 'استاد فنریر، آهنگر دورف',
  'لیلا، فال‌گیر دوره‌گرد', 'برادر توماس، راهب گمشده', 'نینا، دزد بازنشسته',
  'کاپیتان رُستم، نگهبان جاده', 'خاله مریم، گیاه‌شناس', 'زَک، بارد بی‌خانمان',
  'مادام رُزی، صاحب میخانه', 'گروک، نیمه‌اورک شاعر', 'پروفسور پاپیون، گنوم مخترع',
];

export const LOOT_TABLE = [
  { fa: 'معجون درمان (Potion of Healing)', value: 50 },
  { fa: '۱۰۰ سکه طلا', value: 100 },
  { fa: 'خنجر نقره‌ای', value: 25 },
  { fa: 'طومار جادوی Shield', value: 75 },
  { fa: 'جواهر کوچک یاقوت', value: 150 },
  { fa: 'طناب ابریشمی ۵۰ فوتی', value: 10 },
  { fa: 'معجون درمان بزرگ', value: 120 },
  { fa: 'گردنبند نقره‌ی ماه', value: 90 },
  { fa: 'نقشه‌ی گنج نیمه‌سوخته', value: 60 },
  { fa: 'سکه‌های باستانی (مشت)', value: 80 },
  { fa: 'حلقه‌ی ساده‌ی جادویی', value: 200 },
  { fa: 'بطری شراب الفی کهنه', value: 45 },
  { fa: 'دندان اژدها', value: 175 },
  { fa: 'کیسه‌ی ادویه‌ی کمیاب', value: 55 },
];

// Built-in campaign for bot-DM mode: «معبد گمشده‌ی ماه», three chapters,
// 14 scenes. Scene schema:
//   { id, text,
//     choices?: [{ id, fa, skill, dc, success, fail }   // skill-check choice
//                | { id, fa, next }],                    // no-check choice
//     combat?: [monsterKeys], next?: sceneId,            // after combat
//     loot?: true, rest?: 'long' | 'short', end?: true }
// The party votes on a choice; for a skill check the best-suited member
// (highest relevant ability) rolls against the DC.
export const CAMPAIGN = {
  title: 'معبد گمشده‌ی ماه',
  scenes: [
    // ---------- فصل اول: دروازه‌ی ماه ----------
    {
      id: 'gate',
      text: '🌙 **معبد گمشده‌ی ماه**\n📖 *فصل اول: دروازه‌ی ماه*\n\nشب مه‌آلودی است و ماه کامل پشت ابرها پنهان شده. پارتی شما جلوی دروازه‌ی سنگی معبدی قدیمی ایستاده؛ روی دروازه نماد ماه حک شده و از داخل صدای زمزمه‌ی دعایی وارونه می‌آید. مشعل‌ها خاموش‌اند، بوی خاک خیس می‌آید و ردپاهای تازه‌ای روی گل به سمت داخل می‌روند. کاهن تاریکی امشب آیین ماه سیاه را اجرا می‌کند؛ اگر دیر برسید، کریستال ماه برای همیشه خاموش می‌شود.',
      choices: [
        { id: 'sneak', fa: 'بی‌صدا از لای دروازه وارد شوید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'hall', fail: 'ambush' },
        { id: 'knock', fa: 'دروازه را بکوبید و خودتان را زائران ماه معرفی کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'hall', fail: 'ambush' },
        { id: 'climb', fa: 'از دیوار شکسته بالا بروید و از بالکن وارد کتابخانه شوید (ورزشکاری)', skill: 'athletics', dc: 11, success: 'library', fail: 'ambush' },
      ],
    },
    {
      id: 'ambush',
      text: '⚔️ صدای فلز روی سنگ! دو گابلین نگهبان از تاریکی بیرون می‌پرند و راه دروازه را می‌بندند: «هیچ‌کس نباید آیین رو به هم بزنه!»',
      combat: ['goblin', 'goblin'],
      next: 'hall',
    },
    {
      id: 'hall',
      text: '🕯 داخل تالار اصلی، مجسمه‌ی بزرگی از الهه‌ی ماه ایستاده و در دستش جای خالی کریستال آبی دیده می‌شود. کف تالار پر از ردپاست، شمع‌های سیاه دایره‌ای دور محراب چیده شده‌اند و پشت مجسمه یک درِ مخفی به چشم می‌خورد. روی دیوار، نوشته‌ای به زبان قدیمی می‌درخشد.',
      choices: [
        { id: 'search', fa: 'تالار و درِ مخفی را بگردید (تحقیق)', skill: 'investigation', dc: 12, success: 'library', fail: 'mimic_room' },
        { id: 'rune', fa: 'نوشته‌ی درخشان روی دیوار را بخوانید (دانش جادو)', skill: 'arcana', dc: 13, success: 'library', fail: 'mimic_room' },
        { id: 'listen', fa: 'به زمزمه‌ها گوش بسپارید تا مسیر امن را پیدا کنید (ادراک)', skill: 'perception', dc: 11, success: 'library', fail: 'mimic_room' },
      ],
    },
    // ---------- فصل دوم: راز کتابخانه ----------
    {
      id: 'library',
      text: '📚 *فصل دوم: راز کتابخانه*\n\nکتابخانه‌ی معبد پر از طومارهای پوسیده و بوی کاغذ کهنه است. روی میز وسط، دفتر خاطرات کاهن اعظم باز مانده: «کریستال ماه را در خزانه‌ی مخفی پنهان کردم؛ کلیدش نام واقعی الهه است.» روح نگهبان کتابخانه، پیرزنی شفاف و نورانی، بین قفسه‌ها شناور است و با سوءظن نگاهتان می‌کند.',
      choices: [
        { id: 'decipher', fa: 'رمز دفتر خاطرات را با دانش جادو بشکنید (دانش جادو)', skill: 'arcana', dc: 13, success: 'secret_vault', fail: 'mimic_room' },
        { id: 'shelves', fa: 'قفسه‌ها را برای نقشه‌ی خزانه بگردید (تحقیق)', skill: 'investigation', dc: 12, success: 'secret_vault', fail: 'mimic_room' },
        { id: 'spirit', fa: 'روح نگهبان را متقاعد کنید که برای نجات معبد آمده‌اید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'secret_vault', fail: 'mimic_room' },
      ],
    },
    {
      id: 'mimic_room',
      text: '🧰 در اتاق کناری، صندوقچه‌ای طلایی و وسوسه‌انگیز وسط اتاق نشسته… زیادی بی‌نقص است. همین که نزدیک می‌شوید، درِ صندوق با ردیفی دندان باز می‌شود و زبان چسبناکش بیرون می‌پرد؛ میمیک است!',
      combat: ['mimic'],
      next: 'secret_vault',
    },
    {
      id: 'secret_vault',
      text: '✨ پشت قفسه‌ی آخر، خزانه‌ی مخفی معبد باز می‌شود: سکه‌های قدیمی، معجون و هدایای زائران سال‌های دور. روی دیوار خزانه نقشه‌ای حک شده که راه دخمه‌ی زیر معبد و تالار آیین را نشان می‌دهد. از پایین، صدای طبل آیین تندتر شده؛ وقت کم است، ولی پارتی خسته است.',
      loot: true,
      choices: [
        { id: 'rest_first', fa: 'اول در نمازخانه‌ی کنار خزانه استراحت کنید، بعد پایین بروید', next: 'rest_chamber' },
        { id: 'push_on', fa: 'وقت استراحت نیست؛ مستقیم به دخمه بروید', next: 'crypt' },
      ],
    },
    {
      id: 'rest_chamber',
      text: '🌙 نمازخانه‌ی کوچکی با پنجره‌ای رو به ماه. نور مهتاب روی نیمکت‌های سنگی افتاده و اینجا، دست‌کم برای مدتی، امن است. پارتی زخم‌ها را می‌بندد، غذا می‌خورد و نفسی تازه می‌کند. (استراحت طولانی: HP و اسلات‌های جادو برمی‌گردند.)',
      rest: 'long',
      choices: [
        { id: 'descend', fa: 'از پله‌های سنگی به دخمه پایین بروید', next: 'crypt' },
        { id: 'listen_door', fa: 'قبل از رفتن، پشت درِ کناری گوش بسپارید (ادراک)', skill: 'perception', dc: 12, success: 'crypt', fail: 'spider_nest' },
      ],
    },
    {
      id: 'spider_nest',
      text: '🕸 درِ کناری به انباری پر از تار عنکبوت باز می‌شود و هشت چشم قرمز در تاریکی برق می‌زنند! عنکبوت غول‌پیکر معبد از سقف پایین می‌پرد و راه برگشت را با تار می‌بندد.',
      combat: ['giant_spider'],
      next: 'crypt',
    },
    {
      id: 'crypt',
      text: '💀 دخمه‌ی زیر معبد: ردیف تابوت‌های سنگی کاهنان قدیمی، هوای سرد و بوی خاک. در انتهای دخمه، درِ آهنی تالار آیین دیده می‌شود و صدای زمزمه‌ی فرقه‌گراها از پشتش می‌آید. یکی از تابوت‌ها نیمه‌باز است و از داخلش صدای خش‌خش می‌آید…',
      choices: [
        { id: 'sneak_crypt', fa: 'بی‌صدا از کنار تابوت‌ها رد شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'ritual_door', fail: 'zombie_crypt' },
        { id: 'push_lid', fa: 'درِ تابوت نیمه‌باز را با زور ببندید و قفل کنید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'ritual_door', fail: 'zombie_crypt' },
        { id: 'inspect', fa: 'نشانه‌های روی تابوت‌ها را بررسی کنید تا راه امن را پیدا کنید (تحقیق)', skill: 'investigation', dc: 12, success: 'ritual_door', fail: 'zombie_crypt' },
      ],
    },
    {
      id: 'zombie_crypt',
      text: '🧟 درِ تابوت‌ها با صدای مهیبی کنار می‌روند! کاهنان مرده‌ی معبد، با رداهای پوسیده و چشم‌های خالی، از تابوت‌ها بلند می‌شوند و به سمت شما می‌خزند.',
      combat: ['zombie', 'zombie'],
      next: 'ritual_door',
    },
    // ---------- فصل سوم: آیین ماه سیاه ----------
    {
      id: 'ritual_door',
      text: '🌑 *فصل سوم: آیین ماه سیاه*\n\nجلوی درِ آهنی تالار آیین ایستاده‌اید. روی در، مهر جادویی ماه سیاه می‌درخشد و از پشت در صدای کاهن تاریکی می‌آید که ورد پایانی را می‌خواند. کریستال ماه همین حالا در دست اوست؛ چند دقیقه بیشتر وقت ندارید.',
      choices: [
        { id: 'dispel', fa: 'مهر جادویی در را خنثی کنید (دانش جادو)', skill: 'arcana', dc: 14, success: 'boss_arena', fail: 'cult_ambush' },
        { id: 'bluff', fa: 'از پشت در خودتان را پیام‌آور ماه سیاه جا بزنید (متقاعدسازی)', skill: 'persuasion', dc: 14, success: 'boss_arena', fail: 'cult_ambush' },
        { id: 'break_door', fa: 'در را با زور بشکنید و غافلگیرشان کنید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'boss_arena', fail: 'cult_ambush' },
      ],
    },
    {
      id: 'cult_ambush',
      text: '🔔 زنگ خطر به صدا درآمد! دو فرقه‌گرای نگهبان از راهروی کناری می‌دوند و با خنجرهای آیینی راه تالار را می‌بندند: «کاهن اعظم نباید مزاحم داشته باشه!»',
      combat: ['cultist', 'cultist'],
      next: 'boss_arena',
    },
    {
      id: 'boss_arena',
      text: '🌕 درِ تالار آیین باز می‌شود. کاهن تاریکی، با ردای سیاه و نقاب نقره‌ای ماه، وسط دایره‌ی شمع‌ها ایستاده و کریستال ماه در دستش می‌لرزد و نورش کم‌سو می‌شود. «دیر رسیدید، قهرمان‌ها… ماه امشب می‌میرد!» او کریستال را بالا می‌گیرد و موج جادوی تاریک به سمت شما می‌فرستد. نبرد نهایی شروع شد!',
      combat: ['dark_priest'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: طلوع ماه**\n\nبا افتادن کاهن تاریکی، کریستال ماه دوباره با نوری آبی و آرام می‌درخشد. ابرها کنار می‌روند و مهتاب از پنجره‌های معبد روی مجسمه‌ی الهه می‌ریزد. روح نگهبان کتابخانه لبخند می‌زند و محو می‌شود. گنج معبد و سپاس مردم روستا از آن شماست، قهرمان‌ها؛ معبد گمشده‌ی ماه دوباره پیدا شد. 🌙',
      loot: true,
      end: true,
    },
  ],
};
