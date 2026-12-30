import { CLASSES, MONSTERS } from './data.js';
import { abilityMod, attackBonus } from './character.js';
import { roll } from './dice.js';
import { equippedWeapon } from './shop.js';
import { monsterVariant } from './random.js';
import { esc, hpBar } from './format.js';
import { isNamedBoss, personalName } from './flavor.js';

// Conditions: { poisoned: roundsLeft, stunned: roundsLeft, prone: roundsLeft }
export const CONDITION_FA = { poisoned: 'مسموم 🤢', stunned: 'گیج 💫', prone: 'افتاده ⬇️' };

export function applyCondition(combatant, condition, rounds = 2) {
  if (!combatant.conditions) combatant.conditions = {};
  combatant.conditions[condition] = Math.max(combatant.conditions[condition] || 0, rounds);
}
export function tickConditions(combatant) {
  if (!combatant.conditions) return [];
  const expired = [];
  for (const [k, v] of Object.entries(combatant.conditions)) {
    if (v <= 1) { delete combatant.conditions[k]; expired.push(k); }
    else combatant.conditions[k] = v - 1;
  }
  return expired;
}
export const hasCondition = (c, k) => Boolean(c.conditions?.[k]);

// Build combatants from party characters + monster keys.
export function startCombat(characters, monsterKeys, rng = Math.random, { variants = true } = {}) {
  const combatants = [];
  for (const c of characters) {
    const init = roll('1d20', { rng }).total + abilityMod(c.abilities.dex);
    combatants.push({
      kind: 'player', userId: c.userId, characterId: c.id, name: c.name,
      isCompanion: Boolean(c.isCompanion), healer: Boolean(c.healer), level: c.level || 1,
      initiative: init, hp: c.hp, maxHp: c.maxHp, ac: c.ac + (c.tempAc || 0),
      conditions: { ...(c.conditions || {}) },
      deathSaves: { success: 0, fail: 0 }, stable: false, dead: false,
    });
  }
  monsterKeys.forEach((key, i) => {
    const m = MONSTERS[key];
    if (!m) throw new Error(`هیولای نامعتبر: ${key}`);
    const init = roll('1d20', { rng }).total + abilityMod(m.dex);
    const variant = variants ? monsterVariant(key, rng) : null;
    combatants.push({
      kind: 'monster', key, id: `${key}-${i + 1}`,
      // Display name assigned below, after initiative/variant rolls, so
      // naming never perturbs the dice sequence. No numbering, ever:
      // every enemy is somebody — فرقه‌گرا «کریمِ خنجر».
      name: m.fa, variantEpithet: variant?.epithet || null,
      initiative: init,
      hp: variant ? variant.hp : m.hp, maxHp: variant ? variant.hp : m.hp,
      ac: variant ? variant.ac : m.ac,
      attackBonus: variant ? variant.attackBonus : m.attackBonus,
      damage: variant ? variant.damage : m.damage,
      xp: variant ? variant.xp : m.xp,
      conditions: {}, saveBonus: m.saveBonus ?? 0, boss: Boolean(m.boss), phase2: false,
    });
  });
  // Personal names, unique within this combat. Bosses / named bosses keep
  // their proper name (variant stats still apply, only the name is kept).
  const usedNames = new Set();
  for (const c of combatants) {
    if (c.kind !== 'monster') continue;
    const m = MONSTERS[c.key];
    if (isNamedBoss(c.key, m)) { c.name = m.fa; continue; }
    c.personalName = personalName(c.key, rng, usedNames);
    c.name = c.variantEpithet
      ? `${m.fa} ${c.variantEpithet} «${c.personalName}»`
      : `${m.fa} «${c.personalName}»`;
  }
  combatants.sort((a, b) => b.initiative - a.initiative);
  return { combatants, turnIndex: 0, round: 1, log: [] };
}

export const alive = (c) => c.hp > 0 && !c.dead;
export const isDown = (c) => c.kind === 'player' && c.hp <= 0 && !c.dead && !c.stable;
export const current = (combat) => combat.combatants[combat.turnIndex];

export function combatStatus(combat) {
  if (!combat) return 'کامبتی در جریان نیست.';
  const lines = combat.combatants.map((c, i) => {
    const marker = i === combat.turnIndex ? '👉' : '·';
    const icon = c.kind === 'monster' ? (c.boss ? '👑' : '👹') : '🧙';
    let hp;
    if (c.dead || (c.kind === 'monster' && c.hp <= 0)) hp = '💀';
    else if (c.kind === 'player' && c.hp <= 0) hp = c.stable ? '😴 بیهوش' : `🆘 افتاده ✅${c.deathSaves.success}/❌${c.deathSaves.fail}`;
    else hp = `${hpBar(c.hp, c.maxHp)} ${c.hp}/${c.maxHp}`;
    const conds = Object.keys(c.conditions || {}).map((k) => CONDITION_FA[k] || k).join(' ');
    return `${marker} ${icon} **${esc(c.name)}** ${hp}${conds ? ' ' + conds : ''}`;
  });
  return `⚔️ **راند ${combat.round}**\n${lines.join('\n')}`;
}

