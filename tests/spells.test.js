import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CLASS_SPELLS, SPELLS, castSpell, ensureSpellState, knownSpells, longRest,
  maxSpellLevelFor, remainingSlots, shortRest, spellAttackBonus, spellSaveDc,
  spellSlotsFor,
} from '../src/spells.js';

// Deterministic rng: yields the given values in order (then repeats last).
const seq = (...values) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

const makeChar = (overrides = {}) => ({
  userId: 1, name: 'قهرمان', race: 'human', cls: 'wizard', level: 1, xp: 0,
  abilities: { str: 10, dex: 14, con: 14, int: 16, wis: 12, cha: 10 },
  maxHp: 20, hp: 20, ac: 14, inventory: [], gold: 100,
  ...overrides,
});
const target = (overrides = {}) => ({ name: 'گابلین', hp: 30, maxHp: 30, ac: 12, ...overrides });

test('spell slot tables: full caster, half caster, non-caster', () => {
  assert.deepEqual(spellSlotsFor('wizard', 1), [2, 0, 0]);
  assert.deepEqual(spellSlotsFor('cleric', 3), [4, 2, 0]);
  assert.deepEqual(spellSlotsFor('wizard', 5), [4, 3, 2]);
  assert.deepEqual(spellSlotsFor('wizard', 10), [4, 3, 3]);
  assert.deepEqual(spellSlotsFor('ranger', 1), [0, 0, 0]); // half caster: from level 2
  assert.deepEqual(spellSlotsFor('ranger', 2), [2, 0, 0]);
  assert.deepEqual(spellSlotsFor('ranger', 5), [4, 2, 0]);
  assert.deepEqual(spellSlotsFor('ranger', 9), [4, 3, 2]);
  assert.deepEqual(spellSlotsFor('fighter', 10), [0, 0, 0]);
  assert.deepEqual(spellSlotsFor('barbarian', 5), [0, 0, 0]);
  assert.deepEqual(spellSlotsFor('wizard', 99), [4, 3, 3]); // clamped
  assert.equal(maxSpellLevelFor('wizard', 1), 1);
  assert.equal(maxSpellLevelFor('wizard', 5), 3);
  assert.equal(maxSpellLevelFor('ranger', 1), 0);
});

test('catalog and CLASS_SPELLS are consistent', () => {
  for (const key of ['fire_bolt', 'ray_of_frost', 'sacred_flame', 'guidance',
    'magic_missile', 'shield', 'cure_wounds', 'healing_word', 'guiding_bolt',
    'hold_person', 'poison_spray', 'scorching_ray', 'prayer_of_healing',
    'fireball', 'lightning_bolt', 'spirit_guardians', 'hunters_mark', 'entangle']) {
    assert.ok(SPELLS[key], `missing spell ${key}`);
    assert.ok(SPELLS[key].fa && SPELLS[key].desc);
  }
  assert.ok(CLASS_SPELLS.wizard.includes('fireball'));
  assert.ok(CLASS_SPELLS.cleric.includes('cure_wounds'));
  assert.ok(CLASS_SPELLS.ranger.includes('cure_wounds'));
  assert.ok(CLASS_SPELLS.ranger.includes('hunters_mark'));
  assert.equal(CLASS_SPELLS.fighter, undefined);
});

test('knownSpells gates by class and unlocked spell level', () => {
  const wiz1 = knownSpells(makeChar({ level: 1 }));
  assert.ok(wiz1.includes('fire_bolt')); // cantrip
  assert.ok(wiz1.includes('magic_missile'));
  assert.ok(!wiz1.includes('fireball')); // level 3 not unlocked
  assert.ok(!wiz1.includes('cure_wounds')); // wrong class
  assert.ok(knownSpells(makeChar({ level: 5 })).includes('fireball'));
  assert.deepEqual(knownSpells(makeChar({ cls: 'fighter', level: 10 })), []);
  assert.deepEqual(knownSpells(makeChar({ cls: 'ranger', level: 1 })), []);
  const ranger2 = knownSpells(makeChar({ cls: 'ranger', level: 2 }));
  assert.ok(ranger2.includes('hunters_mark') && ranger2.includes('entangle'));
});

