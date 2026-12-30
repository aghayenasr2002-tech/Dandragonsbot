import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  allVoted, applyPollAnswer, castVote, createGame, resolveVote, startVote, voteExpired,
} from '../src/game.js';
import { createBot } from '../src/bot.js';
import { Store } from '../src/store.js';

function gameWithVote(players = [11, 12, 13]) {
  const game = createGame({ chatId: -100, hostId: 11 });
  game.players = players;
  startVote(game, 'پارتی چی کار کنه؟',
    [{ id: 'a', fa: 'غار' }, { id: 'b', fa: 'جنگل' }],
    { type: 'dm' }, { timeoutMs: 90_000, now: 1_000 });
  game.vote.pollId = 'poll-1';
  game.vote.pollMessageId = 42;
  game.vote.mode = 'poll';
  return game;
}
const answer = (userId, optionIds, pollId = 'poll-1') => ({
  poll_id: pollId, user: { id: userId }, option_ids: optionIds,
});

test('poll answers: majority wins when all party members voted', () => {
  const game = gameWithVote();
  let res = applyPollAnswer(game, answer(11, [0]));
  assert.equal(res.ok, true); assert.equal(res.complete, false);
  res = applyPollAnswer(game, answer(12, [0]));
  assert.equal(res.complete, false);
  res = applyPollAnswer(game, answer(13, [1]));
  assert.equal(res.complete, true);
  assert.equal(res.winner, 'a');
  assert.deepEqual(res.tally, { a: 2, b: 1 });
  assert.equal(allVoted(game), true);
});

test('poll answers: non-party voters and stale polls are ignored', () => {
  const game = gameWithVote();
  assert.equal(applyPollAnswer(game, answer(99, [0])).ignored, true);
  assert.equal(applyPollAnswer(game, answer(11, [0], 'old-poll')).ignored, true);
  assert.equal(applyPollAnswer(game, answer(11, [7])).ignored, true);
  assert.deepEqual(game.vote.votes, {});
});

test('poll answers: changing and retracting a vote', () => {
  const game = gameWithVote();
  applyPollAnswer(game, answer(11, [0]));
  applyPollAnswer(game, answer(11, [1])); // changed mind
  assert.equal(game.vote.votes['11'], 'b');
  const res = applyPollAnswer(game, answer(11, [])); // retracted
  assert.equal(res.ok, true);
  assert.deepEqual(game.vote.votes, {});
  assert.equal(res.voted, 0);
});

test('tie is broken randomly among tied options and announced via flags', () => {
  const game = gameWithVote([11, 12]);
  castVote(game, 11, 'a');
  const res = castVote(game, 12, 'b', () => 0.99); // rng picks last tied
  assert.equal(res.complete, true);
  assert.equal(res.tieBroken, true);
  assert.deepEqual(res.tied.sort(), ['a', 'b']);
  assert.equal(res.winner, 'b');
});

test('timer expiry: deadline persisted, partial votes resolve, zero votes still resolve', () => {
  const game = gameWithVote();
  assert.equal(game.vote.deadline, 91_000);
  assert.equal(voteExpired(game, 90_999), false);
  assert.equal(voteExpired(game, 91_000), true);
  applyPollAnswer(game, answer(11, [1])); // only one of three voted
  const partial = resolveVote(game, () => 0);
  assert.equal(partial.winner, 'b');
  assert.equal(partial.voted, 1);

  const empty = gameWithVote();
  const zero = resolveVote(empty, () => 0);
  assert.equal(zero.voted, 0);
  assert.ok(['a', 'b'].includes(zero.winner));
  assert.equal(zero.tieBroken, true);
});

// ---- bot integration with mocked Telegram ----
function makeBot({ voteTimeoutMs = 60_000 } = {}) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dnd-test-')), 'state.json');
  const store = new Store(file);
  const bot = createBot({ token: '123:fake', ownerId: 11, store, voteTimeoutMs });
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Test', username: 'test_bot' };
  const sent = [];
  bot.telegram.sendMessage = async (chatId, text, extra) => {
    sent.push({ chatId, text, extra });
    return { message_id: sent.length };
  };
  bot.telegram.stopPoll = async (chatId, messageId) => {
    sent.push({ stopPoll: [chatId, messageId] });
    return {};
  };
  return { bot, store, sent };
}

function seedGame(store, { solo = false, withPoll = false, deadline = null } = {}) {
  const game = createGame({ chatId: solo ? 11 : -100, hostId: 11, solo });
  game.players = solo ? [11] : [11, 12];
  startVote(game, 'پارتی چی کار کنه؟',
    [{ id: 'a', fa: 'غار' }, { id: 'b', fa: 'جنگل' }],
    { type: 'dm' }, { timeoutMs: solo ? null : 60_000 });
  if (withPoll) {
    game.vote.mode = 'poll';
    game.vote.pollId = 'poll-9';
    game.vote.pollMessageId = 7;
  }
  if (deadline !== null) game.vote.deadline = deadline;
  store.setGame(game);
  return game;
}

