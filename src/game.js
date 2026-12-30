// Per-group game state machine (Werewolf-style lobby/phases, reimplemented).
// phase: 'lobby' | 'playing' | 'combat' | 'voting' | 'ended'
// dmMode: 'bot' (built-in campaign) | 'human' (a player narrates)
export function createGame({ chatId, hostId, dmMode = 'bot', dmId = null, campaignId = 'moon_temple', seed = null, solo = false, companions = [] }) {
  return {
    chatId, hostId, dmMode, dmId: dmMode === 'human' ? (dmId ?? hostId) : null,
    campaignId, solo: Boolean(solo), companions,
    seed: seed ?? Math.floor(Math.random() * 2 ** 31), // per-run variation
    randomCounter: 0,
    phase: 'lobby',
    players: [],           // userIds who joined (DM excluded in human mode)
    sceneId: null,         // bot-DM campaign position
    combat: null,
    vote: null,            // { question, options:[{id,fa}], votes:{userId:optionId}, context }
    pendingCheck: null,    // human-DM requested skill check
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

export function startVote(game, question, options, context = {}) {
  game.vote = { question, options, votes: {}, context, startedAt: Date.now() };
  game.phase = 'voting';
  return game.vote;
}

// Returns { ok, complete, tally, winner } — complete when every player voted.
export function castVote(game, userId, optionId) {
  if (!game.vote) return { ok: false, reason: 'رأی‌گیری فعالی نیست.' };
  if (!game.players.includes(userId)) return { ok: false, reason: 'فقط بازیکن‌های پارتی رأی می‌دن.' };
  if (!game.vote.options.some((o) => o.id === optionId)) return { ok: false, reason: 'گزینه‌ی نامعتبر.' };
  game.vote.votes[String(userId)] = optionId;
  const tally = {};
  for (const v of Object.values(game.vote.votes)) tally[v] = (tally[v] || 0) + 1;
  const complete = Object.keys(game.vote.votes).length >= game.players.length;
  let winner = null;
  if (complete) {
    winner = game.vote.options
      .map((o) => ({ id: o.id, count: tally[o.id] || 0 }))
      .sort((a, b) => b.count - a.count)[0].id;
  }
  return { ok: true, complete, tally, winner, voted: Object.keys(game.vote.votes).length, total: game.players.length };
}

// Host/DM removes a player from lobby or game.
export function kickPlayer(game, byId, targetId) {
  if (byId !== game.hostId && byId !== game.dmId) return { ok: false, reason: 'فقط میزبان یا DM می‌تونه بازیکن اخراج کنه.' };
  if (targetId === game.hostId) return { ok: false, reason: 'میزبان رو نمی‌شه اخراج کرد!' };
  if (!leaveGame(game, targetId)) return { ok: false, reason: 'این بازیکن توی بازی نیست.' };
  if (game.vote) delete game.vote.votes[String(targetId)];
  return { ok: true };
}