test('save DC and spell attack bonus use casting ability + proficiency', () => {
  const wiz5 = makeChar({ level: 5, abilities: { str: 10, dex: 14, con: 14, int: 18, wis: 12, cha: 10 } });
  assert.equal(spellSaveDc(wiz5), 8 + 3 + 4);
  assert.equal(spellAttackBonus(wiz5), 3 + 4);
  const ranger = makeChar({ cls: 'ranger', level: 2, abilities: { str: 10, dex: 18, con: 14, int: 10, wis: 14, cha: 10 } });
  assert.equal(spellSaveDc(ranger), 8 + 2 + 2); // WIS, not DEX
});

test('ensureSpellState is idempotent and preserves existing state', () => {
  const c = makeChar();
  ensureSpellState(c);
  assert.deepEqual(c.spellSlotsUsed, [0, 0, 0]);
  assert.equal(c.hitDiceUsed, 0);
  c.spellSlotsUsed[0] = 1;
  ensureSpellState(c);
  assert.deepEqual(c.spellSlotsUsed, [1, 0, 0]);
});

test('casting a leveled spell deducts a slot and applies damage (auto-hit)', () => {
  const c = makeChar({ level: 1 });
  const t = target();
  const res = castSpell(c, 'magic_missile', { target: t, rng: seq(0.99) }); // 3d4 max = 12, +3
  assert.equal(res.ok, true);
  assert.equal(res.damage, 15);
  assert.equal(t.hp, 15);
  assert.deepEqual(c.spellSlotsUsed, [1, 0, 0]);
  assert.deepEqual(remainingSlots(c), [1, 0, 0]);
});

test('cantrips are free and attack rolls respect AC', () => {
  const c = makeChar({ level: 1 }); // int 16, prof 2 -> +5
  const t = target({ ac: 12 });
  const hit = castSpell(c, 'fire_bolt', { target: t, rng: seq(0.5, 0.5) }); // d20=11+5=16, 1d10=6
  assert.equal(hit.ok, true);
  assert.equal(hit.hit, true);
  assert.equal(hit.damage, 6);
  assert.equal(t.hp, 24);
  assert.deepEqual(c.spellSlotsUsed, [0, 0, 0]); // no slot spent

  const miss = castSpell(c, 'fire_bolt', { target: target({ ac: 30 }), rng: seq(0.5) });
  assert.equal(miss.ok, true);
  assert.equal(miss.hit, false);
  assert.equal(miss.damage, 0);
});

test('failed casts do not deduct slots: unknown, wrong class, no slot, no target', () => {
  const c = makeChar({ level: 1 });
  assert.equal(castSpell(c, 'nope', { target: target() }).ok, false);
  assert.equal(castSpell(c, 'cure_wounds', {}).ok, false); // wizard can't
  assert.equal(castSpell(c, 'fireball', { target: target() }).ok, false); // not unlocked
  assert.equal(castSpell(c, 'magic_missile', {}).ok, false); // needs target
  assert.deepEqual(c.spellSlotsUsed, [0, 0, 0]);

  const fighter = makeChar({ cls: 'fighter', level: 5 });
  assert.equal(castSpell(fighter, 'fire_bolt', { target: target() }).ok, false);

  // Burn both 1st-level slots, third cast fails without going negative.
  castSpell(c, 'magic_missile', { target: target(), rng: seq(0.5) });
  castSpell(c, 'magic_missile', { target: target(), rng: seq(0.5) });
  const third = castSpell(c, 'magic_missile', { target: target(), rng: seq(0.5) });
  assert.equal(third.ok, false);
  assert.match(third.reason, /اسلات/);
  assert.deepEqual(c.spellSlotsUsed, [2, 0, 0]);
});

test('heal spells cap at maxHp, add casting mod, and revive from 0', () => {
  const cleric = makeChar({
    cls: 'cleric', level: 3,
    abilities: { str: 10, dex: 10, con: 14, int: 10, wis: 16, cha: 10 },
  }); // wis mod +3
  const ally = { name: 'هم‌رزمی', hp: 19, maxHp: 20, ac: 15 };
  const res = castSpell(cleric, 'cure_wounds', { target: ally, rng: seq(0.99) }); // 8+3=11 rolled
  assert.equal(res.ok, true);
  assert.equal(res.healing, 1); // capped
  assert.equal(ally.hp, 20);

  const down = { name: 'افتاده', hp: 0, maxHp: 20, ac: 15 };
  const revive = castSpell(cleric, 'healing_word', { target: down, rng: seq(0.99) }); // 4+3
  assert.equal(revive.healing, 7);
  assert.equal(revive.revived, true);
  assert.equal(down.hp, 7);

  // No target -> self.
  cleric.hp = 5;
  const self = castSpell(cleric, 'cure_wounds', { rng: seq(0) }); // 1+3
  assert.equal(self.healing, 4);
  assert.equal(cleric.hp, 9);
});