const resumeUpdate = (chatId, chatType) => ({
  update_id: 1,
  message: {
    message_id: 1, date: 0, text: '/resume',
    entities: [{ type: 'bot_command', offset: 0, length: 7 }],
    from: { id: 11, first_name: 'Nasr' },
    chat: { id: chatId, type: chatType },
  },
});

test('group vote sends a native non-anonymous poll and persists its id', async () => {
  const { bot, store } = makeBot();
  seedGame(store);
  const polls = [];
  bot.telegram.sendPoll = async (chatId, question, options, extra) => {
    polls.push({ chatId, question, options, extra });
    return { message_id: 55, poll: { id: 'poll-55' } };
  };
  await bot.handleUpdate(resumeUpdate(-100, 'supergroup'));
  assert.equal(polls.length, 1);
  assert.equal(polls[0].extra.is_anonymous, false);
  assert.equal(polls[0].extra.allows_multiple_answers, false);
  assert.deepEqual(polls[0].options, ['غار', 'جنگل']);
  const game = store.getGame(-100);
  assert.equal(game.vote.mode, 'poll');
  assert.equal(game.vote.pollId, 'poll-55');
  assert.equal(game.vote.pollMessageId, 55);
  assert.ok(game.vote.deadline > Date.now());
});

test('poll creation failure falls back to inline buttons', async () => {
  const { bot, store, sent } = makeBot();
  seedGame(store);
  bot.telegram.sendPoll = async () => { throw new Error('Bad Request: poll failed'); };
  await bot.handleUpdate(resumeUpdate(-100, 'supergroup'));
  const game = store.getGame(-100);
  assert.equal(game.vote.mode, 'buttons');
  assert.equal(game.vote.pollId, null);
  const buttonsMsg = sent.find((m) => m.extra?.reply_markup?.inline_keyboard);
  assert.ok(buttonsMsg, 'fallback button message sent');
});

test('solo vote keeps inline buttons, never a poll', async () => {
  const { bot, store, sent } = makeBot();
  seedGame(store, { solo: true });
  let pollCalls = 0;
  bot.telegram.sendPoll = async () => { pollCalls += 1; throw new Error('no'); };
  await bot.handleUpdate(resumeUpdate(11, 'private'));
  assert.equal(pollCalls, 0);
  assert.equal(store.getGame(11).vote.mode, 'buttons');
  assert.ok(sent.some((m) => m.extra?.reply_markup?.inline_keyboard));
});

test('poll_answer updates resolve the vote, stop the poll and announce', async () => {
  const { bot, store, sent } = makeBot();
  seedGame(store, { withPoll: true });
  const upd = (userId, idx) => ({
    update_id: userId,
    poll_answer: { poll_id: 'poll-9', user: { id: userId }, option_ids: [idx] },
  });
  await bot.handleUpdate(upd(99, 0)); // non-party: ignored
  await bot.handleUpdate(upd(11, 0));
  assert.ok(store.getGame(-100).vote, 'vote still open after 1/2');
  await bot.handleUpdate(upd(12, 0));
  assert.equal(store.getGame(-100).vote, null, 'vote resolved');
  assert.ok(sent.some((m) => m.stopPoll?.[1] === 7), 'stopPoll called');
  assert.ok(sent.some((m) => /نتیجه‌ی رأی‌گیری/.test(m.text || '') && /غار/.test(m.text)));
});

test('restart recovery: expired open poll resolves on bot start', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dnd-test-')), 'state.json');
  const store1 = new Store(file);
  seedGame(store1, { withPoll: true, deadline: Date.now() - 1000 });
  store1.data.games['-100'].vote.votes = { 11: 'b' }; // one vote before restart
  store1.save();

  const store2 = new Store(file); // simulate restart from disk
  const bot = createBot({ token: '123:fake', ownerId: 11, store: store2, voteTimeoutMs: 60_000 });
  bot.botInfo = { id: 1, is_bot: true, first_name: 'Test', username: 'test_bot' };
  const sent = [];
  bot.telegram.sendMessage = async (chatId, text) => { sent.push(text); return { message_id: 1 }; };
  bot.telegram.stopPoll = async () => ({});
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(store2.getGame(-100).vote, null, 'expired vote resolved after restart');
  assert.ok(sent.some((t) => /نتیجه‌ی رأی‌گیری/.test(t) && /جنگل/.test(t)));
});
