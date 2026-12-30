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
      text: '🐉 **گنج اژدهای سرخ**\n📖 *فصل اول: روستای سوخته*\n\nروستای «چشمه‌سار» دیشب زیر سایه‌ی بال‌های اژدهای سرخ جوان، **آذراکس**، لرزید. اژدها خزانه‌ی روستا و دختر کدخدا را با خود به غار کوهستان برد و گفت: «تا طلوع ماه بعد، دو برابر طلا بیارید، وگرنه…» کدخدا با دست‌های لرزان کیسه‌ای سکه جلویتان گذاشت: «قهرمان‌ها، فقط دخترم و خزانه رو برگردونید. بقیه‌ی گنج اژدها مال خودتون!» ردّ سوخته‌ی اژدها از میان جنگل به سمت کوه می‌رود.',
      choices: [
        { id: 'track', fa: 'ردّ اژدها را در جنگل دنبال کنید (بقا)', skill: 'survival', dc: 12, success: 'forest_shrine', fail: 'wolf_pack' },
        { id: 'ask', fa: 'از روستایی‌ها درباره‌ی غار و اژدها بپرسید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'forest_shrine', fail: 'wolf_pack' },
        { id: 'shortcut', fa: 'از صخره‌های میان‌بُر بالا بروید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'cave_mouth', fail: 'wolf_pack' },
      ],
    },
    {
      id: 'wolf_pack',
      text: '🐺 زوزه از میان درخت‌ها! گله‌ای گرگ گرسنه که بوی دود و خون دیوانه‌شان کرده، دور پارتی حلقه زدند.',
      combat: ['wolf', 'wolf', 'wolf'],
      next: 'forest_shrine',
    },
    {
      id: 'forest_shrine',
      text: '🌲 وسط جنگل، زیارتگاه کوچکی از سنگ‌های خزه‌پوش هست. پیرمردی یک‌چشم کنار آتش نشسته و بدون اینکه سر بلند کند می‌گوید: «آذراکس جوان است و مغرور. عاشق معماست، از آب متنفر است و شکمش… خب، شکمش نقطه‌ضعف همه‌ی اژدهاهاست.» او نقشه‌ی دست‌کشیده‌ای از غار نشان‌تان می‌دهد: تونل اصلی، تالار تله‌ها و خزانه‌ی زیرین.',
      loot: true,
      choices: [
        { id: 'main_tunnel', fa: 'از تونل اصلی غار وارد شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'trap_hall', fail: 'bandit_camp' },
        { id: 'river', fa: 'از رود زیرزمینی شنا کنید تا خزانه (ورزشکاری)', skill: 'athletics', dc: 12, success: 'hoard_edge', fail: 'trap_hall' },
        { id: 'riddle_prep', fa: 'از پیرمرد معماهای اژدها را یاد بگیرید (تحقیق)', skill: 'investigation', dc: 12, success: 'trap_hall', fail: 'bandit_camp' },
      ],
    },
    {
      id: 'bandit_camp',
      text: '🏕 کنار دهانه‌ی غار، اردوگاه راهزنانی است که منتظرند اژدها بخوابد و گنجش را بدزدند. با دیدن شما شمشیر کشیدند: «این گنج مال ماست، قهرمان‌های قلابی!»',
      combat: ['bandit', 'bandit', 'hobgoblin'],
      next: 'cave_mouth',
    },
    {
      id: 'cave_mouth',
      text: '🕳 دهانه‌ی غار مثل دهان باز هیولاست؛ هوای گرم و بوی گوگرد بیرون می‌زند. روی سنگ‌ها جای پنجه‌های عظیم و سکه‌های ذوب‌شده چسبیده. از عمق غار، صدای نفس‌های سنگین و گهگاه خروپف اژدها می‌آید.',
      choices: [
        { id: 'sneak_in', fa: 'پاورچین وارد شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'trap_hall', fail: 'rat_swarm' },
        { id: 'look', fa: 'دهانه و ردپاها را بررسی کنید (ادراک)', skill: 'perception', dc: 11, success: 'trap_hall', fail: 'rat_swarm' },
        { id: 'call_out', fa: 'با صدای بلند اژدها را به معما دعوت کنید (متقاعدسازی)', skill: 'persuasion', dc: 14, success: 'riddle', fail: 'rat_swarm' },
      ],
    },
    {
      id: 'rat_swarm',
      text: '🐀 از شکاف‌های دیوار، موش‌های غول‌پیکر با چشم‌های قرمز بیرون ریختند؛ نگهبان‌های ناخواسته‌ی خزانه!',
      combat: ['giant_rat', 'giant_rat', 'giant_rat'],
      next: 'trap_hall',
    },
    {
      id: 'trap_hall',
      text: '⚙️ *فصل دوم: تالار تله‌ها*\n\nراهرویی طولانی با کف‌پوش‌های شطرنجی و سوراخ‌های ریز در دیوارها. روی دیوار نوشته شده: «فقط کسی که سبک قدم بردارد، به طلا می‌رسد.» اسکلت ماجراجویی با کیسه‌ی خالی کنار دیوار افتاده و هنوز لبخند می‌زند.',
      choices: [
        { id: 'careful', fa: 'کاشی‌های امن را پیدا کنید (تحقیق)', skill: 'investigation', dc: 13, success: 'hoard_edge', fail: 'skeleton_guard' },
        { id: 'jump', fa: 'از روی کاشی‌ها بپرید و بدوید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'hoard_edge', fail: 'skeleton_guard' },
        { id: 'disarm', fa: 'مکانیزم تله را با تردستی از کار بیندازید (تردستی)', skill: 'sleight', dc: 13, success: 'hoard_edge', fail: 'skeleton_guard' },
      ],
    },
    {
      id: 'skeleton_guard',
      text: '💀 تله فعال شد، ولی به‌جای تیر، درِ مخفی باز شد و اسکلت‌های نگهبان خزانه با زره‌های زنگ‌زده بیرون آمدند!',
      combat: ['skeleton', 'skeleton', 'ghoul'],
      next: 'hoard_edge',
    },
    {
      id: 'hoard_edge',
      text: '✨ پیچ راهرو که تمام شد، نفس‌تان بند آمد: کوهی از طلا، جواهر و جام‌های باستانی زیر نور مشعل برق می‌زند. دختر کدخدا، سالم ولی عصبانی، روی تخت طلایی نشسته و با اژدها شطرنج بازی می‌کند! آذراکس سر عظیمش را بلند کرد: «اوه، مهمان. معما می‌خواهید یا کباب شدن؟»',
      choices: [
        { id: 'riddle_choice', fa: 'معمای اژدها را بپذیرید (تحقیق)', skill: 'investigation', dc: 14, success: 'riddle_win', fail: 'dragon_fight' },
        { id: 'flatter', fa: 'از شکوه و زیبایی اژدها تعریف کنید (متقاعدسازی)', skill: 'persuasion', dc: 14, success: 'riddle_win', fail: 'dragon_fight' },
        { id: 'steal_girl', fa: 'در سایه‌ها دختر را نجات دهید و فرار کنید (مخفی‌کاری)', skill: 'stealth', dc: 15, success: 'escape', fail: 'dragon_fight' },
        { id: 'fight_now', fa: 'شمشیرها بیرون؛ نبرد با اژدها!', next: 'dragon_fight' },
      ],
    },
    {
      id: 'riddle',
      text: '🧩 صدای اژدها از عمق غار غرید: «معما! چه چیزی هرچه بیشتر از آن برداری، بزرگ‌تر می‌شود؟» پارتی به هم نگاه کرد… (جواب: چاله!) اژدها خندید و دود از بینی‌اش بیرون زد: «بد نیست. بیایید جلو، ولی دست از پا خطا نکنید.»',
      choices: [
        { id: 'enter', fa: 'وارد خزانه شوید', next: 'hoard_edge' },
      ],
    },
    {
      id: 'riddle_win',
      text: '🏅 آذراکس از خنده روی طلاها غلت زد: «صد سال بود کسی معماهایم را حل نکرده بود!» دختر کدخدا را آزاد کرد و حتی مشتی جواهر به‌عنوان جایزه روی سرتان ریخت. «دفعه‌ی بعد با معمای سخت‌تری بیایید… و کیک. کیک هم بیاورید.»',
      loot: true,
      choices: [
        { id: 'leave_rich', fa: 'با دختر کدخدا و جایزه به روستا برگردید', next: 'ending' },
        { id: 'greedy', fa: 'حالا که خوابش برد، بیشتر بدزدید (تردستی)', skill: 'sleight', dc: 15, success: 'escape', fail: 'dragon_fight' },
      ],
    },
    {
      id: 'escape',
      text: '🏃 پارتی با دختر کدخدا و کیسه‌های پر از طلا از تونل فرار کرد؛ پشت سرتان غرش اژدها و موج گرما آمد، ولی صخره‌ی دهانه راه آتش را بست. خنده‌ی دختر کدخدا در کوهستان پیچید: «شما دیوانه‌اید! دمتان گرم!»',
      loot: true,
      choices: [
        { id: 'home', fa: 'به روستا برگردید و جشن بگیرید', next: 'ending' },
      ],
    },
    {
      id: 'dragon_fight',
      text: '🔥 *فصل سوم: آتش و طلا*\n\nآذراکس بال‌هایش را باز کرد و خزانه در سایه فرو رفت. «پس کباب شدن را انتخاب کردید!» شعله‌ای از دهانش بیرون جهید و نبرد با اژدهای سرخ جوان شروع شد!',
      combat: ['young_red_dragon'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: قهرمان‌های چشمه‌سار**\n\nروستا سه شب جشن گرفت. خزانه برگشت، دختر کدخدا سالم است (و هنوز از باختن شطرنج به اژدها عصبانی است) و سهم شما از گنج، آن‌قدر هست که مدتی مثل شاه‌ها زندگی کنید. روی تابلوی میخانه‌ی روستا نوشتند: «اینجا قهرمان‌های اژدها غذا خوردند.» 🐉',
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
      text: '🍺 **شلوار گمشده‌ی میخانه‌ی خوک مست** 🔞\n📖 *فصل اول: صبحِ بعد از دیشب*\n\nپارتی با سردرد وحشتناک در میخانه‌ی «خوک مست» بیدار شد. دیشب جشن پیروزی بود؛ امروز صبح: میزها برگشته، یک دورف زیر پیانو خوابیده، طوطی صاحب میخانه فحش‌های جدید یاد گرفته و — مهم‌تر از همه — **شلوار جادویی شهردار گم شده**؛ همان شلواری که قرار بود امروز در مراسم رسمی بپوشد. مادام رُزی، صاحب میخانه، با ملاقه‌اش روی میز کوبید: «یا تا غروب شلوار رو پیدا می‌کنید، یا صورتحساب دیشب رو با بهره می‌دین!»',
      choices: [
        { id: 'ask_bard', fa: 'از زَک، بارد میخانه، بپرسید دیشب چه شد (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'bard_story', fail: 'parrot_trouble' },
        { id: 'search', fa: 'میخانه را برای ردّ شلوار بگردید (تحقیق)', skill: 'investigation', dc: 12, success: 'bard_story', fail: 'parrot_trouble' },
        { id: 'intimidate_dwarf', fa: 'دورف زیر پیانو را بیدار و بازجویی کنید (ترساندن)', skill: 'intimidation', dc: 12, success: 'bard_story', fail: 'dwarf_brawl' },
      ],
    },
    {
      id: 'parrot_trouble',
      text: '🦜 طوطی بی‌ادب میخانه، «کاپیتان فحش»، از روی لوستر شیرجه زد و شروع کرد به تکرار حرف‌های دیشب پارتی با صدای بلند — جلوی همه! باید قبل از اینکه آبرویتان برود ساکتش کنید.',
      combat: ['rude_parrot'],
      next: 'bard_story',
    },
    {
      id: 'dwarf_brawl',
      text: '🍻 دورف زیر پیانو با چشم‌های نیمه‌باز بلند شد: «کی منو بیدار کرد؟!» و صندلی را برداشت. رفیق‌هایش هم از زیر میزها بیرون آمدند. دعوای میخانه‌ای کلاسیک شروع شد!',
      combat: ['drunken_dwarf', 'drunken_dwarf'],
      next: 'bard_story',
    },
    {
      id: 'bard_story',
      text: '🎶 زَک بارد، با لیوانی روی سرش به‌عنوان کلاه، تعریف کرد: «دیشب شهردار شلوارش رو به‌عنوان جایزه‌ی مسابقه‌ی رقص روی میز گذاشت. بعدش… یه نفر با شلوار رقصید، یه نفر روش خوابید و آخر شب شلوار خودش راه افتاد رفت سمت آشپزخانه. قسم می‌خورم خودش راه می‌رفت!» همه به آشپزخانه نگاه کردند. از آنجا صدای قابلمه و فریاد آشپز می‌آمد.',
      choices: [
        { id: 'kitchen', fa: 'به آشپزخانه بروید و با آشپز صحبت کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'cook_clue', fail: 'cook_fight' },
        { id: 'cellar', fa: 'اول زیرزمین شراب را بگردید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'cellar', fail: 'cook_fight' },
        { id: 'perform', fa: 'برای آرام کردن میخانه یک آهنگ بزنید (اجرا و نمایش)', skill: 'performance', dc: 11, success: 'cook_clue', fail: 'cook_fight' },
      ],
    },
    {
      id: 'cook_fight',
      text: '🍳 آشپز عصبانی با ماهیتابه‌ی چدنی و ملاقه‌ی جنگی بیرون پرید: «شما دیشب سوپ منو با آب حموم اشتباه گرفتید!»',
      combat: ['angry_cook', 'tavern_thug'],
      next: 'cook_clue',
    },
    {
      id: 'cook_clue',
      text: '🥄 آشپز، بعد از آرام شدن (و گرفتن انعام)، گفت: «شلوار؟ آره، دیشب خودش اومد تو آشپزخونه، یه ملاقه سوپ خورد و رفت زیرزمین. من فکر کردم خواب می‌بینم. اون شلوار تسخیرشده‌ست، رفیق. روح خیاط پیر شهر توشه؛ هر سال یه شب بیدار می‌شه و دنبال صاحب قدیمیش می‌گرده… که اتفاقاً پدربزرگ مادام رُزی بوده!»',
      loot: true,
      choices: [
        { id: 'down_cellar', fa: 'به زیرزمین شراب بروید', next: 'cellar' },
        { id: 'ask_rozi', fa: 'اول از مادام رُزی درباره‌ی پدربزرگش بپرسید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'rozi_secret', fail: 'cellar' },
      ],
    },
    {
      id: 'rozi_secret',
      text: '💋 مادام رُزی آه کشید: «پدربزرگم خیاط بود و عاشق رقص. اون شلوار رو برای رقص با مادربزرگم دوخت. روحش فقط یه رقص آخر می‌خواد… ولی اگه کسی بخواد شلوار رو بدزده، وای به حالش.» او یک بطری شراب کهنه و یک جفت کفش رقص به شما داد: «باهاش برقصید، نه بجنگید. البته اگه جواب نداد، بزنیدش.»',
      loot: true,
      choices: [
        { id: 'to_cellar', fa: 'با کفش‌های رقص به زیرزمین بروید', next: 'cellar' },
      ],
    },
    {
      id: 'cellar',
      text: '🍷 *فصل دوم: زیرزمین شراب*\n\nزیرزمین بوی شراب و پنیر کهنه می‌دهد. بین بشکه‌ها، ردّ پاهای خیس روی خاک دیده می‌شود و از تاریکی صدای زمزمه‌ی یک آهنگ قدیمی و تق‌تق کفش رقص می‌آید. شلوار شهردار، بدون صاحب، وسط زیرزمین دارد با خودش می‌رقصد!',
      choices: [
        { id: 'dance', fa: 'با شلوار برقصید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'dance_win', fail: 'pants_fight' },
        { id: 'grab', fa: 'شلوار را با تردستی بگیرید (تردستی)', skill: 'sleight', dc: 14, success: 'dance_win', fail: 'pants_fight' },
        { id: 'talk_pants', fa: 'با روح خیاط صحبت کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'dance_win', fail: 'pants_fight' },
      ],
    },
    {
      id: 'pants_fight',
      text: '👖 شلوار تسخیرشده پاچه‌هایش را مثل مشت‌زن‌ها بالا آورد و با لگدهای چرخشی حمله کرد! بارد حسود میخانه‌ی رقیب هم از پشت بشکه‌ها بیرون پرید: «اون شلوار مال منه، می‌خوام تو نمایش‌م بپوشمش!»',
      combat: ['animated_pants', 'jealous_bard'],
      next: 'rozi_final',
    },
    {
      id: 'dance_win',
      text: '💃 رقص با شلوار عجیب‌ترین و قشنگ‌ترین رقص عمرتان بود. روح خیاط پیر خندید، تعظیم کرد و شلوار آرام روی دستتان افتاد؛ دیگر فقط یک شلوار معمولی (ولی بسیار خوش‌دوخت) بود. از بالای پله‌ها صدای مادام رُزی آمد: «خب… حالا صورتحساب دیشب!»',
      loot: true,
      choices: [
        { id: 'upstairs', fa: 'با شلوار پیش مادام رُزی برگردید', next: 'rozi_final' },
      ],
    },
    {
      id: 'rozi_final',
      text: '🔞 *فصل سوم: صورتحساب*\n\nمادام رُزی شلوار را گرفت، بررسی کرد و ابرو بالا انداخت: «شلوار سالمه. ولی شما دیشب سه بشکه شراب، یک پیانو و آبروی میخانه‌ی منو خراب کردید.» ملاقه‌ی بزرگش را برداشت و لبخند زد: «یا صورتحساب رو می‌دین، یا امشب تو میخانه اجرا می‌کنید و مشتری جذب می‌کنید. انتخاب با شماست، قهرمان‌ها.»',
      choices: [
        { id: 'perform_final', fa: 'امشب در میخانه اجرا کنید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'ending', fail: 'rozi_fight' },
        { id: 'pay_flirt', fa: 'با چرب‌زبانی تخفیف بگیرید (فریب‌کاری)', skill: 'deception', dc: 14, success: 'ending', fail: 'rozi_fight' },
        { id: 'run_away', fa: 'از پنجره فرار کنید (مخفی‌کاری)', skill: 'stealth', dc: 14, success: 'ending', fail: 'rozi_fight' },
      ],
    },
    {
      id: 'rozi_fight',
      text: '🥄 مادام رُزی ملاقه را چرخاند: «پس راه سخت رو انتخاب کردید!» قلدرهای میخانه درها را بستند و آخرین دعوای میخانه‌ای شروع شد — البته با قانون میخانه: هیچ‌کس نمی‌میرد، فقط آبرویش می‌رود.',
      combat: ['tavern_keeper_boss', 'tavern_thug'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: افسانه‌ی خوک مست**\n\nشهردار با شلوار جادویی‌اش در مراسم درخشید (و کمی رقصید، بی‌اختیار). مادام رُزی صورتحساب را بخشید و تابلویی بالای بار زد: «اینجا پارتیِ شلوار رقصید.» طوطی کاپیتان فحش هنوز فحش می‌دهد، دورف هنوز زیر پیانو می‌خوابد و شما… شما افسانه‌ی میخانه شدید. 🍺',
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
  winnerText: 'مهتاب دستش را گرفت، چشمک زد و درِ بالکن بسته شد؛ روایتگر با احترام پرده را کشید و بقیه‌اش به کسی مربوط نیست. 🌹🔞',
  scenes: [
    {
      id: 'quarter_gate',
      text: '🌹 **فاحشه‌خانه‌ی گل سرخ** 🔞\n📖 *فصل اول: محله‌ی گل سرخ*\n\nغروب که می‌شود، محله‌ی «گل سرخ» بیدار می‌شود: فانوس‌های قرمز، بوی عطر و شراب، خنده از پنجره‌های نیمه‌باز و موسیقی‌ای که از هر در بیرون می‌ریزد. افسانه می‌گوید در عمارت انتهای کوچه، **مهتاب** زندگی می‌کند؛ زیباترین زن محله، که اشراف‌زاده‌ها برای یک فنجان چای با او صف می‌کشند و شاعرها برایش غزل می‌گویند. اما مهتاب هر کسی را نمی‌پذیرد و مادام فیروزه، رئیس محله، دم در عمارت دو قلدر به پهنای در گذاشته. ⚠️ این کمپین **رقابتی** است: هر کس بیشتر تلاش کند (دمیج، کشتن، چک موفق، درمان، شجاعت و دلربایی) امتیاز می‌گیرد و در پایان فقط **یک برنده** به مهتاب می‌رسد! جدول رقابت با /party دیده می‌شود.\n\nپارتی جلوی در ایستاده و قلدرها از بالا نگاه‌تان می‌کنند: «دعوت‌نامه؟ اسم‌تون توی لیسته؟ نه؟ پس بفرمایید، راه خروجی اون‌طرفه.»',
      choices: [
        { id: 'ask_florist', fa: 'از گل‌فروش محله راه و رسم ورود را بپرسید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'perfume_alley', fail: 'street_brawl' },
        { id: 'fake_inspectors', fa: 'خودتان را بازرس بهداشت و امنیت جا بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'perfume_alley', fail: 'street_brawl' },
        { id: 'stare_down', fa: 'به قلدرها خیره شوید تا راه باز کنند (ترساندن)', skill: 'intimidation', dc: 13, success: 'perfume_alley', fail: 'street_brawl' },
      ],
    },
    {
      id: 'street_brawl',
      text: '👊 قلدر دم در آستین بالا زد: «آهان، از اون مشتری‌های پررو هستید!» دعوای خیابانی وسط کوچه‌ی گل سرخ شروع شد؛ پنجره‌ها باز شد و محله با تخمه و شراب به تماشا نشست. قانون محله: کسی نمی‌میرد، فقط آبرویش می‌رود.',
      combat: ['brothel_bouncer', 'brothel_bouncer'],
      next: 'perfume_alley',
    },
    {
      id: 'perfume_alley',
      text: '🌸 کوچه‌ی عطر فروش‌ها؛ دکان‌های کوچک با بطری‌های رنگی و پیرزن‌هایی که همه‌چیز را می‌دانند. یکی‌شان چشمک زد: «دنبال مهتابید؟ همه دنبال مهتابن، عزیزم. اون خودش انتخاب می‌کنه کی رو ببینه. ولی اگه یه دعوت‌نامه‌ی طلایی داشته باشید، مادام فیروزه مجبوره راه‌تون بده. دعوت‌نامه‌ها دست مشتری‌های پولداره… اون اشراف‌زاده‌ی حسود رو می‌بینید که داره گل می‌خره؟»',
      loot: true,
      choices: [
        { id: 'serenade', fa: 'زیر پنجره‌ها آواز بخوانید تا توجه محله را جلب کنید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'courtyard', fail: 'jealous_clients' },
        { id: 'steal_invite', fa: 'دعوت‌نامه‌ی طلایی را از جیب اشراف‌زاده بزنید (تردستی)', skill: 'sleight', dc: 13, success: 'courtyard', fail: 'jealous_clients' },
        { id: 'bribe_keeper', fa: 'به صاحب‌خانه‌ی عمارت رشوه بدهید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'courtyard', fail: 'jealous_clients' },
      ],
    },
    {
      id: 'jealous_clients',
      text: '😤 اشراف‌زاده‌ی حسود برگشت و داد زد: «این‌ها می‌خوان جای منو پیش مهتاب بگیرن!» خواستگارهای رقیب از کافه‌ی سر کوچه بیرون ریختند، هر کدام با یک دسته گل و غروری به اندازه‌ی قصرشان.',
      combat: ['jealous_noble', 'rival_suitor'],
      next: 'courtyard',
    },
    {
      id: 'courtyard',
      text: '🏮 *فصل دوم: حیاط عمارت*\n\nحیاط عمارت گل سرخ پر از فانوس، حوض فیروزه‌ای و صف خواستگارهایی است که هر کدام ادعا می‌کنند «مهتاب فقط منو دوست داره». نگهبان‌های مادام فیروزه با لباس‌های یکدست و نگاه‌های خسته همه را زیر نظر دارند. روی تابلوی حیاط نوشته شده: «قوانین محله: ۱. مهتاب خودش انتخاب می‌کند. ۲. دعوا فقط با اجازه‌ی مادام. ۳. هر که ببازد، صورتحساب همه را می‌دهد.»',
      rest: 'short',
      choices: [
        { id: 'fake_noble', fa: 'خودتان را اشراف‌زاده‌ی خارجی جا بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'hall_of_mirrors', fail: 'suitor_duel' },
        { id: 'dance_contest', fa: 'در مسابقه‌ی رقص حیاط شرکت کنید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'hall_of_mirrors', fail: 'suitor_duel' },
        { id: 'queue_jump', fa: 'صف خواستگارها را با ابهت رد کنید (ترساندن)', skill: 'intimidation', dc: 13, success: 'hall_of_mirrors', fail: 'suitor_duel' },
      ],
    },
    {
      id: 'suitor_duel',
      text: '⚔️ خواستگار رقیب دستکشش را پرت کرد: «دوئل! هر که ببرد، مهتاب مال اوست!» از بالکن صدای خنده‌ی مهتاب آمد: «من مال هیچ‌کس نیستم، ولی دوئل‌تون رو می‌بینم، ادامه بدید!» بارد حسود هم برای تشویق رقیب‌تان شروع به خواندن کرد.',
      combat: ['rival_suitor', 'rival_suitor', 'jealous_bard'],
      next: 'hall_of_mirrors',
    },
    {
      id: 'hall_of_mirrors',
      text: '🪞 تالار آینه‌ها؛ صدها انعکاس از پارتی و نگهبان‌های مادام که دعوت‌نامه‌ها را چک می‌کنند. بوی عطر یاس می‌آید و از طبقه‌ی بالا صدای پیانو و خنده‌ی مهتاب شنیده می‌شود. نگهبان ارشد گفت: «دعوت‌نامه‌ی طلایی، یا برگردید حیاط.»',
      choices: [
        { id: 'forge_invite', fa: 'دعوت‌نامه را با تردستی جعل کنید (تردستی)', skill: 'sleight', dc: 14, success: 'madame_office', fail: 'guard_fight' },
        { id: 'charm_guard', fa: 'نگهبان ارشد را با چرب‌زبانی راضی کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'madame_office', fail: 'guard_fight' },
        { id: 'sneak_up', fa: 'از راه‌پله‌ی خدمتکارها بالا بروید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'madame_office', fail: 'guard_fight' },
      ],
    },
    {
      id: 'guard_fight',
      text: '🛡 نگهبان ارشد سوت زد و نگهبان‌های مادام از پشت آینه‌ها بیرون آمدند: «مادام گفته بود امشب مهمون ناخونده داریم!»',
      combat: ['brothel_guard', 'brothel_guard', 'brothel_bouncer'],
      next: 'madame_office',
    },
    {
      id: 'madame_office',
      text: '💎 دفتر مادام فیروزه؛ زنی با موهای نقره‌ای، انگشترهای فیروزه و نگاهی که قیمت هر آدمی را در یک ثانیه حساب می‌کند. روی میزش دفتر حساب محله و یک شلاق تزئینی (فقط برای ترساندن مشتری‌های بدحساب) است. «پس شما هم اومدید دنبال مهتاب. همه میان. مهتاب خودش انتخاب می‌کنه، ولی اول باید از من رد بشید. بگید ببینم، چرا شما؟»',
      loot: true,
      choices: [
        { id: 'honest_answer', fa: 'صادقانه جواب بدهید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'moonlit_balcony', fail: 'madame_fight' },
        { id: 'grand_lie', fa: 'یک دروغ باشکوه درباره‌ی ثروت و مقام‌تان بگویید (فریب‌کاری)', skill: 'deception', dc: 14, success: 'moonlit_balcony', fail: 'madame_fight' },
        { id: 'sing_for_madame', fa: 'برای مادام آهنگ جوانی‌اش را بخوانید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'moonlit_balcony', fail: 'madame_fight' },
      ],
    },
    {
      id: 'madame_fight',
      text: '💎 مادام فیروزه بلند شد و شلاق تزئینی دیگر تزئینی نبود: «جواب غلط! تو محله‌ی من، اول ادب، بعد عشق!» نگهبانش هم در را بست.',
      combat: ['madame_boss', 'brothel_guard'],
      next: 'moonlit_balcony',
    },
    {
      id: 'moonlit_balcony',
      text: '🌙 *فصل سوم: مهتاب*\n\nبالکن زیر نور ماه، پیانویی که خودش می‌نوازد و مهتاب؛ زیباتر از همه‌ی شعرهایی که برایش گفته‌اند و با لبخندی که یعنی از اول همه‌چیز را می‌دانسته. «از قلدرها رد شدید، خواستگارها رو زدید، مادام رو هم راضی کردید. آفرین. ولی من جایزه‌ی مسابقه نیستم، قهرمان‌ها. من انتخاب می‌کنم… و انتخابم اینه که اول یه کار کوچیک برام انجام بدید.» چشم‌هایش برق زد: «یه کار خیلی کوچیک.»',
      choices: [
        { id: 'accept_errand', fa: 'با احترام قبول کنید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'ridiculous_errand', fail: 'ridiculous_errand' },
        { id: 'poem_for_moon', fa: 'برای مهتاب شعر بخوانید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'ridiculous_errand', fail: 'garden_fight' },
        { id: 'boast', fa: 'از قهرمانی‌هایتان لاف بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'ridiculous_errand', fail: 'garden_fight' },
      ],
    },
    {
      id: 'ridiculous_errand',
      text: '📜 کار کوچیک مهتاب: «از باغ ممنوعه‌ی مادام، یک گل رز سفید بچینید و نامه‌های عاشقانه‌ی اشراف‌زاده‌ی حسود رو هم از جیبش بردارید و بهم بدید؛ می‌خوام جلوی خودش بسوزونمشون تا دیگه مزاحم نشه. آهان، یه چیز دیگه: طوطی مادام توی باغه و هر کی رو ببینه داد می‌زنه. موفق باشید!»',
      choices: [
        { id: 'sneak_garden', fa: 'پاورچین وارد باغ ممنوعه شوید (مخفی‌کاری)', skill: 'stealth', dc: 13, success: 'ending', fail: 'garden_fight' },
        { id: 'pickpocket_letters', fa: 'نامه‌ها و گل را با تردستی بردارید (تردستی)', skill: 'sleight', dc: 14, success: 'ending', fail: 'garden_fight' },
        { id: 'scare_parrot', fa: 'طوطی مادام را بترسانید تا ساکت شود (ترساندن)', skill: 'intimidation', dc: 12, success: 'ending', fail: 'garden_fight' },
      ],
    },
    {
      id: 'garden_fight',
      text: '🦜 طوطی مادام از روی درخت داد زد: «دزد! دزد! مهمون ناخونده تو باغ!» نگهبان‌ها و قلدر دم در با لباس خواب و چوب‌دستی بیرون ریختند؛ اشراف‌زاده‌ی حسود هم با دسته گلش رسید: «باز شما؟!»',
      combat: ['brothel_guard', 'brothel_bouncer', 'jealous_noble'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: انتخاب مهتاب** 🔞\n\nمهتاب نامه‌های اشراف‌زاده را جلوی خودش سوزاند، گل رز سفید را به موهایش زد و گفت: «از اول همه‌تون رو زیر نظر داشتم. کی بیشتر جنگید، کی بیشتر دلربایی کرد، کی رفیقش رو درمان کرد… من انتخاب می‌کنم، و انتخابم کسیه که بیشتر از همه تلاش کرد.» مادام فیروزه دفتر امتیازها را باز کرد…',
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
  winnerText: 'عروس دسته‌گل را دقیقاً توی بغلش انداخت، داماد با حسادت نگاه کرد و رقص آخر شب مال برنده شد؛ بوسه‌ی روی گونه و افسانه‌ی عروسی تا سال‌ها تعریف می‌شود. 💐🔞',
  scenes: [
    {
      id: 'wedding_gate',
      text: '💐 **عروسی مستانه** 🔞🏆\n📖 *فصل اول: عروسی اشراف‌زاده‌ها*\n\nبزرگ‌ترین عروسی شهر است: دختر شهردار با پسر ثروتمندترین تاجر ازدواج می‌کند و کل اشراف دعوت‌اند — جز پارتی شما. ولی افسانه می‌گوید هر که دسته‌گل عروس را بگیرد، رقص آخر و بوسه‌ی روی گونه‌ی عروس مال اوست و یک سال شانس می‌آورد. ⚠️ این کمپین **رقابتی** است: دمیج، چک موفق، درمان، شجاعت و دلربایی امتیاز دارد و در پایان فقط **یک برنده** دسته‌گل را می‌گیرد! نگهبان‌های دم در باغ از بالا نگاه‌تان می‌کنند: «کارت دعوت؟»',
      choices: [
        { id: 'fake_invite', fa: 'کارت دعوت جعلی نشان بدهید (فریب‌کاری)', skill: 'deception', dc: 12, success: 'garden_party', fail: 'gate_brawl' },
        { id: 'charm_guard', fa: 'نگهبان را با تعریف و تمجید راضی کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'garden_party', fail: 'gate_brawl' },
        { id: 'climb_wall', fa: 'از دیوار باغ بالا بروید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'garden_party', fail: 'gate_brawl' },
      ],
    },
    {
      id: 'gate_brawl',
      text: '👊 نگهبان داد زد: «مهمون ناخونده!» و دعوای دم در عروسی شروع شد؛ مهمان‌ها با لیوان شراب به تماشا آمدند و روی برنده شرط بستند.',
      combat: ['brothel_bouncer', 'tavern_thug'],
      next: 'garden_party',
    },
    {
      id: 'garden_party',
      text: '🥂 باغ عروسی پر از میزهای شراب، کیک سه‌طبقه و خواستگارهای قدیمی عروس است که هنوز امیدوارند. عموی مست داماد دارد با مجسمه می‌رقصد و مادرزن آینده با نگاهی مثل عقاب همه را زیر نظر دارد. مسابقه‌ی رقص و شراب‌خوری اشراف شروع شده؛ هر که بدرخشد، به دسته‌گل نزدیک‌تر است.',
      loot: true,
      choices: [
        { id: 'dance_off', fa: 'در مسابقه‌ی رقص اشراف شرکت کنید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'toast_time', fail: 'drunk_uncle_fight' },
        { id: 'flirt_bridesmaids', fa: 'با ساقدوش‌های عروس دلربایی کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'toast_time', fail: 'jealous_suitors' },
        { id: 'steal_wine', fa: 'بهترین شراب زیرزمین را کش بروید (تردستی)', skill: 'sleight', dc: 13, success: 'toast_time', fail: 'drunk_uncle_fight' },
      ],
    },
    {
      id: 'drunk_uncle_fight',
      text: '🍾 عموی مست داماد بطری را شمشیر کرد: «کی شراب منو خورد؟!» دورف‌های فامیل عروس هم از زیر میز بیرون آمدند.',
      combat: ['drunk_uncle', 'drunken_dwarf'],
      next: 'toast_time',
    },
    {
      id: 'jealous_suitors',
      text: '😤 خواستگارهای قدیمی عروس دور پارتی حلقه زدند: «ما سه ساله منتظریم، شما از کجا پیداتون شد؟!»',
      combat: ['jealous_noble', 'rival_suitor'],
      next: 'toast_time',
    },
    {
      id: 'toast_time',
      text: '🎤 *فصل دوم: نطق و کیک*\n\nوقت نطق‌های عروسی است. ساقدوش داماد آن‌قدر خسته‌کننده حرف زد که دو مهمان خوابشان برد. عروس از بالای سن نگاه‌تان می‌کند و لبخند می‌زند؛ دسته‌گل هنوز دستش است. مادرزن آینده میکروفون را گرفت: «حالا نوبت مهمون‌های… خاص ماست.»',
      rest: 'short',
      choices: [
        { id: 'funny_speech', fa: 'یک نطق خنده‌دار و دلربا بگویید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'cake_chaos', fail: 'bard_duel' },
        { id: 'toast_bride', fa: 'برای عروس و داماد جام بلند کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'cake_chaos', fail: 'bard_duel' },
        { id: 'fake_cousin', fa: 'خودتان را پسرعموی گمشده‌ی داماد جا بزنید (فریب‌کاری)', skill: 'deception', dc: 14, success: 'cake_chaos', fail: 'bard_duel' },
      ],
    },
    {
      id: 'bard_duel',
      text: '🎶 بارد رسمی عروسی از حسادت برافروخت: «این صحنه مال منه!» و با لوتش حمله کرد؛ آشپز عروسی هم برای دفاع از کیکش آمد.',
      combat: ['jealous_bard', 'angry_cook'],
      next: 'cake_chaos',
    },
    {
      id: 'cake_chaos',
      text: '🎂 کیک سه‌طبقه وارد شد و همزمان سگ اشراف‌زاده‌ی همسایه از زیر میز بیرون پرید و به سمت کیک دوید! مهمان‌ها جیغ زدند، عروس خندید و مادرزن آینده به پارتی نگاه کرد: «قهرمان‌ها، کیکتون رو نجات بدید!»',
      choices: [
        { id: 'catch_dog', fa: 'سگ را قبل از کیک بگیرید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'bouquet_moment', fail: 'cake_fight' },
        { id: 'calm_dog', fa: 'سگ را با آرامش رام کنید (رام‌کردن حیوان)', skill: 'animal_handling', dc: 12, success: 'bouquet_moment', fail: 'cake_fight' },
        { id: 'save_cake', fa: 'کیک را با تردستی از مسیر سگ کنار بکشید (تردستی)', skill: 'sleight', dc: 14, success: 'bouquet_moment', fail: 'cake_fight' },
      ],
    },
    {
      id: 'cake_fight',
      text: '🍰 کیک روی سر خواستگار حسود افتاد و جنگ کیک شروع شد! مادرزن آینده با ملاقه‌ی نقره‌ای وارد میدان شد: «عروسی دخترم رو خراب کردید!»',
      combat: ['mother_in_law_boss', 'jealous_noble'],
      next: 'bouquet_moment',
    },
    {
      id: 'bouquet_moment',
      text: '💐 *فصل سوم: دسته‌گل*\n\nنیمه‌شب شد. عروس روی سن ایستاد، دسته‌گل را بالا گرفت و گفت: «امشب همه‌تون رو دیدم؛ کی رقصید، کی جنگید، کی رفیقش رو نجات داد. دسته‌گل مال کسیه که بیشتر از همه تلاش کرد!» همه‌ی مجردهای عروسی جلو دویدند…',
      choices: [
        { id: 'jump_for_bouquet', fa: 'برای دسته‌گل بپرید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'ending', fail: 'ending' },
        { id: 'wink_at_bride', fa: 'به عروس چشمک بزنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'ending', fail: 'ending' },
      ],
    },
    {
      id: 'ending',
      text: '🏆 **پایان: افسانه‌ی عروسی** 🔞\n\nدسته‌گل در هوا چرخید و مهمان‌ها نفس‌شان را حبس کردند. مادرزن آینده دفتر امتیازهایش را باز کرد — بله، او از اول همه‌چیز را یادداشت کرده بود…',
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
  winnerText: 'تاج طلایی «افسانه‌ی شب» روی سرش نشست، همه‌ی میخانه‌های شهر یک دور نوشیدنی مجانی دادند و اسمش روی دیوار میخانه‌ی خوک مست حک شد. 🍺🔞',
  scenes: [
    {
      id: 'crawl_start',
      text: '🍺 **مسابقه‌ی بزرگ میخانه‌ها** 🔞🏆\n📖 *فصل اول: شب افسانه‌ها*\n\nیک بار در سال، شهر مسابقه‌ی بزرگ میخانه‌ها را برگزار می‌کند: پنج میخانه، پنج چالش، و در پایان فقط **یک نفر** تاج «افسانه‌ی شب» را می‌گیرد. ⚠️ این کمپین **رقابتی** است: نوشیدن، رقصیدن، جنگیدن، درمان رفیق و دلربایی همه امتیاز دارد؛ جدول با /party دیده می‌شود. میخانه‌ی اول: «خوک مست»، با طوطی بی‌ادبش که از حالا فحش می‌دهد.',
      choices: [
        { id: 'drink_contest', fa: 'در مسابقه‌ی نوشیدن شرکت کنید (طاقت)', skill: 'athletics', dc: 12, success: 'second_tavern', fail: 'parrot_brawl' },
        { id: 'sing_tavern', fa: 'میخانه را با آواز به وجد بیاورید (اجرا و نمایش)', skill: 'performance', dc: 12, success: 'second_tavern', fail: 'parrot_brawl' },
        { id: 'flirt_keeper', fa: 'با صاحب میخانه دلربایی کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'second_tavern', fail: 'parrot_brawl' },
      ],
    },
    {
      id: 'parrot_brawl',
      text: '🦜 طوطی بی‌ادب از روی لوستر شیرجه زد و قلدرهای میخانه برای دفاع از آبروی‌شان بلند شدند. اولین دعوای شب شروع شد!',
      combat: ['rude_parrot', 'tavern_thug'],
      next: 'second_tavern',
    },
    {
      id: 'second_tavern',
      text: '🎯 میخانه‌ی دوم: «تیر و تخته». چالش امشب: دارت و پرتاب تبر، با شرط‌بندی سنگین و تماشاچی‌های مستی که روی هر پرتاب شرط می‌بندند. قهرمان پارسال، یک دورف با ریش بافته، از بالا نگاه‌تان می‌کند.',
      loot: true,
      choices: [
        { id: 'axe_throw', fa: 'تبر را به وسط تخته بزنید (تردستی)', skill: 'sleight', dc: 13, success: 'third_tavern', fail: 'dwarf_challenge' },
        { id: 'bluff_bets', fa: 'در شرط‌بندی بلوف بزنید (فریب‌کاری)', skill: 'deception', dc: 13, success: 'third_tavern', fail: 'dwarf_challenge' },
        { id: 'arm_wrestle', fa: 'با قهرمان پارسال مچ بیندازید (ورزشکاری)', skill: 'athletics', dc: 14, success: 'third_tavern', fail: 'dwarf_challenge' },
      ],
    },
    {
      id: 'dwarf_challenge',
      text: '🍻 دورف قهرمان خندید: «تازه‌کارها!» و رفیق‌هایش میزها را کنار زدند. قانون میخانه‌ی دوم: دعوا هم جزو مسابقه‌ست.',
      combat: ['drunken_dwarf', 'drunken_dwarf'],
      next: 'third_tavern',
    },
    {
      id: 'third_tavern',
      text: '💃 *فصل دوم: میخانه‌ی رقص*\n\nمیخانه‌ی سوم: «ماه نقره‌ای»، جایی که چالش امشب رقص روی میز و دلربایی از داورهاست. بارد حسود شهر هم اینجاست و از حالا دارد برای باخت‌تان آهنگ می‌سازد.',
      rest: 'short',
      choices: [
        { id: 'table_dance', fa: 'روی میز برقصید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'fourth_tavern', fail: 'bard_brawl' },
        { id: 'charm_judges', fa: 'داورها را با چرب‌زبانی مجذوب کنید (متقاعدسازی)', skill: 'persuasion', dc: 13, success: 'fourth_tavern', fail: 'bard_brawl' },
        { id: 'scare_bard', fa: 'بارد حسود را با یک نگاه ساکت کنید (ترساندن)', skill: 'intimidation', dc: 12, success: 'fourth_tavern', fail: 'bard_brawl' },
      ],
    },
    {
      id: 'bard_brawl',
      text: '🎶 بارد حسود آهنگ «پارتی بازنده» را شروع کرد و طرفدارهایش لیوان پرت کردند. دعوای میخانه‌ی سوم، با موسیقی زنده!',
      combat: ['jealous_bard', 'tavern_thug'],
      next: 'fourth_tavern',
    },
    {
      id: 'fourth_tavern',
      text: '🍳 میخانه‌ی چهارم: «آشپزخانه‌ی جهنم». چالش: خوردن تندترین خوراک شهر و بعدش نجات دادن آشپز از دست مشتری‌های عصبانی که غذایشان دیر شده.',
      choices: [
        { id: 'eat_spicy', fa: 'خوراک آتشین را تا آخر بخورید (طاقت)', skill: 'athletics', dc: 13, success: 'final_tavern', fail: 'kitchen_brawl' },
        { id: 'calm_customers', fa: 'مشتری‌های عصبانی را آرام کنید (متقاعدسازی)', skill: 'persuasion', dc: 12, success: 'final_tavern', fail: 'kitchen_brawl' },
        { id: 'cook_help', fa: 'به آشپز در آشپزخانه کمک کنید (تردستی)', skill: 'sleight', dc: 12, success: 'final_tavern', fail: 'kitchen_brawl' },
      ],
    },
    {
      id: 'kitchen_brawl',
      text: '🍳 آشپز عصبانی با ماهیتابه بیرون پرید: «کی گفت غذای من تنده؟!» مشتری‌ها هم صندلی برداشتند.',
      combat: ['angry_cook', 'tavern_thug'],
      next: 'final_tavern',
    },
    {
      id: 'final_tavern',
      text: '👑 *فصل سوم: میخانه‌ی آخر*\n\nمیخانه‌ی پنجم و آخر: «تاج طلایی». قهرمان افسانه‌ای شهر، **گروک تبرزن**، روی تخت بشکه‌ای‌اش نشسته و تاج «افسانه‌ی شب» کنار دستش برق می‌زند. «پنج میخانه رو رد کردید. حالا یا با من می‌نوشید، یا با من می‌جنگید، یا… برام آواز می‌خونید. انتخاب با شماست، ولی تاج فقط مال یک نفره.»',
      choices: [
        { id: 'outdrink_grok', fa: 'با گروک مسابقه‌ی نوشیدن بدهید (طاقت)', skill: 'athletics', dc: 14, success: 'ending', fail: 'champion_fight' },
        { id: 'sing_grok', fa: 'برای گروک آهنگ افسانه‌اش را بخوانید (اجرا و نمایش)', skill: 'performance', dc: 14, success: 'ending', fail: 'champion_fight' },
        { id: 'challenge_grok', fa: 'گروک را به نبرد دعوت کنید!', next: 'champion_fight' },
      ],
    },
    {
      id: 'champion_fight',
      text: '🪓 گروک تبرزن خندید و تبرش را برداشت: «همینه! افسانه با دعوا ساخته می‌شه!» کل میخانه میزها را کنار زد.',
      combat: ['pub_champion_boss', 'drunken_dwarf'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: افسانه‌ی شب** 🔞\n\nسپیده دمید و پنج میخانه‌ی شهر در سکوت خماری فرو رفتند. داورها دفتر امتیازها را باز کردند: کی بیشتر نوشید، کی بیشتر جنگید، کی رفیقش را از زیر میز جمع کرد…',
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
  winnerText: 'جام طلایی صنف ماجراجویان را بالای سر برد و اسمش به‌عنوان قهرمان امسال روی تابلوی صنف حک شد. 🏆',
  scenes: [
    {
      id: 'guild_hall',
      text: '🏆 **مسابقه‌ی بزرگ ماجراجویان**\n📖 *فصل اول: آغاز مسابقه*\n\nصنف ماجراجویان هر سال مسابقه‌ی بزرگ شهر را برگزار می‌کند: شکار گنج، نبرد، معما و سرعت؛ و در پایان فقط **یک نفر** جام طلایی و عنوان «قهرمان صنف» را می‌گیرد. ⚠️ این کمپین **رقابتی** است: دمیج، کشتن، چک موفق، درمان و شجاعت امتیاز دارد؛ جدول با /party دیده می‌شود. استاد صنف نقشه‌ی اولین سرنخ را بالا گرفت: «گنج در شهر پنهان است. شروع!»',
      choices: [
        { id: 'read_map', fa: 'نقشه و سرنخ اول را بررسی کنید (تحقیق)', skill: 'investigation', dc: 11, success: 'market_race', fail: 'rival_ambush' },
        { id: 'ask_guild', fa: 'از ماجراجویان قدیمی راهنمایی بگیرید (متقاعدسازی)', skill: 'persuasion', dc: 11, success: 'market_race', fail: 'rival_ambush' },
        { id: 'sprint_start', fa: 'بدون معطلی به سمت بازار بدوید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'market_race', fail: 'rival_ambush' },
      ],
    },
    {
      id: 'rival_ambush',
      text: '⚔️ تیم رقیب در کوچه‌ی پشت صنف کمین کرده بود: «جام امسال مال ماست!» اولین نبرد مسابقه شروع شد.',
      combat: ['rival_adventurer', 'rival_adventurer'],
      next: 'market_race',
    },
    {
      id: 'market_race',
      text: '🏃 بازار شلوغ شهر؛ سرنخ دوم زیر مجسمه‌ی وسط بازار پنهان است و تیم‌های رقیب از همه طرف می‌دوند. غرفه‌دارها فریاد می‌زنند و گاری‌ها راه را بسته‌اند.',
      loot: true,
      choices: [
        { id: 'roof_run', fa: 'از روی بام‌های بازار بدوید (ورزشکاری)', skill: 'athletics', dc: 13, success: 'old_tower', fail: 'goblin_trouble' },
        { id: 'blend_crowd', fa: 'در شلوغی بازار گم شوید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'old_tower', fail: 'goblin_trouble' },
        { id: 'spot_clue', fa: 'سرنخ را از دور پیدا کنید (ادراک)', skill: 'perception', dc: 12, success: 'old_tower', fail: 'goblin_trouble' },
      ],
    },
    {
      id: 'goblin_trouble',
      text: '👺 گابلین‌های بازار، که از شلوغی مسابقه سوءاستفاده می‌کنند، کیسه‌ی سرنخ‌ها را دزدیدند و به سمت کوچه فرار کردند!',
      combat: ['goblin', 'goblin', 'goblin'],
      next: 'old_tower',
    },
    {
      id: 'old_tower',
      text: '🗼 *فصل دوم: برج قدیمی*\n\nسرنخ دوم به برج ساعت قدیمی شهر می‌رسد؛ درِ برج با معمای سنگی قفل شده و روی آن نوشته: «فقط تیمی که هم باهوش است هم شجاع، بالا می‌رود.» از داخل برج صدای زنگ و بال‌بال زدن می‌آید.',
      rest: 'short',
      choices: [
        { id: 'solve_riddle', fa: 'معمای درِ برج را حل کنید (تحقیق)', skill: 'investigation', dc: 13, success: 'tower_top', fail: 'skeleton_guards' },
        { id: 'climb_tower', fa: 'از دیوار برج بالا بروید (ورزشکاری)', skill: 'athletics', dc: 14, success: 'tower_top', fail: 'skeleton_guards' },
        { id: 'pick_lock', fa: 'قفل باستانی را باز کنید (تردستی)', skill: 'sleight', dc: 13, success: 'tower_top', fail: 'skeleton_guards' },
      ],
    },
    {
      id: 'skeleton_guards',
      text: '💀 معما اشتباه شد و نگهبان‌های اسکلتی برج بیدار شدند؛ زره‌های قدیمی صنف هنوز تن‌شان است!',
      combat: ['skeleton', 'skeleton'],
      next: 'tower_top',
    },
    {
      id: 'tower_top',
      text: '🔔 بالای برج، صندوقچه‌ی سرنخ سوم کنار زنگ بزرگ است — ولی صندوقچه دندان دارد! یک میمیک خودش را جای صندوقچه جا زده و تیم رقیب هم از پله‌ها بالا می‌آید.',
      choices: [
        { id: 'feed_mimic', fa: 'میمیک را با غذا رام کنید (رام‌کردن حیوان)', skill: 'animal_handling', dc: 13, success: 'arena', fail: 'mimic_fight' },
        { id: 'grab_clue', fa: 'سرنخ را از دهان میمیک بقاپید (تردستی)', skill: 'sleight', dc: 14, success: 'arena', fail: 'mimic_fight' },
        { id: 'fight_mimic', fa: 'با میمیک بجنگید!', next: 'mimic_fight' },
      ],
    },
    {
      id: 'mimic_fight',
      text: '📦 میمیک دهانش را باز کرد و زبان چسبناکش بیرون پرید؛ نبرد بالای برج، با منظره‌ی کل شهر!',
      combat: ['mimic'],
      next: 'arena',
    },
    {
      id: 'arena',
      text: '🏟 *فصل سوم: میدان نهایی*\n\nسرنخ آخر به میدان بزرگ شهر می‌رسد؛ تماشاچی‌ها سکوها را پر کرده‌اند و قهرمان پارسال صنف، **سارا کماندار**، وسط میدان منتظر است. «تا اینجا خوب اومدید. حالا یا در مسابقه‌ی مهارت منو ببرید، یا در نبرد. جام فقط مال یک نفره.»',
      choices: [
        { id: 'archery_contest', fa: 'در مسابقه‌ی تیراندازی شرکت کنید (تردستی)', skill: 'sleight', dc: 14, success: 'ending', fail: 'champion_duel' },
        { id: 'speech_arena', fa: 'با نطقی تماشاچی‌ها را به وجد بیاورید (اجرا و نمایش)', skill: 'performance', dc: 13, success: 'ending', fail: 'champion_duel' },
        { id: 'duel_champion', fa: 'قهرمان پارسال را به دوئل دعوت کنید!', next: 'champion_duel' },
      ],
    },
    {
      id: 'champion_duel',
      text: '🏹 سارا کماندار لبخند زد و شمشیر تمرینی‌اش را برداشت: «قهرمان با تلاش ساخته می‌شه، نه با شانس!» میدان در سکوت فرو رفت.',
      combat: ['guild_champion_boss'],
      next: 'ending',
    },
    {
      id: 'ending',
      text: '🏆 **پایان: قهرمان صنف**\n\nزنگ پایان مسابقه نواخته شد و استاد صنف دفتر امتیازها را باز کرد: کی بیشتر جنگید، کی معماها را حل کرد، کی رفیقش را درمان کرد و کی شجاعانه‌ترین انتخاب‌ها را کرد…',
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
      text: '🔥 **سرزمین خاکستر**\n\nاز خاکستر بیدار می‌شوید. آسمان خاکستری است و برج‌های سوخته تا افق ادامه دارند.\nجلوتان شمشیری در خاکستر فرو رفته و دورش شعله‌ای کوچک می‌رقصد.',
      bonfire: true,
      choices: [
        { id: 'road', fa: 'جاده‌ی خاکستری را دنبال کنید', next: 'hollow_road' },
        { id: 'ruins', fa: 'خرابه‌های کنار جاده را بگردید (تحقیق)', skill: 'investigation', dc: 11, success: 'ruin_loot', fail: 'hollow_road' },
      ],
    },
    {
      id: 'ruin_loot',
      text: '🏚 زیر آوار، صندوقی نیمه‌سوخته پیدا می‌کنید. داخلش هنوز چیزی می‌درخشد.',
      loot: true,
      choices: [{ id: 'onward', fa: 'به جاده برگردید', next: 'hollow_road' }],
    },
    {
      id: 'hollow_road',
      text: '🛡 شوالیه‌ای با زره زنگ‌زده وسط جاده ایستاده. سرش پایین است؛ شمشیرش روی زمین کشیده می‌شود.\nناگهان سر بلند می‌کند. چشم ندارد.',
      combat: ['hollow_knight'],
      next: 'ash_gate',
    },
    {
      id: 'ash_gate',
      text: '🏰 دروازه‌ی شهر سوخته. سگ‌های خاکستر روی دیوارها زوزه می‌کشند و بوی گوشت سوخته می‌آید.',
      choices: [
        { id: 'sneak', fa: 'از شکاف دیوار رد شوید (مخفی‌کاری)', skill: 'stealth', dc: 12, success: 'swamp_edge', fail: 'hound_pack' },
        { id: 'charge', fa: 'مستقیم از دروازه وارد شوید', next: 'hound_pack' },
      ],
    },
    {
      id: 'hound_pack',
      text: '🐺 سگ‌های خاکستر از میان دود بیرون می‌پرند؛ پوستشان هنوز دود می‌کند.',
      combat: ['ash_hound', 'ash_hound'],
      next: 'swamp_edge',
    },
    {
      id: 'swamp_edge',
      text: '🌫 **مرداب سم**\nآب سبز و غلیظ تا زانو می‌رسد. حباب‌ها می‌ترکند و بوی تخم‌مرغ گندیده همه‌جا هست. البته که مرداب سم هم هست.',
      choices: [
        { id: 'wade', fa: 'از مرداب رد شوید (بقا)', skill: 'survival', dc: 13, success: 'cathedral_bonfire', fail: 'swamp_fight' },
        { id: 'bridge', fa: 'پل پوسیده را امتحان کنید (ورزشکاری)', skill: 'athletics', dc: 12, success: 'cathedral_bonfire', fail: 'swamp_fight' },
      ],
    },
    {
      id: 'swamp_fight',
      text: '🧟 از آب، دست‌های پوسیده بیرون می‌آیند و مچ پایتان را می‌گیرند!',
      combat: ['swamp_wretch', 'swamp_wretch'],
      next: 'cathedral_bonfire',
    },
    {
      id: 'cathedral_bonfire',
      text: '⛪ کلیسای بزرگ، بی‌سقف و پر از خاکستر. وسطش آتشی مقدس هنوز می‌سوزد.\nاینجا امن است… فعلاً.',
      bonfire: true,
      choices: [
        { id: 'nave', fa: 'وارد شبستان کلیسا شوید', next: 'guardian' },
        { id: 'search', fa: 'محراب را بگردید (ادراک)', skill: 'perception', dc: 12, success: 'altar_loot', fail: 'guardian' },
      ],
    },
    {
      id: 'altar_loot',
      text: '✨ زیر محراب، گنجینه‌ی کشیشان قدیمی پنهان است.',
      loot: true,
      choices: [{ id: 'nave2', fa: 'به شبستان بروید', next: 'guardian' }],
    },
    {
      id: 'guardian',
      text: '🗿 مجسمه‌ی عظیم نگهبان کلیسا تکان می‌خورد. سنگ ترک می‌خورد و چشم‌هایش روشن می‌شود.',
      combat: ['cathedral_guardian'],
      next: 'dragon_perch',
    },
    {
      id: 'dragon_perch',
      text: '🐉 روی برج ناقوس، اژدهایی از خاکستر خوابیده. هر نفسش جرقه بیرون می‌دهد.\nپشت سرش، پله‌های تخت پادشاه است.',
      choices: [
        { id: 'sneak_dragon', fa: 'بی‌صدا از کنارش رد شوید (مخفی‌کاری)', skill: 'stealth', dc: 15, success: 'fog_gate', fail: 'dragon_fight' },
        { id: 'fight_dragon', fa: 'بیدارش کنید و بجنگید', next: 'dragon_fight' },
      ],
    },
    {
      id: 'dragon_fight',
      text: '🔥 اژدهای خاکستر بال باز می‌کند و آسمان را سیاه می‌کند!',
      combat: ['ash_dragon'],
      next: 'fog_gate',
    },
    {
      id: 'fog_gate',
      text: '🌫 پله‌ها به دری از مه می‌رسند. از پشت مه صدای شمشیر کشیدن می‌آید.\nآتش مقدس کوچکی کنار در می‌سوزد؛ آخرین فرصت استراحت.',
      bonfire: true,
      fogGate: true,
      choices: [{ id: 'enter_fog', fa: 'از دروازه‌ی مه رد شوید', next: 'ash_lord_fight' }],
    },
    {
      id: 'ash_lord_fight',
      text: '👑 تخت سوخته. پادشاهی با تاج ذوب‌شده روی آن نشسته؛ شمشیرش هنوز شعله دارد.\n«پس خاکستر، قهرمان فرستاده…»',
      combat: ['ash_lord'],
      next: 'ash_ending',
    },
    {
      id: 'ash_ending',
      text: '🏆 **آتش دوباره روشن شد**\n\nارباب خاکستر فرو می‌ریزد و شعله‌ی تخت آرام می‌شود. برای اولین بار، نور از میان ابرها رد می‌شود.\nسرزمین خاکستر هنوز سوخته است؛ ولی دیگر مرده نیست. 🔥',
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
