import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDice, roll, rollAbilityScore } from '../src/dice.js';

test('parseDice accepts valid expressions', () => {
  assert.deepEqual(parseDice('1d20+3'), { count: 1, sides: 20, modifier: 3 });
  assert.deepEqual(parseDice('2d6'), { count: 2, sides: 6, modifier: 0 });
  assert.deepEqual(parseDice('d20'), { count: 1, sides: 20, modifier: 0 });
  assert.deepEqual(parseDice('4d6-1'), { count: 4, sides: 6, modifier: -1 });
  assert.deepEqual(parseDice(' 1D20 + 3 '), { count: 1, sides: 20, modifier: 3 });
});

test('parseDice rejects invalid expressions', () => {
  for (const bad of ['', 'abc', '1d', 'd', '0d6', '1d1', '101d6', '1d20+1001', '1x20', null, 42]) {
    assert.equal(parseDice(bad), null, String(bad));
  }
});

test('roll totals stay within bounds', () => {
  for (let i = 0; i < 500; i++) {
    const r = roll('2d6+3');
    assert.ok(r.total >= 5 && r.total <= 15, `total ${r.total}`);
    assert.equal(r.rolls.length, 2);
    assert.ok(r.rolls.every((d) => d >= 1 && d <= 6));
  }
  for (let i = 0; i < 200; i++) {
    const r = roll('1d20-2');
    assert.ok(r.total >= -1 && r.total <= 18);
  }
});

test('advantage keeps higher, disadvantage keeps lower', () => {
  const seq = [0.0, 0.95]; // rolls 1 then 20
  let i = 0; const rng = () => seq[i++];
  const adv = roll('1d20', { rng, advantage: true });
  assert.deepEqual(adv.rolls, [1, 20]);
  assert.equal(adv.total, 20);
  i = 0;
  const dis = roll('1d20', { rng, disadvantage: true });
  assert.equal(dis.total, 1);
});

test('rollAbilityScore is 4d6 drop lowest, 3..18', () => {
  for (let i = 0; i < 500; i++) {
    const r = rollAbilityScore();
    assert.ok(r.score >= 3 && r.score <= 18);
    assert.equal(r.rolls.length, 4);
    assert.equal(r.score, r.rolls.reduce((a, b) => a + b, 0) - Math.min(...r.rolls));
  }
});

test('roll throws on invalid expression', () => {
  assert.throws(() => roll('banana'));
});
