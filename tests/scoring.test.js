import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { getCampaign } from '../src/campaigns.js';
import {
  addScore, determineWinner, formatLeaderboard, leaderboard,
  registerScorer, scoreDamage, scoreHealing, scoreSkillCheck,
} from '../src/scoring.js';

function competitiveGame() {
  const game = createGame({ chatId: -100, hostId: 11, campaignId: 'brothel_quarter' });
  game.players = [11, 12];
  return game;
}

test('only the cheeky competitive campaigns enable scoring', () => {
  for (const id of ['brothel_quarter', 'wedding_crash', 'pub_crawl', 'guild_tournament']) {
    assert.equal(getCampaign(id).competitive, true, id);
  }
  for (const id of ['moon_temple', 'dragon_hoard', 'cheeky_tavern']) {
    assert.ok(!getCampaign(id).competitive, id);
  }
  assert.ok(!getCampaign('guild_tournament').adult);
});

test('damage, killing blow and crit score effort points', () => {
  const game = competitiveGame();
  scoreDamage(game, 11, 'اصغر تبر', { damage: 7 });
  assert.equal(game.scores['11'].total, 7);
  scoreDamage(game, 11, 'اصغر تبر', { damage: 5, killed: true, crit: true });
  assert.equal(game.scores['11'].total, 7 + 5 + 10 + 3);
  assert.equal(game.scores['11'].kills, 1);
  scoreDamage(game, 12, 'سارا', { damage: 0, crit: true }); // miss: no crit points
  assert.equal(game.scores['12'].total, 0);
});

test('skill checks: success, flirt bonus and brave risky choices', () => {
  const game = competitiveGame();
  scoreSkillCheck(game, 11, 'اصغر', { skill: 'performance', dc: 12, success: true });
  assert.equal(game.scores['11'].total, 8 + 4); // check + flirt bonus
  assert.equal(game.scores['11'].flirt, 4);
  scoreSkillCheck(game, 11, 'اصغر', { skill: 'stealth', dc: 14, success: false });
  assert.equal(game.scores['11'].total, 12 + 3); // brave attempt only
  scoreSkillCheck(game, 11, 'اصغر', { skill: 'deception', dc: 14, success: true });
  assert.equal(game.scores['11'].total, 15 + 3 + 8 + 4 + 5);
  assert.equal(game.scores['11'].bravery, 3 + 3 + 5);
});

test('healing allies scores, self-healing does not, revive bonuses', () => {
  const game = competitiveGame();
  scoreHealing(game, 12, 'سارا', { healed: 6 });
  scoreHealing(game, 12, 'سارا', { healed: 4, revived: true });
  scoreHealing(game, 12, 'سارا', { healed: 10, self: true });
  assert.equal(game.scores['12'].total, 6 + 4 + 8);
  assert.equal(game.scores['12'].healing, 18);
});

test('leaderboard sorts by total and formats with breakdown', () => {
  const game = competitiveGame();
  registerScorer(game, 11, 'اصغر');
  registerScorer(game, -1, 'گروک (همراه)');
  addScore(game, 11, 'اصغر', 'damage', 20);
  addScore(game, -1, 'گروک (همراه)', 'damage', 35);
  const rows = leaderboard(game);
  assert.equal(rows[0].userId, -1); // companions can lead in solo
  assert.match(formatLeaderboard(game), /جدول رقابت/);
  assert.match(formatLeaderboard(game), /گروک/);
});

test('exactly one winner: highest scorer wins outright', () => {
  const game = competitiveGame();
  addScore(game, 11, 'اصغر', 'damage', 40);
  addScore(game, 12, 'سارا', 'damage', 25);
  const result = determineWinner(game, [
    { userId: 11, name: 'اصغر', chaMod: 0 },
    { userId: 12, name: 'سارا', chaMod: 3 },
  ]);
  assert.equal(result.winner.userId, 11);
  assert.equal(result.rolloff.length, 0);
});

test('tie goes to sudden-death performance roll-off, one winner remains', () => {
  const game = competitiveGame();
  addScore(game, 11, 'اصغر', 'damage', 30);
  addScore(game, 12, 'سارا', 'damage', 30);
  // rng sequence: first roll low, second high -> Sara wins the roll-off
  const seq = [0.1, 0.9];
  const rng = () => seq.shift() ?? 0.5;
  const result = determineWinner(game, [
    { userId: 11, name: 'اصغر', chaMod: 0 },
    { userId: 12, name: 'سارا', chaMod: 0 },
  ], rng);
  assert.equal(result.tied.length, 2);
  assert.equal(result.rolloff.length, 2);
  assert.equal(result.winner.userId, 12);
});

test('roll-off repeats while still tied', () => {
  const game = competitiveGame();
  addScore(game, 11, 'اصغر', 'damage', 10);
  addScore(game, 12, 'سارا', 'damage', 10);
  const seq = [0.5, 0.5, 0.9, 0.1]; // tie, then Asghar wins
  const rng = () => seq.shift() ?? 0.5;
  const result = determineWinner(game, [
    { userId: 11, name: 'اصغر', chaMod: 0 },
    { userId: 12, name: 'سارا', chaMod: 0 },
  ], rng);
  assert.equal(result.rolloff.length, 4);
  assert.equal(result.winner.userId, 11);
});

test('solo: companions score but the player can win', () => {
  const game = createGame({
    chatId: 11, hostId: 11, campaignId: 'brothel_quarter', solo: true,
    companions: [{ userId: -1, name: 'گروک' }, { userId: -2, name: 'سارا' }],
  });
  game.players = [11];
  scoreDamage(game, -1, 'گروک', { damage: 20, killed: true });
  scoreSkillCheck(game, 11, 'اصغر تبر', { skill: 'performance', dc: 14, success: true });
  scoreDamage(game, 11, 'اصغر تبر', { damage: 15, killed: true, crit: true });
  const result = determineWinner(game, [
    { userId: 11, name: 'اصغر تبر', chaMod: 1 },
    { userId: -1, name: 'گروک', chaMod: 0 },
    { userId: -2, name: 'سارا', chaMod: 2 },
  ]);
  assert.equal(result.winner.userId, 11);
  assert.equal(result.leaderboard.length, 3);
});
