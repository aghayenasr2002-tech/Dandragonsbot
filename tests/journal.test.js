import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import {
  createJournal, ensureJournal, formatCampaignSummary,
  logJournal, logScene, sceneTitle,
} from '../src/journal.js';

const party = [
  { name: 'اصغر تبر', level: 3, hp: 18, maxHp: 24, isCompanion: false },
  { name: 'لیرا', level: 3, hp: 10, maxHp: 20, isCompanion: true },
];

test('new games start with an empty journal; resumed games keep theirs', () => {
  const fresh = createGame({ chatId: -1, hostId: 1 });
  assert.deepEqual(fresh.journal.entries, []);
  assert.deepEqual(fresh.journal.scenes, []);

  const journal = createJournal(1000);
  logJournal({ journal }, '🧭', 'پارتی انتخاب کرد: درِ غار');
  const resumed = createGame({ chatId: -1, hostId: 1, journal });
  assert.equal(resumed.journal.entries.length, 1);
});

test('legacy games without a journal get one in place', () => {
  const game = { chatId: -1 };
  const j = ensureJournal(game, 5000);
  assert.equal(j.startedAt, 5000);
  assert.equal(j.stats.combatsWon, 0);
  // Partially-shaped restored journal is completed, not wiped.
  const game2 = { journal: { entries: [{ icon: '🎒', text: 'لوت', at: 1 }] } };
  ensureJournal(game2, 6000);
  assert.equal(game2.journal.entries.length, 1);
  assert.equal(game2.journal.stats.loot, 0);
});

test('logJournal records highlights, bumps stats, drops consecutive dupes', () => {
  const game = createGame({ chatId: -1, hostId: 1 });
  logJournal(game, '⚔️', 'پارتی گرگ ×۳ رو شکست داد', { stat: 'combatsWon' });
  logJournal(game, '⚔️', 'پارتی گرگ ×۳ رو شکست داد', { stat: 'combatsWon' });
  logJournal(game, '', '', { stat: 'xpEach', amount: 75 });
  assert.equal(game.journal.entries.length, 1);
  assert.equal(game.journal.stats.combatsWon, 2);
  assert.equal(game.journal.stats.xpEach, 75);
});

test('logScene builds the path without consecutive repeats', () => {
  const game = createGame({ chatId: -1, hostId: 1 });
  logScene(game, '🐉 **گنج اژدهای سرخ**\n📖 *فصل اول*');
  logScene(game, '🐉 **گنج اژدهای سرخ**\n📖 *فصل اول*'); // resume re-show
  logScene(game, '🐺 زوزه از تاریکی می‌شکند و گرگ‌ها حلقه می‌زنند دور پارتی!');
  assert.equal(game.journal.scenes.length, 2);
  assert.equal(game.journal.scenes[0], 'گنج اژدهای سرخ');
});

test('sceneTitle strips markdown/emoji and truncates long narrative', () => {
  assert.equal(sceneTitle('🏆 **پایان: قهرمان‌ها**\nمتن'), 'پایان: قهرمان‌ها');
  const long = sceneTitle('✨ ' + 'طلا '.repeat(40));
  assert.ok(long.length <= 49);
  assert.ok(long.endsWith('…'));
});

test('end-of-campaign summary tells the whole story in one message', () => {
  const game = createGame({ chatId: -100, hostId: 1 });
  game.journal.startedAt = Date.now() - 42 * 60000;
  logScene(game, '🐉 **گنج اژدهای سرخ**');
  logScene(game, '🏆 **پایان: قهرمان‌های چشمه‌سار**');
  logJournal(game, '🧭', 'پارتی انتخاب کرد: ردّ اژدها را دنبال کنید — چک بقا اصغر تبر موفق شد (۱۵ در برابر DC 12)', { stat: 'choices' });
  logJournal(game, '', '', { stat: 'checksPassed' });
  logJournal(game, '⚔️', 'پارتی گرگ ×۳ رو شکست داد (+75 XP برای هر نفر)', { stat: 'combatsWon' });
  logJournal(game, '🎒', 'لوت: جام طلایی (هر نفر +40 طلا)', { stat: 'loot' });
  logJournal(game, '', '', { stat: 'goldEach', amount: 40 });
  logJournal(game, '🏁', 'پایان کمپین: پایان: قهرمان‌های چشمه‌سار');

  const text = formatCampaignSummary(game, { title: 'گنج اژدهای سرخ', party, finished: true });
  assert.match(text, /خلاصه‌ی کمپین «گنج اژدهای سرخ»/);
  assert.match(text, /42 دقیقه/);
  assert.match(text, /اصغر تبر/);
  assert.match(text, /لیرا/);
  assert.match(text, /مسیر:.*گنج اژدهای سرخ ← پایان: قهرمان‌های چشمه‌سار/);
  assert.match(text, /اتفاق‌های مهم/);
  assert.match(text, /گرگ ×۳ رو شکست داد/);
  assert.match(text, /هر نفر 40 طلا از لوت/);
  assert.match(text, /\/newgame/);
});

test('mid-campaign summary is marked as so-far and has no closing line', () => {
  const game = createGame({ chatId: -100, hostId: 1 });
  logJournal(game, '🎒', 'لوت: معجون درمان (هر نفر +5 طلا)', { stat: 'loot' });
  const text = formatCampaignSummary(game, { title: 'معبد ماه', party, finished: false });
  assert.match(text, /خلاصه‌ی ماجرا تا اینجا/);
  assert.doesNotMatch(text, /این قصه تموم شد/);
});

test('summary stays bounded even after a very long campaign', () => {
  const game = createGame({ chatId: -100, hostId: 1 });
  for (let i = 0; i < 200; i++) logJournal(game, '🧭', `اتفاق شماره‌ی ${i}`, { stat: 'choices' });
  assert.ok(game.journal.entries.length <= 60);
  const text = formatCampaignSummary(game, { title: 'کمپین طولانی', party, finished: true });
  assert.match(text, /اتفاق دیگه قبل از این‌ها/);
  assert.match(text, /اتفاق شماره‌ی 199/);
  assert.ok(text.length < 4096, `summary too long for Telegram: ${text.length}`);
});
