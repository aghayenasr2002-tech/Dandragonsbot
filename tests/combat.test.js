import test from 'node:test';
import assert from 'node:assert/strict';
import { combatOver, combatResult, current, nextTurn, resolveAttack, startCombat, totalMonsterXp } from '../src/combat.js';
import { createCharacter } from '../src/character.js';
import { castVote, createGame, joinGame, startVote } from '../src/game.js';

const hero = (id, name) => createCharacter({ userId: id, name, race: 'human', cls: 'fighter' });

test('initiative ordering is descending', () => {
  const combat = startCombat([hero(1, 'الف'), hero(2, 'ب')], ['goblin', 'orc', 'wolf']);
  const inits = combat.combatants.map((c) => c.initiative);
  assert.deepEqual(inits, [...inits].sort((a, b) => b - a));
  assert.equal(combat.combatants.length, 5);
  assert.equal(current(combat), combat.combatants[0]);
});

test('attack damage reduces HP and can kill', () => {
  const target = { name: 'گابلین', hp: 7, maxHp: 7, ac: 5 };
  // rng 0.99 -> natural 20 crit; damage dice also max
  const res = resolveAttack({ name: 'قهرمان', bonus: 5, damageExpr: '1d8+3' }, target, () => 0.99);
  assert.equal(res.crit, true);
  assert.equal(res.hit, true);
  assert.ok(res.damage >= 11);
  assert.equal(target.hp, 0);
  assert.equal(res.killed, true);
});

test('natural 1 always misses, low roll vs high AC misses without damage', () => {
  const target = { name: 'اوگر', hp: 59, maxHp: 59, ac: 11 };
  const fumble = resolveAttack({ name: 'x', bonus: 10, damageExpr: '1d8' }, target, () => 0);
  assert.equal(fumble.fumble, true);
  assert.equal(fumble.hit, false);
  assert.equal(target.hp, 59);
  const miss = resolveAttack({ name: 'x', bonus: 0, damageExpr: '1d8' }, { ...target, ac: 30 }, () => 0.5);
  assert.equal(miss.hit, false);
  assert.equal(miss.damage, 0);
});

test('nextTurn skips dead and combat ends correctly', () => {
  const combat = startCombat([hero(1, 'الف')], ['goblin'], Math.random, { variants: false });
  const monster = combat.combatants.find((c) => c.kind === 'monster');
  monster.hp = 0;
  assert.equal(combatOver(combat), true);
  assert.equal(combatResult(combat), 'victory');
  assert.equal(nextTurn(combat), null);
  assert.equal(totalMonsterXp(combat), 50);
});

test('lobby join rules and voting winner', () => {
  const game = createGame({ chatId: -1, hostId: 10, dmMode: 'human', dmId: 10 });
  assert.equal(joinGame(game, 10).ok, false); // DM doesn't join
  assert.equal(joinGame(game, 11).ok, true);
  assert.equal(joinGame(game, 11).ok, false); // duplicate
  assert.equal(joinGame(game, 12).ok, true);
  startVote(game, 'کجا بریم؟', [{ id: 'a', fa: 'غار' }, { id: 'b', fa: 'جنگل' }]);
  let res = castVote(game, 11, 'a');
  assert.equal(res.complete, false);
  res = castVote(game, 12, 'a');
  assert.equal(res.complete, true);
  assert.equal(res.winner, 'a');
  assert.equal(castVote(game, 99, 'a').ok, false); // non-player
});

import { applyCondition, deathSave, hasCondition, healCombatant, isDown } from '../src/combat.js';
import { kickPlayer } from '../src/game.js';

test('conditions affect attacks: poisoned disadvantage, prone target advantage', () => {
  const seq = [0.0, 0.95]; let i = 0;
  const rng = () => seq[i++ % seq.length];
  const target = { name: 'هدف', hp: 30, maxHp: 30, ac: 10, conditions: { prone: 2 } };
  const res = resolveAttack({ name: 'x', bonus: 0, damageExpr: '1d6', conditions: {} }, target, rng);
  assert.equal(res.advantage, true);
  assert.equal(res.natural, 20);
  const t2 = { name: 'هدف', hp: 30, maxHp: 30, ac: 10, conditions: {} };
  i = 0;
  const res2 = resolveAttack({ name: 'x', bonus: 0, damageExpr: '1d6', conditions: { poisoned: 2 } }, t2, rng);
  assert.equal(res2.disadvantage, true);
  assert.equal(res2.natural, 1);
  applyCondition(t2, 'stunned', 1);
  assert.equal(hasCondition(t2, 'stunned'), true);
});

test('death saves: success, fail, nat20 revive, three fails death, heal revives', () => {
  const down = { kind: 'player', name: 'افتاده', hp: 0, maxHp: 12, ac: 10, conditions: {}, deathSaves: { success: 0, fail: 0 }, stable: false, dead: false };
  assert.equal(isDown(down), true);
  assert.equal(deathSave(down, () => 0.5).outcome, 'success'); // 11
  assert.equal(deathSave(down, () => 0.2).outcome, 'fail'); // 5
  assert.equal(deathSave(down, () => 0.99).outcome, 'revived'); // 20
  assert.equal(down.hp, 1);
  down.hp = 0; down.deathSaves = { success: 0, fail: 2 };
  assert.equal(deathSave(down, () => 0).outcome, 'dead'); // nat1 = 2 fails
  assert.equal(down.dead, true);
  const down2 = { ...down, dead: false, hp: 0, deathSaves: { success: 1, fail: 1 } };
  healCombatant(down2, 5);
  assert.equal(down2.hp, 5);
  assert.deepEqual(down2.deathSaves, { success: 0, fail: 0 });
});

test('kickPlayer only by host/DM, not host', () => {
  const game = createGame({ chatId: -2, hostId: 10, dmMode: 'bot' });
  joinGame(game, 11); joinGame(game, 12);
  assert.equal(kickPlayer(game, 12, 11).ok, false);
  assert.equal(kickPlayer(game, 10, 10).ok, false);
  assert.equal(kickPlayer(game, 10, 11).ok, true);
  assert.deepEqual(game.players, [12]);
});
