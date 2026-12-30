// Dice parsing and rolling. Supports "1d20+3", "2d6", "d20", "4d6-1",
// and advantage/disadvantage for a single d20.
export function parseDice(expr) {
  if (typeof expr !== 'string') return null;
  const m = expr.trim().toLowerCase().replace(/\s+/g, '').match(/^(\d*)d(\d+)([+-]\d+)?$/);
  if (!m) return null;
  const count = m[1] === '' ? 1 : Number(m[1]);
  const sides = Number(m[2]);
  const modifier = m[3] ? Number(m[3]) : 0;
  if (count < 1 || count > 100 || sides < 2 || sides > 1000 || Math.abs(modifier) > 1000) return null;
  return { count, sides, modifier };
}

export function rollDie(sides, rng = Math.random) {
  return 1 + Math.floor(rng() * sides);
}

export function roll(expr, { rng = Math.random, advantage = false, disadvantage = false } = {}) {
  const parsed = typeof expr === 'string' ? parseDice(expr) : expr;
  if (!parsed) throw new Error(`تاس نامعتبر: ${expr}`);
  const { count, sides, modifier } = parsed;
  let rolls = Array.from({ length: count }, () => rollDie(sides, rng));
  let kept = rolls;
  let mode = 'normal';
  if ((advantage || disadvantage) && count === 1 && sides === 20) {
    const second = rollDie(20, rng);
    rolls = [rolls[0], second];
    mode = advantage ? 'advantage' : 'disadvantage';
    kept = [advantage ? Math.max(...rolls) : Math.min(...rolls)];
  }
  const total = kept.reduce((a, b) => a + b, 0) + modifier;
  return { rolls, kept, modifier, total, mode, count, sides };
}

export function formatRoll(result, label = '') {
  const dicePart = result.mode === 'normal'
    ? `[${result.rolls.join(', ')}]`
    : `[${result.rolls.join(', ')}] ← ${result.kept[0]}`;
  const modPart = result.modifier ? ` ${result.modifier > 0 ? '+' : '−'} ${Math.abs(result.modifier)}` : '';
  const modeFa = result.mode === 'advantage' ? ' (Advantage)' : result.mode === 'disadvantage' ? ' (Disadvantage)' : '';
  return `🎲 ${label ? label + ': ' : ''}${result.count}d${result.sides}${modeFa} ${dicePart}${modPart} = **${result.total}**`;
}

// 4d6 drop lowest — classic ability score generation.
export function rollAbilityScore(rng = Math.random) {
  const rolls = Array.from({ length: 4 }, () => rollDie(6, rng)).sort((a, b) => a - b);
  return { rolls, dropped: rolls[0], score: rolls[1] + rolls[2] + rolls[3] };
}
