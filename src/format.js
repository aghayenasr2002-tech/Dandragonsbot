// Compact, pretty message formatting shared across the bot.
// Goal (Nasr, 2026-12-30): readable, beautiful, never a wall of text.
// One idea per message, emoji anchors, bold key numbers, HP bars.

export const esc = (s) => String(s ?? '').replace(/[*_`[\]]/g, '');

// ---------- group message headers ----------
// Nasr (2026-12-30): every group message starts with a short BOLD label
// saying exactly what the message is, so players never guess. Telegram's
// legacy Markdown bold is *text* (single asterisk) — **text** is not
// reliable there, so headers use single asterisks and withHeader()
// normalizes authored **bold** in bodies down to *bold* too. User-supplied
// names/subtitles go through esc() so a stray * _ ` [ ] can't break it.
export const HEADER_TYPES = {
  story: ['📖', 'روایت کمپین'],
  event: ['🌪', 'اتفاق ناگهانی'],
  combat: ['⚔️', 'نبرد'],
  boss: ['👑', 'باس'],
  vote: ['🗳', 'رأی‌گیری پارتی'],
  voteResult: ['🗳', 'نتیجه‌ی رأی‌گیری'],
  check: ['🎲', 'چک مهارت'],
  dice: ['🎲', 'تاس'],
  leaderboard: ['🏆', 'جدول امتیاز تلاش'],
  winner: ['🏆', 'برنده‌ی نهایی'],
  summary: ['📜', 'خلاصه‌ی کمپین'],
  death: ['💀', 'مرگ و لکه‌ی خون'],
  bonfire: ['🔥', 'آتش مقدس'],
  loot: ['🎒', 'لوت و پاداش'],
  lobby: ['👥', 'لابی بازی'],
  party: ['👥', 'وضعیت پارتی'],
  dm: ['🎭', 'روایت DM'],
  character: ['🧙', 'کاراکتر'],
  spell: ['✨', 'جادو'],
  shop: ['🏪', 'فروشگاه'],
  rest: ['🌙', 'استراحت'],
  reward: ['✨', 'پاداش'],
  help: ['🎲', 'راهنما'],
  system: ['⚙️', 'پیام سیستمی'],
};

// "⚔️ *نبرد — نوبت اصغر*" — label (and subtitle) bold, one short line.
export function header(type, subtitle = '') {
  const [emoji, label] = HEADER_TYPES[type] || HEADER_TYPES.system;
  const sub = esc(subtitle).trim();
  return `${emoji} *${label}${sub ? ` — ${sub}` : ''}*`;
}

// Normalize authored **bold** to Telegram-legacy *bold*. Code spans are
// left alone (shop keys etc. contain no asterisks anyway).
export function normalizeMarkdown(text) {
  return String(text ?? '').replace(/\*\*([^*]+)\*\*/g, '*$1*');
}

// Header line + body. No-op if the body already starts with this header,
// so builders that include their own label don't get it twice.
export function withHeader(type, body, subtitle = '') {
  const head = header(type, subtitle);
  const text = normalizeMarkdown(body).trim();
  if (!text) return head;
  if (text.startsWith(head)) return text;
  return `${head}\n${text}`;
}

// Polls can't carry Markdown, so the label prefixes the question as
// plain text: "🗳 رأی‌گیری پارتی | پارتی چی کار کنه؟ (…)"
export function pollQuestion(type, question, note = '') {
  const [emoji, label] = HEADER_TYPES[type] || HEADER_TYPES.vote;
  const q = String(question ?? '').trim();
  const n = String(note ?? '').trim();
  return `${emoji} ${label} | ${q}${n ? ` (${n})` : ''}`.slice(0, 300);
}

// ▰▰▰▰▰▰▱▱▱▱ style bar. width cells, filled by hp fraction.
export function hpBar(hp, maxHp, width = 10) {
  const max = Math.max(1, Number(maxHp) || 1);
  const cur = Math.max(0, Math.min(max, Number(hp) || 0));
  const filled = Math.round((cur / max) * width);
  return '▰'.repeat(filled) + '▱'.repeat(Math.max(0, width - filled));
}

// One compact line: 🧙 **نام** ▰▰▰▱▱ 12/20
export function hpLine(name, hp, maxHp, icon = '🧙') {
  return `${icon} **${esc(name)}** ${hpBar(hp, maxHp)} ${Math.max(0, hp)}/${maxHp}`;
}

// Party status in as few lines as possible (one per member, bars included).
export function partyLines(members) {
  return members.map((c) => hpLine(c.name, c.hp, c.maxHp, c.isCompanion ? '🤖' : '🧙')).join('\n');
}

export const divider = '─ ─ ─ ─ ─ ─ ─ ─';

// Souls-like boss introduction / phase banner with a wide health bar.
export function bossBanner(name, hp, maxHp, phase = 1) {
  const title = phase > 1 ? `🔥 **${esc(name)} — فاز ${phase}** 🔥` : `👑 **${esc(name)}**`;
  const subtitle = phase > 1
    ? '_خشمش شعله می‌کشد؛ این تازه اولش است…_'
    : '_مه کنار می‌رود و هوا سنگین می‌شود؛ نبرد آغاز می‌شود._';
  return `${divider}\n${title}\n${subtitle}\n${hpBar(hp, maxHp, 16)} ${Math.max(0, hp)}/${maxHp}\n${divider}`;
}

export function youDiedText(deaths = 1) {
  return `${divider}\n💀 **تو مُردی**\n*YOU DIED*${deaths > 1 ? `  (مرگ شماره‌ی ${deaths})` : ''}\n_روح‌هایت جایی در تاریکی افتاده‌اند…_\n${divider}`;
}

export function fogGateText() {
  return '🌫 **دروازه‌ی مه**\nمه غلیظ است و از آن‌سو صدای نفس چیزی می‌آید. قدم که بگذاری، برگشتی نیست…';
}

export function bonfireText(name = 'آتش مقدس') {
  return `🔥 **${esc(name)} روشن شد**\nشعله‌ها بالا می‌روند؛ زخم‌ها بسته و فلاسک‌ها پر می‌شوند. ولی در تاریکی، دشمن‌ها دوباره بیدار شده‌اند…`;
}
