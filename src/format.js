// Compact, pretty message formatting shared across the bot.
// Goal (Nasr, 2026-12-30): readable, beautiful, never a wall of text.
// One idea per message, emoji anchors, bold key numbers, HP bars.

export const esc = (s) => String(s ?? '').replace(/[*_`[\]]/g, '');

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
