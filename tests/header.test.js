import test from 'node:test';
import assert from 'node:assert/strict';
import { HEADER_TYPES, header, withHeader, pollQuestion, normalizeMarkdown } from '../src/format.js';
import { combatStatus } from '../src/combat.js';
import { formatLeaderboard } from '../src/scoring.js';

test('header: bold single-asterisk label with emoji', () => {
  assert.equal(header('story'), '📖 *روایت کمپین*');
  assert.equal(header('combat', 'نوبت اصغر'), '⚔️ *نبرد — نوبت اصغر*');
  assert.equal(header('vote'), '🗳 *رأی‌گیری پارتی*');
  // unknown type falls back to system, never crashes
  assert.equal(header('nope'), '⚙️ *پیام سیستمی*');
});

test('header: user subtitle is escaped so bold cannot break', () => {
  const h = header('combat', 'نوبت *اصغر_تبر* [x]`y`');
  assert.equal(h, '⚔️ *نبرد — نوبت اصغرتبر xy*');
  // exactly two asterisks: the bold pair
  assert.equal((h.match(/\*/g) || []).length, 2);
});

test('withHeader: header line first, body bold normalized to legacy Markdown', () => {
  const msg = withHeader('loot', '🎁 **شمشیر طلایی** · هر نفر +10 🪙');
  assert.equal(msg, '🎒 *لوت و پاداش*\n🎁 *شمشیر طلایی* · هر نفر +10 🪙');
  assert.ok(!msg.includes('**'));
});

test('withHeader: no double header, empty body is just the header', () => {
  const once = withHeader('lobby', 'بازیکن‌ها جوین بشن');
  assert.equal(withHeader('lobby', once), once);
  assert.equal(withHeader('dm', ''), '🎭 *روایت DM*');
});

test('normalizeMarkdown leaves code spans and single asterisks alone', () => {
  assert.equal(normalizeMarkdown('`/buy potion` و *فصل اول*'), '`/buy potion` و *فصل اول*');
  assert.equal(normalizeMarkdown('**الف** و **ب**'), '*الف* و *ب*');
});

test('pollQuestion: plain-text label prefix (polls have no Markdown)', () => {
  assert.equal(
    pollQuestion('vote', 'پارتی چی کار کنه؟', 'فقط رأی پارتی حسابه؛ 90 ثانیه'),
    '🗳 رأی‌گیری پارتی | پارتی چی کار کنه؟ (فقط رأی پارتی حسابه؛ 90 ثانیه)',
  );
  assert.ok(pollQuestion('vote', 'س'.repeat(400)).length <= 300);
});

test('every header type renders a bold label', () => {
  for (const type of Object.keys(HEADER_TYPES)) {
    assert.match(header(type), /^\S+ \*.+\*$/, type);
  }
});

test('message builders compose under a header without stray **', () => {
  const combat = {
    round: 2, turnIndex: 0,
    combatants: [
      { kind: 'player', name: 'اصغر*تبر', hp: 9, maxHp: 12, conditions: {} },
      { kind: 'monster', name: 'گابلین «پشمک»', hp: 4, maxHp: 7, conditions: {} },
    ],
  };
  const msg = withHeader('combat', combatStatus(combat), 'راند 2');
  assert.ok(msg.startsWith('⚔️ *نبرد — راند 2*\n'));
  assert.ok(!msg.includes('**'));
  assert.ok(msg.includes('اصغر*تبر') === false); // name escaped in builder

  const game = { scores: { 1: { name: 'اصغر', total: 30, breakdown: {} } } };
  const board = withHeader('leaderboard', formatLeaderboard(game).split('\n').slice(1).join('\n'));
  assert.ok(board.startsWith('🏆 *جدول امتیاز تلاش*\n'));
  assert.ok(board.includes('اصغر'));
});
