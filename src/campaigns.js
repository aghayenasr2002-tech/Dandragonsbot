// Campaign registry: the original moon-temple campaign (data.js) plus a
// classic dragon-hoard adventure and the cheeky adult tavern comedy.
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
};

export const DEFAULT_CAMPAIGN_ID = 'moon_temple';
export const getCampaign = (id) => CAMPAIGNS[id] || CAMPAIGNS[DEFAULT_CAMPAIGN_ID];
export const campaignScene = (campaignId, sceneId) =>
  getCampaign(campaignId).scenes.find((s) => s.id === sceneId) || null;
export const campaignList = () => Object.values(CAMPAIGNS);
