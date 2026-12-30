import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../src/game.js';
import { createCharacter } from '../src/character.js';
import {
  awardSouls, soulsBalance, dropSoulsOnDeath, retrieveBloodstain,
  bloodstainOf, useFlask, refillFlasks, maxFlasksFor, restAtBonfire,
  checkBossPhase, soulsForXp,
} from '../src/souls.js';
import { hpBar, hpLine, bossBanner, youDiedText } from '../src/format.js';
import { renameCharacter, changeRace, changeClass, rerollAbilities, resetCharacter } from '../src/edit.js';
import { knownSpells } from '../src/spells.js';
import { startCombat } from '../src/combat.js';

test('souls: award, drop on death, retrieve at bloodstain scene', () => {
  const game = createGame({ chatId: 1, hostId: 11, campaignId: 'land_of_ashes' });
  awardSouls(game, 11, 300);
  awardSouls(game, 11, 50);
  assert.equal(soulsBalance(game, 11), 350);
  const { dropped, lost } = dropSoulsOnDeath(game, 11, 'swamp_fight');
  assert.equal(dropped, 350);
  assert.equal(lost, 0);
  assert.equal(soulsBalance(game, 11), 0);
  assert.deepEqual(bloodstainOf(game, 11), { amount: 350, sceneId: 'swamp_fight' });
  // Wrong scene: nothing retrieved.
  assert.equal(retrieveBloodstain(game, 11, 'ash_gate'), 0);
  assert.equal(soulsBalance(game, 11), 0);
  // Back at the bloodstain: souls return.
  assert.equal(retrieveBloodstain(game, 11, 'swamp_fight'), 350);
  assert.equal(soulsBalance(game, 11), 350);
  assert.equal(bloodstainOf(game, 11), null);
});

test('souls: dying again before retrieving loses the bloodstain forever', () => {
  const game = createGame({ chatId: 1, hostId: 11, campaignId: 'land_of_ashes' });
  awardSouls(game, 11, 500);
  dropSoulsOnDeath(game, 11, 'guardian');
  awardSouls(game, 11, 40); // earned a little on the way back
  const { dropped, lost } = dropSoulsOnDeath(game, 11, 'hollow_road');
  assert.equal(lost, 500);
  assert.equal(dropped, 40);
  assert.deepEqual(bloodstainOf(game, 11), { amount: 40, sceneId: 'hollow_road' });
  assert.equal(soulsForXp(200), 100);
  assert.ok(soulsForXp(0) >= 5);
});

test('flask: charges heal, empty flask refuses, bonfire refills', () => {
  const c = createCharacter({ userId: 11, name: 'تست', race: 'human', cls: 'exiled_knight' });
  assert.equal(c.maxFlasks, maxFlasksFor(1));
  assert.equal(c.flasks, c.maxFlasks);
  c.hp = 1;
  const res = useFlask(c, () => 0.5);
  assert.equal(res.ok, true);
  assert.ok(res.healed > 0 && c.hp > 1);
  assert.equal(c.flasks, c.maxFlasks - 1);
  c.flasks = 0; c.hp = 1;
  assert.equal(useFlask(c).ok, false);
  refillFlasks(c);
  assert.equal(c.flasks, c.maxFlasks);
  // Full HP: flask not wasted.
  c.hp = c.maxHp;
  assert.equal(useFlask(c).ok, false);
  assert.equal(c.flasks, c.maxFlasks);
});

test('bonfire rest: full HP, flasks back, respawn counted, last bonfire saved', () => {
  const game = createGame({ chatId: 1, hostId: 11, campaignId: 'land_of_ashes' });
  const c = createCharacter({ userId: 11, name: 'تست', race: 'elf', cls: 'ronin' });
  c.hp = 2; c.flasks = 0; c.conditions = { poisoned: 2 };
  restAtBonfire(game, [c], 'cathedral_bonfire');
  assert.equal(c.hp, c.maxHp);
  assert.equal(c.flasks, c.maxFlasks);
  assert.deepEqual(c.conditions, {});
  assert.equal(game.souls.lastBonfire, 'cathedral_bonfire');
  assert.equal(game.souls.respawns, 1);
});

