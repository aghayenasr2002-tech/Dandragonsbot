import { Markup, Telegraf } from 'telegraf';
import { CLASSES, MONSTERS, RACES, SKILLS } from './data.js';
import { campaignList, campaignScene, getCampaign } from './campaigns.js';
import { jitterDc, randomLoot, rollRandomEvent, runRng, shuffle } from './random.js';
import { chooseCompanionAction, makeCompanions, scaleCompanions } from './companions.js';
import { formatRoll, parseDice, roll } from './dice.js';
import { abilityMod, awardXp, createCharacter, formatSheet } from './character.js';
import {
  combatOver, combatResult, combatStatus, current, deathSave, hasCondition,
  healCombatant, isDown, monsterAttacker, nextTurn, playerAttacker,
  resolveAttack, startCombat, tickConditions, totalMonsterXp,
} from './combat.js';
import {
  allVoted, applyPollAnswer, canStart, castVote, createGame, joinGame,
  kickPlayer, leaveGame, resolveVote, startVote, votedCount,
} from './game.js';
import { SPELLS, castSpell, ensureSpellState, knownSpells, longRest, shortRest, spellSlotsFor } from './spells.js';
import { SHOP_ITEMS, buyItem, ensureInventory, equipItem, formatShop, sellItem, useItem } from './shop.js';
import {
  CONSOLATIONS, determineWinner, formatLeaderboard, registerScorer,
  scoreDamage, scoreHealing, scoreSkillCheck, addScore, SCORE_POINTS,
} from './scoring.js';
import { hpBar, hpLine, bossBanner, youDiedText, fogGateText, bonfireText, withHeader, pollQuestion } from './format.js';
import {
  ensureSouls, soulsBalance, awardSouls, soulsForXp, dropSoulsOnDeath,
  retrieveBloodstain, bloodstainOf, ensureFlask, useFlask, restAtBonfire, checkBossPhase,
} from './souls.js';
import { renameCharacter, changeRace, changeClass, rerollAbilities, resetCharacter } from './edit.js';
import {
  checkFlavor, critVerb, defeatLine, downLine, entranceLine, fumbleLine,
  dominantFaction, hitVerb, killLine, lootFlavor, missLine, trapFlavor, victoryLine,
} from './flavor.js';
import { ensureJournal, formatCampaignSummary, logJournal, logScene, sceneTitle } from './journal.js';

