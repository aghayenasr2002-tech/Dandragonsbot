// Per-group game state machine (Werewolf-style lobby/phases, reimplemented).
// phase: 'lobby' | 'playing' | 'combat' | 'voting' | 'ended'
// dmMode: 'bot' (built-in campaign) | 'human' (a player narrates)
import { createJournal } from './journal.js';

export function createGame({ chatId, hostId, dmMode = 'bot', dmId = null, campaignId = 'moon_temple', seed = null, solo = false, companions = [], journal = null }) {
  return {
    chatId, hostId, dmMode, dmId: dmMode === 'human' ? (dmId ?? hostId) : null,
    campaignId, solo: Boolean(solo), companions,
    seed: seed ?? Math.floor(Math.random() * 2 ** 31), // per-run variation
    randomCounter: 0,
    phase: 'lobby',
    players: [],           // userIds who joined (DM excluded in human mode)
    sceneId: null,         // bot-DM campaign position
    combat: null,
    vote: null,            // { question, options:[{id,fa}], votes:{userId:optionId}, context,
                           //   mode:'poll'|'buttons', pollId, pollMessageId, deadline }
    pendingCheck: null,    // human-DM requested skill check
    journal: journal || createJournal(), // recap log (src/journal.js); restored on resume
    createdAt: Date.now(),
  };
}

export function joinGame(game, userId) {
  if (game.phase !== 'lobby') return { ok: false, reason: 'بازی شروع شده و دیگه نمی‌شه جوین شد.' };
  if (game.dmMode === 'human' && userId === game.dmId) return { ok: false, reason: 'تو DM هستی، لازم نیست جوین بشی 😌' };
  if (game.players.includes(userId)) return { ok: false, reason: 'قبلاً جوین شدی!' };
  game.players.push(userId);
  return { ok: true };
}

export function leaveGame(game, userId) {
  const i = game.players.indexOf(userId);
  if (i === -1) return false;
  game.players.splice(i, 1);
  return true;
}

export function canStart(game, userId) {
  if (userId !== game.hostId) return { ok: false, reason: 'فقط سازنده‌ی لابی می‌تونه بازی رو شروع کنه.' };
  if (game.phase !== 'lobby') return { ok: false, reason: 'بازی قبلاً شروع شده.' };
  if (game.players.length < 1) return { ok: false, reason: 'حداقل یک بازیکن لازم است.' };
  return { ok: true };
}

export function startVote(game, question, options, context = {}, { timeoutMs = null, now = Date.now() } = {}) {
  game.vote = {
    question, options, votes: {}, context, startedAt: now,
    mode: null, pollId: null, pollMessageId: null,
    deadline: timeoutMs ? now + timeoutMs : null,
  };
  game.phase = 'voting';
  return game.vote;
}

export function tallyVotes(game) {
  const tally = {};
  if (!game.vote) return tally;
  for (const o of game.vote.options) tally[o.id] = 0;
  for (const [userId, optionId] of Object.entries(game.vote.votes)) {
    if (game.players.includes(Number(userId)) && optionId in tally) tally[optionId] += 1;
  }
  return tally;
}

export function votedCount(game) {
  if (!game.vote) return 0;
  return Object.keys(game.vote.votes).filter((id) => game.players.includes(Number(id))).length;
}

export function allVoted(game) {
  return Boolean(game.vote) && game.players.length > 0 && votedCount(game) >= game.players.length;
}

export function voteExpired(game, now = Date.now()) {
  return Boolean(game.vote?.deadline) && now >= game.vote.deadline;
}

// Majority wins; a tie (including zero votes on timer expiry) is broken
// randomly among the tied options so the game never stalls.
export function resolveVote(game, rng = Math.random) {
  if (!game.vote) return null;
  const tally = tallyVotes(game);
  const best = Math.max(...game.vote.options.map((o) => tally[o.id] || 0));
  const tied = game.vote.options.filter((o) => (tally[o.id] || 0) === best).map((o) => o.id);
  const winner = tied[Math.min(tied.length - 1, Math.floor(rng() * tied.length))];
  return {
    winner, tally, tied, tieBroken: tied.length > 1,
    voted: votedCount(game), total: game.players.length,
  };
}

// Returns { ok, complete, tally, winner } — complete when every player voted.
// optionId === null retracts the vote (Telegram poll_answer with no options).
export function castVote(game, userId, optionId, rng = Math.random) {
  if (!game.vote) return { ok: false, reason: 'رأی‌گیری فعالی نیست.' };
  if (!game.players.includes(userId)) return { ok: false, reason: 'فقط بازیکن‌های پارتی رأی می‌دن.' };
  if (optionId === null || optionId === undefined) {
    delete game.vote.votes[String(userId)];
  } else {
    if (!game.vote.options.some((o) => o.id === optionId)) return { ok: false, reason: 'گزینه‌ی نامعتبر.' };
    game.vote.votes[String(userId)] = optionId;
  }
  const complete = allVoted(game);
  const resolved = complete ? resolveVote(game, rng) : null;
  return {
    ok: true, complete, tally: tallyVotes(game),
    winner: resolved?.winner ?? null, tied: resolved?.tied ?? [],
    tieBroken: resolved?.tieBroken ?? false,
    voted: votedCount(game), total: game.players.length,
  };
}

// Apply a Telegram poll_answer update ({ poll_id, user:{id}, option_ids }).
// Non-party voters are ignored; a mismatched poll id is ignored so a stale
// poll from an earlier vote can't hijack the current one.
export function applyPollAnswer(game, pollAnswer, rng = Math.random) {
  if (!game.vote) return { ok: false, ignored: true, reason: 'رأی‌گیری فعالی نیست.' };
  if (game.vote.pollId && pollAnswer?.poll_id !== game.vote.pollId) {
    return { ok: false, ignored: true, reason: 'نظرسنجی قدیمی.' };
  }
  const userId = pollAnswer?.user?.id;
  if (!game.players.includes(userId)) {
    return { ok: false, ignored: true, reason: 'فقط بازیکن‌های پارتی رأی می‌دن.' };
  }
  const index = pollAnswer.option_ids?.[0];
  const optionId = index === undefined ? null : game.vote.options[index]?.id;
  if (index !== undefined && !optionId) return { ok: false, ignored: true, reason: 'گزینه‌ی نامعتبر.' };
  return castVote(game, userId, optionId, rng);
}

// Host/DM removes a player from lobby or game.
export function kickPlayer(game, byId, targetId) {
  if (byId !== game.hostId && byId !== game.dmId) return { ok: false, reason: 'فقط میزبان یا DM می‌تونه بازیکن اخراج کنه.' };
  if (targetId === game.hostId) return { ok: false, reason: 'میزبان رو نمی‌شه اخراج کرد!' };
  if (!leaveGame(game, targetId)) return { ok: false, reason: 'این بازیکن توی بازی نیست.' };
  if (game.vote) delete game.vote.votes[String(targetId)];
  return { ok: true };
}
