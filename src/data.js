// Static game data: races, classes, monsters, starter campaign.
export const RACES = {
  human: { fa: 'انسان', en: 'Human', bonuses: { str: 1, dex: 1, con: 1, int: 1, wis: 1, cha: 1 } },
  elf: { fa: 'الف', en: 'Elf', bonuses: { dex: 2, int: 1 } },
  dwarf: { fa: 'دورف', en: 'Dwarf', bonuses: { con: 2, str: 1 } },
  halfling: { fa: 'هافلینگ', en: 'Halfling', bonuses: { dex: 2, cha: 1 } },
  tiefling: { fa: 'تیفلینگ', en: 'Tiefling', bonuses: { cha: 2, int: 1 } },
  dragonborn: { fa: 'دراگون‌بورن', en: 'Dragonborn', bonuses: { str: 2, cha: 1 } },
};

export const CLASSES = {
  fighter: { fa: 'جنگجو', en: 'Fighter', hitDie: 10, primary: 'str', acBase: 16, weapon: { fa: 'شمشیر بلند', damage: '1d8' } },
  wizard: { fa: 'جادوگر', en: 'Wizard', hitDie: 6, primary: 'int', acBase: 12, weapon: { fa: 'Fire Bolt', damage: '1d10' } },
  rogue: { fa: 'روگ', en: 'Rogue', hitDie: 8, primary: 'dex', acBase: 14, weapon: { fa: 'خنجر', damage: '1d6' } },
  cleric: { fa: 'کلریک', en: 'Cleric', hitDie: 8, primary: 'wis', acBase: 15, weapon: { fa: 'گرز', damage: '1d6' } },
  ranger: { fa: 'رنجر', en: 'Ranger', hitDie: 10, primary: 'dex', acBase: 14, weapon: { fa: 'کمان بلند', damage: '1d8' } },
  barbarian: { fa: 'بربر', en: 'Barbarian', hitDie: 12, primary: 'str', acBase: 14, weapon: { fa: 'تبر بزرگ', damage: '1d12' } },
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
};

export const LOOT_TABLE = [
  { fa: 'معجون درمان (Potion of Healing)', value: 50 },
  { fa: '۱۰۰ سکه طلا', value: 100 },
  { fa: 'خنجر نقره‌ای', value: 25 },
  { fa: 'طومار جادوی Shield', value: 75 },
  { fa: 'جواهر کوچک یاقوت', value: 150 },
  { fa: 'طناب ابریشمی ۵۰ فوتی', value: 10 },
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