// One attack. attacker: {name, bonus, damageExpr, conditions?}; target: combatant.
export function resolveAttack(attacker, target, rng = Math.random, opts = {}) {
  let advantage = Boolean(opts.advantage);
  let disadvantage = Boolean(opts.disadvantage);
  if (hasCondition(attacker, 'poisoned')) disadvantage = true;
  if (hasCondition(target, 'prone') || hasCondition(target, 'stunned')) advantage = true;
  if (advantage && disadvantage) { advantage = false; disadvantage = false; }
  const atk = roll('1d20', { rng, advantage, disadvantage });
  const natural = atk.kept[0];
  const crit = natural === 20;
  const fumble = natural === 1;
  const total = atk.total + attacker.bonus;
  const hit = crit || (!fumble && total >= target.ac);
  let damage = 0;
  if (hit) {
    damage = roll(attacker.damageExpr, { rng }).total;
    if (crit) damage += roll(attacker.damageExpr, { rng }).kept.reduce((a, b) => a + b, 0);
    damage = Math.max(0, damage);
    const wasDown = target.kind === 'player' && target.hp <= 0;
    target.hp = Math.max(0, target.hp - damage);
    if (wasDown && damage > 0) target.deathSaves.fail = Math.min(3, target.deathSaves.fail + (crit ? 2 : 1));
    if (target.hp === 0 && target.kind === 'player' && damage >= target.maxHp) target.dead = true; // massive damage
  }
  return { hit, crit, fumble, natural, attackTotal: total, damage, targetHp: target.hp, killed: hit && target.hp === 0, advantage, disadvantage };
}

// Death saving throw for a downed player. Returns outcome text data.
export function deathSave(combatant, rng = Math.random) {
  const r = roll('1d20', { rng });
  const natural = r.rolls[0];
  let outcome;
  if (natural === 20) {
    combatant.hp = 1; combatant.deathSaves = { success: 0, fail: 0 }; outcome = 'revived';
  } else if (natural === 1) {
    combatant.deathSaves.fail = Math.min(3, combatant.deathSaves.fail + 2); outcome = 'fail2';
  } else if (natural >= 10) {
    combatant.deathSaves.success += 1; outcome = 'success';
  } else {
    combatant.deathSaves.fail += 1; outcome = 'fail';
  }
  if (combatant.deathSaves.success >= 3) { combatant.stable = true; outcome = 'stable'; }
  if (combatant.deathSaves.fail >= 3) { combatant.dead = true; outcome = 'dead'; }
  return { natural, outcome, success: combatant.deathSaves.success, fail: combatant.deathSaves.fail };
}

export function healCombatant(combatant, amount) {
  const before = combatant.hp;
  combatant.hp = Math.min(combatant.maxHp, combatant.hp + Math.max(0, amount));
  if (combatant.hp > 0) {
    combatant.deathSaves = { success: 0, fail: 0 };
    combatant.stable = false;
  }
  return combatant.hp - before;
}

export function playerAttacker(character) {
  const cls = CLASSES[character.cls];
  const weapon = equippedWeapon(character) || cls.weapon;
  const primaryMod = abilityMod(character.abilities[cls.primary]);
  const dmg = weapon.damage + (primaryMod >= 0 ? `+${primaryMod}` : `${primaryMod}`);
  return { name: character.name, bonus: attackBonus(character), damageExpr: dmg, conditions: character.conditions || {} };
}

export function monsterAttacker(combatant) {
  const m = MONSTERS[combatant.key];
  return {
    name: combatant.name,
    bonus: combatant.attackBonus ?? m.attackBonus,
    damageExpr: combatant.damage || m.damage,
    conditions: combatant.conditions || {},
  };
}

function takesTurn(c) {
  if (c.kind === 'monster') return c.hp > 0;
  return !c.dead && !c.stable; // downed players roll death saves
}

// Advance to next combatant who takes a turn; null if combat over.
export function nextTurn(combat) {
  if (combatOver(combat)) return null;
  for (let steps = 0; steps < combat.combatants.length; steps++) {
    combat.turnIndex += 1;
    if (combat.turnIndex >= combat.combatants.length) { combat.turnIndex = 0; combat.round += 1; }
    if (takesTurn(current(combat))) return current(combat);
  }
  return null;
}

export function combatOver(combat) {
  const playersStanding = combat.combatants.some((c) => c.kind === 'player' && alive(c));
  const monstersAlive = combat.combatants.some((c) => c.kind === 'monster' && c.hp > 0);
  return !playersStanding || !monstersAlive;
}

export function combatResult(combat) {
  const playersStanding = combat.combatants.some((c) => c.kind === 'player' && alive(c));
  const monstersAlive = combat.combatants.some((c) => c.kind === 'monster' && c.hp > 0);
  if (!monstersAlive && playersStanding) return 'victory';
  if (!playersStanding && monstersAlive) return 'defeat';
  if (!monstersAlive && !playersStanding) return 'defeat';
  return null;
}

export function totalMonsterXp(combat) {
  return combat.combatants.filter((c) => c.kind === 'monster')
    .reduce((sum, c) => sum + (c.xp ?? MONSTERS[c.key].xp), 0);
}
