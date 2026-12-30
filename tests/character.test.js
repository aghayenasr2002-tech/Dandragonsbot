import test from 'node:test';
import assert from 'node:assert/strict';
import { abilityMod, awardXp, createCharacter, levelForXp } from '../src/character.js';
import { CLASSES, RACES } from '../src/data.js';

test('abilityMod follows D&D table', () => {
  assert.equal(abilityMod(1), -5);
  assert.equal(abilityMod(8), -1);
  assert.equal(abilityMod(10), 0);
  assert.equal(abilityMod(11), 0);
  assert.equal(abilityMod(18), 4);
  assert.equal(abilityMod(20), 5);
});

test('createCharacter applies racial bonuses and class HP', () => {
  const c = createCharacter({ userId: 1, name: 'تست', race: 'elf', cls: 'wizard' });
  for (const ab of ['str', 'dex', 'con', 'int', 'wis', 'cha']) {
    assert.equal(c.abilities[ab], c.rolls[ab].score + (RACES.elf.bonuses[ab] || 0));
    assert.ok(c.abilities[ab] >= 3 && c.abilities[ab] <= 20);
  }
  assert.equal(c.maxHp, Math.max(1, CLASSES.wizard.hitDie + abilityMod(c.abilities.con)));
  assert.equal(c.hp, c.maxHp);
  assert.equal(c.level, 1);
  assert.ok(c.ac >= CLASSES.wizard.acBase);
  assert.ok(c.inventory.length > 0);
});

test('createCharacter rejects bad race/class/name', () => {
  assert.throws(() => createCharacter({ userId: 1, name: 'x', race: 'orc', cls: 'wizard' }));
  assert.throws(() => createCharacter({ userId: 1, name: 'x', race: 'elf', cls: 'necromancer' }));
  assert.throws(() => createCharacter({ userId: 1, name: '  ', race: 'elf', cls: 'wizard' }));
});

test('XP thresholds and level-up grants HP', () => {
  assert.equal(levelForXp(0), 1);
  assert.equal(levelForXp(299), 1);
  assert.equal(levelForXp(300), 2);
  assert.equal(levelForXp(900), 3);
  const c = createCharacter({ userId: 2, name: 'قهرمان', race: 'human', cls: 'fighter' });
  const hpBefore = c.maxHp;
  const res = awardXp(c, 300);
  assert.equal(res.leveledUp, true);
  assert.equal(c.level, 2);
  assert.ok(c.maxHp > hpBefore);
  assert.equal(c.hp, c.maxHp);
  const res2 = awardXp(c, 10);
  assert.equal(res2.leveledUp, false);
});
