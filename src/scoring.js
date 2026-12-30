// Competitive contribution scoring (opt-in per campaign via
// `competitive: true` in the campaign registry; currently only the
// brothel-quarter comedy). Whoever tried hardest wins — exactly one
// winner, ties settled by a sudden-death performance roll-off.
import { roll } from './dice.js';

export const SCORE_POINTS = {
  damagePerHp: 1,      // per HP of damage dealt to monsters
  killingBlow: 10,
  crit: 3,
  skillCheck: 8,       // successful scene skill check
  flirtBonus: 4,       // extra when the check is persuasion/deception/performance
  braveAttempt: 3,     // attempting a risky choice (DC >= 14), win or lose
  braveSuccess: 5,     // extra for succeeding at it
  healPerHp: 1,        // per HP healed on an ally (not yourself)
  revive: 8,           // bringing a downed ally back
  deathSave: 2,        // successful death save — refusing to die is effort too
};

export const FLIRT_SKILLS = ['persuasion', 'deception', 'performance'];
export const RISKY_DC = 14;

export function ensureScores(game) {
  if (!game.scores || typeof game.scores !== 'object') game.scores = {};
  return game.scores;
}

export function registerScorer(game, userId, name) {
  const scores = ensureScores(game);
  const key = String(userId);
  if (!scores[key]) {
    scores[key] = {
      userId, name: name || `بازیکن ${userId}`, total: 0,
      damage: 0, kills: 0, checks: 0, healing: 0, bravery: 0, flirt: 0,
    };
  } else if (name) scores[key].name = name;
  return scores[key];
}

export function addScore(game, userId, name, category, points) {
  const entry = registerScorer(game, userId, name);
  if (!points) return entry.total;
  entry.total += points;
  if (category in entry) entry[category] += points;
  return entry.total;
}

// Convenience scorers used by the bot hooks.
export function scoreDamage(game, userId, name, { damage = 0, killed = false, crit = false } = {}) {
  let points = Math.max(0, damage) * SCORE_POINTS.damagePerHp;
  if (killed) points += SCORE_POINTS.killingBlow;
  if (crit && damage > 0) points += SCORE_POINTS.crit;
  if (killed) registerScorer(game, userId, name).kills += 1;
  return addScore(game, userId, name, 'damage', points);
}

export function scoreSkillCheck(game, userId, name, { skill, dc = 10, success } = {}) {
  let points = 0;
  if (dc >= RISKY_DC) points += addScore(game, userId, name, 'bravery', SCORE_POINTS.braveAttempt);
  if (success) {
    points += addScore(game, userId, name, 'checks', SCORE_POINTS.skillCheck);
    if (FLIRT_SKILLS.includes(skill)) points += addScore(game, userId, name, 'flirt', SCORE_POINTS.flirtBonus);
    if (dc >= RISKY_DC) points += addScore(game, userId, name, 'bravery', SCORE_POINTS.braveSuccess);
  }
  return points;
}

export function scoreHealing(game, userId, name, { healed = 0, revived = false, self = false } = {}) {
  if (self) return 0; // healing yourself is survival, not showing off
  let points = Math.max(0, healed) * SCORE_POINTS.healPerHp;
  if (revived) points += SCORE_POINTS.revive;
  return addScore(game, userId, name, 'healing', points);
}

export function leaderboard(game) {
  return Object.values(ensureScores(game))
    .sort((a, b) => b.total - a.total || String(a.name).localeCompare(String(b.name)));
}

export function formatLeaderboard(game, esc = (s) => s) {
  const rows = leaderboard(game);
  if (!rows.length) return '🏆 **جدول رقابت** — هنوز امتیازی ثبت نشده.';
  const medals = ['🥇', '🥈', '🥉'];
  const lines = rows.map((r, i) =>
    `${medals[i] || '•'} **${esc(r.name)}**: ${r.total} امتیاز` +
    ` (دمیج ${r.damage}، کشتن ${r.kills}، چک ${r.checks}، درمان ${r.healing}، شجاعت ${r.bravery}، دلربایی ${r.flirt})`);
  return `🏆 **جدول رقابت — کی بیشتر تلاش کرده؟**\n${lines.join('\n')}`;
}

// Exactly one winner. participants: [{ userId, name, chaMod }] — chaMod is
// used for the sudden-death performance/persuasion roll-off on a tie.
export function determineWinner(game, participants, rng = Math.random) {
  for (const p of participants) registerScorer(game, p.userId, p.name);
  const rows = leaderboard(game)
    .filter((r) => participants.some((p) => p.userId === r.userId));
  if (!rows.length) return null;
  const top = rows[0].total;
  const tied = rows.filter((r) => r.total === top);
  if (tied.length === 1) {
    return { winner: tied[0], tied: [], rolloff: [], leaderboard: rows };
  }
  // Sudden death: tied players roll 1d20 + CHA (performance/persuasion);
  // repeat among those still tied until exactly one remains.
  const rolloff = [];
  let contenders = tied.map((r) => ({
    entry: r,
    chaMod: participants.find((p) => p.userId === r.userId)?.chaMod || 0,
  }));
  for (let round = 1; round <= 20 && contenders.length > 1; round++) {
    const results = contenders.map((c) => {
      const r = roll(`1d20${c.chaMod >= 0 ? '+' : ''}${c.chaMod}`, { rng });
      return { ...c, natural: r.rolls[0], total: r.total, round };
    });
    rolloff.push(...results.map(({ entry, natural, total }) => ({
      userId: entry.userId, name: entry.name, natural, total, round,
    })));
    const best = Math.max(...results.map((r) => r.total));
    contenders = results.filter((r) => r.total === best);
  }
  return { winner: contenders[0].entry, tied, rolloff, leaderboard: rows };
}

export const CONSOLATIONS = [
  'یک دسته گل پژمرده و عنوان «خواستگار افتخاری» گرفت 🌹',
  'مادام فیروزه صورتحساب شام همه را به او داد 🧾',
  'طوطی محله تا یک ماه اسمش را با فحش صدا می‌زند 🦜',
  'یک شب نگهبانی دم در عمارت نصیبش شد، با چای مجانی ☕',
  'شاعر محله برایش یک غزل سوزناک گفت؛ همه گریه کردند، خودش بیشتر 😭',
  'عنوان «قهرمان دوم» و یک صندلی رزرو در کافه‌ی سر کوچه گرفت 🪑',
];
