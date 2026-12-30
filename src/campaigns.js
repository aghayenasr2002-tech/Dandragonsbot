// Campaign registry: the original moon-temple campaign (data.js), a
// classic dragon-hoard adventure, and two cheeky adult comedies (tavern
// and brothel quarter).
// Scene schema is documented in data.js.
import { CAMPAIGN } from './data.js';

export const DRAGON_CAMPAIGN = {
  title: 'گنج اژدهای سرخ',
  scenes: [
    {
      id: 'village',
      text: '🐉 **گنج اژدهای سرخ**\n📖 *فصل اول: روستای سوخته*\n\nدود روی «چشمه‌سار» خوابیده و بوی چوب سوخته می‌آید. **آذراکس**، اژدهای سرخ جوان، خزانه و دختر کدخدا را به غار کوه برده: «تا طلوع ماه بعد، دو برابر طلا؛ وگرنه…»\nکدخدا کیسه‌ی سکه را جلویتان می‌گذارد: «دخترم و خزانه را برگردانید؛ بقیه‌ی گنج مال خودتان!» ردّ سوخته از جنگل به کوه می‌رود.',
      choices: [
        { id: 'track', fa: 'ردّ اژدها را در جنگل دنبال کنید (بقا)', skill: 'survival', dc: 12, success: 'forest_shrine', fail: 'wolf_pack' },
        { id: 'ask', fa: 'از روستایی‌ها درباره‌ی غار و اژدها بپرسید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'forest_shrine', fail: 'wolf_pack' },
        { id: 'shortcut', fa: 'از صخره‌های میان‌بُر بالا بروید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'cave_mouth', fail: 'wolf_pack' },
      ],
    },
    {
      id: 'wolf_pack',
      text: '🐺 زوزه از تاریکی می‌شکند! بوی دود و خون گرگ‌های گرسنه را دیوانه کرده؛ چشم‌هایشان دور پارتی برق می‌زند و حلقه تنگ‌تر می‌شود!',
      combat: ['wolf', 'wolf', 'wolf'],
      next: 'forest_shrine',
    },
    {
      id: 'forest_shrine',
      text: '🌲 آتش زیارتگاه خزه‌پوش ترق‌تروق می‌کند. پیرمرد یک‌چشم، بی‌آنکه سر بلند کند، می‌گوید: «آذراکس جوان و مغرور است؛ عاشق معماست، از آب متنفر است و شکمش نقطه‌ضعفش است.»\nنقشه‌ی غار را باز می‌کند: تونل اصلی، تالار تله‌ها، خزانه‌ی زیرین.',
      loot: true,
      choices: [
        { id: 'main_tunnel', fa: 'از تونل اصلی غار وارد شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'trap_hall', fail: 'bandit_camp' },
        { id: 'river', fa: 'از رود زیرزمینی شنا کنید تا خزانه (ورزشکاری)', skill: 'athletics', dc: 12, success: 'hoard_edge', fail: 'trap_hall' },
        { id: 'riddle_prep', fa: 'از پیرمرد معماهای اژدها را یاد بگیرید (تحقیق)', skill: 'investigation', dc: 12, success: 'trap_hall', fail: 'bandit_camp' },
      ],
    },
    {
      id: 'bandit_camp',
      text: '🏕 کنار دهانه‌ی غار، آتش راهزن‌ها می‌سوزد؛ منتظر خواب اژدها و دزدیدن گنجش‌اند. ناگهان شمشیرها برق می‌زند: «این گنج مال ماست، قهرمان‌های قلابی!»',
      combat: ['bandit', 'bandit', 'hobgoblin'],
      next: 'cave_mouth',
    },
    {
      id: 'cave_mouth',
      text: '🕳 دهانه‌ی غار مثل دهان هیولا باز است؛ هوای داغ و بوی گوگرد صورتتان را می‌سوزاند. سکه‌های ذوب‌شده زیر پا می‌چسبد و از عمق، خروپف سنگین اژدها می‌آید.',
      choices: [
        { id: 'sneak_in', fa: 'پاورچین وارد شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'trap_hall', fail: 'rat_swarm' },
        { id: 'look', fa: 'دهانه و ردپاها را بررسی کنید (ادراک)', skill: 'perception', dc: 11, success: 'trap_hall', fail: 'rat_swarm' },
        { id: 'call_out', fa: 'با صدای بلند اژدها را به معما دعوت کنید (متقاعدسازی)', skill: 'persuasion', dc: 14, success: 'riddle', fail: 'rat_swarm' },
      ],
    },
    {
      id: 'rat_swarm',
      text: '🐀 سنگ‌ها خش‌خش می‌کند… ناگهان موش‌های غول‌پیکر با چشم‌های سرخ از شکاف دیوار بیرون می‌ریزند؛ نگهبان‌های ناخواسته‌ی خزانه!',
      combat: ['giant_rat', 'giant_rat', 'giant_rat'],
      next: 'trap_hall',
    },
    {
      id: 'trap_hall',
      text: '⚙️ *فصل دوم: تالار تله‌ها*\n\nکف شطرنجی زیر مشعل برق می‌زند و سوراخ‌های ریز دیوارها نگاهتان می‌کنند. روی سنگ نوشته: «فقط سبک‌قدم به طلا می‌رسد.» اسکلتی کنار دیوار، با کیسه‌ی خالی، هنوز لبخند می‌زند.',
      choices: [
        { id: 'careful', fa: 'کاشی‌های امن را پیدا کنید (تحقیق)', skill: 'investigation', dc: 13, success: 'hoard_edge', fail: 'skeleton_guard' },
        { id: 'jump', fa: 'از روی کاشی‌ها بپرید و بدوید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'hoard_edge', fail: 'skeleton_guard' },
        { id: 'disarm', fa: 'مکانیزم تله را با تردستی از کار بیندازید (تردستی)', skill: 'sleight', dc: 13, success: 'hoard_edge', fail: 'skeleton_guard' },
      ],
    },
    {
      id: 'skeleton_guard',
      text: '💀 تق! تله فعال می‌شود و درِ مخفی با ناله باز می‌شود. اسکلت‌های نگهبان با زره زنگ‌زده بیرون می‌خزند و استخوان‌هایشان به هم می‌خورد!',
      combat: ['skeleton', 'skeleton', 'ghoul'],
      next: 'hoard_edge',
    },
    {
      id: 'hoard_edge',
      text: '✨ پیچ تمام می‌شود و نفس‌تان بند می‌آید: کوه طلا و جواهر زیر مشعل می‌درخشد. دختر کدخدا، سالم و عصبانی، روی تخت طلایی با اژدها شطرنج بازی می‌کند!\nآذراکس سر عظیمش را بلند می‌کند و دود از بینی‌اش بیرون می‌زند: «مهمان؟ معما می‌خواهید یا کباب شدن؟»',
      choices: [
        { id: 'riddle_choice', fa: 'معمای اژدها را بپذیرید (تحقیق)', skill: 'investigation', dc: 14, success: 'riddle_win', fail: 'dragon_fight' },
        { id: 'flatter', fa: 'از شکوه و زیبایی اژدها تعریف کنید (متقاعدسازی)', skill: 'persuasion', dc: 14, success: 'riddle_win', fail: 'dragon_fight' },
        { id: 'steal_girl', fa: 'در سایه‌ها دختر را نجات دهید و فرار کنید (مخفی‌کاری)', skill: 'stealth', dc: 15, success: 'escape', fail: 'dragon_fight' },
        { id: 'fight_now', fa: 'شمشیرها بیرون؛ نبرد با اژدها!', next: 'dragon_fight' },
      ],
    },
    {
      id: 'riddle',
      text: '🧩 غرش اژدها سنگ‌ها را می‌لرزاند: «معما! چه چیزی هرچه بیشتر از آن برداری، بزرگ‌تر می‌شود؟» سکوت… (جواب: چاله!)\nآذراکس می‌خندد و دود بیرون می‌زند: «بد نیست. جلو بیایید؛ دست از پا خطا نکنید.»',
      choices: [
        { id: 'enter', fa: 'وارد خزانه شوید', next: 'hoard_edge' },
      ],
    },
    {
      id: 'riddle_win',
      text: '🏅 آذراکس از خنده روی طلاها می‌غلتد و سکه‌ها جرینگ‌جرینگ می‌ریزد: «صد سال بود کسی معماهایم را حل نکرده بود!» دختر کدخدا آزاد می‌شود و مشتی جواهر روی سرتان می‌بارد.\n«دفعه‌ی بعد معمای سخت‌تر بیاورید… و کیک. حتماً کیک!»',
      loot: true,
      choices: [
        { id: 'leave_rich', fa: 'با دختر کدخدا و جایزه به روستا برگردید', next: 'ending' },
        { id: 'greedy', fa: 'حالا که خوابش برد، بیشتر بدزدید (تردستی)', skill: 'sleight', dc: 15, success: 'escape', fail: 'dragon_fight' },
      ],
    },
    {
      id: 'escape',
      text: '🏃 با دختر کدخدا و کیسه‌های طلا در تونل می‌دوید؛ غرش و موج گرما پشت سرتان می‌آید، اما صخره‌ی دهانه راه آتش را می‌بندد. خنده‌ی دختر در کوه می‌پیچد: «شما دیوانه‌اید! دمتان گرم!»',
      loot: true,
      choices: [
        { id: 'home', fa: 'به روستا برگردید و جشن بگیرید', next: 'ending' },
      ],
    },
    {
      id: 'dragon_fight',
      text: '🔥 *فصل سوم: آتش و طلا*\n\nآذراکس بال باز می‌کند و سایه‌اش خزانه را می‌بلعد. هوا داغ می‌شود، طلا زیر پا می‌لرزد: «پس کباب شدن را انتخاب کردید!»\nشعله از دهانش بیرون می‌جهد!',
      combat: ['young_red_dragon'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: قهرمان‌های چشمه‌سار**\n\nسه شب جشن است؛ خزانه برگشته، دختر کدخدا سالم است و هنوز از باختن شطرنج به اژدها عصبانی است. سهم گنج‌تان برای مدتی زندگی شاهانه کافی است.\nروی تابلوی میخانه می‌نویسند: «اینجا قهرمان‌های اژدها غذا خوردند.» 🐉',
      loot: true,
      end: true,
    },
  ],
};

// 🔞 Adult tavern comedy: rude humor and innuendo, no explicit content,
// every character is an adult. Marked 18+ in the campaign menu.
export const CHEEKY_CAMPAIGN = {
  title: 'شلوار گمشده‌ی میخانه‌ی خوک مست',
  adult: true,
  scenes: [
    {
      id: 'tavern_morning',
      text: '🍺 **شلوار گمشده‌ی میخانه‌ی خوک مست** 🔞\n📖 *فصل اول: صبحِ بعد از دیشب*\n\nسرتان مثل طبل می‌کوبد. میزها برگشته، دورفی زیر پیانو خرخر می‌کند و طوطی فحش‌های تازه یاد گرفته. بدتر از همه: **شلوار جادویی شهردار گم شده**؛ همان که امروز باید در مراسم بپوشد!\nمادام رُزی ملاقه را روی میز می‌کوبد: «تا غروب شلوار را پیدا کنید، یا صورتحساب دیشب را با بهره بدهید!»',
      choices: [
        { id: 'ask_bard', fa: 'از زَک، بارد میخانه، بپرسید دیشب چه شد (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'bard_story', fail: 'parrot_trouble' },
        { id: 'search', fa: 'میخانه را برای ردّ شلوار بگردید (تحقیق)', skill: 'investigation', dc: 12, success: 'bard_story', fail: 'parrot_trouble' },
        { id: 'intimidate_dwarf', fa: 'دورف زیر پیانو را بیدار و بازجویی کنید (ترساندن)', skill: 'intimidation', dc: 12, success: 'bard_story', fail: 'dwarf_brawl' },
      ],
    },
    {
      id: 'parrot_trouble',
      text: '🦜 «کاپیتان فحش» از لوستر شیرجه می‌زند و حرف‌های دیشب پارتی را با صدای بلند تکرار می‌کند؛ جلوی همه! ساکتش کنید، قبل از اینکه آبرویتان برود!',
      combat: ['rude_parrot'],
      next: 'bard_story',
    },
    {
      id: 'dwarf_brawl',
      text: '🍻 دورف زیر پیانو با چشم‌های نیمه‌باز بلند می‌شود: «کی منو بیدار کرد؟!» صندلی را برمی‌دارد و رفیق‌هایش از زیر میزها بیرون می‌خزند. دعوای کلاسیک میخانه شروع می‌شود!',
      combat: ['drunken_dwarf', 'drunken_dwarf'],
      next: 'bard_story',
    },
    {
      id: 'bard_story',
      text: '🎶 زَک بارد، با لیوانی روی سرش، پچ‌پچ می‌کند: «شهردار شلوارش را جایزه‌ی رقص روی میز گذاشت. یکی باهاش رقصید، یکی روش خوابید و آخر شب شلوار خودش راه افتاد سمت آشپزخانه!»\nاز آشپزخانه صدای قابلمه و فریاد آشپز می‌آید.',
      choices: [
        { id: 'kitchen', fa: 'به آشپزخانه بروید و با آشپز صحبت کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'cook_clue', fail: 'cook_fight' },
        { id: 'cellar', fa: 'اول زیرزمین شراب را بگردید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'cellar', fail: 'cook_fight' },
        { id: 'perform', fa: 'برای آرام کردن میخانه یک آهنگ بزنید (اجرا و نمایش)', skill: 'performance', dc: 11, success: 'cook_clue', fail: 'cook_fight' },
      ],
    },
    {
      id: 'cook_fight',
      text: '🍳 در آشپزخانه با لگد باز می‌شود! آشپز با ماهیتابه‌ی چدنی بیرون می‌پرد: «دیشب سوپ منو با آب حموم اشتباه گرفتید!»',
      combat: ['angry_cook', 'tavern_thug'],
      next: 'cook_clue',
    },
    {
      id: 'cook_clue',
      text: '🥄 آشپز، بعد از انعام، آرام می‌شود: «شلوار خودش اومد، یه ملاقه سوپ خورد و رفت زیرزمین. تسخیرشده‌ست؛ روح خیاط پیر شهر توشه و دنبال صاحب قدیمیش می‌گرده… پدربزرگ مادام رُزی!»',
      loot: true,
      choices: [
        { id: 'down_cellar', fa: 'به زیرزمین شراب بروید', next: 'cellar' },
        { id: 'ask_rozi', fa: 'اول از مادام رُزی درباره‌ی پدربزرگش بپرسید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'rozi_secret', fail: 'cellar' },
      ],
    },
    {
      id: 'rozi_secret',
      text: '💋 مادام رُزی آه می‌کشد: «پدربزرگم اون شلوار رو برای رقص با مادربزرگم دوخت. روحش فقط یه رقص آخر می‌خواد.» شراب کهنه و کفش رقص می‌دهد: «باهاش برقصید، نه بجنگید. نشد؟ بزنیدش.»',
      loot: true,
      choices: [
        { id: 'to_cellar', fa: 'با کفش‌های رقص به زیرزمین بروید', next: 'cellar' },
      ],
    },
    {
      id: 'cellar',
      text: '🍷 *فصل دوم: زیرزمین شراب*\n\nبوی شراب و پنیر کهنه می‌آید. ردّ پاهای خیس میان بشکه‌ها می‌رود و از تاریکی، زمزمه‌ی آهنگی قدیمی و تق‌تق کفش رقص شنیده می‌شود.\nشلوار شهردار، بی‌صاحب، وسط زیرزمین با خودش می‌رقصد!',
      choices: [
        { id: 'dance', fa: 'با شلوار برقصید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'dance_win', fail: 'pants_fight' },
        { id: 'grab', fa: 'شلوار را با تردستی بگیرید (تردستی)', skill: 'sleight', dc: 14, success: 'dance_win', fail: 'pants_fight' },
        { id: 'talk_pants', fa: 'با روح خیاط صحبت کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'dance_win', fail: 'pants_fight' },
      ],
    },
    {
      id: 'pants_fight',
      text: '👖 شلوار پاچه‌هایش را مثل مشت‌زن بالا می‌آورد و لگد چرخشی می‌زند! بارد حسود میخانه‌ی رقیب هم از پشت بشکه‌ها می‌پرد: «اون مال منه؛ تو نمایش‌م می‌پوشمش!»',
      combat: ['animated_pants', 'jealous_bard'],
      next: 'rozi_final',
    },
    {
      id: 'dance_win',
      text: '💃 عجیب‌ترین و قشنگ‌ترین رقص عمرتان تمام می‌شود. روح خیاط می‌خندد، تعظیم می‌کند و شلوار آرام روی دستتان می‌افتد؛ حالا فقط خوش‌دوخت است.\nاز بالای پله‌ها مادام رُزی صدا می‌زند: «خب… صورتحساب دیشب!»',
      loot: true,
      choices: [
        { id: 'upstairs', fa: 'با شلوار پیش مادام رُزی برگردید', next: 'rozi_final' },
      ],
    },
    {
      id: 'rozi_final',
      text: '🔞 *فصل سوم: صورتحساب*\n\nمادام رُزی شلوار را وارسی می‌کند و ملاقه‌ی بزرگش را برمی‌دارد: «شلوار سالمه، ولی سه بشکه شراب، یه پیانو و آبروی میخانه‌م رو خراب کردید.»\nلبخند می‌زند: «یا پول بدید، یا امشب اجرا کنید و مشتری جذب کنید.»',
      choices: [
        { id: 'perform_final', fa: 'امشب در میخانه اجرا کنید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'ending', fail: 'rozi_fight' },
        { id: 'pay_flirt', fa: 'با چرب‌زبانی تخفیف بگیرید (فریب‌کاری)', skill: 'deception', dc: 14, success: 'ending', fail: 'rozi_fight' },
        { id: 'run_away', fa: 'از پنجره فرار کنید (مخفی‌کاری)', skill: 'stealth', dc: 14, success: 'ending', fail: 'rozi_fight' },
      ],
    },
    {
      id: 'rozi_fight',
      text: '🥄 ملاقه در هوا می‌چرخد: «پس راه سخت رو انتخاب کردید!» قلدرها درها را می‌بندند. قانون میخانه: کسی نمی‌میرد؛ فقط آبرویش می‌رود.',
      combat: ['tavern_keeper_boss', 'tavern_thug'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: افسانه‌ی خوک مست**\n\nشهردار با شلوار جادویی در مراسم می‌درخشد و بی‌اختیار کمی می‌رقصد. مادام رُزی صورتحساب را می‌بخشد و بالای بار می‌نویسد: «اینجا پارتیِ شلوار رقصید.»\nطوطی هنوز فحش می‌دهد، دورف هنوز زیر پیانوست و شما افسانه‌ی میخانه‌اید. 🍺',
      loot: true,
      end: true,
    },
  ],
};

// 🔞 Adult brothel-quarter comedy: bawdy innuendo and rude humor, no
// explicit content, every character is an adult. The party fights its way
// through the quarter to meet its most beautiful (and cleverest) woman —
// who, of course, outwits everyone. Marked 18+ in the campaign menu.
export const BROTHEL_CAMPAIGN = {
  title: 'فاحشه‌خانه‌ی گل سرخ',
  adult: true,
  competitive: true, // effort scoring, exactly one winner (see scoring.js)
  winnerText: 'مهتاب دستش را می‌گیرد، چشمک می‌زند و درِ بالکن بسته می‌شود؛ روایتگر با احترام پرده را می‌کشد و بقیه‌اش به کسی مربوط نیست. 🌹🔞',
  scenes: [
    {
      id: 'quarter_gate',
      text: '🌹 **فاحشه‌خانه‌ی گل سرخ** 🔞\n📖 *فصل اول: محله‌ی گل سرخ*\n\nفانوس‌های قرمز روشن می‌شود؛ بوی عطر و شراب، خنده از پنجره‌های نیمه‌باز. در عمارت انتهای کوچه **مهتاب** زندگی می‌کند، زیباترین زن محله، که خودش انتخاب می‌کند چه کسی را ببیند.\n⚠️ **رقابتی:** تلاش بیشتر (دمیج، چک موفق، درمان، دلربایی) امتیاز دارد و فقط **یک برنده** به مهتاب می‌رسد؛ جدول: /party. دو قلدر مادام فیروزه دم در می‌گویند: «دعوت‌نامه؟ نه؟ راه خروجی اون‌طرفه.»',
      choices: [
        { id: 'ask_florist', fa: 'از گل‌فروش محله راه و رسم ورود را بپرسید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'perfume_alley', fail: 'street_brawl' },
        { id: 'fake_inspectors', fa: 'خودتان را بازرس بهداشت و امنیت جا بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'perfume_alley', fail: 'street_brawl' },
        { id: 'stare_down', fa: 'به قلدرها خیره شوید تا راه باز کنند (ترساندن)', skill: 'intimidation', dc: 13, success: 'perfume_alley', fail: 'street_brawl' },
      ],
    },
    {
      id: 'street_brawl',
      text: '👊 قلدر آستین بالا می‌زند: «از اون مشتری‌های پررو هستید!» پنجره‌ها باز می‌شود و محله با تخمه و شراب به تماشا می‌نشیند. قانون محله: کسی نمی‌میرد، فقط آبرویش می‌رود.',
      combat: ['brothel_bouncer', 'brothel_bouncer'],
      next: 'perfume_alley',
    },
    {
      id: 'perfume_alley',
      text: '🌸 بطری‌های رنگی عطر زیر فانوس برق می‌زند. پیرزن گل‌فروش چشمک می‌زند: «مهتاب خودش انتخاب می‌کنه، ولی دعوت‌نامه‌ی طلایی مادام فیروزه رو مجبور می‌کنه راه‌تون بده. دست مشتری‌های پولداره… اون اشراف‌زاده‌ی حسود رو می‌بینید؟»',
      loot: true,
      choices: [
        { id: 'serenade', fa: 'زیر پنجره‌ها آواز بخوانید تا توجه محله را جلب کنید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'courtyard', fail: 'jealous_clients' },
        { id: 'steal_invite', fa: 'دعوت‌نامه‌ی طلایی را از جیب اشراف‌زاده بزنید (تردستی)', skill: 'sleight', dc: 13, success: 'courtyard', fail: 'jealous_clients' },
        { id: 'bribe_keeper', fa: 'به صاحب‌خانه‌ی عمارت رشوه بدهید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'courtyard', fail: 'jealous_clients' },
      ],
    },
    {
      id: 'jealous_clients',
      text: '😤 اشراف‌زاده‌ی حسود داد می‌زند: «می‌خوان جای منو پیش مهتاب بگیرن!» خواستگارهای رقیب با دسته‌گل و غروری به اندازه‌ی قصرشان از کافه بیرون می‌ریزند.',
      combat: ['jealous_noble', 'rival_suitor'],
      next: 'courtyard',
    },
    {
      id: 'courtyard',
      text: '🏮 *فصل دوم: حیاط عمارت*\n\nفانوس‌ها روی حوض فیروزه‌ای می‌رقصد و صف خواستگارها ادعا می‌کنند: «مهتاب فقط منو دوست داره.» نگهبان‌های مادام فیروزه همه را زیر نظر دارند.\nروی تابلو نوشته: «مهتاب خودش انتخاب می‌کند؛ دعوا فقط با اجازه‌ی مادام؛ بازنده صورتحساب همه را می‌دهد.»',
      rest: 'short',
      choices: [
        { id: 'fake_noble', fa: 'خودتان را اشراف‌زاده‌ی خارجی جا بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'hall_of_mirrors', fail: 'suitor_duel' },
        { id: 'dance_contest', fa: 'در مسابقه‌ی رقص حیاط شرکت کنید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'hall_of_mirrors', fail: 'suitor_duel' },
        { id: 'queue_jump', fa: 'صف خواستگارها را با ابهت رد کنید (ترساندن)', skill: 'intimidation', dc: 13, success: 'hall_of_mirrors', fail: 'suitor_duel' },
      ],
    },
    {
      id: 'suitor_duel',
      text: '⚔️ خواستگار رقیب دستکش پرت می‌کند: «دوئل! برنده مهتاب رو می‌بره!» از بالکن خنده‌ی مهتاب می‌آید: «من مال هیچ‌کس نیستم، ولی ادامه بدید؛ تماشا می‌کنم!» بارد حسود هم برای رقیب‌تان می‌خواند.',
      combat: ['rival_suitor', 'rival_suitor', 'jealous_bard'],
      next: 'hall_of_mirrors',
    },
    {
      id: 'hall_of_mirrors',
      text: '🪞 صدها انعکاس‌تان در تالار آینه‌ها تکان می‌خورد. بوی یاس می‌آید و از بالا پیانو و خنده‌ی مهتاب شنیده می‌شود. نگهبان ارشد می‌گوید: «دعوت‌نامه‌ی طلایی، یا برگردید حیاط.»',
      choices: [
        { id: 'forge_invite', fa: 'دعوت‌نامه را با تردستی جعل کنید (تردستی)', skill: 'sleight', dc: 14, success: 'madame_office', fail: 'guard_fight' },
        { id: 'charm_guard', fa: 'نگهبان ارشد را با چرب‌زبانی راضی کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'madame_office', fail: 'guard_fight' },
        { id: 'sneak_up', fa: 'از راه‌پله‌ی خدمتکارها بالا بروید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'madame_office', fail: 'guard_fight' },
      ],
    },
    {
      id: 'guard_fight',
      text: '🛡 سوت نگهبان ارشد می‌پیچد و نگهبان‌های مادام از پشت آینه‌ها بیرون می‌آیند: «مادام گفته بود امشب مهمون ناخونده داریم!»',
      combat: ['brothel_guard', 'brothel_guard', 'brothel_bouncer'],
      next: 'madame_office',
    },
    {
      id: 'madame_office',
      text: '💎 مادام فیروزه، با موهای نقره‌ای و انگشترهای فیروزه، در یک نگاه قیمت‌تان را حساب می‌کند. دفتر حساب و شلاق تزئینی روی میز است؛ برای مشتری‌های بدحساب.\n«همه دنبال مهتاب میان. اون خودش انتخاب می‌کنه، ولی اول از من رد بشید. چرا شما؟»',
      loot: true,
      choices: [
        { id: 'honest_answer', fa: 'صادقانه جواب بدهید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'moonlit_balcony', fail: 'madame_fight' },
        { id: 'grand_lie', fa: 'یک دروغ باشکوه درباره‌ی ثروت و مقام‌تان بگویید (فریب‌کاری)', skill: 'deception', dc: 14, success: 'moonlit_balcony', fail: 'madame_fight' },
        { id: 'sing_for_madame', fa: 'برای مادام آهنگ جوانی‌اش را بخوانید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'moonlit_balcony', fail: 'madame_fight' },
      ],
    },
    {
      id: 'madame_fight',
      text: '💎 مادام فیروزه بلند می‌شود و شلاق دیگر تزئینی نیست: «جواب غلط! تو محله‌ی من، اول ادب، بعد عشق!» نگهبان در را می‌بندد.',
      combat: ['madame_boss', 'brothel_guard'],
      next: 'moonlit_balcony',
    },
    {
      id: 'moonlit_balcony',
      text: '🌙 *فصل سوم: مهتاب*\n\nماه روی بالکن می‌تابد، پیانو خودش می‌نوازد و مهتاب با لبخندی نگاهتان می‌کند که یعنی از اول همه‌چیز را می‌دانسته. «از قلدرها و خواستگارها و مادام رد شدید، آفرین. ولی من جایزه نیستم؛ من انتخاب می‌کنم.»\nچشم‌هایش برق می‌زند: «اول یه کار خیلی کوچیک برام انجام بدید.»',
      choices: [
        { id: 'accept_errand', fa: 'با احترام قبول کنید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'ridiculous_errand', fail: 'ridiculous_errand' },
        { id: 'poem_for_moon', fa: 'برای مهتاب شعر بخوانید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'ridiculous_errand', fail: 'garden_fight' },
        { id: 'boast', fa: 'از قهرمانی‌هایتان لاف بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'ridiculous_errand', fail: 'garden_fight' },
      ],
    },
    {
      id: 'ridiculous_errand',
      text: '📜 مهتاب نامه را جلویتان می‌گیرد: «از باغ ممنوعه‌ی مادام یه رز سفید بچینید و نامه‌های عاشقانه‌ی اشراف‌زاده‌ی حسود رو از جیبش بردارید؛ جلوی خودش می‌سوزونمشون.»\nلبخند می‌زند: «طوطی مادام هم تو باغه و هر کی رو ببینه داد می‌زنه. موفق باشید!»',
      choices: [
        { id: 'sneak_garden', fa: 'پاورچین وارد باغ ممنوعه شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'ending', fail: 'garden_fight' },
        { id: 'pickpocket_letters', fa: 'نامه‌ها و گل را با تردستی بردارید (تردستی)', skill: 'sleight', dc: 14, success: 'ending', fail: 'garden_fight' },
        { id: 'scare_parrot', fa: 'طوطی مادام را بترسانید تا ساکت شود (ترساندن)', skill: 'intimidation', dc: 12, success: 'ending', fail: 'garden_fight' },
      ],
    },
    {
      id: 'garden_fight',
      text: '🦜 طوطی از روی درخت جیغ می‌زند: «دزد! مهمون ناخونده تو باغ!» نگهبان‌ها با لباس خواب بیرون می‌ریزند و اشراف‌زاده‌ی حسود با دسته‌گلش می‌رسد: «باز شما؟!»',
      combat: ['brothel_guard', 'brothel_bouncer', 'jealous_noble'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: انتخاب مهتاب** 🔞\n\nمهتاب نامه‌ها را جلوی اشراف‌زاده می‌سوزاند، رز سفید را به موهایش می‌زند و می‌گوید: «از اول زیر نظرتون داشتم؛ کی جنگید، کی دلربایی کرد، کی رفیقش رو درمان کرد. انتخابم کسیه که بیشتر تلاش کرد.»\nمادام فیروزه دفتر امتیازها را باز می‌کند…',
      loot: true,
      end: true,
    },
  ],
};

// 🔞🏆 Competitive wedding-crash comedy: bawdy innuendo, no explicit
// content, all adults. Effort scoring, exactly one winner (scoring.js).
export const WEDDING_CAMPAIGN = {
  title: 'عروسی مستانه',
  adult: true,
  competitive: true,
  winnerText: 'دسته‌گل دقیقاً در بغلش می‌افتد، داماد با حسادت نگاه می‌کند و رقص آخر شب مال برنده می‌شود؛ بوسه‌ی روی گونه‌اش افسانه‌ی عروسی می‌شود. 💐🔞',
  scenes: [
    {
      id: 'wedding_gate',
      text: '💐 **عروسی مستانه** 🔞🏆\n📖 *فصل اول: عروسی اشراف‌زاده‌ها*\n\nموسیقی و بوی شراب از باغ بیرون می‌ریزد؛ دختر شهردار با پسر ثروتمندترین تاجر ازدواج می‌کند و همه دعوت‌اند، جز شما. هر که دسته‌گل عروس را بگیرد، رقص آخر و بوسه‌ی روی گونه‌اش مال اوست و یک سال شانس می‌آورد.\n⚠️ **رقابتی:** دمیج، چک موفق، درمان و دلربایی امتیاز دارد؛ فقط **یک برنده** دسته‌گل را می‌گیرد. نگهبان دم در می‌پرسد: «کارت دعوت؟»',
      choices: [
        { id: 'fake_invite', fa: 'کارت دعوت جعلی نشان بدهید (فریب‌کاری)', skill: 'deception', dc: 12, success: 'garden_party', fail: 'gate_brawl' },
        { id: 'charm_guard', fa: 'نگهبان را با تعریف و تمجید راضی کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'garden_party', fail: 'gate_brawl' },
        { id: 'climb_wall', fa: 'از دیوار باغ بالا بروید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'garden_party', fail: 'gate_brawl' },
      ],
    },
    {
      id: 'gate_brawl',
      text: '👊 نگهبان داد می‌زند: «مهمون ناخونده!» مهمان‌ها با لیوان شراب جلو می‌آیند و روی برنده شرط می‌بندند.',
      combat: ['brothel_bouncer', 'tavern_thug'],
      next: 'garden_party',
    },
    {
      id: 'garden_party',
      text: '🥂 کیک سه‌طبقه زیر فانوس‌ها برق می‌زند، عموی مست داماد با مجسمه می‌رقصد و مادرزن آینده مثل عقاب نگاه می‌کند. خواستگارهای قدیمی عروس هنوز امیدوارند و مسابقه‌ی رقص و شراب‌خوری شروع شده؛ هر که بدرخشد به دسته‌گل نزدیک‌تر است.',
      loot: true,
      choices: [
        { id: 'dance_off', fa: 'در مسابقه‌ی رقص اشراف شرکت کنید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'toast_time', fail: 'drunk_uncle_fight' },
        { id: 'flirt_bridesmaids', fa: 'با ساقدوش‌های عروس دلربایی کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'toast_time', fail: 'jealous_suitors' },
        { id: 'steal_wine', fa: 'بهترین شراب زیرزمین را کش بروید (تردستی)', skill: 'sleight', dc: 13, success: 'toast_time', fail: 'drunk_uncle_fight' },
      ],
    },
    {
      id: 'drunk_uncle_fight',
      text: '🍾 عموی مست بطری را مثل شمشیر بالا می‌گیرد: «کی شراب منو خورد؟!» دورف‌های فامیل عروس از زیر میز بیرون می‌آیند.',
      combat: ['drunk_uncle', 'drunken_dwarf'],
      next: 'toast_time',
    },
    {
      id: 'jealous_suitors',
      text: '😤 خواستگارهای قدیمی عروس حلقه می‌زنند و دسته‌گل‌هایشان را تکان می‌دهند: «ما سه ساله منتظریم؛ شما از کجا پیداتون شد؟!»',
      combat: ['jealous_noble', 'rival_suitor'],
      next: 'toast_time',
    },
    {
      id: 'toast_time',
      text: '🎤 *فصل دوم: نطق و کیک*\n\nساقدوش داماد آن‌قدر خسته‌کننده حرف می‌زند که دو مهمان خوابشان می‌برد. عروس از روی سن لبخند می‌زند و دسته‌گل هنوز دستش است.\nمادرزن آینده میکروفون را می‌گیرد: «حالا نوبت مهمون‌های… خاص ماست.»',
      rest: 'short',
      choices: [
        { id: 'funny_speech', fa: 'یک نطق خنده‌دار و دلربا بگویید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'cake_chaos', fail: 'bard_duel' },
        { id: 'toast_bride', fa: 'برای عروس و داماد جام بلند کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'cake_chaos', fail: 'bard_duel' },
        { id: 'fake_cousin', fa: 'خودتان را پسرعموی گمشده‌ی داماد جا بزنید (فریب‌کاری)', skill: 'deception', dc: 14, success: 'cake_chaos', fail: 'bard_duel' },
      ],
    },
    {
      id: 'bard_duel',
      text: '🎶 بارد رسمی عروسی از حسادت سرخ می‌شود: «این صحنه مال منه!» با لوتش حمله می‌کند و آشپز هم برای دفاع از کیکش می‌آید.',
      combat: ['jealous_bard', 'angry_cook'],
      next: 'cake_chaos',
    },
    {
      id: 'cake_chaos',
      text: '🎂 کیک سه‌طبقه وارد می‌شود و ناگهان سگ اشراف‌زاده از زیر میز بیرون می‌پرد و سمت کیک می‌دود! مهمان‌ها جیغ می‌زنند، عروس می‌خندد و مادرزن آینده داد می‌زند: «قهرمان‌ها، کیک رو نجات بدید!»',
      choices: [
        { id: 'catch_dog', fa: 'سگ را قبل از کیک بگیرید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'bouquet_moment', fail: 'cake_fight' },
        { id: 'calm_dog', fa: 'سگ را با آرامش رام کنید (رام‌کردن حیوان)', skill: 'animal_handling', dc: 12, success: 'bouquet_moment', fail: 'cake_fight' },
        { id: 'save_cake', fa: 'کیک را با تردستی از مسیر سگ کنار بکشید (تردستی)', skill: 'sleight', dc: 14, success: 'bouquet_moment', fail: 'cake_fight' },
      ],
    },
    {
      id: 'cake_fight',
      text: '🍰 کیک روی سر خواستگار حسود می‌افتد و جنگ کیک شروع می‌شود! مادرزن آینده با ملاقه‌ی نقره‌ای وارد میدان می‌شود: «عروسی دخترم رو خراب کردید!»',
      combat: ['mother_in_law_boss', 'jealous_noble'],
      next: 'bouquet_moment',
    },
    {
      id: 'bouquet_moment',
      text: '💐 *فصل سوم: دسته‌گل*\n\nنیمه‌شب است. عروس روی سن دسته‌گل را بالا می‌گیرد: «امشب دیدم کی رقصید، کی جنگید، کی رفیقش رو نجات داد. دسته‌گل مال کسیه که بیشتر تلاش کرد!» همه‌ی مجردها جلو می‌دوند…',
      choices: [
        { id: 'jump_for_bouquet', fa: 'برای دسته‌گل بپرید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'ending', fail: 'ending' },
        { id: 'wink_at_bride', fa: 'به عروس چشمک بزنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'ending', fail: 'ending' },
      ],
    },
    {
      id: 'ending',
      text: '🏆 **پایان: افسانه‌ی عروسی** 🔞\n\nدسته‌گل در هوا می‌چرخد و مهمان‌ها نفس‌شان را حبس می‌کنند. مادرزن آینده دفتر امتیازهایش را باز می‌کند؛ بله، از اول همه‌چیز را یادداشت کرده بود…',
      loot: true,
      end: true,
    },
  ],
};

// 🔞🏆 Competitive pub-crawl championship: bawdy innuendo, no explicit
// content, all adults. Effort scoring, exactly one winner.
export const PUB_CRAWL_CAMPAIGN = {
  title: 'مسابقه‌ی بزرگ میخانه‌ها',
  adult: true,
  competitive: true,
  winnerText: 'تاج طلایی «افسانه‌ی شب» روی سرش می‌نشیند، همه‌ی میخانه‌ها یک دور نوشیدنی مجانی می‌دهند و اسمش روی دیوار «خوک مست» حک می‌شود. 🍺🔞',
  scenes: [
    {
      id: 'crawl_start',
      text: '🍺 **مسابقه‌ی بزرگ میخانه‌ها** 🔞🏆\n📖 *فصل اول: شب افسانه‌ها*\n\nپنج میخانه، پنج چالش، یک تاج: «افسانه‌ی شب» فقط مال **یک نفر** است. ⚠️ **رقابتی:** نوشیدن، رقصیدن، جنگیدن، درمان و دلربایی امتیاز دارد؛ جدول: /party.\nمیخانه‌ی اول «خوک مست» است و طوطی بی‌ادبش از حالا فحش می‌دهد.',
      choices: [
        { id: 'drink_contest', fa: 'در مسابقه‌ی نوشیدن شرکت کنید (طاقت)', skill: 'athletics', dc: 12, success: 'second_tavern', fail: 'parrot_brawl' },
        { id: 'sing_tavern', fa: 'میخانه را با آواز به وجد بیاورید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'second_tavern', fail: 'parrot_brawl' },
        { id: 'flirt_keeper', fa: 'با صاحب میخانه دلربایی کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'second_tavern', fail: 'parrot_brawl' },
      ],
    },
    {
      id: 'parrot_brawl',
      text: '🦜 طوطی از لوستر شیرجه می‌زند و قلدرهای میخانه برای آبرویشان بلند می‌شوند. اولین دعوای شب، با لیوان‌های پرنده شروع می‌شود!',
      combat: ['rude_parrot', 'tavern_thug'],
      next: 'second_tavern',
    },
    {
      id: 'second_tavern',
      text: '🎯 میخانه‌ی دوم: «تیر و تخته». تبرها در هوا می‌چرخد، تماشاچی‌های مست روی هر پرتاب شرط می‌بندند و قهرمان پارسال، دورفی با ریش بافته، از بالا نگاهتان می‌کند.',
      loot: true,
      choices: [
        { id: 'axe_throw', fa: 'تبر را به وسط تخته بزنید (تردستی)', skill: 'sleight', dc: 13, success: 'third_tavern', fail: 'dwarf_challenge' },
        { id: 'bluff_bets', fa: 'در شرط‌بندی بلوف بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'third_tavern', fail: 'dwarf_challenge' },
        { id: 'arm_wrestle', fa: 'با قهرمان پارسال مچ بیندازید (ورزشکاری)', skill: 'athletics', dc: 14, success: 'third_tavern', fail: 'dwarf_challenge' },
      ],
    },
    {
      id: 'dwarf_challenge',
      text: '🍻 دورف قهرمان می‌خندد: «تازه‌کارها!» رفیق‌هایش میزها را کنار می‌زنند؛ اینجا دعوا هم جزو مسابقه است.',
      combat: ['drunken_dwarf', 'drunken_dwarf'],
      next: 'third_tavern',
    },
    {
      id: 'third_tavern',
      text: '💃 *فصل دوم: میخانه‌ی رقص*\n\n«ماه نقره‌ای» می‌درخشد؛ چالش امشب رقص روی میز و دلربایی از داورهاست. بارد حسود شهر از حالا برای باخت‌تان آهنگ می‌سازد.',
      rest: 'short',
      choices: [
        { id: 'table_dance', fa: 'روی میز برقصید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'fourth_tavern', fail: 'bard_brawl' },
        { id: 'charm_judges', fa: 'داورها را با چرب‌زبانی مجذوب کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'fourth_tavern', fail: 'bard_brawl' },
        { id: 'scare_bard', fa: 'بارد حسود را با یک نگاه ساکت کنید (ترساندن)', skill: 'intimidation', dc: 12, success: 'fourth_tavern', fail: 'bard_brawl' },
      ],
    },
    {
      id: 'bard_brawl',
      text: '🎶 بارد حسود «پارتی بازنده» را شروع می‌کند و طرفدارهایش لیوان پرت می‌کنند. دعوای میخانه‌ی سوم، با موسیقی زنده!',
      combat: ['jealous_bard', 'tavern_thug'],
      next: 'fourth_tavern',
    },
    {
      id: 'fourth_tavern',
      text: '🍳 میخانه‌ی چهارم: «آشپزخانه‌ی جهنم». بخار تندترین خوراک شهر چشم‌ها را می‌سوزاند و مشتری‌های عصبانی برای غذای دیرشده مشت روی میز می‌کوبند.',
      choices: [
        { id: 'eat_spicy', fa: 'خوراک آتشین را تا آخر بخورید (طاقت)', skill: 'athletics', dc: 13, success: 'final_tavern', fail: 'kitchen_brawl' },
        { id: 'calm_customers', fa: 'مشتری‌های عصبانی را آرام کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'final_tavern', fail: 'kitchen_brawl' },
        { id: 'cook_help', fa: 'به آشپز در آشپزخانه کمک کنید (تردستی)', skill: 'sleight', dc: 12, success: 'final_tavern', fail: 'kitchen_brawl' },
      ],
    },
    {
      id: 'kitchen_brawl',
      text: '🍳 آشپز با ماهیتابه بیرون می‌پرد: «کی گفت غذای من تنده؟!» مشتری‌ها صندلی برمی‌دارند و آشپزخانه میدان جنگ می‌شود.',
      combat: ['angry_cook', 'tavern_thug'],
      next: 'final_tavern',
    },
    {
      id: 'final_tavern',
      text: '👑 *فصل سوم: میخانه‌ی آخر*\n\nدر «تاج طلایی»، **گروک تبرزن** روی تخت بشکه‌ای‌اش نشسته و تاج «افسانه‌ی شب» کنار دستش برق می‌زند. «پنج میخانه رو رد کردید. حالا با من بنوشید، بجنگید یا آواز بخونید؛ ولی تاج فقط مال یک نفره.»',
      choices: [
        { id: 'outdrink_grok', fa: 'با گروک مسابقه‌ی نوشیدن بدهید (طاقت)', skill: 'athletics', dc: 14, success: 'ending', fail: 'champion_fight' },
        { id: 'sing_grok', fa: 'برای گروک آهنگ افسانه‌اش را بخوانید (اجرا و نمایش)', skill: 'performance', dc: 14, success: 'ending', fail: 'champion_fight' },
        { id: 'challenge_grok', fa: 'گروک را به نبرد دعوت کنید!', next: 'champion_fight' },
      ],
    },
    {
      id: 'champion_fight',
      text: '🪓 گروک می‌خندد و تبرش را برمی‌دارد: «همینه! افسانه با دعوا ساخته می‌شه!» کل میخانه میزها را کنار می‌زند.',
      combat: ['pub_champion_boss', 'drunken_dwarf'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: افسانه‌ی شب** 🔞\n\nسپیده می‌دمد و پنج میخانه در سکوت خماری فرو می‌روند. داورها دفتر امتیازها را باز می‌کنند: کی بیشتر نوشید، کی بیشتر جنگید، کی رفیقش را از زیر میز جمع کرد…',
      loot: true,
      end: true,
    },
  ],
};

// 🏆 Competitive but NOT rude: guild tournament / treasure-hunt race.
// Effort scoring, exactly one champion. No adult marking.
export const GUILD_CAMPAIGN = {
  title: 'مسابقه‌ی بزرگ ماجراجویان',
  competitive: true,
  winnerText: 'جام طلایی صنف را بالای سر می‌برد و جمعیت فریاد می‌زند؛ اسمش به‌عنوان قهرمان امسال روی تابلوی صنف حک می‌شود. 🏆',
  scenes: [
    {
      id: 'guild_hall',
      text: '🏆 **مسابقه‌ی بزرگ ماجراجویان**\n📖 *فصل اول: آغاز مسابقه*\n\nپرچم‌های صنف در باد می‌رقصد و جمعیت فریاد می‌زند: شکار گنج، معما، سرعت و نبرد؛ در پایان فقط **یک نفر** جام طلایی و عنوان «قهرمان صنف» را می‌گیرد.\n⚠️ **رقابتی:** دمیج، کشتن، چک موفق، درمان و شجاعت امتیاز دارد؛ جدول: /party. استاد صنف نقشه‌ی سرنخ اول را بالا می‌گیرد: «گنج در شهر پنهان است. شروع!»',
      choices: [
        { id: 'read_map', fa: 'نقشه و سرنخ اول را بررسی کنید (تحقیق)', skill: 'investigation', dc: 11, success: 'market_race', fail: 'rival_ambush' },
        { id: 'ask_guild', fa: 'از ماجراجویان قدیمی راهنمایی بگیرید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'market_race', fail: 'rival_ambush' },
        { id: 'sprint_start', fa: 'بدون معطلی به سمت بازار بدوید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'market_race', fail: 'rival_ambush' },
      ],
    },
    {
      id: 'rival_ambush',
      text: '⚔️ در کوچه‌ی پشت صنف، سایه‌ها تکان می‌خورد. تیم رقیب بیرون می‌پرد: «جام امسال مال ماست!» اولین نبرد مسابقه شروع می‌شود.',
      combat: ['rival_adventurer', 'rival_adventurer'],
      next: 'market_race',
    },
    {
      id: 'market_race',
      text: '🏃 بازار می‌غرد؛ سرنخ دوم زیر مجسمه‌ی وسط بازار پنهان است و تیم‌های رقیب از همه طرف می‌دوند. غرفه‌دارها فریاد می‌زنند و گاری‌ها راه را بسته‌اند.',
      loot: true,
      choices: [
        { id: 'roof_run', fa: 'از روی بام‌های بازار بدوید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'old_tower', fail: 'goblin_trouble' },
        { id: 'blend_crowd', fa: 'در شلوغی بازار گم شوید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'old_tower', fail: 'goblin_trouble' },
        { id: 'spot_clue', fa: 'سرنخ را از دور پیدا کنید (ادراک)', skill: 'perception', dc: 12, success: 'old_tower', fail: 'goblin_trouble' },
      ],
    },
    {
      id: 'goblin_trouble',
      text: '👺 گابلین‌ها از شلوغی سوءاستفاده می‌کنند، کیسه‌ی سرنخ‌ها را می‌قاپند و خنده‌کنان به کوچه فرار می‌کنند!',
      combat: ['goblin', 'goblin', 'goblin'],
      next: 'old_tower',
    },
    {
      id: 'old_tower',
      text: '🗼 *فصل دوم: برج قدیمی*\n\nزنگ برج ساعت بالای سرتان می‌لرزد و درِ سنگی با معما قفل است: «فقط تیمی که هم باهوش است هم شجاع، بالا می‌رود.» از داخل، صدای بال‌بال زدن می‌آید.',
      rest: 'short',
      choices: [
        { id: 'solve_riddle', fa: 'معمای درِ برج را حل کنید (تحقیق)', skill: 'investigation', dc: 13, success: 'tower_top', fail: 'skeleton_guards' },
        { id: 'climb_tower', fa: 'از دیوار برج بالا بروید (ورزشکاری)', skill: 'athletics', dc: 14, success: 'tower_top', fail: 'skeleton_guards' },
        { id: 'pick_lock', fa: 'قفل باستانی را باز کنید (تردستی)', skill: 'sleight', dc: 13, success: 'tower_top', fail: 'skeleton_guards' },
      ],
    },
    {
      id: 'skeleton_guards',
      text: '💀 تق! معما اشتباه می‌شود و نگهبان‌های اسکلتی برج با زره قدیمی صنف بیدار می‌شوند؛ استخوان‌هایشان در راه‌پله صدا می‌دهد!',
      combat: ['skeleton', 'skeleton'],
      next: 'tower_top',
    },
    {
      id: 'tower_top',
      text: '🔔 باد بالای برج می‌وزد؛ صندوقچه‌ی سرنخ سوم کنار زنگ بزرگ است، ولی دندان دارد! میمیک خودش را جای صندوقچه جا زده و تیم رقیب از پله‌ها بالا می‌آید.',
      choices: [
        { id: 'feed_mimic', fa: 'میمیک را با غذا رام کنید (رام‌کردن حیوان)', skill: 'animal_handling', dc: 13, success: 'arena', fail: 'mimic_fight' },
        { id: 'grab_clue', fa: 'سرنخ را از دهان میمیک بقاپید (تردستی)', skill: 'sleight', dc: 14, success: 'arena', fail: 'mimic_fight' },
        { id: 'fight_mimic', fa: 'با میمیک بجنگید!', next: 'mimic_fight' },
      ],
    },
    {
      id: 'mimic_fight',
      text: '📦 میمیک دهان باز می‌کند و زبان چسبناکش بیرون می‌پرد؛ نبرد بالای برج، با منظره‌ی کل شهر زیر پایتان!',
      combat: ['mimic'],
      next: 'arena',
    },
    {
      id: 'arena',
      text: '🏟 *فصل سوم: میدان نهایی*\n\nسکوها از فریاد می‌لرزد. قهرمان پارسال، **سارا کماندار**، وسط میدان منتظر است: «تا اینجا خوب اومدید. حالا در مهارت منو ببرید یا در نبرد؛ جام فقط مال یک نفره.»',
      choices: [
        { id: 'archery_contest', fa: 'در مسابقه‌ی تیراندازی شرکت کنید (تردستی)', skill: 'sleight', dc: 14, success: 'ending', fail: 'champion_duel' },
        { id: 'speech_arena', fa: 'با نطقی تماشاچی‌ها را به وجد بیاورید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'ending', fail: 'champion_duel' },
        { id: 'duel_champion', fa: 'قهرمان پارسال را به دوئل دعوت کنید!', next: 'champion_duel' },
      ],
    },
    {
      id: 'champion_duel',
      text: '🏹 سارا کماندار لبخند می‌زند و شمشیر تمرینی‌اش را برمی‌دارد: «قهرمان با تلاش ساخته می‌شه، نه با شانس!» میدان در سکوت فرو می‌رود.',
      combat: ['guild_champion_boss'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: قهرمان صنف**\n\nزنگ پایان نواخته می‌شود و استاد صنف دفتر امتیازها را باز می‌کند: کی بیشتر جنگید، کی معماها را حل کرد، کی رفیقش را درمان کرد و کی شجاعانه‌ترین انتخاب‌ها را کرد…',
      loot: true,
      end: true,
    },
  ],
};


// Souls-like campaign: «سرزمین خاکستر» — ruined kingdom, bonfires, fog
// gates, bloodstains. Short atmospheric scenes; mechanics in src/souls.js.
export const ASH_CAMPAIGN = {
  title: 'سرزمین خاکستر',
  scenes: [
    {
      id: 'ash_wake',
      text: '🔥 **سرزمین خاکستر**\n\nدر خاکستر چشم باز می‌کنید؛ خاک سرد روی صورتتان نشسته و آسمان خاکستری است. برج‌های سوخته تا افق ادامه دارند.\nجلوتان شمشیری در خاکستر فرو رفته و شعله‌ای کوچک دورش می‌رقصد.',
      bonfire: true,
      choices: [
        { id: 'road', fa: 'جاده‌ی خاکستری را دنبال کنید', next: 'hollow_road' },
        { id: 'ruins', fa: 'خرابه‌های کنار جاده را بگردید (تحقیق)', skill: 'investigation', dc: 11, success: 'ruin_loot', fail: 'hollow_road' },
      ],
    },
    {
      id: 'ruin_loot',
      text: '🏚 زیر آوار نیمه‌سوخته، صندوقی پیدا می‌کنید. خاکستر را کنار می‌زنید؛ داخلش هنوز چیزی می‌درخشد.',
      loot: true,
      choices: [{ id: 'onward', fa: 'به جاده برگردید', next: 'hollow_road' }],
    },
    {
      id: 'hollow_road',
      text: '🛡 شوالیه‌ای با زره زنگ‌زده وسط جاده ایستاده؛ شمشیرش روی سنگ کشیده می‌شود و جرقه می‌زند.\nناگهان سر بلند می‌کند. چشم ندارد.',
      combat: ['hollow_knight'],
      next: 'ash_gate',
    },
    {
      id: 'ash_gate',
      text: '🏰 دروازه‌ی شهر سوخته جلویتان قد می‌کشد. سگ‌های خاکستر روی دیوار زوزه می‌کشند و بوی گوشت سوخته گلویتان را می‌سوزاند.',
      choices: [
        { id: 'sneak', fa: 'از شکاف دیوار رد شوید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'swamp_edge', fail: 'hound_pack' },
        { id: 'charge', fa: 'مستقیم از دروازه وارد شوید', next: 'hound_pack' },
      ],
    },
    {
      id: 'hound_pack',
      text: '🐺 از میان دود، سگ‌های خاکستر بیرون می‌پرند؛ پوستشان هنوز دود می‌کند و دندان‌هایشان برق می‌زند!',
      combat: ['ash_hound', 'ash_hound'],
      next: 'swamp_edge',
    },
    {
      id: 'swamp_edge',
      text: '🌫 **مرداب سم**\nآب سبز و غلیظ تا زانو می‌رسد، حباب‌ها می‌ترکد و بوی تخم‌مرغ گندیده همه‌جا هست. البته که مرداب سم هم هست.',
      choices: [
        { id: 'wade', fa: 'از مرداب رد شوید (بقا)', skill: 'survival', dc: 13, success: 'cathedral_bonfire', fail: 'swamp_fight' },
        { id: 'bridge', fa: 'پل پوسیده را امتحان کنید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'cathedral_bonfire', fail: 'swamp_fight' },
      ],
    },
    {
      id: 'swamp_fight',
      text: '🧟 آب تکان می‌خورد… دست‌های پوسیده بیرون می‌آیند و مچ پایتان را می‌گیرند!',
      combat: ['swamp_wretch', 'swamp_wretch'],
      next: 'cathedral_bonfire',
    },
    {
      id: 'cathedral_bonfire',
      text: '⛪ کلیسای بی‌سقف پر از خاکستر است؛ وسطش آتش مقدس هنوز می‌سوزد و گرمایش صورتتان را نوازش می‌کند.\nاینجا امن است… فعلاً.',
      bonfire: true,
      choices: [
        { id: 'nave', fa: 'وارد شبستان کلیسا شوید', next: 'guardian' },
        { id: 'search', fa: 'محراب را بگردید (ادراک)', skill: 'perception', dc: 12, success: 'altar_loot', fail: 'guardian' },
      ],
    },
    {
      id: 'altar_loot',
      text: '✨ زیر محراب ترک‌خورده، گنجینه‌ی کشیشان قدیمی در تاریکی می‌درخشد.',
      loot: true,
      choices: [{ id: 'nave2', fa: 'به شبستان بروید', next: 'guardian' }],
    },
    {
      id: 'guardian',
      text: '🗿 مجسمه‌ی عظیم نگهبان تکان می‌خورد. سنگ ترک می‌خورد، گردوخاک می‌ریزد و چشم‌هایش روشن می‌شود!',
      combat: ['cathedral_guardian'],
      next: 'dragon_perch',
    },
    {
      id: 'dragon_perch',
      text: '🐉 روی برج ناقوس، اژدهایی از خاکستر خوابیده؛ هر نفسش جرقه بیرون می‌دهد و سنگ زیرش داغ است.\nپشت سرش پله‌های تخت پادشاه بالا می‌رود.',
      choices: [
        { id: 'sneak_dragon', fa: 'بی‌صدا از کنارش رد شوید (مخفی‌کاری)', skill: 'stealth', dc: 15, success: 'fog_gate', fail: 'dragon_fight' },
        { id: 'fight_dragon', fa: 'بیدارش کنید و بجنگید', next: 'dragon_fight' },
      ],
    },
    {
      id: 'dragon_fight',
      text: '🔥 اژدهای خاکستر بال باز می‌کند، خاکستر به هوا می‌پاشد و آسمان سیاه می‌شود!',
      combat: ['ash_dragon'],
      next: 'fog_gate',
    },
    {
      id: 'fog_gate',
      text: '🌫 پله‌ها به دری از مه می‌رسد؛ مه سرد پوستتان را می‌لرزاند و از پشتش صدای شمشیر کشیدن می‌آید.\nآتش مقدس کوچکی کنار در می‌سوزد؛ آخرین فرصت استراحت.',
      bonfire: true,
      fogGate: true,
      choices: [{ id: 'enter_fog', fa: 'از دروازه‌ی مه رد شوید', next: 'ash_lord_fight' }],
    },
    {
      id: 'ash_lord_fight',
      text: '👑 تخت سوخته جلویتان است. پادشاهی با تاج ذوب‌شده رویش نشسته و شمشیرش هنوز شعله دارد.\nسر بلند می‌کند: «پس خاکستر، قهرمان فرستاده…»',
      combat: ['ash_lord'],
      next: 'ash_ending',
    },
    {
      id: 'ash_ending',
      text: '🏆 **آتش دوباره روشن شد**\n\nارباب خاکستر فرو می‌ریزد و شعله‌ی تخت آرام می‌شود. برای اولین بار نور از میان ابرها رد می‌شود و روی خاکستر می‌نشیند.\nسرزمین خاکستر هنوز سوخته است؛ ولی دیگر مرده نیست. 🔥',
      loot: true,
      end: true,
    },
  ],
};

export const CAMPAIGNS = {
  moon_temple: {
    id: 'moon_temple', title: CAMPAIGN.title, emoji: '🌙',
    desc: 'معبد گمشده، کاهن تاریکی و کریستال ماه؛ ماجرای کلاسیک نجات جهان.',
    length: `${CAMPAIGN.scenes.length} صحنه`, adult: false, scenes: CAMPAIGN.scenes,
  },
  dragon_hoard: {
    id: 'dragon_hoard', title: DRAGON_CAMPAIGN.title, emoji: '🐉',
    desc: 'اژدهای سرخ، دختر کدخدا و کوهی از طلا؛ معما یا نبرد، انتخاب با پارتی است.',
    length: `${DRAGON_CAMPAIGN.scenes.length} صحنه`, adult: false, scenes: DRAGON_CAMPAIGN.scenes,
  },
  cheeky_tavern: {
    id: 'cheeky_tavern', title: CHEEKY_CAMPAIGN.title, emoji: '🍺',
    desc: '🔞 کمدی بزرگسال میخانه‌ای: شلوار تسخیرشده، طوطی بی‌ادب و صورتحساب دیشب.',
    length: `${CHEEKY_CAMPAIGN.scenes.length} صحنه`, adult: true, scenes: CHEEKY_CAMPAIGN.scenes,
  },
  brothel_quarter: {
    id: 'brothel_quarter', title: BROTHEL_CAMPAIGN.title, emoji: '🌹',
    desc: '🔞🏆 کمدی بزرگسال رقابتی محله‌ی گل سرخ: قلدرها، خواستگارهای حسود و مهتابی که خودش انتخاب می‌کند؛ هر که بیشتر تلاش کند می‌برد، فقط یک برنده!',
    length: `${BROTHEL_CAMPAIGN.scenes.length} صحنه`, adult: true, competitive: true, winnerText: BROTHEL_CAMPAIGN.winnerText, scenes: BROTHEL_CAMPAIGN.scenes,
  },
  wedding_crash: {
    id: 'wedding_crash', title: WEDDING_CAMPAIGN.title, emoji: '💐',
    desc: '🔞🏆 کمدی بزرگسال رقابتی: عروسی اشراف را به‌هم بزنید و برای دسته‌گل عروس بجنگید؛ فقط یک برنده!',
    length: `${WEDDING_CAMPAIGN.scenes.length} صحنه`, adult: true, competitive: true, winnerText: WEDDING_CAMPAIGN.winnerText, scenes: WEDDING_CAMPAIGN.scenes,
  },
  pub_crawl: {
    id: 'pub_crawl', title: PUB_CRAWL_CAMPAIGN.title, emoji: '🍺',
    desc: '🔞🏆 کمدی بزرگسال رقابتی: پنج میخانه، پنج چالش و تاج افسانه‌ی شب؛ فقط یک برنده!',
    length: `${PUB_CRAWL_CAMPAIGN.scenes.length} صحنه`, adult: true, competitive: true, winnerText: PUB_CRAWL_CAMPAIGN.winnerText, scenes: PUB_CRAWL_CAMPAIGN.scenes,
  },
  land_of_ashes: {
    id: 'land_of_ashes', title: ASH_CAMPAIGN.title, emoji: '🔥',
    desc: '⚔️ سولزلایک: آتش مقدس، لکه‌ی خون، دروازه‌ی مه و ارباب خاکستر. بمیری روح‌هات می‌افتن؛ برگرد برشون دار!',
    length: `${ASH_CAMPAIGN.scenes.length} صحنه`, adult: false, souls: true, scenes: ASH_CAMPAIGN.scenes,
  },
  guild_tournament: {
    id: 'guild_tournament', title: GUILD_CAMPAIGN.title, emoji: '🏆',
    desc: '🏆 مسابقه‌ی رقابتی صنف ماجراجویان: شکار گنج در شهر، معما و نبرد؛ هر که بیشتر تلاش کند قهرمان می‌شود، فقط یک برنده!',
    length: `${GUILD_CAMPAIGN.scenes.length} صحنه`, adult: false, competitive: true, winnerText: GUILD_CAMPAIGN.winnerText, scenes: GUILD_CAMPAIGN.scenes,
  },
};

export const DEFAULT_CAMPAIGN_ID = 'moon_temple';
export const getCampaign = (id) => CAMPAIGNS[id] || CAMPAIGNS[DEFAULT_CAMPAIGN_ID];
export const campaignScene = (campaignId, sceneId) =>
  getCampaign(campaignId).scenes.find((s) => s.id === sceneId) || null;
export const campaignList = () => Object.values(CAMPAIGNS);
