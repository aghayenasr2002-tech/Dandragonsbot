import test from 'node:test';
import assert from 'node:assert/strict';
import { CLASSES, MONSTERS, RACES, SKILLS } from '../src/data.js';
import { campaignList, getCampaign } from '../src/campaigns.js';
import { createCharacter } from '../src/character.js';
import { knownSpells, spellSlotsFor, isCaster } from '../src/spells.js';
import {
  jitterDc, monsterVariant, randomLoot, rollRandomEvent, runRng,
  seededRng, shuffle, wanderingMonsters,
} from '../src/random.js';
import { startCombat, monsterAttacker, totalMonsterXp } from '../src/combat.js';
import { createGame, castVote, startVote } from '../src/game.js';
import { COMPANION_POOL, chooseCompanionAction, makeCompanions, scaleCompanions } from '../src/companions.js';

function targetsOf(scene) {
  const t = [];
  for (const c of scene.choices ?? []) {
    if (c.next) t.push(c.next);
    if (c.success) t.push(c.success);
    if (c.fail) t.push(c.fail);
  }
  if (scene.next) t.push(scene.next);
  return t;
}

test('eight campaigns registered, adult comedies marked 18+', () => {
  const list = campaignList();
  assert.equal(list.length, 8);
  const ashes = getCampaign('land_of_ashes');
  assert.equal(ashes.souls, true);
  assert.ok(!ashes.adult);
  assert.ok(ashes.scenes.some((sc) => sc.bonfire), 'has bonfires');
  assert.ok(ashes.scenes.some((sc) => sc.fogGate), 'has fog gate');
  const cheeky = getCampaign('cheeky_tavern');
  assert.equal(cheeky.adult, true);
  assert.match(cheeky.desc, /🔞/);
  const brothel = getCampaign('brothel_quarter');
  assert.equal(brothel.adult, true);
  assert.match(brothel.desc, /🔞/);
  assert.ok(brothel.scenes.length >= 10 && brothel.scenes.length <= 14);
  for (const id of ['wedding_crash', 'pub_crawl']) {
    const c = getCampaign(id);
    assert.equal(c.adult, true, id);
    assert.equal(c.competitive, true, id);
    assert.match(c.desc, /🔞/);
    assert.ok(c.scenes.length >= 8 && c.scenes.length <= 12, id);
  }
  const guild = getCampaign('guild_tournament');
  assert.equal(guild.competitive, true);
  assert.ok(!guild.adult, 'guild tournament is not adult-marked');
  assert.ok(guild.scenes.length >= 8 && guild.scenes.length <= 12);
  assert.equal(getCampaign('brothel_quarter').competitive, true);
  assert.ok(!getCampaign('moon_temple').competitive);
  assert.ok(getCampaign('dragon_hoard').scenes.length >= 10);
  assert.ok(cheeky.scenes.length >= 8 && cheeky.scenes.length <= 14);
  assert.equal(getCampaign('nope').id, 'moon_temple');
});

for (const campaign of campaignList()) {
  test(`campaign graph valid: ${campaign.id}`, () => {
    const scenes = campaign.scenes;
    const byId = new Map(scenes.map((s) => [s.id, s]));
    assert.equal(byId.size, scenes.length, 'unique ids');
    for (const scene of scenes) assert.ok(scene.text?.trim(), `${scene.id} text`);
    for (const scene of scenes) {
      for (const target of targetsOf(scene)) {
        assert.ok(byId.has(target), `${campaign.id}:${scene.id} -> missing ${target}`);
      }
      const choiceIds = new Set();
      for (const choice of scene.choices ?? []) {
        assert.ok(choice.id && choice.fa);
        assert.ok(!choiceIds.has(choice.id)); choiceIds.add(choice.id);
        if (choice.skill) {
          assert.ok(SKILLS[choice.skill], `unknown skill ${choice.skill}`);
          assert.ok(Number.isFinite(choice.dc) && choice.success && choice.fail && !choice.next);
        } else assert.ok(choice.next);
      }
      for (const key of scene.combat ?? []) assert.ok(MONSTERS[key], `unknown monster ${key}`);
      if (scene.combat) assert.ok(scene.next);
    }
    // reachable from first scene
    const seen = new Set([scenes[0].id]);
    const queue = [scenes[0].id];
    while (queue.length) {
      for (const t of targetsOf(byId.get(queue.shift()))) {
        if (!seen.has(t)) { seen.add(t); queue.push(t); }
      }
    }
    assert.deepEqual([...seen].sort(), scenes.map((s) => s.id).sort(), 'all reachable');
    const ends = scenes.filter((s) => s.end);
    assert.equal(ends.length, 1);
    assert.ok(scenes.some((s) => s.loot), 'has loot');
    assert.ok(scenes.filter((s) => s.combat).length >= 3, 'has combats');
    // boss-ish final combat leads to end (directly or via one scene)
    const combatScenes = scenes.filter((s) => s.combat);
    assert.ok(combatScenes.some((s) => byId.get(s.next)?.end || targetsOf(byId.get(s.next) || {}).some((t) => byId.get(t)?.end)));
  });
}