test('boss phase 2 triggers once at half HP with stronger attacks', () => {
  const c = createCharacter({ userId: 11, name: 'تست', race: 'human', cls: 'fighter' });
  const combat = startCombat([c], ['ash_lord'], () => 0.5, { variants: false });
  const boss = combat.combatants.find((x) => x.kind === 'monster');
  assert.equal(boss.boss, true);
  assert.equal(checkBossPhase(boss), false); // full HP
  boss.hp = Math.floor(boss.maxHp / 2);
  const before = boss.attackBonus;
  assert.equal(checkBossPhase(boss), true);
  assert.equal(boss.phase2, true);
  assert.ok(boss.attackBonus > before);
  assert.equal(boss.damage, '3d10+5');
  assert.equal(checkBossPhase(boss), false); // only once
  // Non-boss never phases.
  const combat2 = startCombat([c], ['goblin'], () => 0.5, { variants: false });
  const gob = combat2.combatants.find((x) => x.kind === 'monster');
  gob.hp = 1;
  assert.equal(checkBossPhase(gob), false);
});

test('souls classes exist with spells and gear', () => {
  for (const cls of ['exiled_knight', 'pyromancer', 'astrologer', 'ronin', 'grave_robber', 'flame_cleric']) {
    const c = createCharacter({ userId: 11, name: 'تست', race: 'human', cls });
    assert.ok(c.maxHp > 0 && c.ac >= 12, cls);
    assert.ok(c.inventory.length > 3, `${cls} has starting gear`);
  }
  const pyro = createCharacter({ userId: 11, name: 'تست', race: 'human', cls: 'pyromancer' });
  pyro.level = 5;
  assert.ok(knownSpells(pyro).includes('fireball'));
  assert.ok(knownSpells(pyro).includes('ash_ember'));
  const astro = createCharacter({ userId: 11, name: 'تست', race: 'elf', cls: 'astrologer' });
  astro.level = 5;
  assert.ok(knownSpells(astro).includes('starfall'));
  const cleric = createCharacter({ userId: 11, name: 'تست', race: 'human', cls: 'flame_cleric' });
  assert.ok(knownSpells(cleric).includes('cure_wounds'));
  const ronin = createCharacter({ userId: 11, name: 'تست', race: 'human', cls: 'ronin' });
  assert.equal(knownSpells(ronin).length, 0);
});

test('format: hpBar and banners', () => {
  assert.equal(hpBar(10, 10), '▰'.repeat(10));
  assert.equal(hpBar(0, 10), '▱'.repeat(10));
  assert.equal(hpBar(5, 10), '▰'.repeat(5) + '▱'.repeat(5));
  assert.equal(hpBar(999, 10), '▰'.repeat(10));
  assert.match(hpLine('اصغر', 5, 10), /اصغر.*5\/10/);
  assert.match(bossBanner('ارباب خاکستر', 55, 110, 2), /فاز 2/);
  assert.match(youDiedText(3), /YOU DIED/);
});

test('edit: rename, race and class change keep level/xp/gold/inventory', () => {
  const c = createCharacter({ userId: 11, name: 'قدیمی', race: 'halfling', cls: 'fighter' });
  c.level = 4; c.xp = 2700; c.gold = 321; c.inventory.push('شمشیر افسانه‌ای');
  assert.equal(renameCharacter(c, 'اصغر تبر').ok, true);
  assert.equal(c.name, 'اصغر تبر');
  assert.equal(renameCharacter(c, '   ').ok, false);
  const dexBefore = c.abilities.dex;
  assert.equal(changeRace(c, 'dwarf').ok, true); // halfling +2 dex -> dwarf +0
  assert.equal(c.abilities.dex, dexBefore - 2);
  assert.equal(c.level, 4); assert.equal(c.xp, 2700); assert.equal(c.gold, 321);
  assert.ok(c.inventory.includes('شمشیر افسانه‌ای'));
  assert.equal(changeClass(c, 'pyromancer').ok, true);
  assert.equal(c.cls, 'pyromancer');
  assert.deepEqual(c.spellSlotsUsed, [0, 0, 0]);
  assert.ok(knownSpells(c).length > 0, 'new class spells available');
  assert.ok(c.hp >= 1 && c.hp <= c.maxHp);
  assert.equal(changeRace(c, 'nope').ok, false);
  assert.equal(changeClass(c, 'nope').ok, false);
});

test('edit: reroll abilities and full reset', () => {
  const c = createCharacter({ userId: 11, name: 'تست', race: 'elf', cls: 'wizard' });
  c.level = 6; c.xp = 14000; c.gold = 999; c.items = { potion_healing: 3 };
  rerollAbilities(c, () => 0.99);
  assert.ok(c.abilities.dex >= 12, 'elf dex bonus applied after reroll');
  assert.ok(c.hp >= 1 && c.hp <= c.maxHp);
  resetCharacter(c);
  assert.equal(c.level, 1);
  assert.equal(c.xp, 0);
  assert.equal(c.gold, 10);
  assert.deepEqual(c.items, {});
  assert.equal(c.hp, c.maxHp);
  assert.equal(c.flasks, c.maxFlasks);
  assert.equal(c.name, 'تست');
});