const TURN_TIMEOUT_MS = 120_000;
// Party votes in groups use a native Telegram poll; if not everyone has
// voted within this window the poll is stopped and the majority so far wins.
export const VOTE_TIMEOUT_MS = 90_000;
const MAX_CHARACTERS = 5;
const esc = (s) => String(s ?? '').replace(/[*_`[\]]/g, '');
const sceneById = (game, id) => campaignScene(game?.campaignId, id);
const pairButtons = (btns) => btns.reduce((rows, b, i) => { if (i % 2 === 0) rows.push([b]); else rows[rows.length - 1].push(b); return rows; }, []);

export function createBot({ token, ownerId, store, agent, voteTimeoutMs = VOTE_TIMEOUT_MS }) {
  const bot = new Telegraf(token, agent ? { telegram: { agent } } : {});
  const sessions = new Map();
  const turnTimers = new Map();
  const voteTimers = new Map();
  const resolvingVotes = new Set();

  const isGroup = (ctx) => ['group', 'supergroup'].includes(ctx.chat?.type);
  const nameOf = (ctx) => esc(ctx.from?.first_name || 'بازیکن');
  const argText = (ctx) => (ctx.message?.text || '').split(/\s+/).slice(1).join(' ').trim();
  // Group messages always open with a BOLD header saying what they are
  // (Nasr, 2026-12-30); solo/private chat stays lighter, no header.
  const isGroupChatId = (chatId) => Number(chatId) < 0;
  const sendGroup = (chatId, type, text, extra = {}, subtitle = '') => bot.telegram.sendMessage(
    chatId,
    isGroupChatId(chatId) ? withHeader(type, text, subtitle) : text,
    isGroupChatId(chatId) ? { parse_mode: 'Markdown', ...extra } : extra,
  );
  const replyGroup = (ctx, type, text, extra = {}, subtitle = '') => ctx.reply(
    isGroup(ctx) ? withHeader(type, text, subtitle) : text,
    isGroup(ctx) ? { parse_mode: 'Markdown', ...extra } : extra,
  );
  const editGroup = (ctx, type, text, extra = {}, subtitle = '') => ctx.editMessageText(
    isGroup(ctx) ? withHeader(type, text, subtitle) : text,
    isGroup(ctx) ? { parse_mode: 'Markdown', ...extra } : extra,
  ).catch(() => {});
  const myChar = (ctx) => {
    const c = store.getCharacter(ctx.from.id);
    if (c) { ensureSpellState(c); ensureInventory(c); }
    return c;
  };

  // Never crash on bad input / Telegram hiccups.
  bot.use(async (ctx, next) => {
    try { await next(); }
    catch (err) {
      console.error('handler error:', err?.message || err);
      try { await replyGroup(ctx, 'system', 'یه خطای کوچیک پیش اومد 😅 دوباره تلاش کن.'); } catch { /* ignore */ }
    }
  });
  bot.catch((err) => console.error('bot error:', err?.message || err));

  async function sendSheetPrivate(userId, character) {
    if (!character) return;
    try { await bot.telegram.sendMessage(userId, `📜 شیت کاراکترت:\n\n${fullSheet(character)}`, { parse_mode: 'Markdown' }); }
    catch { /* user hasn't started the bot privately yet */ }
  }

  function fullSheet(c) {
    ensureSpellState(c); ensureInventory(c);
    let text = formatSheet(c);
    const slots = spellSlotsFor(c.cls, c.level);
    if (slots.some((n) => n > 0)) {
      const parts = slots.map((max, i) => max ? `سطح ${i + 1}: ${max - (c.spellSlotsUsed[i] || 0)}/${max}` : null).filter(Boolean);
      text += `\n🔮 اسلات جادو: ${parts.join(' | ')}`;
    }
    return text;
  }

  async function isAdmin(ctx, game) {
    if (ctx.from.id === ownerId || ctx.from.id === game?.hostId || ctx.from.id === game?.dmId) return true;
    if (!isGroup(ctx)) return false;
    try {
      const member = await ctx.telegram.getChatMember(ctx.chat.id, ctx.from.id);
      return ['creator', 'administrator'].includes(member.status);
    } catch { return false; }
  }

  // ---------- basic ----------
  bot.start(async (ctx) => {
    if (isGroup(ctx)) {
      return replyGroup(ctx, 'system', 'ربات Dungeons & Dragons آماده‌ست!\nبا /newgame یه بازی جدید بسازید. هر بازیکن اول باید توی پیوی ربات کاراکتر بسازه.');
    }
    const c = myChar(ctx);
    await ctx.reply(
      `سلام ${nameOf(ctx)} 🐉 به ربات D&D خوش اومدی!\n\n` +
      (c ? `کاراکتر فعالت: **${esc(c.name)}** (سطح ${c.level})\n` : 'هنوز کاراکتر نداری.\n') +
      '\n/character ساخت کاراکتر\n/characters کاراکترهام\n/sheet شیت\n/spells جادوها\n/shop فروشگاه\n/roll 1d20+3 تاس\n/help راهنمای کامل',
      { parse_mode: 'Markdown' },
    );
  });

  bot.help((ctx) => replyGroup(ctx, 'help', [
    '👤 **کاراکتر**',
    '/character ساخت · /characters لیست · /edit ویرایش',
    '/sheet شیت · /spells جادوها · /cast جادو',
    '/shop فروشگاه · /buy خرید · /equip تجهیز · /use استفاده',
    '/rest long|short استراحت · /flask فلاسک 🔥',
    '/roll 1d20+3 تاس · /stats آمار', '',
    '🎮 **بازی**',
    '/solo تک‌نفره (پیوی) · /campaigns کمپین‌ها',
    '/newgame لابی گروه · /party پارتی · /resume ادامه',
    '/summary خلاصه‌ی ماجرا تا اینجا · /kick اخراج · /endgame پایان', '',
    '🎭 **DM انسانی** (پیوی): /narrate /combat /check /vote /xp /loot',
    '🗳 رأی گروه با Poll تلگرامه (۹۰ ثانیه).',
  ].join('\n'), { parse_mode: 'Markdown' }));

  bot.command('stats', (ctx) => {
    const s = store.data.stats;
    return replyGroup(ctx, 'system', `📊 آمار:\n🎮 بازی‌ها: ${s.gamesPlayed}\n⚔️ کامبت‌های برده‌شده: ${s.combatsWon}\n🧙 کاراکترهای ساخته‌شده: ${s.charactersCreated}`);
  });

  bot.command('campaigns', (ctx) => replyGroup(ctx, 'story',
    campaignList().map((c) =>
      `${c.emoji} **${c.title}** (${c.length})${c.adult ? ' 🔞' : ''}${c.souls ? ' ⚔️' : ''}`).join('\n') +
    '\n\n🎲 هر بار اتفاق‌ها و لوت فرق می‌کنن.\nشروع: /newgame توی گروه، یا /solo توی پیوی',
    { parse_mode: 'Markdown' }));

  bot.command('roll', (ctx) => {
    const parts = argText(ctx).split(/\s+/).filter(Boolean);
    const expr = parts[0] || '1d20';
    if (!parseDice(expr)) return replyGroup(ctx, 'dice', 'فرمت تاس درست نیست. مثال: /roll 1d20+3 یا /roll 2d6');
    const result = roll(expr, { advantage: parts.includes('adv'), disadvantage: parts.includes('dis') });
    return replyGroup(ctx, 'dice', `${nameOf(ctx)} ${formatRoll(result)}`);
  });

  bot.command('sheet', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'character', 'هنوز کاراکتر نداری. با /character بسازش.');
    return replyGroup(ctx, 'character', fullSheet(c));
  });

  // ---------- characters ----------
  bot.command('character', async (ctx) => {
    if (isGroup(ctx)) return replyGroup(ctx, 'character', 'ساخت کاراکتر توی پیوی ربات انجام می‌شه تا شیتت مخفی بمونه 🤫');
    if (store.getCharacters(ctx.from.id).length >= MAX_CHARACTERS) {
      return ctx.reply(`حداکثر ${MAX_CHARACTERS} کاراکتر می‌تونی داشته باشی. با /characters یکی رو حذف کن.`);
    }
    sessions.set(ctx.from.id, { step: 'name' });
    await ctx.reply('🧙 ساخت کاراکتر شروع شد!\nاول اسم کاراکترت رو بفرست:');
  });

  bot.on('text', async (ctx, next) => {
    const s = sessions.get(ctx.from.id);
    if (!s || isGroup(ctx) || ctx.message.text.startsWith('/')) return next();
    if (s.step === 'edit_name') {
      const c = store.getCharacters(ctx.from.id).find((x) => x.id === s.characterId);
      sessions.delete(ctx.from.id);
      if (!c) return ctx.reply('کاراکتر پیدا نشد.');
      if (inActiveGame(ctx.from.id)) return ctx.reply('وسط بازی نمی‌شه کاراکتر رو ویرایش کرد. اول بازی رو تموم کن.');
      const res = renameCharacter(c, ctx.message.text);
      if (!res.ok) return ctx.reply(res.reason);
      store.setCharacter(c);
      return ctx.reply(`✏️ اسمش شد **${esc(c.name)}**\n\n${fullSheet(c)}`, { parse_mode: 'Markdown' });
    }
    if (s.step === 'name') {
      s.name = esc(ctx.message.text).trim().slice(0, 40);
      if (!s.name) return ctx.reply('یه اسم معتبر بفرست.');
      s.step = 'race';
      const buttons = pairButtons(Object.entries(RACES).map(([k, r]) => Markup.button.callback(`${r.fa}`, `race:${k}`)));
      return ctx.reply(`اسمش شد **${s.name}** ✨\nحالا نژادش رو انتخاب کن:`, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    }
    return next();
  });

  bot.action(/^race:(\w+)$/, async (ctx) => {
    const s = sessions.get(ctx.from.id);
    if (!s || s.step !== 'race' || !RACES[ctx.match[1]]) return ctx.answerCbQuery('اول /character رو بزن.');
    s.race = ctx.match[1]; s.step = 'class';
    const buttons = pairButtons(Object.entries(CLASSES).map(([k, c]) => Markup.button.callback(`${c.fa}`, `class:${k}`)));
    await ctx.answerCbQuery();
    await ctx.editMessageText(`نژاد: **${RACES[s.race].fa}**\nحالا کلاس رو انتخاب کن:`, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) }).catch(() => {});
  });

  bot.action(/^class:(\w+)$/, async (ctx) => {
    const s = sessions.get(ctx.from.id);
    if (!s || s.step !== 'class' || !CLASSES[ctx.match[1]]) return ctx.answerCbQuery('اول /character رو بزن.');
    const character = createCharacter({ userId: ctx.from.id, name: s.name, race: s.race, cls: ctx.match[1] });
    sessions.delete(ctx.from.id);
    store.addCharacter(character);
    store.data.stats.charactersCreated += 1; store.save();
    const rollLines = Object.entries(character.rolls)
      .map(([ab, r]) => `${ab.toUpperCase()} ${r.score}`).join(' · ');
    await ctx.answerCbQuery('کاراکتر ساخته شد! 🎉');
    await ctx.editMessageText(
      `🎉 **${esc(character.name)}** ساخته شد و کاراکتر فعالت شد!\n🎲 ${rollLines}\n\n${fullSheet(character)}`,
      { parse_mode: 'Markdown' },
    ).catch(() => {});
  });

  bot.command('characters', async (ctx) => {
    const list = store.getCharacters(ctx.from.id);
    if (!list.length) return replyGroup(ctx, 'character', 'هنوز کاراکتر نداری. با /character بسازش.');
    const active = store.getCharacter(ctx.from.id);
    const lines = list.map((c) => `${c.id === active.id ? '⭐' : '🧙'} **${esc(c.name)}** — ${RACES[c.race].fa} ${CLASSES[c.cls].fa} سطح ${c.level} | ❤️ ${c.hp}/${c.maxHp}`);
    const buttons = list.flatMap((c) => [[
      Markup.button.callback(`${c.id === active.id ? '⭐ ' : ''}${c.name}`, `charswitch:${c.id}`),
      Markup.button.callback('🗑 حذف', `chardel:${c.id}`),
    ]]);
    await replyGroup(ctx, 'character', `👥 **کاراکترهات** (⭐ = فعال)\n${lines.join('\n')}\n\nبرای فعال کردن روی اسمش بزن:`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
  });

  bot.action(/^charswitch:(.+)$/, async (ctx) => {
    const c = store.switchCharacter(ctx.from.id, ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery(`کاراکتر فعال: ${c.name} ⭐`);
    await editGroup(ctx, 'character', fullSheet(c));
  });

  bot.action(/^chardel:(.+)$/, async (ctx) => {
    const list = store.getCharacters(ctx.from.id);
    const c = list.find((x) => x.id === ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery();
    await editGroup(ctx, 'character', `مطمئنی **${esc(c.name)}** حذف بشه؟ برگشتی نداره!`, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([[Markup.button.callback('🗑 آره، حذفش کن', `chardelyes:${c.id}`), Markup.button.callback('نه، نگهش دار', 'chardelno')]]),
    }).catch(() => {});
  });
  bot.action(/^chardelyes:(.+)$/, async (ctx) => {
    const removed = store.deleteCharacter(ctx.from.id, ctx.match[1]);
    await ctx.answerCbQuery(removed ? 'حذف شد.' : 'پیدا نشد.');
    await editGroup(ctx, 'character', removed ? `🗑 **${esc(removed.name)}** حذف شد. با /characters بقیه رو ببین.` : 'پیدا نشد.',
      { parse_mode: 'Markdown' }).catch(() => {});
  });
  bot.action('chardelno', async (ctx) => { await ctx.answerCbQuery('حذف نشد 😌'); await editGroup(ctx, 'character', 'باشه، نگهش داشتم.'); });


  // ---------- character editing ----------
  const inActiveGame = (userId) => Object.values(store.data.games)
    .some((g) => g.phase !== 'ended' && g.players?.includes(userId));
  const editGuard = async (ctx) => {
    if (!inActiveGame(ctx.from.id)) return false;
    await ctx.answerCbQuery('وسط بازی نمی‌شه ویرایش کرد!', { show_alert: true }).catch(() => {});
    return true;
  };
  function editMenuText(c) {
    return `✏️ **ویرایش ${esc(c.name)}**\n${RACES[c.race].fa} ${CLASSES[c.cls].fa} · سطح ${c.level}\nچی رو عوض می‌کنی؟`;
  }
  const editMenuKeyboard = (id) => Markup.inlineKeyboard([
    [Markup.button.callback('✏️ اسم', `editname:${id}`), Markup.button.callback('🧬 نژاد', `editrace:${id}`)],
    [Markup.button.callback('⚔️ کلاس', `editclass:${id}`), Markup.button.callback('🎲 رول دوباره', `editreroll:${id}`)],
    [Markup.button.callback('♻️ ریست کامل', `editreset:${id}`)],
  ]);
  const findOwnChar = (ctx, id) => store.getCharacters(ctx.from.id).find((x) => x.id === id);

  bot.command('edit', async (ctx) => {
    if (isGroup(ctx)) return replyGroup(ctx, 'character', 'ویرایش کاراکتر توی پیوی رباته ✏️');
    const list = store.getCharacters(ctx.from.id);
    if (!list.length) return ctx.reply('هنوز کاراکتر نداری. با /character بسازش.');
    if (inActiveGame(ctx.from.id)) return ctx.reply('وسط بازی نمی‌شه کاراکتر رو ویرایش کرد. اول بازی رو تموم کن، بعد /edit بزن.');
    if (list.length === 1) {
      return ctx.reply(editMenuText(list[0]), { parse_mode: 'Markdown', ...editMenuKeyboard(list[0].id) });
    }
    const active = store.getCharacter(ctx.from.id);
    const buttons = list.map((c) => [Markup.button.callback(`${c.id === active.id ? '⭐ ' : ''}${c.name}`, `editpick:${c.id}`)]);
    return ctx.reply('✏️ کدوم کاراکتر رو ویرایش می‌کنی؟', Markup.inlineKeyboard(buttons));
  });

  bot.action(/^editpick:(.+)$/, async (ctx) => {
    const c = findOwnChar(ctx, ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery();
    await ctx.editMessageText(editMenuText(c), { parse_mode: 'Markdown', ...editMenuKeyboard(c.id) }).catch(() => {});
  });

  bot.action(/^editname:(.+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const c = findOwnChar(ctx, ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    sessions.set(ctx.from.id, { step: 'edit_name', characterId: c.id });
    await ctx.answerCbQuery();
    await ctx.editMessageText(`✏️ اسم جدید **${esc(c.name)}** رو بفرست:`, { parse_mode: 'Markdown' }).catch(() => {});
  });

  bot.action(/^editrace:(.+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const c = findOwnChar(ctx, ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery();
    const buttons = pairButtons(Object.entries(RACES).map(([k, r]) =>
      Markup.button.callback(`${k === c.race ? '⭐ ' : ''}${r.fa}`, `editracego:${c.id}:${k}`)));
    await ctx.editMessageText(`🧬 نژاد جدید **${esc(c.name)}**؟ (سطح و XP و طلا می‌مونن)`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) }).catch(() => {});
  });

  bot.action(/^editclass:(.+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const c = findOwnChar(ctx, ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery();
    const buttons = pairButtons(Object.entries(CLASSES).map(([k, cl]) =>
      Markup.button.callback(`${k === c.cls ? '⭐ ' : ''}${cl.fa}`, `editclassgo:${c.id}:${k}`)));
    await ctx.editMessageText(`⚔️ کلاس جدید **${esc(c.name)}**؟ (HP و جادوها از نو حساب می‌شن)`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) }).catch(() => {});
  });

  // Confirmation before race/class change, reroll and reset.
  bot.action(/^edit(race|class)go:(.+):(\w+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const [, kind, id, key] = ctx.match;
    const c = findOwnChar(ctx, id);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    const label = kind === 'race' ? RACES[key]?.fa : CLASSES[key]?.fa;
    if (!label) return ctx.answerCbQuery('نامعتبره.');
    await ctx.answerCbQuery();
    await ctx.editMessageText(`مطمئنی؟ **${esc(c.name)}** ${kind === 'race' ? 'نژادش' : 'کلاسش'} می‌شه **${label}**.`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[
        Markup.button.callback('✅ آره', `edit${kind}yes:${id}:${key}`),
        Markup.button.callback('نه', `editpick:${id}`),
      ]]) }).catch(() => {});
  });

  bot.action(/^edit(race|class)yes:(.+):(\w+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const [, kind, id, key] = ctx.match;
    const c = findOwnChar(ctx, id);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    const res = kind === 'race' ? changeRace(c, key) : changeClass(c, key);
    if (!res.ok) return ctx.answerCbQuery(res.reason, { show_alert: true });
    store.setCharacter(c);
    await ctx.answerCbQuery('انجام شد ✅');
    await ctx.editMessageText(`✅ انجام شد!\n\n${fullSheet(c)}`, { parse_mode: 'Markdown' }).catch(() => {});
  });

  bot.action(/^edit(reroll|reset):(.+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const [, kind, id] = ctx.match;
    const c = findOwnChar(ctx, id);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery();
    const warn = kind === 'reroll'
      ? `🎲 توانایی‌های **${esc(c.name)}** از نو رول می‌شن. قبلی‌ها برنمی‌گردن!`
      : `♻️ **${esc(c.name)}** کامل ریست می‌شه: سطح ۱، بدون XP و طلا و آیتم. مطمئنی؟`;
    await ctx.editMessageText(warn, { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[
      Markup.button.callback('✅ آره، مطمئنم', `edit${kind}yes:${id}`),
      Markup.button.callback('نه، ولش کن', `editpick:${id}`),
    ]]) }).catch(() => {});
  });

  bot.action(/^edit(reroll|reset)yes:(.+)$/, async (ctx) => {
    if (await editGuard(ctx)) return;
    const [, kind, id] = ctx.match;
    const c = findOwnChar(ctx, id);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    if (kind === 'reroll') rerollAbilities(c); else resetCharacter(c);
    store.setCharacter(c);
    await ctx.answerCbQuery('انجام شد ✅');
    await ctx.editMessageText(`✅ انجام شد!\n\n${fullSheet(c)}`, { parse_mode: 'Markdown' }).catch(() => {});
  });

  // ---------- spells / shop / rest ----------
  bot.command('spells', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'spell', 'اول /character بساز.');
    const known = knownSpells(c);
    if (!known.length) return replyGroup(ctx, 'spell', `کلاس ${CLASSES[c.cls].fa} جادو نداره. با شمشیر و تبر کارش رو راه می‌ندازه ⚔️`);
    const slots = spellSlotsFor(c.cls, c.level);
    const slotLine = slots.map((max, i) => max ? `سطح ${i + 1}: ${max - (c.spellSlotsUsed[i] || 0)}/${max}` : null).filter(Boolean).join(' | ');
    const lines = known.map((key) => { const s = SPELLS[key]; return `${s.level === 0 ? '✨' : '🔮'} **${s.fa}** ${s.level === 0 ? '' : `(سطح ${s.level}) `}— /cast ${key}`; });
    return replyGroup(ctx, 'spell', `📖 **جادوهای ${esc(c.name)}**\nاسلات‌ها: ${slotLine || '—'}\n\n${lines.join('\n')}`,
      { parse_mode: 'Markdown' });
  });

  bot.command('cast', async (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'spell', 'اول /character بساز.');
    const [key, ...rest] = argText(ctx).split(/\s+/).filter(Boolean);
    if (!key || !SPELLS[key]) return replyGroup(ctx, 'spell', 'جادو رو مشخص کن: /cast cure_wounds\nلیست جادوهات: /spells');
    const spell = SPELLS[key];
    // In combat, casting goes through the turn buttons.
    const game = store.getGame(ctx.chat.id);
    if (game?.combat && isGroup(ctx)) return replyGroup(ctx, 'spell', 'وسط کامبت از دکمه‌ی «✨ جادو» توی نوبتت استفاده کن.');
    let target = c;
    if (spell.kind === 'heal' && rest.length && game) {
      const targetName = rest.join(' ');
      const found = game.players.map((id) => store.getCharacter(id)).find((p) => p && p.name === targetName);
      if (found) target = found;
    }
    if (spell.kind === 'damage') return replyGroup(ctx, 'spell', 'جادوی دمیجی رو وسط کامبت بزن؛ بیرون کامبت هدفی نیست 😅');
    const res = castSpell(c, key, { target });
    if (!res.ok) return replyGroup(ctx, 'spell', res.reason || 'نشد.');
    store.setCharacter(c);
    if (target !== c) store.setCharacter(target);
    return replyGroup(ctx, 'spell', res.text);
  });

  bot.command('shop', (ctx) => {
    const c = myChar(ctx);
    const gold = c ? `\n\n🪙 طلای تو: ${c.gold}` : '';
    return replyGroup(ctx, 'shop', formatShop() + gold);
  });
  bot.command('buy', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'shop', 'اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0];
    if (!key || !SHOP_ITEMS[key]) return replyGroup(ctx, 'shop', 'آیتم رو مشخص کن: /buy potion_healing\nلیست: /shop');
    const res = buyItem(c, key);
    if (res.ok) store.setCharacter(c);
    return replyGroup(ctx, 'shop', res.text || res.reason);
  });
  bot.command('sell', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'shop', 'اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0];
    if (!key || !SHOP_ITEMS[key]) return replyGroup(ctx, 'shop', 'آیتم رو مشخص کن: /sell dagger');
    const res = sellItem(c, key);
    if (res.ok) store.setCharacter(c);
    return replyGroup(ctx, 'shop', res.text || res.reason);
  });
  bot.command('equip', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'shop', 'اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0];
    if (!key || !SHOP_ITEMS[key]) return replyGroup(ctx, 'shop', 'آیتم رو مشخص کن: /equip longsword (اول از /shop بخرش)');
    const res = equipItem(c, key);
    if (res.ok) store.setCharacter(c);
    return replyGroup(ctx, 'shop', res.text || res.reason);
  });
  bot.command('use', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'shop', 'اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0] || 'potion_healing';
    if (!SHOP_ITEMS[key]) return replyGroup(ctx, 'shop', 'آیتم نامعتبره. مثال: /use potion_healing');
    const game = store.getGame(ctx.chat.id);
    if (game?.combat && isGroup(ctx)) return replyGroup(ctx, 'shop', 'وسط کامبت از دکمه‌ی معجون توی نوبتت استفاده کن.');
    const res = useItem(c, key);
    if (res.ok) store.setCharacter(c);
    return replyGroup(ctx, 'shop', res.text || res.reason);
  });
  bot.command('rest', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'rest', 'اول /character بساز.');
    const kind = argText(ctx).split(/\s+/)[0];
    if (kind === 'long') {
      longRest(c); store.setCharacter(c);
      return replyGroup(ctx, 'rest', `🌙 **${esc(c.name)}** استراحت طولانی کرد: HP و اسلات‌های جادو کامل برگشتن. ❤️ ${c.hp}/${c.maxHp}`);
    }
    if (kind === 'short') {
      const res = shortRest(c);
      if (!res.ok) return replyGroup(ctx, 'rest', res.reason);
      store.setCharacter(c);
      return replyGroup(ctx, 'rest', `☕ استراحت کوتاه: +${res.healed} HP (❤️ ${c.hp}/${c.maxHp}) — Hit Die باقی‌مانده: ${res.hitDiceLeft}`);
    }
    return replyGroup(ctx, 'rest', 'کدوم استراحت؟ /rest long یا /rest short');
  });

  bot.command('flask', (ctx) => {
    const c = myChar(ctx);
    if (!c) return replyGroup(ctx, 'bonfire', 'اول /character بساز.');
    ensureFlask(c);
    const game = store.getGame(ctx.chat.id);
    if (game?.combat) return replyGroup(ctx, 'bonfire', 'وسط کامبت از دکمه‌ی 🔥 فلاسک توی نوبتت استفاده کن.');
    const res = useFlask(c);
    if (!res.ok) return replyGroup(ctx, 'bonfire', res.reason);
    store.setCharacter(c);
    return replyGroup(ctx, 'bonfire', `🔥 **${esc(c.name)}** از فلاسک نوشید: **+${res.healed}** ${hpBar(c.hp, c.maxHp)} ${c.hp}/${c.maxHp} (فلاسک: ${res.left}/${c.maxFlasks})`,
      { parse_mode: 'Markdown' });
  });

  // ---------- lobby ----------
  const progressOf = (chatId) => {
    const pr = store.getCampaignProgress(chatId);
    if (!pr) return null;
    return { campaignId: pr.campaignId || 'moon_temple', sceneId: pr.sceneId, seed: pr.seed, solo: pr.solo, journal: pr.journal || null };
  };
  const campaignButtons = (prefix) => campaignList().map((c) => [
    Markup.button.callback(`${c.emoji} ${c.title} (${c.length})${c.adult ? ' 🔞' : ''}`, `${prefix}:${c.id}`),
  ]);

  bot.command('newgame', async (ctx) => {
    if (!isGroup(ctx)) return ctx.reply('بازی گروهی توی گروه ساخته می‌شه. برای بازی تک‌نفره توی همین پیوی /solo بزن 🎲');
    if (store.getGame(ctx.chat.id)) return replyGroup(ctx, 'lobby', 'یه بازی همین الان توی این گروه هست. با /endgame تمومش کن یا /resume ادامه‌ش بده.');
    const progress = progressOf(ctx.chat.id);
    await replyGroup(ctx, 'lobby',
      'بازی جدید D&D\nحالت DM رو انتخاب کنید:' +
      (progress ? `\n\n💾 پیشرفت ذخیره‌شده دارید: کمپین «${getCampaign(progress.campaignId).title}» (صحنه: ${progress.sceneId}) — اگه همون کمپین رو انتخاب کنید از همونجا ادامه می‌دیم.` : ''),
      Markup.inlineKeyboard([
        [Markup.button.callback('🤖 ربات DM باشه (انتخاب کمپین)', 'mode:bot')],
        [Markup.button.callback('🎭 من DM می‌شم، ربات دستیارم باشه', 'mode:human')],
      ]));
  });

  bot.action('mode:bot', async (ctx) => {
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    await ctx.answerCbQuery();
    await editGroup(ctx, 'lobby', '🤖 ربات DM می‌شه. کمپین رو انتخاب کنید:', Markup.inlineKeyboard(campaignButtons('campaign')));
  });

  bot.action(/^campaign:(\w+)$/, async (ctx) => {
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    const campaignId = ctx.match[1];
    const progress = progressOf(ctx.chat.id);
    const resume = progress && progress.campaignId === campaignId;
    const game = createGame({
      chatId: ctx.chat.id, hostId: ctx.from.id, dmMode: 'bot', campaignId,
      seed: resume && progress.seed ? progress.seed : undefined,
      journal: resume ? progress.journal : null,
    });
    store.setGame(game);
    await ctx.answerCbQuery();
    await editGroup(ctx, 'lobby', lobbyText(game), lobbyKeyboard());
  });

  // ---------- solo mode (private chat) ----------
  bot.command('solo', async (ctx) => {
    if (isGroup(ctx)) return replyGroup(ctx, 'system', 'حالت تک‌نفره توی پیوی رباته. اونجا /solo بزن 🎲');
    if (!store.getCharacter(ctx.from.id)) return ctx.reply('اول با /character کاراکترت رو بساز، بعد /solo بزن.');
    const existing = store.getGame(ctx.chat.id);
    if (existing) {
      if (existing.combat) return ctx.reply(combatStatus(existing.combat), { parse_mode: 'Markdown' });
      if (existing.vote) { await sendVoteMessage(ctx.chat.id, existing); return; }
      if (existing.sceneId) return showScene(ctx.chat.id, existing, existing.sceneId);
      return ctx.reply('یه بازی تک‌نفره در جریانه. با /endgame تمومش کن.');
    }
    const progress = progressOf(ctx.chat.id);
    await ctx.reply(
      '🎲 **حالت تک‌نفره** — کمپین رو انتخاب کن:' +
      (progress ? `\n💾 پیشرفت ذخیره‌شده: «${getCampaign(progress.campaignId).title}»` : ''),
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(campaignButtons('solocampaign')) });
  });

  bot.action(/^solocampaign:(\w+)$/, async (ctx) => {
    if (isGroup(ctx)) return ctx.answerCbQuery('تک‌نفره توی پیوی رباته.');
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    await ctx.answerCbQuery();
    await ctx.editMessageText('🧑‍🤝‍🧑 چند همراه هوش مصنوعی کنارت باشن؟ (برای تعادل کامبت ۲ تا پیشنهاد می‌شه)',
      Markup.inlineKeyboard([
        [Markup.button.callback('⚔️ دو همراه', `solostart:${ctx.match[1]}:2`)],
        [Markup.button.callback('🗡 یک همراه', `solostart:${ctx.match[1]}:1`)],
        [Markup.button.callback('🐺 تنهای تنها', `solostart:${ctx.match[1]}:0`)],
      ])).catch(() => {});
  });

  bot.action(/^solostart:(\w+):(\d)$/, async (ctx) => {
    if (isGroup(ctx)) return ctx.answerCbQuery('تک‌نفره توی پیوی رباته.');
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    const character = store.getCharacter(ctx.from.id);
    if (!character) return ctx.answerCbQuery('اول /character بساز.', { show_alert: true });
    const campaignId = ctx.match[1];
    const companionCount = Number(ctx.match[2]);
    const progress = progressOf(ctx.chat.id);
    const resume = progress && progress.campaignId === campaignId;
    const game = createGame({
      chatId: ctx.chat.id, hostId: ctx.from.id, dmMode: 'bot', campaignId, solo: true,
      seed: resume && progress.seed ? progress.seed : undefined,
      journal: resume ? progress.journal : null,
      companions: makeCompanions(companionCount, character.level),
    });
    game.players = [ctx.from.id];
    game.phase = 'playing';
    store.data.stats.gamesPlayed += 1;
    store.setGame(game);
    await ctx.answerCbQuery('ماجرا شروع شد! 🎲');
    const compText = game.companions.length
      ? `\n🧑‍🤝‍🧑 همراه‌هات:\n${game.companions.map((c) => `• **${esc(c.name)}** (${CLASSES[c.cls].fa}) — «${c.quip}»`).join('\n')}`
      : '\n🐺 تنهایی می‌ری؛ شجاعانه‌ست، ولی سخت‌تره.';
    await ctx.editMessageText(
      `🎲 **${getCampaign(campaignId).title}** — حالت تک‌نفره${compText}`,
      { parse_mode: 'Markdown' }).catch(() => {});
    await sendSheetPrivate(ctx.from.id, character);
    const campaign = getCampaign(campaignId);
    const resumeId = resume && sceneById(game, progress.sceneId) && !sceneById(game, progress.sceneId).end
      ? progress.sceneId : campaign.scenes[0].id;
    if (resumeId !== campaign.scenes[0].id) {
      await sendGroup(ctx.chat.id, 'story', '💾 کمپین ذخیره‌شده از همونجا ادامه پیدا می‌کنه…');
    }
    await showScene(ctx.chat.id, game, resumeId);
  });

  bot.action(/^mode:human$/, async (ctx) => {
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    const dmMode = 'human';
    const game = createGame({ chatId: ctx.chat.id, hostId: ctx.from.id, dmMode, dmId: ctx.from.id });
    store.setGame(game);
    await ctx.answerCbQuery();
    await editGroup(ctx, 'lobby', lobbyText(game), lobbyKeyboard());
    if (dmMode === 'human') {
      try {
        await bot.telegram.sendMessage(ctx.from.id,
          '🎭 تو DM این بازی هستی!\nدستورهای تو (اینجا توی پیوی):\n/narrate متن روایت\n/combat goblin,goblin\n/check stealth 12\n/vote سؤال | گزینه۱ | گزینه۲\n/xp 100\n/loot\n\nوقتی بازیکن‌ها جوین شدن، توی گروه دکمه‌ی «شروع بازی» رو بزن.');
      } catch { /* DM hasn't started bot privately */ }
    }
  });

  function lobbyText(game) {
    const names = game.players.map((id) => {
      const c = store.getCharacter(id);
      return c ? `🧙 ${esc(c.name)} (${CLASSES[c.cls].fa} سطح ${c.level})` : `👤 ${id}`;
    });
    return [
      game.dmMode === 'bot' ? `🤖 DM: ربات — کمپین «${getCampaign(game.campaignId).title}»${getCampaign(game.campaignId).adult ? ' 🔞' : ''}` : '🎭 DM: انسان (روایت با DM، مدیریت با ربات)',
      '', names.length ? names.join('\n') : 'هنوز کسی جوین نشده…', '',
      'اول توی پیوی /character بسازید، بعد جوین بشید.',
    ].join('\n');
  }
  const lobbyKeyboard = () => Markup.inlineKeyboard([
    [Markup.button.callback('✋ جوین شدن', 'join'), Markup.button.callback('🚪 خروج', 'leave')],
    [Markup.button.callback('▶️ شروع بازی (میزبان)', 'startgame')],
  ]);

  bot.action('join', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return ctx.answerCbQuery('بازی‌ای نیست.');
    if (!store.getCharacter(ctx.from.id)) return ctx.answerCbQuery('اول توی پیوی ربات /character بساز!', { show_alert: true });
    const res = joinGame(game, ctx.from.id);
    if (!res.ok) return ctx.answerCbQuery(res.reason, { show_alert: true });
    store.setGame(game);
    await ctx.answerCbQuery('جوین شدی! 🎉');
    await editGroup(ctx, 'lobby', lobbyText(game), lobbyKeyboard());
    await sendSheetPrivate(ctx.from.id, store.getCharacter(ctx.from.id));
  });

  bot.action('leave', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game || !leaveGame(game, ctx.from.id)) return ctx.answerCbQuery('توی بازی نیستی.');
    store.setGame(game);
    await ctx.answerCbQuery('خارج شدی.');
    await editGroup(ctx, 'lobby', lobbyText(game), lobbyKeyboard());
  });

  bot.action('startgame', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return ctx.answerCbQuery('بازی‌ای نیست.');
    const check = canStart(game, ctx.from.id);
    if (!check.ok) return ctx.answerCbQuery(check.reason, { show_alert: true });
    game.phase = 'playing';
    store.data.stats.gamesPlayed += 1;
    store.setGame(game);
    await ctx.answerCbQuery('بازی شروع شد! 🎲');
    for (const id of game.players) await sendSheetPrivate(id, store.getCharacter(id));
    if (game.dmMode === 'bot') {
      const progress = progressOf(ctx.chat.id);
      const campaign = getCampaign(game.campaignId);
      const resumeId = progress && progress.campaignId === game.campaignId
        && sceneById(game, progress.sceneId) && !sceneById(game, progress.sceneId).end
        ? progress.sceneId : campaign.scenes[0].id;
      if (resumeId !== campaign.scenes[0].id) {
        await sendGroup(ctx.chat.id, 'story', '💾 کمپین ذخیره‌شده از همونجا ادامه پیدا می‌کنه…');
      }
      await showScene(ctx.chat.id, game, resumeId);
    } else {
      await sendGroup(ctx.chat.id, 'dm',
        'بازی شروع شد! DM روایت رو شروع می‌کنه…\nDM عزیز، از پیوی ربات با /narrate روایت کن.');
    }
  });

  bot.command('party', (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return replyGroup(ctx, 'party', 'بازی فعالی نیست.');
    const lines = partyCharacters(game).map((c) => {
      let line = hpLine(c.name, c.hp, c.maxHp, c.isCompanion ? '🤖' : '🧙');
      if (isSouls(game) && !c.isCompanion) line += ` · 👻 ${soulsBalance(game, c.userId)} روح`;
      return line;
    });
    let text = lines.join('\n') || 'خالی';
    if (isCompetitive(game)) { registerPartyScorers(game); text += `\n\n${formatLeaderboard(game, esc)}`; }
    return replyGroup(ctx, 'party', text);
  });

  bot.command('resume', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (game?.combat) return replyGroup(ctx, 'combat', combatStatus(game.combat));
    if (game?.vote) { await sendVoteMessage(ctx.chat.id, game); return; }
    if (game && game.dmMode === 'bot' && game.sceneId) return showScene(ctx.chat.id, game, game.sceneId);
    const progress = progressOf(ctx.chat.id);
    if (progress) return replyGroup(ctx, 'story', `💾 پیشرفت کمپین «${getCampaign(progress.campaignId).title}» ذخیره‌ست (صحنه: ${progress.sceneId}). ${isGroup(ctx) ? 'با /newgame و انتخاب همون کمپین' : 'با /solo و انتخاب همون کمپین'} ادامه‌ش بده.`);
    return replyGroup(ctx, 'system', 'چیزی برای ادامه دادن نیست. با /newgame شروع کنید.');
  });

  bot.command('kick', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return replyGroup(ctx, 'system', 'بازی‌ای نیست.');
    if (!(await isAdmin(ctx, game))) return replyGroup(ctx, 'system', 'فقط میزبان، DM یا ادمین گروه می‌تونه بازیکن اخراج کنه.');
    let targetId = ctx.message.reply_to_message?.from?.id;
    if (!targetId) {
      const targetName = argText(ctx);
      targetId = game.players.find((id) => store.getCharacter(id)?.name === targetName);
    }
    if (!targetId) return replyGroup(ctx, 'system', 'روی پیام بازیکن ریپلای کن و /kick بزن، یا اسم کاراکترش رو بنویس: /kick اصغر تبر');
    const res = kickPlayer(game, game.hostId, targetId); // admin already verified
    if (!res.ok) return replyGroup(ctx, 'system', res.reason);
    store.setGame(game);
    await replyGroup(ctx, 'system', '🚪 بازیکن از بازی اخراج شد.');
    // If everyone left has already voted, don't wait for the timer.
    if (game.vote && allVoted(game)) await finalizeVote(ctx.chat.id, game, 'complete');
  });

  // End-of-campaign recap (Nasr, 2026-12-30): what happened, where the
  // party went, and how everyone ended up — posted in the group.
  async function sendCampaignSummary(chatId, game, finished = true) {
    ensureJournal(game);
    const title = game.dmMode === 'bot' ? getCampaign(game.campaignId).title : 'ماجرای DM انسانی';
    const text = formatCampaignSummary(game, { title, party: partyCharacters(game), finished });
    // In groups the bold header already says «خلاصه‌ی کمپین — <title>»,
    // so drop the body's own title line there; solo keeps it.
    const body = isGroupChatId(chatId) ? text.split('\n').slice(1).join('\n') : text;
    return sendGroup(chatId, 'summary', body, {}, title);
  }
  const journalHasStory = (game) => {
    const j = ensureJournal(game);
    return j.entries.length > 0 || j.scenes.length > 0;
  };

  bot.command('summary', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return replyGroup(ctx, 'summary', 'بازی فعالی نیست که خلاصه‌ش رو بفرستم.');
    if (!journalHasStory(game)) return replyGroup(ctx, 'summary', 'هنوز اتفاقی نیفتاده که خلاصه‌ش کنم؛ ماجرا رو شروع کنید!');
    return sendCampaignSummary(ctx.chat.id, game, false);
  });

  bot.command('endgame', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return replyGroup(ctx, 'system', 'بازی‌ای نیست.');
    if (!(await isAdmin(ctx, game))) return replyGroup(ctx, 'system', 'فقط میزبان، DM یا ادمین گروه می‌تونه بازی رو تموم کنه.');
    clearTurnTimer(ctx.chat.id);
    if (game.vote) await discardVote(ctx.chat.id, game);
    const hadStory = game.phase !== 'lobby' && journalHasStory(game);
    store.deleteGame(ctx.chat.id);
    if (hadStory) await sendCampaignSummary(ctx.chat.id, game, false);
    await replyGroup(ctx, 'system', '🏁 بازی تموم شد. کاراکترها، XP و پیشرفت کمپین ذخیره موندن؛ با /newgame ادامه می‌دیم!');
  });

  // ---------- bot-DM campaign ----------
  const partyLevel = (game) => {
    const levels = game.players.map((id) => store.getCharacter(id)?.level || 1);
    return Math.max(1, Math.round(levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length)));
  };
  const partySize = (game) => game.players.length + (game.companions?.length || 0);

  // Random event between scenes: wandering monsters, traps, treasure,
  // NPCs, omens. Seeded per run, so replays differ but a run is consistent.
  async function maybeRandomEvent(chatId, game, nextSceneId) {
    const next = sceneById(game, nextSceneId);
    if (!next || next.end) return false;
    game.randomCounter = (game.randomCounter || 0) + 1;
    const rng = runRng(game);
    const event = rollRandomEvent({ partyLevel: partyLevel(game), partySize: partySize(game), rng });
    if (!event) { store.setGame(game); return false; }
    logJournal(game, '🌪', `اتفاق ناگهانی: ${sceneTitle(event.text, 70)}`, { stat: 'randomEvents' });
    store.setGame(game);
    if (event.type === 'combat') {
      await sendGroup(chatId, 'event', event.text);
      await beginCombat(chatId, game, event.monsters, { after: nextSceneId, randomEvent: true });
      return true;
    }
    await sendGroup(chatId, 'event', event.text);
    if (event.type === 'trap') {
      const skillAbility = event.skill;
      let best = null;
      for (const c of partyCharacters(game)) {
        if (c.hp > 0 && (!best || c.abilities[skillAbility] > best.abilities[skillAbility])) best = c;
      }
      if (best) {
        const mod = abilityMod(best.abilities[skillAbility]);
        const result = roll(`1d20${mod >= 0 ? '+' : ''}${mod}`, { rng });
        if (isCompetitive(game)) {
          scoreSkillCheck(game, best.userId, best.name, { skill: null, dc: event.dc, success: result.total >= event.dc });
          store.setGame(game);
        }
        if (result.total >= event.dc) {
          logJournal(game, '✅', `${esc(best.name)} از تله سالم رد شد`, { stat: 'checksPassed' });
          await sendGroup(chatId, 'check',
            `✅ **${esc(best.name)}** ${trapFlavor(true)} ${formatRoll(result)} (DC ${event.dc})`,
            { parse_mode: 'Markdown' });
        } else {
          const damage = roll(event.damage, { rng }).total;
          best.hp = Math.max(1, best.hp - damage);
          if (event.condition) { best.conditions = { ...(best.conditions || {}), [event.condition]: 2 }; }
          logJournal(game, '❌', `${esc(best.name)} توی تله افتاد و ${damage} دمیج خورد`, { stat: 'checksFailed' });
          if (!best.isCompanion) store.setCharacter(best);
          await sendGroup(chatId, 'check',
            `❌ **${esc(best.name)}** — ${trapFlavor(false)} **-${damage}** ${hpBar(best.hp, best.maxHp)} ${best.hp}/${best.maxHp} ${formatRoll(result)} (DC ${event.dc})`,
            { parse_mode: 'Markdown' });
        }
      }
    } else if (event.type === 'treasure') {
      await giveLoot(chatId, game, null, event.loot);
    } else if (event.type === 'npc' || event.type === 'omen') {
      const lines = [];
      for (const c of partyCharacters(game)) {
        if (event.heal && c.hp > 0) c.hp = Math.min(c.maxHp, c.hp + event.heal);
        if (event.gold && !c.isCompanion) c.gold += event.gold;
        if (event.potion && !c.isCompanion) { ensureInventory(c); c.items.potion_healing = (c.items.potion_healing || 0) + 1; }
        if (!c.isCompanion) store.setCharacter(c);
        lines.push(hpLine(c.name, c.hp, c.maxHp));
      }
      if (event.heal || event.gold || event.potion) {
        await sendGroup(chatId, 'reward',
          `${event.heal ? `💚 پارتی ${event.heal} HP جون گرفت. ` : ''}${event.gold ? `🪙 هر نفر ${event.gold} طلا گرفت. ` : ''}${event.potion ? '🧪 یک معجون درمان هم رسید.' : ''}\n${lines.join('\n')}`,
          { parse_mode: 'Markdown' });
      }
    }
    store.setGame(game);
    return false;
  }

  function partyCharacters(game) {
    const chars = game.players.map((id) => store.getCharacter(id)).filter(Boolean);
    return [...chars, ...(game.companions || [])];
  }

  // Competitive campaigns (campaign.competitive): effort scoring, one winner.
  const isCompetitive = (game) => Boolean(getCampaign(game.campaignId).competitive);
  const isSouls = (game) => Boolean(getCampaign(game.campaignId).souls);
  function registerPartyScorers(game) {
    if (!isCompetitive(game)) return;
    for (const c of partyCharacters(game)) registerScorer(game, c.userId, c.name);
  }
  async function sendLeaderboard(chatId, game) {
    if (!isCompetitive(game)) return;
    registerPartyScorers(game);
    await sendGroup(chatId, 'leaderboard', formatLeaderboard(game, esc).split('\n').slice(1).join('\n') || 'هنوز امتیازی نیست.');
  }
  async function announceCompetitiveWinner(chatId, game) {
    registerPartyScorers(game);
    const participants = partyCharacters(game).map((c) => ({
      userId: c.userId, name: c.name, chaMod: abilityMod(c.abilities.cha),
    }));
    const result = determineWinner(game, participants, runRng(game));
    if (!result) return;
    let text = formatLeaderboard(game, esc) + '\n\n';
    if (result.rolloff.length) {
      text += '🎭 **مرگ ناگهانی!** امتیازها مساوی شد؛ مسابقه‌ی اجرا و دلربایی:\n'
        + result.rolloff.map((r) => `• ${esc(r.name)}: تاس ${r.natural}، مجموع ${r.total}`).join('\n') + '\n\n';
    }
    text += `🏆 **برنده‌ی نهایی: ${esc(result.winner.name)}** با ${result.winner.total} امتیاز! ${getCampaign(game.campaignId).winnerText || 'افسانه‌ی امشب شد! 🏆'}`;
    const others = result.leaderboard.filter((r) => r.userId !== result.winner.userId);
    if (others.length) {
      text += '\n\n🎁 **جایزه‌ی تسلی بقیه:**\n'
        + others.map((r, i) => `• ${esc(r.name)} (${r.total} امتیاز): ${CONSOLATIONS[i % CONSOLATIONS.length]}`).join('\n');
    }
    logJournal(game, '🏆', `برنده‌ی نهایی: ${esc(result.winner.name)} با ${result.winner.total} امتیاز`);
    await sendGroup(chatId, 'winner', text);
  }

  async function showScene(chatId, game, sceneId, { transition = false } = {}) {
    if (transition && await maybeRandomEvent(chatId, game, sceneId)) return;
    const scene = sceneById(game, sceneId);
    if (!scene) return;
    game.sceneId = sceneId;
    game.phase = 'playing';
    logScene(game, scene.text);
    if (game.vote) await discardVote(chatId, game); // close any open poll
    store.setGame(game);
    store.setCampaignProgress(chatId, scene.end ? null
      : { campaignId: game.campaignId, sceneId, seed: game.seed, solo: Boolean(game.solo), journal: game.journal, savedAt: Date.now() });
    registerPartyScorers(game);
    if (isSouls(game)) {
      ensureSouls(game);
      for (const id of game.players) {
        const got = retrieveBloodstain(game, id, sceneId);
        if (got > 0) {
          const c = store.getCharacter(id);
          logJournal(game, '🩸', `${esc(c?.name || '')} لکه‌ی خونش رو پیدا کرد و ${got} روح برگشت`);
          await sendGroup(chatId, 'death', `🩸 **${esc(c?.name || '')}** لکه‌ی خونش رو پیدا کرد: **+${got} روح** 👻`, { parse_mode: 'Markdown' });
        }
      }
      store.setGame(game);
    }
    await sendGroup(chatId, 'story', scene.text, {}, getCampaign(game.campaignId).title);
    if (scene.bonfire && isSouls(game)) {
      restAtBonfire(game, partyCharacters(game), sceneId);
      for (const c of partyCharacters(game)) if (!c.isCompanion) store.setCharacter(c);
      logJournal(game, '🔥', 'پارتی کنار آتش مقدس استراحت کرد', { stat: 'rests' });
      store.setGame(game);
      await sendGroup(chatId, 'bonfire', bonfireText());
    }
    if (scene.fogGate) await sendGroup(chatId, 'boss', fogGateText());
    if (transition && !scene.end) await sendLeaderboard(chatId, game);
    if (scene.rest) {
      const lines = [];
      for (const c of partyCharacters(game)) {
        ensureSpellState(c);
        if (scene.rest === 'long') longRest(c); else shortRest(c);
        if (!c.isCompanion) store.setCharacter(c);
        lines.push(hpLine(c.name, c.hp, c.maxHp));
      }
      logJournal(game, '🌙', scene.rest === 'long' ? 'پارتی استراحت طولانی کرد' : 'پارتی استراحت کوتاه کرد', { stat: 'rests' });
      store.setGame(game);
      await sendGroup(chatId, 'rest',
        `${scene.rest === 'long' ? 'استراحت طولانی' : 'استراحت کوتاه'}\n${lines.join('\n')}`);
    }
    if (scene.loot) await giveLoot(chatId, game);
    if (scene.combat) return beginCombat(chatId, game, scene.combat, { after: scene.next });
    if (scene.end) {
      if (isCompetitive(game)) await announceCompetitiveWinner(chatId, game);
      logJournal(game, '🏁', `پایان کمپین: ${sceneTitle(scene.text, 70)}`);
      // Recap of everything that happened, right here in the group.
      await sendCampaignSummary(chatId, game, true);
      store.deleteGame(chatId);
      store.setCampaignProgress(chatId, null);
      return;
    }
    if (scene.choices?.length) {
      const ordered = shuffle(scene.choices, runRng(game));
      startVote(game, game.solo ? 'چی کار می‌کنی؟' : 'پارتی چی کار کنه؟',
        ordered.map((c) => ({ id: c.id, fa: c.fa })), { type: 'scene', sceneId },
        { timeoutMs: game.solo ? null : voteTimeoutMs });
      store.setGame(game);
      await sendVoteMessage(chatId, game);
    } else if (scene.next) {
      await showScene(chatId, game, scene.next, { transition: true });
    }
  }

  // ---------- party voting: native Telegram poll in groups ----------
  // Solo (private chat) keeps inline buttons; group votes are a real
  // Telegram Poll (non-anonymous so only party members' votes count).
  // If the poll can't be created, fall back to buttons so the game
  // never stalls. A timer resolves the vote if not everyone votes.
  function clearVoteTimer(chatId) {
    if (voteTimers.has(chatId)) { clearTimeout(voteTimers.get(chatId)); voteTimers.delete(chatId); }
  }

  function scheduleVoteTimer(chatId, game) {
    clearVoteTimer(chatId);
    if (game.solo || !game.vote) return;
    if (!game.vote.deadline) game.vote.deadline = Date.now() + voteTimeoutMs;
    const startedAt = game.vote.startedAt;
    const delay = Math.max(0, game.vote.deadline - Date.now());
    const timer = setTimeout(() => {
      voteTimers.delete(chatId);
      const fresh = store.getGame(chatId);
      if (fresh?.vote && fresh.vote.startedAt === startedAt) {
        finalizeVote(chatId, fresh, 'timeout').catch((err) => console.error('vote timeout error:', err?.message || err));
      }
    }, delay);
    timer.unref?.();
    voteTimers.set(chatId, timer);
  }

  async function discardVote(chatId, game) {
    clearVoteTimer(chatId);
    if (game.vote?.pollMessageId) {
      await bot.telegram.stopPoll(chatId, game.vote.pollMessageId).catch(() => {});
    }
    game.vote = null;
  }

  async function sendVoteButtons(chatId, game) {
    game.vote.mode = 'buttons';
    store.setGame(game);
    const buttons = game.vote.options.map((o) => [Markup.button.callback(o.fa, `vote:${o.id}`)]);
    await sendGroup(chatId, 'vote',
      `**${esc(game.vote.question)}**\nهمه‌ی بازیکن‌ها رأی بدن (${votedCount(game)}/${game.players.length})`,
      Markup.inlineKeyboard(buttons));
    scheduleVoteTimer(chatId, game);
  }

  async function sendVoteMessage(chatId, game) {
    if (!game.vote) return;
    // A poll is already open (e.g. /resume or after a restart): point
    // players at it instead of opening a second one, and make sure the
    // resolution timer is armed from the persisted deadline.
    if (game.vote.pollId) {
      scheduleVoteTimer(chatId, game);
      store.setGame(game);
      if (Date.now() >= (game.vote.deadline || 0)) return; // timer fires now
      await sendGroup(chatId, 'vote',
        `رأی‌گیری در جریانه — روی نظرسنجی بالا رأی بدید (${votedCount(game)}/${game.players.length}). فقط رأی بازیکن‌های پارتی حساب می‌شه.`);
      return;
    }
    if (game.solo) return sendVoteButtons(chatId, game);
    const options = game.vote.options.map((o) => String(o.fa).slice(0, 100));
    if (options.length < 2 || options.length > 10) return sendVoteButtons(chatId, game);
    try {
      const seconds = Math.round(voteTimeoutMs / 1000);
      const question = pollQuestion('vote', game.vote.question, `فقط رأی پارتی حسابه؛ ${seconds} ثانیه`);
      const msg = await bot.telegram.sendPoll(chatId, question, options, {
        is_anonymous: false,
        allows_multiple_answers: false,
      });
      game.vote.mode = 'poll';
      game.vote.pollId = msg.poll.id;
      game.vote.pollMessageId = msg.message_id;
      if (!game.vote.deadline) game.vote.deadline = Date.now() + voteTimeoutMs;
      store.setGame(game);
      scheduleVoteTimer(chatId, game);
    } catch (err) {
      console.error('sendPoll failed, falling back to buttons:', err?.message || err);
      game.vote.pollId = null;
      game.vote.pollMessageId = null;
      await sendVoteButtons(chatId, game);
    }
  }

  async function finalizeVote(chatId, game, reason = 'complete') {
    if (!game.vote || resolvingVotes.has(chatId)) return;
    resolvingVotes.add(chatId);
    try {
      clearVoteTimer(chatId);
      const vote = game.vote;
      const result = resolveVote(game, runRng(game));
      const winner = vote.options.find((o) => o.id === result.winner);
      if (vote.pollMessageId) {
        await bot.telegram.stopPoll(chatId, vote.pollMessageId).catch(() => {});
      }
      game.vote = null;
      game.phase = 'playing';
      store.setGame(game);
      const tallyLines = vote.options
        .map((o) => `${o.id === result.winner ? '🏆' : '•'} ${esc(o.fa)} ${result.tally[o.id] || 0}`)
        .join('  ');
      let note = '';
      if (reason === 'timeout') note = '\n⏰ وقت رأی‌گیری تموم شد؛ با رأی‌های ثبت‌شده جلو می‌ریم.';
      if (result.voted === 0) note += '\n🎲 کسی رأی نداد، پس تاس سرنوشت انتخاب کرد!';
      else if (result.tieBroken) note += '\n🎲 رأی‌ها مساوی شد، پس تاس سرنوشت بین گزینه‌های مساوی انتخاب کرد!';
      await sendGroup(chatId, 'voteResult',
        `**${esc(winner.fa)}** (${result.voted}/${result.total})\n${tallyLines}${note}`);
      if (vote.context?.type === 'scene') {
        await resolveSceneChoice(chatId, game, vote.context.sceneId, result.winner);
      }
    } finally {
      resolvingVotes.delete(chatId);
    }
  }

  bot.on('poll_answer', async (ctx) => {
    const answer = ctx.pollAnswer || ctx.update.poll_answer;
    const game = Object.values(store.data.games)
      .find((g) => g.vote?.pollId && g.vote.pollId === answer?.poll_id);
    if (!game) return;
    const res = applyPollAnswer(game, answer, runRng(game));
    if (!res.ok) return; // non-party voter or stale poll: silently ignore
    store.setGame(game);
    if (res.complete) await finalizeVote(game.chatId, game, 'complete');
  });

  // Inline-button voting: solo mode and poll-creation fallback.
  bot.action(/^vote:(.+)$/, async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game?.vote) return ctx.answerCbQuery('رأی‌گیری فعالی نیست.');
    const res = castVote(game, ctx.from.id, ctx.match[1], runRng(game));
    if (!res.ok) return ctx.answerCbQuery(res.reason, { show_alert: true });
    store.setGame(game);
    await ctx.answerCbQuery(`رأیت ثبت شد (${res.voted}/${res.total})`);
    if (!res.complete) {
      await editGroup(ctx, 'vote', `**${esc(game.vote.question)}**\nرأی‌ها: ${res.voted}/${res.total}`,
        Markup.inlineKeyboard(game.vote.options.map((o) => [Markup.button.callback(o.fa, `vote:${o.id}`)])));
      return;
    }
    await editGroup(ctx, 'voteResult', 'رأی‌گیری تموم شد…');
    await finalizeVote(ctx.chat.id, game, 'complete');
  });

  async function resolveSceneChoice(chatId, game, sceneId, choiceId) {
    const scene = sceneById(game, sceneId);
    const choice = scene?.choices?.find((c) => c.id === choiceId);
    if (!choice) return;
    if (!choice.skill) {
      logJournal(game, '🧭', `پارتی انتخاب کرد: ${esc(choice.fa)}`, { stat: 'choices' });
      store.setGame(game);
      return showScene(chatId, game, choice.next || choice.success, { transition: true });
    }
    const skill = SKILLS[choice.skill];
    let best = null;
    for (const c of partyCharacters(game)) {
      if (c.hp > 0 && (!best || c.abilities[skill.ability] > best.abilities[skill.ability])) best = c;
    }
    if (!best) best = store.getCharacter(game.players[0]);
    const dc = jitterDc(choice.dc, game.seed, sceneId, choiceId);
    const mod = abilityMod(best.abilities[skill.ability]);
    const result = roll(`1d20${mod >= 0 ? '+' : ''}${mod}`);
    const success = result.total >= dc;
    if (isCompetitive(game)) {
      scoreSkillCheck(game, best.userId, best.name, { skill: choice.skill, dc, success });
    }
    logJournal(game, success ? '✅' : '❌',
      `پارتی انتخاب کرد: ${esc(choice.fa)} — چک ${skill.fa} ${esc(best.name)} ${success ? 'موفق شد' : 'ناموفق بود'} (${result.total} در برابر DC ${dc})`,
      { stat: 'choices' });
    logJournal(game, '', '', { stat: success ? 'checksPassed' : 'checksFailed' });
    store.setGame(game);
    await sendGroup(chatId, 'check',
      `${success ? '✅' : '❌'} چک ${skill.fa} (DC ${dc}) — **${esc(best.name)}** ${formatRoll(result)}\n_${checkFlavor(success)}_`,
      { parse_mode: 'Markdown' });
    await showScene(chatId, game, success ? choice.success : choice.fail, { transition: true });
  }

  async function giveLoot(chatId, game, itemFa = null, preRolled = null) {
    const item = itemFa ? { fa: itemFa } : (preRolled || randomLoot(runRng(game), partyLevel(game)));
    const each = Math.max(1, Math.floor((item.value || 0) / Math.max(1, game.players.length)));
    for (const id of game.players) {
      const c = store.getCharacter(id);
      if (!c) continue;
      ensureInventory(c);
      if (/معجون درمان/.test(item.fa) || item.extraPotion) c.items.potion_healing = (c.items.potion_healing || 0) + 1;
      else if (itemFa || item.value >= 50) c.inventory.push(item.fa);
      c.gold += each;
      store.setCharacter(c);
    }
    logJournal(game, '🎒', `لوت: ${esc(item.fa)} (هر نفر +${each} طلا)`, { stat: 'loot' });
    logJournal(game, '', '', { stat: 'goldEach', amount: each });
    store.setGame(game);
    await sendGroup(chatId, 'loot',
      `🎁 ${lootFlavor()}\n**${esc(item.fa)}** · هر نفر +${each} 🪙`);
  }

  // ---------- combat ----------
  function clearTurnTimer(chatId) {
    if (turnTimers.has(chatId)) { clearTimeout(turnTimers.get(chatId)); turnTimers.delete(chatId); }
  }

  async function beginCombat(chatId, game, monsterKeys, context = {}) {
    scaleCompanions(game.companions || [], partyLevel(game));
    const characters = partyCharacters(game);
    for (const c of characters) { ensureSpellState(c); ensureInventory(c); if (c.hp <= 0) c.hp = 1; }
    game.combat = startCombat(characters, monsterKeys, runRng(game));
    game.combatContext = { sceneId: game.sceneId, ...context };
    game.phase = 'combat';
    // First turn may not be combatants[0] if they somehow can't act; advance handles it.
    store.setGame(game);
    const boss = game.combat.combatants.find((c) => c.kind === 'monster' && c.boss);
    if (boss) {
      // The banner is the boss's entrance; no extra intro line.
      await sendGroup(chatId, 'boss', bossBanner(boss.name, boss.hp, boss.maxHp));
    } else if (!context.randomEvent) {
      // Storytelling entrance naming every enemy (random-event combats
      // already got their intro line from the event text).
      const monsters = game.combat.combatants.filter((c) => c.kind === 'monster');
      const intro = entranceLine(monsters.map((m) => esc(m.name)), dominantFaction(monsters.map((m) => m.key)));
      if (intro) await sendGroup(chatId, 'combat', intro);
    }
    await sendGroup(chatId, 'combat', combatStatus(game.combat), {}, `راند ${game.combat.round}`);
    await advanceCombat(chatId, game, { first: true });
  }

  function syncCombat(game) {
    for (const cb of game.combat.combatants.filter((x) => x.kind === 'player')) {
      if (cb.isCompanion) {
        const comp = (game.companions || []).find((c) => c.userId === cb.userId);
        if (comp) { comp.hp = Math.max(0, cb.hp); comp.conditions = { ...(cb.conditions || {}) }; }
        continue;
      }
      const character = store.getCharacter(cb.userId);
      if (character) {
        character.hp = Math.max(0, cb.hp);
        character.conditions = { ...(cb.conditions || {}) };
        store.setCharacter(character);
      }
    }
  }

  async function endTurn(chatId, game) {
    for (const c of game.combat?.combatants || []) {
      if (checkBossPhase(c)) {
        await sendGroup(chatId, 'boss',
          bossBanner(c.name, c.hp, c.maxHp, 2) + '\n⚠️ زخم‌هایش باز می‌شوند و حمله‌هایش سنگین‌تر شده‌اند!',
          {}, 'فاز دوم');
      }
    }
    const turn = current(game.combat);
    if (turn) tickConditions(turn);
    syncCombat(game);
    nextTurn(game.combat);
    store.setGame(game);
    await advanceCombat(chatId, game);
  }

  async function advanceCombat(chatId, game, { first = false } = {}) {
    clearTurnTimer(chatId);
    if (!game.combat) return;
    if (combatOver(game.combat)) return finishCombat(chatId, game);
    let turn = current(game.combat);
    // Skip combatants who can't take a turn (dead monsters, stable/dead players).
    let guard = 0;
    while (turn && ((turn.kind === 'monster' && turn.hp <= 0) || (turn.kind === 'player' && (turn.dead || turn.stable))) && guard++ < 50) {
      nextTurn(game.combat);
      if (combatOver(game.combat)) return finishCombat(chatId, game);
      turn = current(game.combat);
    }
    store.setGame(game);
    if (!turn) return finishCombat(chatId, game);

    if (hasCondition(turn, 'stunned') && turn.hp > 0) {
      await sendGroup(chatId, 'combat', `💫 ${esc(turn.name)} گیجه و نوبتش رو از دست می‌ده!`, {}, `نوبت ${turn.name}`);
      return endTurn(chatId, game);
    }

    if (turn.kind === 'monster') {
      const targets = game.combat.combatants.filter((c) => c.kind === 'player' && c.hp > 0);
      if (!targets.length) return finishCombat(chatId, game);
      const target = targets[Math.floor(Math.random() * targets.length)];
      const res = resolveAttack(monsterAttacker(turn), target);
      await sendGroup(chatId, 'combat', attackText(turn.name, target.name, res, target), {}, `نوبت ${turn.name}`);
      return endTurn(chatId, game);
    }

    // Companion turn: auto-act (heal hurt ally or attack weakest monster).
    if (turn.isCompanion) {
      const comp = (game.companions || []).find((c) => c.userId === turn.userId);
      if (isDown(turn)) {
        const res = deathSave(turn);
        await sendGroup(chatId, 'death', deathSaveText(turn, res), {}, turn.name);
        return endTurn(chatId, game);
      }
      const action = chooseCompanionAction(game.combat, turn, runRng(game));
      if (action.action === 'heal') {
        const target = game.combat.combatants.find((c) => c.kind === 'player' && c.userId === action.targetId);
        const healed = healCombatant(target, action.amount);
        if (isCompetitive(game)) scoreHealing(game, turn.userId, turn.name, { healed, self: target.userId === turn.userId });
        await sendGroup(chatId, 'combat',
          `💚 **${esc(turn.name)}** دستش را روی زخم **${esc(target.name)}** می‌گذارد: **+${healed}** ${hpBar(target.hp, target.maxHp)} ${target.hp}/${target.maxHp}`,
          { parse_mode: 'Markdown' });
      } else if (action.action === 'attack' && comp) {
        const target = game.combat.combatants.find((c) => c.id === action.targetId && c.hp > 0);
        if (target) {
          const hpBefore = target.hp;
          const res = resolveAttack(playerAttacker(comp), target, runRng(game));
          if (isCompetitive(game)) scoreDamage(game, turn.userId, turn.name, { damage: Math.min(res.damage, hpBefore), killed: res.killed, crit: res.crit });
          await sendGroup(chatId, 'combat', attackText(turn.name, target.name, res, target), {}, `نوبت ${turn.name}`);
        }
      } else {
        await sendGroup(chatId, 'combat', `🤖 **${esc(turn.name)}** مکث می‌کند و میدان را می‌پاید.`, {}, `نوبت ${turn.name}`);
      }
      return endTurn(chatId, game);
    }

    // Player turn.
    if (isDown(turn)) {
      await sendGroup(chatId, 'death',
        `🆘 **${esc(turn.name)}** افتاده! تاس نجات مرگ بنداز (✅${turn.deathSaves.success}/❌${turn.deathSaves.fail})`,
        Markup.inlineKeyboard([[Markup.button.callback('🎲 تاس نجات مرگ', 'deathsave')]]), turn.name);
    } else {
      const character = store.getCharacter(turn.userId);
      const monsters = game.combat.combatants.filter((c) => c.kind === 'monster' && c.hp > 0);
      const buttons = monsters.map((m) => [Markup.button.callback(`⚔️ ${m.name} (${m.hp}/${m.maxHp})`, `attack:${m.id}`)]);
      const extra = [];
      if (character && knownSpells(character).length) extra.push(Markup.button.callback('✨ جادو', 'spellmenu'));
      if (character?.items?.potion_healing > 0) extra.push(Markup.button.callback(`🧪 معجون (${character.items.potion_healing})`, 'usepotion'));
      if (isSouls(game) && character) { ensureFlask(character); extra.push(Markup.button.callback(`🔥 فلاسک (${character.flasks}/${character.maxFlasks})`, 'useflask')); }
      extra.push(Markup.button.callback('⏭ رد کردن نوبت', 'skipturn'));
      buttons.push(...pairButtons(extra));
      await sendGroup(chatId, 'combat',
        `👉 **${esc(turn.name)}** ${hpBar(turn.hp, turn.maxHp)} ${turn.hp}/${turn.maxHp}`,
        Markup.inlineKeyboard(buttons), `نوبت ${turn.name}`);
    }
    turnTimers.set(chatId, setTimeout(async () => {
      const g = store.getGame(chatId);
      if (!g?.combat || current(g.combat)?.userId !== turn.userId) return;
      await sendGroup(chatId, 'combat', `⏰ وقت ${esc(turn.name)} تموم شد، نوبتش رد شد.`, {}, `نوبت ${turn.name}`);
      if (isDown(current(g.combat))) {
        const res = deathSave(current(g.combat));
        await sendGroup(chatId, 'death', deathSaveText(current(g.combat), res), {}, current(g.combat).name);
      }
      await endTurn(chatId, g);
    }, TURN_TIMEOUT_MS));
  }

  // One compact storytelling line per attack, whoever swings: player,
  // companion or monster. Flavor rotates; numbers stay front and center.
  function attackText(attackerName, targetName, res, target = null) {
    if (!res.hit) {
      if (res.fumble) return `🌀 **${esc(attackerName)}** ${fumbleLine()} (تاس ${res.natural})`;
      return `💨 **${esc(attackerName)}** ← ${esc(targetName)}: ${missLine()}. (تاس ${res.natural})`;
    }
    const bar = target ? ` ${hpBar(target.hp, target.maxHp)} ${target.hp}/${target.maxHp}` : ` ❤️ ${res.targetHp}`;
    const fell = res.killed
      ? ` ${target?.kind === 'player' ? downLine() : killLine()}`
      : '';
    const verb = res.crit ? critVerb() : hitVerb();
    return `${res.crit ? '💥 کریتیکال! ' : '⚔️ '}**${esc(attackerName)}** ${verb} ← ${esc(targetName)}: **-${res.damage}**${bar}${fell}`;
  }
  function deathSaveText(turn, res) {
    const map = {
      revived: `🌟 **${esc(turn.name)}** با ۱ HP به هوش اومد!`,
      success: `✅ ${esc(turn.name)} تاس نجات مرگ رو برد (✅${res.success}/❌${res.fail})`,
      fail: `❌ ${esc(turn.name)} تاس نجات مرگ رو باخت (✅${res.success}/❌${res.fail})`,
      fail2: `💀💀 ${esc(turn.name)} ۱ آورد! دو شکست (✅${res.success}/❌${res.fail})`,
      stable: `😴 ${esc(turn.name)} پایدار شد و دیگه نمی‌میره، ولی بیهوشه.`,
      dead: `💀 **${esc(turn.name)}** مرد…`,
    };
    return `🎲 نجات مرگ: ${res.natural} — ${map[res.outcome]}`;
  }

  function requireTurn(ctx) {
    const game = store.getGame(ctx.chat.id);
    if (!game?.combat) { ctx.answerCbQuery('کامبتی نیست.'); return null; }
    const turn = current(game.combat);
    if (turn.kind !== 'player' || turn.userId !== ctx.from.id) {
      ctx.answerCbQuery('نوبت تو نیست!', { show_alert: true });
      return null;
    }
    return { game, turn };
  }

  bot.action(/^attack:(.+)$/, async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const { game, turn } = ctxTurn;
    if (isDown(turn)) return ctx.answerCbQuery('افتاده‌ای! اول تاس نجات مرگ بنداز.', { show_alert: true });
    const target = game.combat.combatants.find((c) => c.id === ctx.match[1] && c.hp > 0);
    if (!target) return ctx.answerCbQuery('این هدف دیگه نیست.');
    clearTurnTimer(ctx.chat.id);
    const character = store.getCharacter(ctx.from.id);
    const hpBefore = target.hp;
    const res = resolveAttack(playerAttacker(character), target);
    if (isCompetitive(game)) {
      scoreDamage(game, ctx.from.id, turn.name, { damage: Math.min(res.damage, hpBefore), killed: res.killed, crit: res.crit });
      store.setGame(game);
    }
    await ctx.answerCbQuery(res.hit ? `${res.damage} دمیج!` : 'خطا رفت!');
    await editGroup(ctx, 'combat', attackText(turn.name, target.name, res, target), {}, `نوبت ${turn.name}`);
    await endTurn(ctx.chat.id, game);
  });

  bot.action('deathsave', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const { game, turn } = ctxTurn;
    if (!isDown(turn)) return ctx.answerCbQuery('نیازی به نجات مرگ نیست.');
    clearTurnTimer(ctx.chat.id);
    const res = deathSave(turn);
    if (isCompetitive(game) && ['success', 'stable', 'revived'].includes(res.outcome)) {
      addScore(game, ctx.from.id, turn.name, 'bravery', SCORE_POINTS.deathSave);
      store.setGame(game);
    }
    await ctx.answerCbQuery(`🎲 ${res.natural}`);
    await editGroup(ctx, 'death', deathSaveText(turn, res), {}, turn.name);
    await endTurn(ctx.chat.id, game);
  });

  bot.action('skipturn', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    clearTurnTimer(ctx.chat.id);
    await ctx.answerCbQuery('نوبت رد شد.');
    await editGroup(ctx, 'combat', `⏭ ${esc(ctxTurn.turn.name)} نوبتش رو رد کرد.`, {}, `نوبت ${ctxTurn.turn.name}`);
    await endTurn(ctx.chat.id, ctxTurn.game);
  });

  bot.action('usepotion', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const { game, turn } = ctxTurn;
    const character = store.getCharacter(ctx.from.id);
    ensureInventory(character);
    const res = useItem(character, 'potion_healing');
    if (!res.ok) return ctx.answerCbQuery(res.reason, { show_alert: true });
    clearTurnTimer(ctx.chat.id);
    healCombatant(turn, res.healed || 0);
    character.hp = turn.hp;
    store.setCharacter(character);
    await ctx.answerCbQuery(`+${res.healed} HP 🧪`);
    await editGroup(ctx, 'combat', `🧪 ${esc(turn.name)} معجون درمان خورد: +${res.healed} HP (❤️ ${turn.hp}/${turn.maxHp})`, {}, `نوبت ${turn.name}`);
    await endTurn(ctx.chat.id, game);
  });

  bot.action('useflask', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const { game, turn } = ctxTurn;
    const character = store.getCharacter(ctx.from.id);
    character.hp = turn.hp; character.maxHp = turn.maxHp;
    const res = useFlask(character);
    if (!res.ok) return ctx.answerCbQuery(res.reason, { show_alert: true });
    clearTurnTimer(ctx.chat.id);
    turn.hp = character.hp;
    store.setCharacter(character);
    await ctx.answerCbQuery(`+${res.healed} HP 🔥`);
    await editGroup(ctx, 'bonfire', `🔥 **${esc(turn.name)}** از فلاسک نوشید: **+${res.healed}** ${hpBar(turn.hp, turn.maxHp)} ${turn.hp}/${turn.maxHp} (فلاسک: ${res.left})`,
      {}, `نوبت ${turn.name}`);
    await endTurn(ctx.chat.id, game);
  });

  // Spell casting in combat: menu -> spell -> target
  bot.action('spellmenu', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const character = store.getCharacter(ctx.from.id);
    ensureSpellState(character);
    const buttons = knownSpells(character).map((key) => {
      const s = SPELLS[key];
      return [Markup.button.callback(`${s.level === 0 ? '✨' : '🔮'} ${s.fa}${s.level ? ` (سطح ${s.level})` : ''}`, `spellpick:${key}`)];
    });
    await ctx.answerCbQuery();
    await editGroup(ctx, 'spell', `جادوی ${esc(character.name)} رو انتخاب کن:`,
      Markup.inlineKeyboard(buttons), `نوبت ${character.name}`);
  });

  bot.action(/^spellpick:(\w+)$/, async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const { game } = ctxTurn;
    const key = ctx.match[1];
    const spell = SPELLS[key];
    if (!spell) return ctx.answerCbQuery('جادوی نامعتبر.');
    await ctx.answerCbQuery();
    if (spell.kind === 'damage') {
      const monsters = game.combat.combatants.filter((c) => c.kind === 'monster' && c.hp > 0);
      const buttons = monsters.map((m) => [Markup.button.callback(`🎯 ${m.name} (HP ${m.hp})`, `spelltarget:${key}:${m.id}`)]);
      await editGroup(ctx, 'spell', `🎯 هدف **${spell.fa}** کی باشه؟`, Markup.inlineKeyboard(buttons));
    } else if (spell.kind === 'heal') {
      const allies = game.combat.combatants.filter((c) => c.kind === 'player' && !c.dead);
      const buttons = allies.map((a) => [Markup.button.callback(`💚 ${a.name} (❤️ ${a.hp}/${a.maxHp})`, `spellheal:${key}:${a.userId}`)]);
      await editGroup(ctx, 'spell', `💚 **${spell.fa}** روی کی؟`, Markup.inlineKeyboard(buttons));
    } else {
      await castInCombat(ctx, game, key, null);
    }
  });

  bot.action(/^spelltarget:(\w+):(.+)$/, async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const target = ctxTurn.game.combat.combatants.find((c) => c.id === ctx.match[2] && c.hp > 0);
    if (!target) return ctx.answerCbQuery('این هدف دیگه نیست.');
    await castInCombat(ctx, ctxTurn.game, ctx.match[1], target);
  });

  bot.action(/^spellheal:(\w+):(\d+)$/, async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const target = ctxTurn.game.combat.combatants.find((c) => c.kind === 'player' && c.userId === Number(ctx.match[2]));
    if (!target) return ctx.answerCbQuery('این هم‌تیمی نیست.');
    await castInCombat(ctx, ctxTurn.game, ctx.match[1], target);
  });

  async function castInCombat(ctx, game, key, targetCombatant) {
    const character = store.getCharacter(ctx.from.id);
    ensureSpellState(character);
    // castSpell mutates target.hp/conditions — combatant shape is compatible.
    const res = castSpell(character, key, { target: targetCombatant });
    if (!res.ok) return ctx.answerCbQuery(res.reason || 'نشد.', { show_alert: true });
    clearTurnTimer(ctx.chat.id);
    if (isCompetitive(game)) {
      const turn = current(game.combat);
      if (res.damage) scoreDamage(game, ctx.from.id, character.name, { damage: res.damage, killed: targetCombatant?.hp === 0, crit: res.crit });
      if (res.healing) scoreHealing(game, ctx.from.id, character.name, { healed: res.healing, revived: res.revived, self: targetCombatant?.userId === ctx.from.id });
      store.setGame(game);
    }
    if (key === 'shield') current(game.combat).ac += 5;
    if (targetCombatant?.kind === 'player') healCombatant(targetCombatant, 0); // reset death saves if revived
    store.setCharacter(character);
    await ctx.answerCbQuery('جادو زده شد ✨');
    await editGroup(ctx, 'spell', res.text, {}, `نوبت ${character.name}`);
    await endTurn(ctx.chat.id, game);
  }

  async function finishCombat(chatId, game) {
    clearTurnTimer(chatId);
    syncCombat(game);
    const result = combatResult(game.combat);
    const context = game.combatContext || {};
    const soulsMode = isSouls(game);
    const enemyCounts = {};
    for (const c of game.combat.combatants.filter((x) => x.kind === 'monster')) {
      enemyCounts[c.name] = (enemyCounts[c.name] || 0) + 1;
    }
    const enemies = Object.entries(enemyCounts)
      .map(([name, n]) => (n > 1 ? `${esc(name)} ×${n}` : esc(name))).join('، ') || 'دشمن‌ها';
    if (result === 'victory') {
      store.data.stats.combatsWon += 1;
      const xpEach = Math.floor(totalMonsterXp(game.combat) / Math.max(1, game.players.length));
      const soulsEach = soulsMode ? soulsForXp(xpEach) : 0;
      const lines = [];
      for (const id of game.players) {
        const c = store.getCharacter(id);
        if (!c) continue;
        if (c.hp <= 0) c.hp = 1;
        c.conditions = {};
        const up = awardXp(c, xpEach);
        if (soulsMode) awardSouls(game, id, soulsEach);
        store.setCharacter(c);
        lines.push(`🧙 **${esc(c.name)}** +${xpEach} XP${soulsMode ? ` · +${soulsEach} 👻 (مجموع ${soulsBalance(game, id)})` : ''}${up.leveledUp ? ` 🎉 سطح ${up.newLevel}!` : ''}`);
        if (up.leveledUp) logJournal(game, '🎉', `${esc(c.name)} به سطح ${up.newLevel} رسید`);
      }
      logJournal(game, '⚔️', `پارتی ${enemies} رو شکست داد (+${xpEach} XP برای هر نفر)`, { stat: 'combatsWon' });
      logJournal(game, '', '', { stat: 'xpEach', amount: xpEach });
      await sendGroup(chatId, 'reward',
        `🏆 **پیروزی!** _${victoryLine()}_\n${lines.join('\n')}`);
    } else if (soulsMode) {
      // Souls death: YOU DIED, souls drop at a bloodstain where you fell,
      // party wakes at the last bonfire (enemies respawn).
      const sState = ensureSouls(game);
      sState.deaths += 1;
      const deathScene = context.sceneId || game.sceneId;
      const lines = [];
      for (const id of game.players) {
        const c = store.getCharacter(id);
        if (!c) continue;
        const { dropped, lost } = dropSoulsOnDeath(game, id, deathScene);
        c.hp = c.maxHp; c.conditions = {}; ensureFlask(c); c.flasks = c.maxFlasks;
        store.setCharacter(c);
        lines.push(`🧙 **${esc(c.name)}**${dropped ? ` — ${dropped} روح توی لکه‌ی خون افتاد 🩸` : ''}${lost ? ` (${lost} روح قبلی برای همیشه رفت 💨)` : ''}`);
      }
      for (const comp of game.companions || []) { comp.hp = comp.maxHp; comp.conditions = {}; }
      logJournal(game, '💀', `پارتی جلوی ${enemies} مُرد (مرگ شماره‌ی ${sState.deaths}) و کنار آتش مقدس بیدار شد`, { stat: 'deaths' });
      logJournal(game, '', '', { stat: 'combatsLost' });
      await sendGroup(chatId, 'death', youDiedText(sState.deaths));
      await sendGroup(chatId, 'bonfire',
        `${lines.join('\n')}\n\n🔥 خاکستر از روی صورتتان کنار می‌رود؛ کنار آخرین آتش مقدس بیدار می‌شید. دشمن‌ها برگشتن — برگردید و لکه‌ی خون رو بردارید!`);
      game.combat = null; game.combatContext = null; game.phase = 'playing';
      store.setGame(game); store.save();
      const respawnScene = sState.lastBonfire || getCampaign(game.campaignId).scenes[0].id;
      await showScene(chatId, game, respawnScene);
      return;
    } else {
      for (const id of game.players) {
        const c = store.getCharacter(id);
        if (c) { if (c.hp <= 0) c.hp = 1; c.conditions = {}; store.setCharacter(c); }
      }
      logJournal(game, '💀', `پارتی از ${enemies} شکست خورد و با ۱ HP به هوش اومد`, { stat: 'combatsLost' });
      await sendGroup(chatId, 'death',
        `💀 **پارتی شکست خورد…** _${defeatLine()}_\nولی قصه تموم نشده؛ با ۱ HP به هوش میان.`);
    }
    for (const comp of game.companions || []) {
      if (comp.hp <= 0) comp.hp = 1;
      comp.conditions = {};
    }
    game.combat = null; game.combatContext = null; game.phase = 'playing';
    store.setGame(game); store.save();
    if (game.dmMode === 'bot' && context.after) {
      await showScene(chatId, game, context.after, { transition: !context.randomEvent });
    }
    else if (game.dmMode === 'human') await sendGroup(chatId, 'dm', 'DM، ادامه‌ی روایت با توئه.');
  }

  // ---------- human DM controls (private chat) ----------
  function dmGame(userId) {
    return Object.values(store.data.games).find((g) => g.dmMode === 'human' && g.dmId === userId) || null;
  }
  function requireDm(ctx) {
    if (isGroup(ctx)) { replyGroup(ctx, 'dm', 'دستورهای DM توی پیوی رباته.'); return null; }
    const game = dmGame(ctx.from.id);
    if (!game) { ctx.reply('تو DM هیچ بازی فعالی نیستی. توی گروه /newgame بزن و حالت DM انسانی رو انتخاب کن.'); return null; }
    return game;
  }

  bot.command('narrate', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const text = argText(ctx);
    if (!text) return ctx.reply('متن روایت رو بنویس: /narrate درِ غار باز می‌شود…');
    logJournal(game, '🎭', `روایت DM: ${sceneTitle(esc(text), 90)}`);
    store.setGame(game);
    await sendGroup(game.chatId, 'dm', esc(text));
    await ctx.reply('روایت فرستاده شد ✅');
  });

  bot.command('combat', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const keys = argText(ctx).split(/[,\s]+/).filter(Boolean).map((k) => k.toLowerCase());
    if (!keys.length || keys.some((k) => !MONSTERS[k])) {
      return ctx.reply(`هیولاها: ${Object.keys(MONSTERS).join(', ')}\nمثال: /combat goblin,goblin`);
    }
    if (game.phase === 'lobby') return ctx.reply('اول بازی رو توی گروه شروع کن.');
    if (game.combat) return ctx.reply('یه کامبت همین الان در جریانه.');
    await ctx.reply('کامبت شروع شد ⚔️');
    await beginCombat(game.chatId, game, keys, {});
  });

  bot.command('check', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const [skillKey, dcStr] = argText(ctx).split(/\s+/);
    const skill = SKILLS[skillKey];
    const dc = Number(dcStr) || 12;
    if (!skill) return ctx.reply(`مهارت‌ها: ${Object.keys(SKILLS).join(', ')}\nمثال: /check stealth 12`);
    game.pendingCheck = { skill: skillKey, dc, rolled: {} };
    store.setGame(game);
    await sendGroup(game.chatId, 'check',
      `چک **${skill.fa}** (DC ${dc}) — هر بازیکن دکمه رو بزنه و تاس بندازه:`,
      Markup.inlineKeyboard([[Markup.button.callback(`🎲 رول ${skill.fa}`, 'checkroll')]]));
    await ctx.reply('درخواست چک فرستاده شد ✅');
  });

  bot.action('checkroll', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game?.pendingCheck) return ctx.answerCbQuery('چکی در جریان نیست.');
    if (!game.players.includes(ctx.from.id)) return ctx.answerCbQuery('فقط بازیکن‌ها.');
    if (game.pendingCheck.rolled[String(ctx.from.id)]) return ctx.answerCbQuery('قبلاً رول کردی!');
    const skill = SKILLS[game.pendingCheck.skill];
    const c = store.getCharacter(ctx.from.id);
    if (!c) return ctx.answerCbQuery('کاراکتر نداری.');
    const mod = abilityMod(c.abilities[skill.ability]);
    const result = roll(`1d20${mod >= 0 ? '+' : ''}${mod}`);
    const success = result.total >= game.pendingCheck.dc;
    game.pendingCheck.rolled[String(ctx.from.id)] = result.total;
    store.setGame(game);
    await ctx.answerCbQuery(success ? 'موفق! ✅' : 'ناموفق ❌');
    await sendGroup(ctx.chat.id, 'check',
      `${success ? '✅' : '❌'} **${esc(c.name)}** — چک ${skill.fa}: ${formatRoll(result)} (DC ${game.pendingCheck.dc})\n_${checkFlavor(success)}_`);
  });

  bot.command('vote', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const parts = argText(ctx).split('|').map((p) => p.trim()).filter(Boolean);
    if (parts.length < 3) return ctx.reply('فرمت: /vote سؤال | گزینه۱ | گزینه۲');
    if (parts.length > 11) return ctx.reply('حداکثر ۱۰ گزینه می‌شه گذاشت.');
    if (game.vote) await discardVote(game.chatId, game); // close any open poll first
    startVote(game, parts[0], parts.slice(1).map((fa, i) => ({ id: `opt${i}`, fa })),
      { type: 'dm' }, { timeoutMs: voteTimeoutMs });
    store.setGame(game);
    await sendVoteMessage(game.chatId, game);
    await ctx.reply(game.vote?.mode === 'poll'
      ? 'نظرسنجی تلگرام توی گروه فرستاده شد 🗳'
      : 'رأی‌گیری شروع شد 🗳');
  });

  bot.command('xp', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const amount = Number(argText(ctx));
    if (!amount || amount <= 0 || amount > 100000) return ctx.reply('مثال: /xp 100');
    const lines = [];
    for (const id of game.players) {
      const c = store.getCharacter(id);
      if (!c) continue;
      const up = awardXp(c, amount);
      store.setCharacter(c);
      lines.push(`🧙 ${esc(c.name)}: +${amount} XP${up.leveledUp ? ` 🎉 سطح ${up.newLevel}!` : ''}`);
    }
    logJournal(game, '✨', `DM به هر نفر ${amount} XP داد`);
    store.setGame(game);
    await sendGroup(game.chatId, 'reward', `DM به پارتی XP داد:\n${lines.join('\n')}`);
    await ctx.reply('XP داده شد ✅');
  });

  bot.command('loot', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    await giveLoot(game.chatId, game, argText(ctx) || null);
    await ctx.reply('لوت داده شد 🎁');
  });

  // Restart recovery: re-arm resolution timers for votes that were open
  // when the bot stopped. Poll id/message id/deadline are persisted in the
  // game state, so poll_answer updates keep counting and an expired vote
  // resolves immediately instead of stalling the campaign.
  for (const game of Object.values(store.data.games)) {
    if (game.vote && !game.solo) scheduleVoteTimer(game.chatId, game);
  }

  return bot;
}