test('new races and classes create valid characters', () => {
  for (const race of ['gnome', 'half_orc', 'aasimar', 'tiefling', 'dragonborn']) {
    assert.ok(RACES[race], race);
    const c = createCharacter({ userId: 1, name: 'تست', race, cls: 'fighter' });
    for (const [ab, bonus] of Object.entries(RACES[race].bonuses)) {
      assert.equal(c.abilities[ab], c.rolls[ab].score + bonus);
    }
  }
  for (const cls of ['bard', 'paladin', 'warlock', 'druid']) {
    assert.ok(CLASSES[cls], cls);
    const c = createCharacter({ userId: 1, name: 'تست', race: 'human', cls });
    c.level = 5;
    assert.ok(isCaster(cls), `${cls} casts`);
    assert.ok(spellSlotsFor(cls, 5).some((n) => n > 0), `${cls} slots`);
    assert.ok(knownSpells(c).length >= 3, `${cls} spells: ${knownSpells(c)}`);
  }
  // paladin is half caster: no slots at level 1, slots at 2
  assert.deepEqual(spellSlotsFor('paladin', 1), [0, 0, 0]);
  assert.ok(spellSlotsFor('paladin', 2)[0] > 0);
  const bard = createCharacter({ userId: 1, name: 'زک', race: 'human', cls: 'bard' });
  assert.ok(knownSpells(bard).includes('vicious_mockery'));
  const warlock = createCharacter({ userId: 1, name: 'دیمیتری', race: 'tiefling', cls: 'warlock' });
  assert.ok(knownSpells(warlock).includes('eldritch_blast'));
});

test('at least 8 new monsters with sane stats', () => {
  const fresh = ['bandit', 'giant_rat', 'hobgoblin', 'bugbear', 'ghoul', 'wight',
    'owlbear', 'harpy', 'young_red_dragon', 'drunken_dwarf', 'tavern_thug',
    'angry_cook', 'rude_parrot', 'animated_pants', 'jealous_bard', 'tavern_keeper_boss'];
  assert.ok(fresh.length >= 8);
  for (const key of fresh) {
    const m = MONSTERS[key];
    assert.ok(m?.fa && m?.en && m.hp > 0 && m.ac > 0 && m.xp > 0, key);
    assert.match(m.damage, /^\d+d\d+([+-]\d+)?$/);
  }
});

test('seeded rng is deterministic per seed and differs across seeds', () => {
  const a = seededRng(42); const b = seededRng(42); const c = seededRng(43);
  const seqA = [a(), a(), a()]; const seqB = [b(), b(), b()]; const seqC = [c(), c(), c()];
  assert.deepEqual(seqA, seqB);
  assert.notDeepEqual(seqA, seqC);
  const game = createGame({ chatId: 1, hostId: 1, seed: 7 });
  const r1 = runRng(game)();
  game.randomCounter += 1;
  assert.notEqual(runRng(game)(), r1);
  assert.deepEqual(shuffle([1, 2, 3, 4, 5], seededRng(9)), shuffle([1, 2, 3, 4, 5], seededRng(9)));
});

test('dc jitter stays within +-1 and is stable within a run', () => {
  for (let seed = 1; seed < 50; seed++) {
    const dc = jitterDc(13, seed, 'gate', 'sneak');
    assert.ok(dc >= 12 && dc <= 14);
    assert.equal(dc, jitterDc(13, seed, 'gate', 'sneak'));
  }
  const values = new Set(Array.from({ length: 60 }, (_, i) => jitterDc(13, i + 1, 'gate', 'sneak')));
  assert.ok(values.size > 1, 'jitter varies across runs');
});

test('random events: all types reachable, scaled wandering monsters', () => {
  const types = new Set();
  for (let seed = 1; seed < 400; seed++) {
    const ev = rollRandomEvent({ partyLevel: 3, partySize: 3, rng: seededRng(seed), chance: 1 });
    assert.ok(ev && ev.text, `seed ${seed}`);
    types.add(ev.type);
    if (ev.type === 'combat') {
      assert.ok(ev.monsters.length >= 1);
      for (const k of ev.monsters) assert.ok(MONSTERS[k]);
    }
    if (ev.type === 'trap') assert.ok(ev.dc >= 12 && ev.damage);
    if (ev.type === 'treasure') assert.ok(ev.loot.value > 0);
  }
  assert.deepEqual([...types].sort(), ['combat', 'npc', 'omen', 'trap', 'treasure']);
  assert.equal(rollRandomEvent({ rng: () => 0.99, chance: 0.45 }), null);
  const low = wanderingMonsters(1, 1, seededRng(5));
  assert.ok(low.every((k) => MONSTERS[k].xp <= 100));
});

