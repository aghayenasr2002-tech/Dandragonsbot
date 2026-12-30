import test from 'node:test';
import assert from 'node:assert/strict';
import { startCombat } from '../src/combat.js';
import { createCharacter } from '../src/character.js';
import { rollRandomEvent, seededRng } from '../src/random.js';
import { MONSTERS } from '../src/data.js';
import {
  checkFlavor, entranceLine, hitVerb, isNamedBoss, lootFlavor,
  missLine, personalName, trapFlavor, victoryLine,
} from '../src/flavor.js';

const hero = () => createCharacter({ userId: 1, name: 'قهرمان', race: 'human', cls: 'fighter' });
const monstersOf = (combat) => combat.combatants.filter((c) => c.kind === 'monster');
// Numbering like «فرقه‌گرا ۱» / «گابلین 2» must never come back.
const NUMBERED = /\s[0-9۰-۹]+\s*$/;

test('enemies get personal names, never numbers, unique within a combat', () => {
  const keys = [
    ...Array(8).fill('cultist'),
    ...Array(6).fill('goblin'),
    ...Array(4).fill('skeleton'),
    'wolf', 'wolf', 'tavern_thug', 'tavern_thug',
  ];
  const combat = startCombat([hero()], keys, seededRng(42));
  const monsters = monstersOf(combat);
  assert.equal(monsters.length, keys.length);
  const names = monsters.map((m) => m.name);
  assert.equal(new Set(names).size, names.length, `names not unique: ${names.join(' | ')}`);
  for (const m of monsters) {
    assert.ok(!NUMBERED.test(m.name), `numbered enemy name: ${m.name}`);
    assert.ok(m.personalName, `${m.name} has no personal name`);
    assert.ok(m.name.includes(`«${m.personalName}»`), m.name);
    assert.ok(m.name.startsWith(MONSTERS[m.key].fa), m.name);
  }
});

test('enemy naming is deterministic with the combat rng', () => {
  const keys = ['cultist', 'cultist', 'cultist', 'goblin', 'goblin'];
  const a = monstersOf(startCombat([hero()], keys, seededRng(7))).map((m) => m.name).sort();
  const b = monstersOf(startCombat([hero()], keys, seededRng(7))).map((m) => m.name).sort();
  assert.deepEqual(a, b);
});

test('bosses and named bosses keep their proper names', () => {
  const combat = startCombat([hero()], ['ash_lord', 'tavern_keeper_boss', 'cultist'], seededRng(3));
  const byKey = Object.fromEntries(monstersOf(combat).map((m) => [m.key, m]));
  assert.equal(byKey.ash_lord.name, MONSTERS.ash_lord.fa);
  assert.equal(byKey.tavern_keeper_boss.name, MONSTERS.tavern_keeper_boss.fa);
  assert.ok(isNamedBoss('ash_lord', MONSTERS.ash_lord));
  assert.ok(!isNamedBoss('cultist', MONSTERS.cultist));
});

test('variants combine epithet + personal name, still no numbers', () => {
  let sawVariant = false;
  for (let seed = 1; seed < 60 && !sawVariant; seed++) {
    const combat = startCombat([hero()], Array(5).fill('goblin'), seededRng(seed));
    for (const m of monstersOf(combat)) {
      assert.ok(!NUMBERED.test(m.name), m.name);
      if (m.variantEpithet) {
        sawVariant = true;
        assert.ok(m.name.includes(m.variantEpithet), m.name);
        assert.ok(m.name.includes(`«${m.personalName}»`), m.name);
      }
    }
  }
  assert.ok(sawVariant, 'expected at least one variant goblin across seeds');
});

test('personalName stays unique far beyond pool size, without digits', () => {
  const used = new Set();
  const rng = seededRng(99);
  for (let i = 0; i < 80; i++) {
    const name = personalName('cultist', rng, used);
    assert.ok(!/[0-9۰-۹]/.test(name), name);
  }
  assert.equal(used.size, 80);
});

test('flavor pickers rotate without immediate repeats and stay non-empty', () => {
  const hits = Array.from({ length: 8 }, () => hitVerb());
  for (let i = 1; i < hits.length; i++) assert.notEqual(hits[i], hits[i - 1]);
  for (const line of [missLine(), checkFlavor(true), checkFlavor(false),
    lootFlavor(), trapFlavor(true), trapFlavor(false), victoryLine()]) {
    assert.ok(line && line.trim(), 'flavor line must be non-empty');
  }
});

test('entrance line names every enemy', () => {
  const line = entranceLine(['فرقه‌گرا «کریمِ خنجر»', 'گابلین «پشمک»'], 'cult', seededRng(1));
  assert.ok(line.includes('کریمِ خنجر'), line);
  assert.ok(line.includes('پشمک'), line);
});

test('wandering combat intro names the monster types', () => {
  let saw = false;
  for (let seed = 1; seed < 200 && !saw; seed++) {
    const ev = rollRandomEvent({ partyLevel: 1, partySize: 2, rng: seededRng(seed), chance: 1 });
    if (ev.type !== 'combat') continue;
    saw = true;
    assert.ok(ev.text.trim());
    for (const k of new Set(ev.monsters)) {
      assert.ok(ev.text.includes(MONSTERS[k].fa), `${ev.text} should name ${MONSTERS[k].fa}`);
    }
  }
  assert.ok(saw, 'expected a wandering combat event across seeds');
});
