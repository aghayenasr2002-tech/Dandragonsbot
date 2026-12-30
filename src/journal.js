// Campaign journal: a running, human-readable record of what happened in
// a run, so the bot can post a recap («خلاصه‌ی کمپین») in the group when
// the campaign ends (Nasr, 2026-12-30). Pure functions, no Telegram here.
//
// The journal lives on the game object (game.journal) and is persisted
// with campaign progress, so a resumed campaign keeps its earlier story.
//
// Shape:
//   {
//     startedAt: ms,
//     scenes: ['عنوان صحنه', ...],        // path, consecutive dupes removed
//     entries: [{ icon, text, at }],      // highlights, capped
//     stats: { choices, checksPassed, checksFailed, combatsWon,
//              combatsLost, deaths, loot, goldEach, xpEach,
//              randomEvents, rests },
//   }

import { esc, hpBar } from './format.js';

const MAX_ENTRIES = 60;
const MAX_SCENES = 40;
const SHOWN_ENTRIES = 18;

export function createJournal(now = Date.now()) {
  return {
    startedAt: now,
    scenes: [],
    entries: [],
    stats: {
      choices: 0, checksPassed: 0, checksFailed: 0,
      combatsWon: 0, combatsLost: 0, deaths: 0,
      loot: 0, goldEach: 0, xpEach: 0,
      randomEvents: 0, rests: 0,
    },
  };
}

// Tolerates legacy games/progress saved before the journal existed, and
// partially-shaped journals restored from disk.
export function ensureJournal(game, now = Date.now()) {
  if (!game.journal || typeof game.journal !== 'object') {
    game.journal = createJournal(now);
    return game.journal;
  }
  const j = game.journal;
  if (!Number.isFinite(j.startedAt)) j.startedAt = now;
  if (!Array.isArray(j.scenes)) j.scenes = [];
  if (!Array.isArray(j.entries)) j.entries = [];
  j.stats = { ...createJournal(now).stats, ...(j.stats || {}) };
  return j;
}

// Record one highlight. `stat` optionally bumps a counter by `amount`.
// Identical consecutive entries are dropped (resume/re-show safety).
export function logJournal(game, icon, text, { stat = null, amount = 1, now = Date.now() } = {}) {
  const j = ensureJournal(game, now);
  const clean = String(text ?? '').trim();
  if (clean) {
    const last = j.entries[j.entries.length - 1];
    if (!last || last.icon !== icon || last.text !== clean) {
      j.entries.push({ icon, text: clean, at: now });
      if (j.entries.length > MAX_ENTRIES) j.entries.splice(0, j.entries.length - MAX_ENTRIES);
    }
  }
  if (stat && stat in j.stats) j.stats[stat] += amount;
  return j;
}

// Record visiting a scene by a short title (first line of its text).
// Re-showing the current scene (resume, /solo re-entry) is not a new stop.
export function logScene(game, title, now = Date.now()) {
  const j = ensureJournal(game, now);
  const clean = sceneTitle(title);
  if (!clean) return j;
  if (j.scenes[j.scenes.length - 1] !== clean) {
    j.scenes.push(clean);
    if (j.scenes.length > MAX_SCENES) j.scenes.splice(0, j.scenes.length - MAX_SCENES);
  }
  return j;
}

// "🐉 **گنج اژدهای سرخ**\n📖 *فصل اول…*" -> "گنج اژدهای سرخ"
// Narrative first lines are truncated so the path stays one readable line.
export function sceneTitle(text, max = 48) {
  const first = String(text ?? '').split('\n').map((s) => s.trim()).find(Boolean) || '';
  const clean = esc(first)
    .replace(/^[^A-Za-z0-9\u0600-\u06FF«]+/u, '') // leading emoji/punctuation
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).trim()}…`;
}

function durationText(startedAt, now) {
  const mins = Math.max(0, Math.round((now - startedAt) / 60000));
  if (mins < 1) return 'کمتر از یک دقیقه';
  if (mins < 60) return `${mins} دقیقه`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} ساعت و ${m} دقیقه` : `${h} ساعت`;
}

// Build the end-of-campaign recap. `party` items:
// { name, level, hp, maxHp, isCompanion }. `finished` false = recap so
// far (e.g. /endgame or /summary mid-campaign).
export function formatCampaignSummary(game, { title = '', party = [], finished = true, now = Date.now() } = {}) {
  const j = ensureJournal(game, now);
  const s = j.stats;
  const lines = [];

  lines.push(finished
    ? `📜 **خلاصه‌ی کمپین${title ? ` «${esc(title)}»` : ''}**`
    : `📜 **خلاصه‌ی ماجرا تا اینجا${title ? ` — «${esc(title)}»` : ''}**`);
  lines.push(`⏱ مدت ماجرا: ${durationText(j.startedAt, now)}`);

  if (party.length) {
    lines.push('');
    lines.push('👥 **پارتی:**');
    for (const c of party) {
      lines.push(`${c.isCompanion ? '🤖' : '🧙'} **${esc(c.name)}** (سطح ${c.level ?? 1}) ${hpBar(c.hp, c.maxHp)} ${Math.max(0, c.hp)}/${c.maxHp}`);
    }
  }

  const stats = [];
  if (j.scenes.length) stats.push(`🏞 ${j.scenes.length} صحنه`);
  if (s.choices) stats.push(`🧭 ${s.choices} انتخاب`);
  if (s.checksPassed || s.checksFailed) stats.push(`🎲 چک موفق ${s.checksPassed} · ناموفق ${s.checksFailed}`);
  if (s.combatsWon || s.combatsLost) stats.push(`⚔️ نبرد برده ${s.combatsWon} · باخته ${s.combatsLost}`);
  if (s.deaths) stats.push(`💀 ${s.deaths} مرگ`);
  if (s.randomEvents) stats.push(`🌪 ${s.randomEvents} اتفاق ناگهانی`);
  if (s.rests) stats.push(`🌙 ${s.rests} استراحت`);
  if (s.loot) stats.push(`🎒 ${s.loot} لوت`);
  if (s.goldEach) stats.push(`🪙 هر نفر ${s.goldEach} طلا از لوت`);
  if (s.xpEach) stats.push(`✨ هر نفر ${s.xpEach} XP از نبردها`);
  if (stats.length) {
    lines.push('');
    lines.push(`📊 ${stats.join(' · ')}`);
  }

  if (j.scenes.length > 1) {
    lines.push('');
    // Long campaigns: show the start and the end of the road, not a wall.
    const path = j.scenes.length > 7
      ? [...j.scenes.slice(0, 3), `… (${j.scenes.length - 5} صحنه‌ی دیگه) …`, ...j.scenes.slice(-2)]
      : j.scenes;
    lines.push(`🗺 **مسیر:** ${path.map((t) => esc(t)).join(' ← ')}`);
  }

  if (j.entries.length) {
    lines.push('');
    lines.push('📌 **اتفاق‌های مهم:**');
    const shown = j.entries.slice(-SHOWN_ENTRIES);
    const hidden = j.entries.length - shown.length;
    if (hidden > 0) lines.push(`• …و ${hidden} اتفاق دیگه قبل از این‌ها`);
    for (const e of shown) lines.push(`${e.icon} ${e.text}`);
  } else {
    lines.push('');
    lines.push('📌 هنوز اتفاق خاصی ثبت نشده.');
  }

  if (finished) {
    lines.push('');
    lines.push('🏁 این قصه تموم شد؛ افسانه‌ش می‌مونه. با /newgame یه ماجرای تازه شروع کنید!');
  }
  return lines.join('\n');
}