test('monster variants jitter stats and feed combat', () => {
  let variants = 0;
  for (let seed = 1; seed < 100; seed++) {
    const v = monsterVariant('goblin', seededRng(seed));
    if (!v) continue;
    variants++;
    assert.ok(v.hp >= 1 && v.ac >= 5 && v.xp > 0 && v.name.includes('گابلین'));
  }
  assert.ok(variants > 10, 'variants happen often');
  const hero = createCharacter({ userId: 1, name: 'قهرمان', race: 'human', cls: 'fighter' });
  const combat = startCombat([hero], ['goblin', 'goblin'], seededRng(3));
  const monsters = combat.combatants.filter((c) => c.kind === 'monster');
  for (const m of monsters) {
    assert.ok(m.attackBonus !== undefined && m.damage && m.xp > 0);
    assert.equal(monsterAttacker(m).bonus, m.attackBonus);
  }
  assert.equal(totalMonsterXp(combat), monsters.reduce((s, m) => s + m.xp, 0));
  const plain = startCombat([hero], ['goblin'], seededRng(3), { variants: false });
  assert.equal(plain.combatants.find((c) => c.kind === 'monster').hp, MONSTERS.goblin.hp);
});

test('randomized loot varies', () => {
  const values = new Set();
  for (let seed = 1; seed < 60; seed++) values.add(randomLoot(seededRng(seed), 2).value);
  assert.ok(values.size > 5);
});

test('solo game: companions generated, scaled, and vote completes with one player', () => {
  const comps = makeCompanions(2, 3, seededRng(11));
  assert.equal(comps.length, 2);
  assert.notEqual(comps[0].name, comps[1].name);
  for (const c of comps) {
    assert.ok(c.isCompanion && c.userId < 0 && c.hp === c.maxHp && c.level === 3);
    assert.ok(CLASSES[c.cls] && RACES[c.race]);
  }
  assert.equal(makeCompanions(0, 1).length, 0);
  assert.equal(makeCompanions(5, 1, seededRng(1)).length, 2, 'capped at 2');
  const scaled = makeCompanions(1, 1, seededRng(2));
  const hp1 = scaled[0].maxHp;
  scaleCompanions(scaled, 5);
  assert.equal(scaled[0].level, 5);
  assert.ok(scaled[0].maxHp > hp1);

  const game = createGame({ chatId: 99, hostId: 99, solo: true, campaignId: 'cheeky_tavern', companions: comps });
  assert.equal(game.solo, true);
  assert.equal(game.campaignId, 'cheeky_tavern');
  assert.ok(Number.isFinite(game.seed));
  game.players = [99];
  startVote(game, 'چی کار می‌کنی؟', [{ id: 'a', fa: 'الف' }, { id: 'b', fa: 'ب' }], { type: 'scene', sceneId: 'x' });
  const res = castVote(game, 99, 'a');
  assert.equal(res.complete, true);
  assert.equal(res.winner, 'a');
});

test('companions auto-act: healer heals hurt ally, others attack weakest', () => {
  const hero = createCharacter({ userId: 1, name: 'قهرمان', race: 'human', cls: 'fighter' });
  const comps = makeCompanions(2, 2, seededRng(4));
  const combat = startCombat([hero, ...comps], ['goblin', 'orc'], seededRng(6), { variants: false });
  const compTurns = combat.combatants.filter((c) => c.isCompanion);
  assert.equal(compTurns.length, 2);
  for (const turn of compTurns) {
    const action = chooseCompanionAction(combat, turn, seededRng(8));
    assert.ok(['attack', 'heal'].includes(action.action));
    if (action.action === 'attack') {
      assert.ok(combat.combatants.some((c) => c.id === action.targetId && c.kind === 'monster'));
    }
  }
  // Force a healer + hurt hero
  const healerComp = { ...comps[0], healer: true };
  const combat2 = startCombat([hero, healerComp], ['goblin'], seededRng(6), { variants: false });
  const heroCb = combat2.combatants.find((c) => c.userId === 1);
  heroCb.hp = 1;
  const healerTurn = combat2.combatants.find((c) => c.isCompanion);
  const action = chooseCompanionAction(combat2, healerTurn, seededRng(1));
  assert.equal(action.action, 'heal');
  assert.equal(action.targetId, 1);
  assert.ok(action.amount > 0);
  assert.ok(COMPANION_POOL.length >= 6);
});
