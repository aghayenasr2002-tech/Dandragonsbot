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
import { canStart, castVote, createGame, joinGame, kickPlayer, leaveGame, startVote } from './game.js';
import { SPELLS, castSpell, ensureSpellState, knownSpells, longRest, shortRest, spellSlotsFor } from './spells.js';
import { SHOP_ITEMS, buyItem, ensureInventory, equipItem, formatShop, sellItem, useItem } from './shop.js';

const TURN_TIMEOUT_MS = 120_000;
const MAX_CHARACTERS = 5;
const esc = (s) => String(s ?? '').replace(/[*_`[\]]/g, '');
const sceneById = (game, id) => campaignScene(game?.campaignId, id);

export function createBot({ token, ownerId, store, agent }) {
  const bot = new Telegraf(token, agent ? { telegram: { agent } } : {});
  const sessions = new Map();
  const turnTimers = new Map();

  const isGroup = (ctx) => ['group', 'supergroup'].includes(ctx.chat?.type);
  const nameOf = (ctx) => esc(ctx.from?.first_name || 'بازیکن');
  const argText = (ctx) => (ctx.message?.text || '').split(/\s+/).slice(1).join(' ').trim();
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
      try { await ctx.reply('یه خطای کوچیک پیش اومد 😅 دوباره تلاش کن.'); } catch { /* ignore */ }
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
      return ctx.reply('🎲 ربات Dungeons & Dragons آماده‌ست!\nبا /newgame یه بازی جدید بسازید. هر بازیکن اول باید توی پیوی ربات کاراکتر بسازه.');
    }
    const c = myChar(ctx);
    await ctx.reply(
      `سلام ${nameOf(ctx)} 🐉 به ربات D&D خوش اومدی!\n\n` +
      (c ? `کاراکتر فعالت: **${esc(c.name)}** (سطح ${c.level})\n` : 'هنوز کاراکتر نداری.\n') +
      '\n/character ساخت کاراکتر\n/characters کاراکترهام\n/sheet شیت\n/spells جادوها\n/shop فروشگاه\n/roll 1d20+3 تاس\n/help راهنمای کامل',
      { parse_mode: 'Markdown' },
    );
  });

  bot.help((ctx) => ctx.reply([
    '🎲 **راهنمای کامل ربات D&D**', '',
    '👤 پیوی / همه‌جا:',
    '/character — ساخت کاراکتر جدید (تا ۵ تا)',
    '/characters — لیست کاراکترها، تعویض و حذف',
    '/sheet — شیت کاراکتر فعال',
    '/roll 1d20+3 [adv|dis] — تاس',
    '/spells — جادوها و اسلات‌ها',
    '/cast fire_bolt — جادو زدن (بیرون کامبت: درمان/کاربردی)',
    '/shop — فروشگاه | /buy potion_healing | /sell dagger',
    '/equip longsword — تجهیز سلاح/زره | /use potion_healing — استفاده از آیتم',
    '/rest long — استراحت طولانی | /rest short — استراحت کوتاه (Hit Die)',
    '/stats — آمار کلی',
    '/solo — بازی تک‌نفره با ربات DM و همراه‌های هوش مصنوعی (پیوی)',
    '/campaigns — لیست کمپین‌ها', '',
    '👥 گروه:',
    '/newgame — ساخت لابی (DM ربات یا انسان)',
    '/party — وضعیت پارتی',
    '/resume — ادامه‌ی کمپین ذخیره‌شده / صحنه‌ی فعلی',
    '/kick — اخراج بازیکن (میزبان/DM/ادمین؛ ریپلای روی پیامش)',
    '/endgame — پایان بازی (میزبان/DM/ادمین)', '',
    '🎭 DM انسانی (پیوی ربات):',
    '/narrate متن — روایت به گروه',
    `/combat goblin,goblin — کامبت (${Object.keys(MONSTERS).join('/')})`,
    '/check stealth 12 — چک مهارت',
    '/vote سؤال | گزینه۱ | گزینه۲ — رأی‌گیری',
    '/xp 100 — XP به پارتی',
    '/loot [اسم آیتم] — لوت',
  ].join('\n'), { parse_mode: 'Markdown' }));

  bot.command('stats', (ctx) => {
    const s = store.data.stats;
    return ctx.reply(`📊 آمار:\n🎮 بازی‌ها: ${s.gamesPlayed}\n⚔️ کامبت‌های برده‌شده: ${s.combatsWon}\n🧙 کاراکترهای ساخته‌شده: ${s.charactersCreated}`);
  });

  bot.command('campaigns', (ctx) => ctx.reply(
    '📚 **کمپین‌های ربات DM**\n\n' + campaignList().map((c) =>
      `${c.emoji} **${c.title}** (${c.length})${c.adult ? ' 🔞' : ''}\n${c.desc}`).join('\n\n') +
    '\n\n🎲 هر بار بازی، اتفاق‌های تصادفی، لوت و هیولاها فرق می‌کنن؛ تکرار دقیق نداریم!' +
    '\nشروع: توی گروه /newgame یا تک‌نفره توی پیوی /solo',
    { parse_mode: 'Markdown' }));

  bot.command('roll', (ctx) => {
    const parts = argText(ctx).split(/\s+/).filter(Boolean);
    const expr = parts[0] || '1d20';
    if (!parseDice(expr)) return ctx.reply('فرمت تاس درست نیست. مثال: /roll 1d20+3 یا /roll 2d6');
    const result = roll(expr, { advantage: parts.includes('adv'), disadvantage: parts.includes('dis') });
    return ctx.reply(`${nameOf(ctx)} ${formatRoll(result)}`, { parse_mode: 'Markdown' });
  });

  bot.command('sheet', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('هنوز کاراکتر نداری. با /character بسازش.');
    return ctx.reply(fullSheet(c), { parse_mode: 'Markdown' });
  });

  // ---------- characters ----------
  bot.command('character', async (ctx) => {
    if (isGroup(ctx)) return ctx.reply('ساخت کاراکتر توی پیوی ربات انجام می‌شه تا شیتت مخفی بمونه 🤫');
    if (store.getCharacters(ctx.from.id).length >= MAX_CHARACTERS) {
      return ctx.reply(`حداکثر ${MAX_CHARACTERS} کاراکتر می‌تونی داشته باشی. با /characters یکی رو حذف کن.`);
    }
    sessions.set(ctx.from.id, { step: 'name' });
    await ctx.reply('🧙 ساخت کاراکتر شروع شد!\nاول اسم کاراکترت رو بفرست:');
  });

  bot.on('text', async (ctx, next) => {
    const s = sessions.get(ctx.from.id);
    if (!s || isGroup(ctx) || ctx.message.text.startsWith('/')) return next();
    if (s.step === 'name') {
      s.name = esc(ctx.message.text).trim().slice(0, 40);
      if (!s.name) return ctx.reply('یه اسم معتبر بفرست.');
      s.step = 'race';
      const buttons = Object.entries(RACES).map(([k, r]) => [Markup.button.callback(`${r.fa} (${r.en})`, `race:${k}`)]);
      return ctx.reply(`اسمش شد **${s.name}** ✨\nحالا نژادش رو انتخاب کن:`, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    }
    return next();
  });

  bot.action(/^race:(\w+)$/, async (ctx) => {
    const s = sessions.get(ctx.from.id);
    if (!s || s.step !== 'race' || !RACES[ctx.match[1]]) return ctx.answerCbQuery('اول /character رو بزن.');
    s.race = ctx.match[1]; s.step = 'class';
    const buttons = Object.entries(CLASSES).map(([k, c]) => [Markup.button.callback(`${c.fa} (${c.en}) — HP پایه ${c.hitDie}`, `class:${k}`)]);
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
      .map(([ab, r]) => `${ab.toUpperCase()}: [${r.rolls.join(', ')}] → ${r.score}`).join('\n');
    await ctx.answerCbQuery('کاراکتر ساخته شد! 🎉');
    await ctx.editMessageText(
      `🎉 **${esc(character.name)}** به دنیا اومد و کاراکتر فعالت شد!\n\n🎲 رول توانایی‌ها (4d6، کمترین حذف):\n${rollLines}\n\n${fullSheet(character)}\n\nحالا برو توی گروه و با دکمه‌ی «جوین» وارد بازی شو.`,
      { parse_mode: 'Markdown' },
    ).catch(() => {});
  });

  bot.command('characters', async (ctx) => {
    const list = store.getCharacters(ctx.from.id);
    if (!list.length) return ctx.reply('هنوز کاراکتر نداری. با /character بسازش.');
    const active = store.getCharacter(ctx.from.id);
    const lines = list.map((c) => `${c.id === active.id ? '⭐' : '🧙'} **${esc(c.name)}** — ${RACES[c.race].fa} ${CLASSES[c.cls].fa} سطح ${c.level} | ❤️ ${c.hp}/${c.maxHp}`);
    const buttons = list.flatMap((c) => [[
      Markup.button.callback(`${c.id === active.id ? '⭐ ' : ''}${c.name}`, `charswitch:${c.id}`),
      Markup.button.callback('🗑 حذف', `chardel:${c.id}`),
    ]]);
    await ctx.reply(`👥 **کاراکترهات** (⭐ = فعال)\n${lines.join('\n')}\n\nبرای فعال کردن روی اسمش بزن:`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
  });

  bot.action(/^charswitch:(.+)$/, async (ctx) => {
    const c = store.switchCharacter(ctx.from.id, ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery(`کاراکتر فعال: ${c.name} ⭐`);
    await ctx.editMessageText(fullSheet(c), { parse_mode: 'Markdown' }).catch(() => {});
  });

  bot.action(/^chardel:(.+)$/, async (ctx) => {
    const list = store.getCharacters(ctx.from.id);
    const c = list.find((x) => x.id === ctx.match[1]);
    if (!c) return ctx.answerCbQuery('پیدا نشد.');
    await ctx.answerCbQuery();
    await ctx.editMessageText(`مطمئنی **${esc(c.name)}** حذف بشه؟ برگشتی نداره!`, {
      parse_mode: 'Markdown',
      ...Markup.inlineKeyboard([[Markup.button.callback('🗑 آره، حذفش کن', `chardelyes:${c.id}`), Markup.button.callback('نه، نگهش دار', 'chardelno')]]),
    }).catch(() => {});
  });
  bot.action(/^chardelyes:(.+)$/, async (ctx) => {
    const removed = store.deleteCharacter(ctx.from.id, ctx.match[1]);
    await ctx.answerCbQuery(removed ? 'حذف شد.' : 'پیدا نشد.');
    await ctx.editMessageText(removed ? `🗑 **${esc(removed.name)}** حذف شد. با /characters بقیه رو ببین.` : 'پیدا نشد.',
      { parse_mode: 'Markdown' }).catch(() => {});
  });
  bot.action('chardelno', async (ctx) => { await ctx.answerCbQuery('حذف نشد 😌'); await ctx.editMessageText('باشه، نگهش داشتم.').catch(() => {}); });

  // ---------- spells / shop / rest ----------
  bot.command('spells', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const known = knownSpells(c);
    if (!known.length) return ctx.reply(`کلاس ${CLASSES[c.cls].fa} جادو نداره. با شمشیر و تبر کارش رو راه می‌ندازه ⚔️`);
    const slots = spellSlotsFor(c.cls, c.level);
    const slotLine = slots.map((max, i) => max ? `سطح ${i + 1}: ${max - (c.spellSlotsUsed[i] || 0)}/${max}` : null).filter(Boolean).join(' | ');
    const lines = known.map((key) => { const s = SPELLS[key]; return `${s.level === 0 ? '✨' : '🔮'} **${s.fa}** (${s.en}) — ${s.level === 0 ? 'Cantrip' : `سطح ${s.level}`}\n   /cast ${key} — ${s.desc || ''}`; });
    return ctx.reply(`📖 **جادوهای ${esc(c.name)}**\nاسلات‌ها: ${slotLine || '—'}\n\n${lines.join('\n')}`,
      { parse_mode: 'Markdown' });
  });

  bot.command('cast', async (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const [key, ...rest] = argText(ctx).split(/\s+/).filter(Boolean);
    if (!key || !SPELLS[key]) return ctx.reply('جادو رو مشخص کن: /cast cure_wounds\nلیست جادوهات: /spells');
    const spell = SPELLS[key];
    // In combat, casting goes through the turn buttons.
    const game = store.getGame(ctx.chat.id);
    if (game?.combat && isGroup(ctx)) return ctx.reply('وسط کامبت از دکمه‌ی «✨ جادو» توی نوبتت استفاده کن.');
    let target = c;
    if (spell.kind === 'heal' && rest.length && game) {
      const targetName = rest.join(' ');
      const found = game.players.map((id) => store.getCharacter(id)).find((p) => p && p.name === targetName);
      if (found) target = found;
    }
    if (spell.kind === 'damage') return ctx.reply('جادوی دمیجی رو وسط کامبت بزن؛ بیرون کامبت هدفی نیست 😅');
    const res = castSpell(c, key, { target });
    if (!res.ok) return ctx.reply(res.reason || 'نشد.');
    store.setCharacter(c);
    if (target !== c) store.setCharacter(target);
    return ctx.reply(res.text, { parse_mode: 'Markdown' });
  });

  bot.command('shop', (ctx) => {
    const c = myChar(ctx);
    const gold = c ? `\n\n🪙 طلای تو: ${c.gold}` : '';
    return ctx.reply(formatShop() + gold, { parse_mode: 'Markdown' });
  });
  bot.command('buy', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0];
    if (!key || !SHOP_ITEMS[key]) return ctx.reply('آیتم رو مشخص کن: /buy potion_healing\nلیست: /shop');
    const res = buyItem(c, key);
    if (res.ok) store.setCharacter(c);
    return ctx.reply(res.text || res.reason);
  });
  bot.command('sell', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0];
    if (!key || !SHOP_ITEMS[key]) return ctx.reply('آیتم رو مشخص کن: /sell dagger');
    const res = sellItem(c, key);
    if (res.ok) store.setCharacter(c);
    return ctx.reply(res.text || res.reason);
  });
  bot.command('equip', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0];
    if (!key || !SHOP_ITEMS[key]) return ctx.reply('آیتم رو مشخص کن: /equip longsword (اول از /shop بخرش)');
    const res = equipItem(c, key);
    if (res.ok) store.setCharacter(c);
    return ctx.reply(res.text || res.reason);
  });
  bot.command('use', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const key = argText(ctx).split(/\s+/)[0] || 'potion_healing';
    if (!SHOP_ITEMS[key]) return ctx.reply('آیتم نامعتبره. مثال: /use potion_healing');
    const game = store.getGame(ctx.chat.id);
    if (game?.combat && isGroup(ctx)) return ctx.reply('وسط کامبت از دکمه‌ی معجون توی نوبتت استفاده کن.');
    const res = useItem(c, key);
    if (res.ok) store.setCharacter(c);
    return ctx.reply(res.text || res.reason);
  });
  bot.command('rest', (ctx) => {
    const c = myChar(ctx);
    if (!c) return ctx.reply('اول /character بساز.');
    const kind = argText(ctx).split(/\s+/)[0];
    if (kind === 'long') {
      longRest(c); store.setCharacter(c);
      return ctx.reply(`🌙 **${esc(c.name)}** استراحت طولانی کرد: HP و اسلات‌های جادو کامل برگشتن. ❤️ ${c.hp}/${c.maxHp}`, { parse_mode: 'Markdown' });
    }
    if (kind === 'short') {
      const res = shortRest(c);
      if (!res.ok) return ctx.reply(res.reason);
      store.setCharacter(c);
      return ctx.reply(`☕ استراحت کوتاه: +${res.healed} HP (❤️ ${c.hp}/${c.maxHp}) — Hit Die باقی‌مانده: ${res.hitDiceLeft}`);
    }
    return ctx.reply('کدوم استراحت؟ /rest long یا /rest short');
  });

  // ---------- lobby ----------
  const progressOf = (chatId) => {
    const pr = store.getCampaignProgress(chatId);
    if (!pr) return null;
    return { campaignId: pr.campaignId || 'moon_temple', sceneId: pr.sceneId, seed: pr.seed, solo: pr.solo };
  };
  const campaignButtons = (prefix) => campaignList().map((c) => [
    Markup.button.callback(`${c.emoji} ${c.title} (${c.length})${c.adult ? ' 🔞' : ''}`, `${prefix}:${c.id}`),
  ]);

  bot.command('newgame', async (ctx) => {
    if (!isGroup(ctx)) return ctx.reply('بازی گروهی توی گروه ساخته می‌شه. برای بازی تک‌نفره توی همین پیوی /solo بزن 🎲');
    if (store.getGame(ctx.chat.id)) return ctx.reply('یه بازی همین الان توی این گروه هست. با /endgame تمومش کن یا /resume ادامه‌ش بده.');
    const progress = progressOf(ctx.chat.id);
    await ctx.reply(
      '🎲 بازی جدید D&D\nحالت DM رو انتخاب کنید:' +
      (progress ? `\n\n💾 پیشرفت ذخیره‌شده دارید: کمپین «${getCampaign(progress.campaignId).title}» (صحنه: ${progress.sceneId}) — اگه همون کمپین رو انتخاب کنید از همونجا ادامه می‌دیم.` : ''),
      Markup.inlineKeyboard([
        [Markup.button.callback('🤖 ربات DM باشه (انتخاب کمپین)', 'mode:bot')],
        [Markup.button.callback('🎭 من DM می‌شم، ربات دستیارم باشه', 'mode:human')],
      ]));
  });

  bot.action('mode:bot', async (ctx) => {
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    await ctx.answerCbQuery();
    const list = campaignList().map((c) => `${c.emoji} **${c.title}** (${c.length})${c.adult ? ' 🔞' : ''}\n${c.desc}`).join('\n\n');
    await ctx.editMessageText(`🤖 ربات DM می‌شه. کمپین رو انتخاب کنید:\n\n${list}`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(campaignButtons('campaign')) }).catch(() => {});
  });

  bot.action(/^campaign:(\w+)$/, async (ctx) => {
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    const campaignId = ctx.match[1];
    const progress = progressOf(ctx.chat.id);
    const resume = progress && progress.campaignId === campaignId;
    const game = createGame({
      chatId: ctx.chat.id, hostId: ctx.from.id, dmMode: 'bot', campaignId,
      seed: resume && progress.seed ? progress.seed : undefined,
    });
    store.setGame(game);
    await ctx.answerCbQuery();
    await ctx.editMessageText(lobbyText(game), { parse_mode: 'Markdown', ...lobbyKeyboard() }).catch(() => {});
  });

  // ---------- solo mode (private chat) ----------
  bot.command('solo', async (ctx) => {
    if (isGroup(ctx)) return ctx.reply('حالت تک‌نفره توی پیوی رباته. اونجا /solo بزن 🎲');
    if (!store.getCharacter(ctx.from.id)) return ctx.reply('اول با /character کاراکترت رو بساز، بعد /solo بزن.');
    const existing = store.getGame(ctx.chat.id);
    if (existing) {
      if (existing.combat) return ctx.reply(combatStatus(existing.combat), { parse_mode: 'Markdown' });
      if (existing.vote) { await sendVoteMessage(ctx.chat.id, existing); return; }
      if (existing.sceneId) return showScene(ctx.chat.id, existing, existing.sceneId);
      return ctx.reply('یه بازی تک‌نفره در جریانه. با /endgame تمومش کن.');
    }
    const progress = progressOf(ctx.chat.id);
    const list = campaignList().map((c) => `${c.emoji} **${c.title}** (${c.length})${c.adult ? ' 🔞' : ''}\n${c.desc}`).join('\n\n');
    await ctx.reply(
      `🎲 **حالت تک‌نفره** — ربات DM می‌شه و همراه‌های هوش مصنوعی کنارت می‌جنگن.\n\n${list}` +
      (progress ? `\n\n💾 پیشرفت ذخیره‌شده: «${getCampaign(progress.campaignId).title}» — همون رو انتخاب کنی ادامه می‌دیم.` : '') +
      '\n\nکمپین رو انتخاب کن:',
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
      await bot.telegram.sendMessage(ctx.chat.id, '💾 کمپین ذخیره‌شده از همونجا ادامه پیدا می‌کنه…');
    }
    await showScene(ctx.chat.id, game, resumeId);
  });

  bot.action(/^mode:human$/, async (ctx) => {
    if (store.getGame(ctx.chat.id)) return ctx.answerCbQuery('بازی از قبل هست.');
    const dmMode = 'human';
    const game = createGame({ chatId: ctx.chat.id, hostId: ctx.from.id, dmMode, dmId: ctx.from.id });
    store.setGame(game);
    await ctx.answerCbQuery();
    await ctx.editMessageText(lobbyText(game), { parse_mode: 'Markdown', ...lobbyKeyboard() }).catch(() => {});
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
      '🎲 **لابی D&D**',
      game.dmMode === 'bot' ? `🤖 DM: ربات — کمپین «${getCampaign(game.campaignId).title}»${getCampaign(game.campaignId).adult ? ' 🔞' : ''}` : '🎭 DM: انسان (روایت با DM، مدیریت با ربات)',
      '', names.length ? names.join('\n') : 'هنوز کسی جوین نشده…', '',
      'هر بازیکن اول توی پیوی ربات /character بسازه، بعد اینجا جوین بشه.',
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
    await ctx.editMessageText(lobbyText(game), { parse_mode: 'Markdown', ...lobbyKeyboard() }).catch(() => {});
    await sendSheetPrivate(ctx.from.id, store.getCharacter(ctx.from.id));
  });

  bot.action('leave', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game || !leaveGame(game, ctx.from.id)) return ctx.answerCbQuery('توی بازی نیستی.');
    store.setGame(game);
    await ctx.answerCbQuery('خارج شدی.');
    await ctx.editMessageText(lobbyText(game), { parse_mode: 'Markdown', ...lobbyKeyboard() }).catch(() => {});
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
        await bot.telegram.sendMessage(ctx.chat.id, '💾 کمپین ذخیره‌شده از همونجا ادامه پیدا می‌کنه…');
      }
      await showScene(ctx.chat.id, game, resumeId);
    } else {
      await bot.telegram.sendMessage(ctx.chat.id,
        '🎭 بازی شروع شد! DM روایت رو شروع می‌کنه…\nDM عزیز، از پیوی ربات با /narrate روایت کن.');
    }
  });

  bot.command('party', (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return ctx.reply('بازی فعالی توی این گروه نیست.');
    const lines = game.players.map((id) => {
      const c = store.getCharacter(id);
      return c ? `🧙 ${esc(c.name)} — ${RACES[c.race].fa} ${CLASSES[c.cls].fa} سطح ${c.level} | ❤️ ${c.hp}/${c.maxHp} | 🛡 ${c.ac}` : `👤 ${id}`;
    });
    for (const c of game.companions || []) {
      lines.push(`🤖 ${esc(c.name)} — ${RACES[c.race].fa} ${CLASSES[c.cls].fa} سطح ${c.level} | ❤️ ${c.hp}/${c.maxHp} | 🛡 ${c.ac} (همراه)`);
    }
    return ctx.reply(`👥 **پارتی** (${game.dmMode === 'bot' ? 'DM: ربات' : 'DM: انسان'}${game.solo ? '، تک‌نفره' : ''})\n${lines.join('\n') || 'خالی'}`, { parse_mode: 'Markdown' });
  });

  bot.command('resume', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (game?.combat) return ctx.reply(combatStatus(game.combat), { parse_mode: 'Markdown' });
    if (game?.vote) { await sendVoteMessage(ctx.chat.id, game); return; }
    if (game && game.dmMode === 'bot' && game.sceneId) return showScene(ctx.chat.id, game, game.sceneId);
    const progress = progressOf(ctx.chat.id);
    if (progress) return ctx.reply(`💾 پیشرفت کمپین «${getCampaign(progress.campaignId).title}» ذخیره‌ست (صحنه: ${progress.sceneId}). ${isGroup(ctx) ? 'با /newgame و انتخاب همون کمپین' : 'با /solo و انتخاب همون کمپین'} ادامه‌ش بده.`);
    return ctx.reply('چیزی برای ادامه دادن نیست. با /newgame شروع کنید.');
  });

  bot.command('kick', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return ctx.reply('بازی‌ای نیست.');
    if (!(await isAdmin(ctx, game))) return ctx.reply('فقط میزبان، DM یا ادمین گروه می‌تونه بازیکن اخراج کنه.');
    let targetId = ctx.message.reply_to_message?.from?.id;
    if (!targetId) {
      const targetName = argText(ctx);
      targetId = game.players.find((id) => store.getCharacter(id)?.name === targetName);
    }
    if (!targetId) return ctx.reply('روی پیام بازیکن ریپلای کن و /kick بزن، یا اسم کاراکترش رو بنویس: /kick اصغر تبر');
    const res = kickPlayer(game, game.hostId, targetId); // admin already verified
    if (!res.ok) return ctx.reply(res.reason);
    store.setGame(game);
    await ctx.reply('🚪 بازیکن از بازی اخراج شد.');
  });

  bot.command('endgame', async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game) return ctx.reply('بازی‌ای نیست.');
    if (!(await isAdmin(ctx, game))) return ctx.reply('فقط میزبان، DM یا ادمین گروه می‌تونه بازی رو تموم کنه.');
    clearTurnTimer(ctx.chat.id);
    store.deleteGame(ctx.chat.id);
    await ctx.reply('🏁 بازی تموم شد. کاراکترها، XP و پیشرفت کمپین ذخیره موندن؛ با /newgame ادامه می‌دیم!');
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
    store.setGame(game);
    if (!event) return false;
    if (event.type === 'combat') {
      await bot.telegram.sendMessage(chatId, event.text, { parse_mode: 'Markdown' });
      await beginCombat(chatId, game, event.monsters, { after: nextSceneId, randomEvent: true });
      return true;
    }
    await bot.telegram.sendMessage(chatId, event.text, { parse_mode: 'Markdown' });
    if (event.type === 'trap') {
      const skillAbility = event.skill;
      let best = null;
      for (const c of partyCharacters(game)) {
        if (c.hp > 0 && (!best || c.abilities[skillAbility] > best.abilities[skillAbility])) best = c;
      }
      if (best) {
        const mod = abilityMod(best.abilities[skillAbility]);
        const result = roll(`1d20${mod >= 0 ? '+' : ''}${mod}`, { rng });
        if (result.total >= event.dc) {
          await bot.telegram.sendMessage(chatId,
            `✅ ${esc(best.name)} تله را دید و پارتی سالم رد شد! ${formatRoll(result)} (DC ${event.dc})`,
            { parse_mode: 'Markdown' });
        } else {
          const damage = roll(event.damage, { rng }).total;
          best.hp = Math.max(1, best.hp - damage);
          if (event.condition) { best.conditions = { ...(best.conditions || {}), [event.condition]: 2 }; }
          if (!best.isCompanion) store.setCharacter(best);
          await bot.telegram.sendMessage(chatId,
            `❌ ${esc(best.name)} توی تله افتاد: ${damage} دمیج! ${formatRoll(result)} (DC ${event.dc}) ❤️ ${best.hp}/${best.maxHp}`,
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
        lines.push(`🧙 ${esc(c.name)}: ❤️ ${c.hp}/${c.maxHp}`);
      }
      if (event.heal || event.gold || event.potion) {
        await bot.telegram.sendMessage(chatId,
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

  async function showScene(chatId, game, sceneId, { transition = false } = {}) {
    if (transition && await maybeRandomEvent(chatId, game, sceneId)) return;
    const scene = sceneById(game, sceneId);
    if (!scene) return;
    game.sceneId = sceneId;
    game.phase = 'playing';
    game.vote = null;
    store.setGame(game);
    store.setCampaignProgress(chatId, scene.end ? null
      : { campaignId: game.campaignId, sceneId, seed: game.seed, solo: Boolean(game.solo), savedAt: Date.now() });
    await bot.telegram.sendMessage(chatId, scene.text, { parse_mode: 'Markdown' });
    if (scene.rest) {
      const lines = [];
      for (const c of partyCharacters(game)) {
        ensureSpellState(c);
        if (scene.rest === 'long') longRest(c); else shortRest(c);
        if (!c.isCompanion) store.setCharacter(c);
        lines.push(`🧙 ${esc(c.name)}: ❤️ ${c.hp}/${c.maxHp}`);
      }
      store.setGame(game);
      await bot.telegram.sendMessage(chatId,
        `${scene.rest === 'long' ? '🌙 استراحت طولانی' : '☕ استراحت کوتاه'} — پارتی جون گرفت:\n${lines.join('\n')}`,
        { parse_mode: 'Markdown' });
    }
    if (scene.loot) await giveLoot(chatId, game);
    if (scene.combat) return beginCombat(chatId, game, scene.combat, { after: scene.next });
    if (scene.end) {
      store.deleteGame(chatId);
      store.setCampaignProgress(chatId, null);
      return bot.telegram.sendMessage(chatId, '🏆 کمپین تموم شد! با /newgame یه ماجرای تازه شروع کنید.');
    }
    if (scene.choices?.length) {
      const ordered = shuffle(scene.choices, runRng(game));
      startVote(game, game.solo ? 'چی کار می‌کنی؟' : 'پارتی چی کار کنه؟',
        ordered.map((c) => ({ id: c.id, fa: c.fa })), { type: 'scene', sceneId });
      store.setGame(game);
      await sendVoteMessage(chatId, game);
    } else if (scene.next) {
      await showScene(chatId, game, scene.next, { transition: true });
    }
  }

  async function sendVoteMessage(chatId, game) {
    const buttons = game.vote.options.map((o) => [Markup.button.callback(o.fa, `vote:${o.id}`)]);
    await bot.telegram.sendMessage(chatId,
      `🗳 **${esc(game.vote.question)}**\nهمه‌ی بازیکن‌ها رأی بدن (۰/${game.players.length})`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
  }

  bot.action(/^vote:(.+)$/, async (ctx) => {
    const game = store.getGame(ctx.chat.id);
    if (!game?.vote) return ctx.answerCbQuery('رأی‌گیری فعالی نیست.');
    const res = castVote(game, ctx.from.id, ctx.match[1]);
    if (!res.ok) return ctx.answerCbQuery(res.reason, { show_alert: true });
    store.setGame(game);
    await ctx.answerCbQuery(`رأیت ثبت شد (${res.voted}/${res.total})`);
    if (!res.complete) {
      await ctx.editMessageText(`🗳 **${esc(game.vote.question)}**\nرأی‌ها: ${res.voted}/${res.total}`,
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard(game.vote.options.map((o) => [Markup.button.callback(o.fa, `vote:${o.id}`)])) }).catch(() => {});
      return;
    }
    const winner = game.vote.options.find((o) => o.id === res.winner);
    const context = game.vote.context;
    game.vote = null; game.phase = 'playing'; store.setGame(game);
    await ctx.editMessageText(`🗳 نتیجه‌ی رأی‌گیری: **${esc(winner.fa)}**`, { parse_mode: 'Markdown' }).catch(() => {});
    if (context.type === 'scene') await resolveSceneChoice(ctx.chat.id, game, context.sceneId, res.winner);
  });

  async function resolveSceneChoice(chatId, game, sceneId, choiceId) {
    const scene = sceneById(game, sceneId);
    const choice = scene?.choices?.find((c) => c.id === choiceId);
    if (!choice) return;
    if (!choice.skill) return showScene(chatId, game, choice.next || choice.success, { transition: true });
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
    await bot.telegram.sendMessage(chatId,
      `${success ? '✅' : '❌'} چک ${skill.fa} (DC ${dc}) — ${esc(best.name)} ${formatRoll(result)}`,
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
    await bot.telegram.sendMessage(chatId, `🎁 لوت: **${esc(item.fa)}** به پارتی رسید و هر نفر ${each} سکه طلا گرفت.`, { parse_mode: 'Markdown' });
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
    game.combatContext = context;
    game.phase = 'combat';
    // First turn may not be combatants[0] if they somehow can't act; advance handles it.
    store.setGame(game);
    await bot.telegram.sendMessage(chatId, `⚔️ **کامبت شروع شد!**\n${combatStatus(game.combat)}`, { parse_mode: 'Markdown' });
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
      await bot.telegram.sendMessage(chatId, `💫 ${esc(turn.name)} گیجه و نوبتش رو از دست می‌ده!`);
      return endTurn(chatId, game);
    }

    if (turn.kind === 'monster') {
      const targets = game.combat.combatants.filter((c) => c.kind === 'player' && c.hp > 0);
      if (!targets.length) return finishCombat(chatId, game);
      const target = targets[Math.floor(Math.random() * targets.length)];
      const res = resolveAttack(monsterAttacker(turn), target);
      await bot.telegram.sendMessage(chatId, attackText(turn.name, target.name, res), { parse_mode: 'Markdown' });
      return endTurn(chatId, game);
    }

    // Companion turn: auto-act (heal hurt ally or attack weakest monster).
    if (turn.isCompanion) {
      const comp = (game.companions || []).find((c) => c.userId === turn.userId);
      if (isDown(turn)) {
        const res = deathSave(turn);
        await bot.telegram.sendMessage(chatId, deathSaveText(turn, res), { parse_mode: 'Markdown' });
        return endTurn(chatId, game);
      }
      const action = chooseCompanionAction(game.combat, turn, runRng(game));
      if (action.action === 'heal') {
        const target = game.combat.combatants.find((c) => c.kind === 'player' && c.userId === action.targetId);
        const healed = healCombatant(target, action.amount);
        await bot.telegram.sendMessage(chatId,
          `💚 **${esc(turn.name)}** (همراه) ${esc(target.name)} را درمان کرد: +${healed} HP (❤️ ${target.hp}/${target.maxHp})`,
          { parse_mode: 'Markdown' });
      } else if (action.action === 'attack' && comp) {
        const target = game.combat.combatants.find((c) => c.id === action.targetId && c.hp > 0);
        if (target) {
          const res = resolveAttack(playerAttacker(comp), target, runRng(game));
          await bot.telegram.sendMessage(chatId, attackText(turn.name, target.name, res), { parse_mode: 'Markdown' });
        }
      } else {
        await bot.telegram.sendMessage(chatId, `🤖 ${esc(turn.name)} کاری نکرد.`);
      }
      return endTurn(chatId, game);
    }

    // Player turn.
    if (isDown(turn)) {
      await bot.telegram.sendMessage(chatId,
        `🆘 **${esc(turn.name)}** افتاده! تاس نجات مرگ بنداز (✅${turn.deathSaves.success}/❌${turn.deathSaves.fail})`,
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[Markup.button.callback('🎲 تاس نجات مرگ', 'deathsave')]]) });
    } else {
      const character = store.getCharacter(turn.userId);
      const monsters = game.combat.combatants.filter((c) => c.kind === 'monster' && c.hp > 0);
      const buttons = monsters.map((m) => [Markup.button.callback(`⚔️ حمله به ${m.name} (HP ${m.hp})`, `attack:${m.id}`)]);
      const extra = [];
      if (character && knownSpells(character).length) extra.push(Markup.button.callback('✨ جادو', 'spellmenu'));
      if (character?.items?.potion_healing > 0) extra.push(Markup.button.callback(`🧪 معجون درمان (${character.items.potion_healing})`, 'usepotion'));
      extra.push(Markup.button.callback('⏭ رد کردن نوبت', 'skipturn'));
      buttons.push(extra);
      await bot.telegram.sendMessage(chatId,
        `👉 نوبت **${esc(turn.name)}**ه! (❤️ ${turn.hp}/${turn.maxHp}) ۲ دقیقه وقت داری.`,
        { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) });
    }
    turnTimers.set(chatId, setTimeout(async () => {
      const g = store.getGame(chatId);
      if (!g?.combat || current(g.combat)?.userId !== turn.userId) return;
      await bot.telegram.sendMessage(chatId, `⏰ وقت ${esc(turn.name)} تموم شد، نوبتش رد شد.`);
      if (isDown(current(g.combat))) {
        const res = deathSave(current(g.combat));
        await bot.telegram.sendMessage(chatId, deathSaveText(current(g.combat), res), { parse_mode: 'Markdown' });
      }
      await endTurn(chatId, g);
    }, TURN_TIMEOUT_MS));
  }

  function attackText(attackerName, targetName, res) {
    if (!res.hit) return `💨 ${esc(attackerName)} به ${esc(targetName)} حمله کرد ولی خطا رفت! (تاس ${res.natural}، مجموع ${res.attackTotal})`;
    const down = res.killed ? `\n🆘 ${esc(targetName)} افتاد!` : '';
    return `${res.crit ? '💥 **کریتیکال!** ' : '⚔️ '}${esc(attackerName)} به ${esc(targetName)} زد: ${res.damage} دمیج (HP باقی‌مانده: ${res.targetHp})${down}`;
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
    const res = resolveAttack(playerAttacker(character), target);
    await ctx.answerCbQuery(res.hit ? `${res.damage} دمیج!` : 'خطا رفت!');
    await ctx.editMessageText(attackText(turn.name, target.name, res), { parse_mode: 'Markdown' }).catch(() => {});
    await endTurn(ctx.chat.id, game);
  });

  bot.action('deathsave', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    const { game, turn } = ctxTurn;
    if (!isDown(turn)) return ctx.answerCbQuery('نیازی به نجات مرگ نیست.');
    clearTurnTimer(ctx.chat.id);
    const res = deathSave(turn);
    await ctx.answerCbQuery(`🎲 ${res.natural}`);
    await ctx.editMessageText(deathSaveText(turn, res), { parse_mode: 'Markdown' }).catch(() => {});
    await endTurn(ctx.chat.id, game);
  });

  bot.action('skipturn', async (ctx) => {
    const ctxTurn = requireTurn(ctx); if (!ctxTurn) return;
    clearTurnTimer(ctx.chat.id);
    await ctx.answerCbQuery('نوبت رد شد.');
    await ctx.editMessageText(`⏭ ${esc(ctxTurn.turn.name)} نوبتش رو رد کرد.`).catch(() => {});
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
    await ctx.editMessageText(`🧪 ${esc(turn.name)} معجون درمان خورد: +${res.healed} HP (❤️ ${turn.hp}/${turn.maxHp})`).catch(() => {});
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
    await ctx.editMessageText(`📖 جادوی ${esc(character.name)} رو انتخاب کن:`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) }).catch(() => {});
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
      await ctx.editMessageText(`🎯 هدف **${spell.fa}** کی باشه؟`, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) }).catch(() => {});
    } else if (spell.kind === 'heal') {
      const allies = game.combat.combatants.filter((c) => c.kind === 'player' && !c.dead);
      const buttons = allies.map((a) => [Markup.button.callback(`💚 ${a.name} (❤️ ${a.hp}/${a.maxHp})`, `spellheal:${key}:${a.userId}`)]);
      await ctx.editMessageText(`💚 **${spell.fa}** روی کی؟`, { parse_mode: 'Markdown', ...Markup.inlineKeyboard(buttons) }).catch(() => {});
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
    if (key === 'shield') current(game.combat).ac += 5;
    if (targetCombatant?.kind === 'player') healCombatant(targetCombatant, 0); // reset death saves if revived
    store.setCharacter(character);
    await ctx.answerCbQuery('جادو زده شد ✨');
    await ctx.editMessageText(res.text, { parse_mode: 'Markdown' }).catch(() => {});
    await endTurn(ctx.chat.id, game);
  }

  async function finishCombat(chatId, game) {
    clearTurnTimer(chatId);
    syncCombat(game);
    const result = combatResult(game.combat);
    const context = game.combatContext || {};
    if (result === 'victory') {
      store.data.stats.combatsWon += 1;
      const xpEach = Math.floor(totalMonsterXp(game.combat) / Math.max(1, game.players.length));
      const lines = [];
      for (const id of game.players) {
        const c = store.getCharacter(id);
        if (!c) continue;
        if (c.hp <= 0) c.hp = 1;
        c.conditions = {};
        const up = awardXp(c, xpEach);
        store.setCharacter(c);
        lines.push(`🧙 ${esc(c.name)}: +${xpEach} XP${up.leveledUp ? ` 🎉 سطح ${up.newLevel} شد! (+${up.hpGained} HP)` : ''}`);
      }
      await bot.telegram.sendMessage(chatId, `🏆 **پیروزی!**\n${lines.join('\n')}`, { parse_mode: 'Markdown' });
    } else {
      for (const id of game.players) {
        const c = store.getCharacter(id);
        if (c) { if (c.hp <= 0) c.hp = 1; c.conditions = {}; store.setCharacter(c); }
      }
      await bot.telegram.sendMessage(chatId, '💀 پارتی شکست خورد… ولی با ۱ HP به هوش میان. داستان ادامه داره!');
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
    else if (game.dmMode === 'human') await bot.telegram.sendMessage(chatId, '🎭 DM، ادامه‌ی روایت با توئه.');
  }

  // ---------- human DM controls (private chat) ----------
  function dmGame(userId) {
    return Object.values(store.data.games).find((g) => g.dmMode === 'human' && g.dmId === userId) || null;
  }
  function requireDm(ctx) {
    if (isGroup(ctx)) { ctx.reply('دستورهای DM توی پیوی رباته.'); return null; }
    const game = dmGame(ctx.from.id);
    if (!game) { ctx.reply('تو DM هیچ بازی فعالی نیستی. توی گروه /newgame بزن و حالت DM انسانی رو انتخاب کن.'); return null; }
    return game;
  }

  bot.command('narrate', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const text = argText(ctx);
    if (!text) return ctx.reply('متن روایت رو بنویس: /narrate درِ غار باز می‌شود…');
    await bot.telegram.sendMessage(game.chatId, `🎭 ${text}`);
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
    await bot.telegram.sendMessage(game.chatId,
      `🎲 چک **${skill.fa}** (DC ${dc}) — هر بازیکن دکمه رو بزنه و تاس بندازه:`,
      { parse_mode: 'Markdown', ...Markup.inlineKeyboard([[Markup.button.callback(`🎲 رول ${skill.fa}`, 'checkroll')]]) });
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
    await bot.telegram.sendMessage(ctx.chat.id,
      `${success ? '✅' : '❌'} ${esc(c.name)} — چک ${skill.fa}: ${formatRoll(result)} (DC ${game.pendingCheck.dc})`,
      { parse_mode: 'Markdown' });
  });

  bot.command('vote', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    const parts = argText(ctx).split('|').map((p) => p.trim()).filter(Boolean);
    if (parts.length < 3) return ctx.reply('فرمت: /vote سؤال | گزینه۱ | گزینه۲');
    startVote(game, parts[0], parts.slice(1).map((fa, i) => ({ id: `opt${i}`, fa })), { type: 'dm' });
    store.setGame(game);
    await sendVoteMessage(game.chatId, game);
    await ctx.reply('رأی‌گیری شروع شد 🗳');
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
    await bot.telegram.sendMessage(game.chatId, `✨ DM به پارتی XP داد:\n${lines.join('\n')}`, { parse_mode: 'Markdown' });
    await ctx.reply('XP داده شد ✅');
  });

  bot.command('loot', async (ctx) => {
    const game = requireDm(ctx); if (!game) return;
    await giveLoot(game.chatId, game, argText(ctx) || null);
    await ctx.reply('لوت داده شد 🎁');
  });

  return bot;
}