test('save spells: half damage on success, condition only on failure', () => {
  const wiz5 = makeChar({ level: 5, abilities: { str: 10, dex: 14, con: 14, int: 18, wis: 12, cha: 10 } });
  assert.equal(spellSaveDc(wiz5), 15);
  const tough = target({ hp: 100, maxHp: 100, saveBonus: 10 });
  const saved = castSpell(wiz5, 'fireball', { target: tough, rng: seq(0.5) }); // save 11+10, 8d6=32 -> 16
  assert.equal(saved.damage, 16);
  assert.equal(tough.hp, 84);
  assert.deepEqual(wiz5.spellSlotsUsed, [0, 0, 1]);

  const weak = target({ saveBonus: 0 });
  const held = castSpell(wiz5, 'hold_person', { target: weak, rng: seq(0) }); // save roll 1
  assert.equal(held.ok, true);
  assert.equal(held.condition, 'stunned');
  assert.ok(weak.conditions.stunned >= 1);

  const resisted = target({ saveBonus: 20 });
  const noHold = castSpell(wiz5, 'hold_person', { target: resisted, rng: seq(0.5) });
  assert.equal(noHold.condition, null);
  assert.equal(resisted.conditions?.stunned, undefined);
});

test('utility spells: shield sets tempAc, guidance/hunters_mark need no slot check bypass', () => {
  const c = makeChar({ level: 1 });
  const res = castSpell(c, 'shield');
  assert.equal(res.ok, true);
  assert.equal(c.tempAc, 5);
  assert.deepEqual(c.spellSlotsUsed, [1, 0, 0]);

  const cleric = makeChar({ cls: 'cleric', level: 1 });
  assert.equal(castSpell(cleric, 'guidance').ok, true);
  assert.deepEqual(cleric.spellSlotsUsed, [0, 0, 0]); // cantrip

  const ranger = makeChar({ cls: 'ranger', level: 2 });
  const mark = castSpell(ranger, 'hunters_mark', { target: target() });
  assert.equal(mark.ok, true);
  assert.equal(ranger.huntersMark, 'گابلین');
});

test('long rest restores HP, slots, hit dice and clears temp state', () => {
  const c = makeChar({ level: 3, hp: 4 });
  ensureSpellState(c);
  c.spellSlotsUsed = [4, 2, 0];
  c.hitDiceUsed = 2;
  c.tempAc = 5;
  c.conditions = { poisoned: 2 };
  const res = longRest(c);
  assert.equal(res.ok, true);
  assert.equal(c.hp, c.maxHp);
  assert.deepEqual(c.spellSlotsUsed, [0, 0, 0]);
  assert.equal(c.hitDiceUsed, 0);
  assert.equal(c.tempAc, undefined);
  assert.deepEqual(c.conditions, {});
  assert.deepEqual(res.spellSlots, [4, 2, 0]);
});

test('short rest spends a hit die, heals hitDie + CON, and runs out', () => {
  const c = makeChar({ cls: 'fighter', level: 2, hp: 5, maxHp: 30 }); // hitDie 10, con 14 (+2)
  const res = shortRest(c, seq(0.99)); // roll 10 + 2
  assert.equal(res.ok, true);
  assert.equal(res.healed, 12);
  assert.equal(c.hp, 17);
  assert.equal(res.hitDiceLeft, 1);

  const capped = shortRest(c, { rng: seq(0.99) }); // would heal 12, only 13 missing... 17+12=29
  assert.equal(capped.ok, true);
  assert.equal(c.hp, 29);
  assert.equal(capped.hitDiceLeft, 0);

  const empty = shortRest(c, seq(0.99));
  assert.equal(empty.ok, false);
  assert.equal(empty.hitDiceLeft, 0);
  assert.equal(c.hp, 29); // unchanged
});

test('short rest does not spend a die at full HP', () => {
  const c = makeChar({ level: 3, hp: 20, maxHp: 20 });
  const res = shortRest(c, seq(0.99));
  assert.equal(res.ok, false);
  assert.equal(c.hitDiceUsed, 0);
  assert.equal(res.hitDiceLeft, 3);
});
