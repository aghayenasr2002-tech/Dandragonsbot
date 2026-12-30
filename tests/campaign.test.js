import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPAIGN, MONSTERS, SKILLS } from '../src/data.js';

const scenes = CAMPAIGN.scenes;
const byId = new Map(scenes.map((s) => [s.id, s]));

// Every scene id a scene can lead to (choice outcomes + post-combat next).
function targetsOf(scene) {
  const targets = [];
  for (const choice of scene.choices ?? []) {
    if (choice.next) targets.push(choice.next);
    if (choice.success) targets.push(choice.success);
    if (choice.fail) targets.push(choice.fail);
  }
  if (scene.next) targets.push(scene.next);
  return targets;
}

test('campaign has at least 12 scenes and starts at the gate', () => {
  assert.ok(scenes.length >= 12, `expected >= 12 scenes, got ${scenes.length}`);
  assert.equal(scenes[0].id, 'gate');
  assert.ok(byId.has('gate'));
});

test('scene ids are unique and every scene has narration text', () => {
  assert.equal(byId.size, scenes.length, 'duplicate scene id');
  for (const scene of scenes) {
    assert.ok(typeof scene.text === 'string' && scene.text.trim(), `scene ${scene.id} has no text`);
  }
});

test('all success/fail/next targets exist', () => {
  for (const scene of scenes) {
    for (const target of targetsOf(scene)) {
      assert.ok(byId.has(target), `scene ${scene.id} points to missing scene ${target}`);
    }
  }
});

test('every scene is reachable from the gate', () => {
  const seen = new Set(['gate']);
  const queue = ['gate'];
  while (queue.length) {
    const scene = byId.get(queue.shift());
    for (const target of targetsOf(scene)) {
      if (!seen.has(target)) {
        seen.add(target);
        queue.push(target);
      }
    }
  }
  assert.deepEqual([...seen].sort(), scenes.map((s) => s.id).sort());
});

test('no dead ends except the end scene', () => {
  const endScenes = scenes.filter((s) => s.end);
  assert.equal(endScenes.length, 1, 'exactly one end scene');
  for (const scene of scenes) {
    if (scene.end) continue;
    const hasChoices = Array.isArray(scene.choices) && scene.choices.length > 0;
    const hasCombatExit = Array.isArray(scene.combat) && scene.combat.length > 0 && Boolean(scene.next);
    assert.ok(hasChoices || hasCombatExit || scene.next, `scene ${scene.id} is a dead end`);
  }
});

test('choices are well-formed: skill check or plain next, never both/neither', () => {
  for (const scene of scenes) {
    const choiceIds = new Set();
    for (const choice of scene.choices ?? []) {
      assert.ok(choice.id && choice.fa, `scene ${scene.id} has a choice without id/fa`);
      assert.ok(!choiceIds.has(choice.id), `scene ${scene.id} repeats choice id ${choice.id}`);
      choiceIds.add(choice.id);
      if (choice.skill) {
        assert.ok(SKILLS[choice.skill], `scene ${scene.id} uses unknown skill ${choice.skill}`);
        assert.ok(Number.isFinite(choice.dc), `scene ${scene.id} choice ${choice.id} has no dc`);
        assert.ok(choice.success && choice.fail, `scene ${scene.id} choice ${choice.id} needs success and fail`);
        assert.ok(!choice.next, `scene ${scene.id} choice ${choice.id} mixes skill check with next`);
      } else {
        assert.ok(choice.next, `scene ${scene.id} choice ${choice.id} has neither skill nor next`);
      }
    }
  }
});

test('all skills are used somewhere across campaigns', async () => {
  const { campaignList } = await import('../src/campaigns.js');
  const used = new Set();
  for (const campaign of campaignList()) {
    for (const scene of campaign.scenes) {
      for (const choice of scene.choices ?? []) {
        if (choice.skill) used.add(choice.skill);
      }
    }
  }
  // animal_handling is available for human-DM checks; rest must appear.
  const expected = Object.keys(SKILLS).filter((k) => k !== 'animal_handling');
  assert.deepEqual([...used].sort(), expected.sort());
});

test('at least 4 combats, all referencing existing monsters, boss included', () => {
  const combatScenes = scenes.filter((s) => Array.isArray(s.combat) && s.combat.length > 0);
  assert.ok(combatScenes.length >= 4, `expected >= 4 combats, got ${combatScenes.length}`);
  for (const scene of combatScenes) {
    for (const key of scene.combat) {
      assert.ok(MONSTERS[key], `scene ${scene.id} references unknown monster ${key}`);
    }
    assert.ok(scene.next, `combat scene ${scene.id} has no next scene`);
  }
  const bossScenes = combatScenes.filter((s) => s.combat.includes('dark_priest'));
  assert.equal(bossScenes.length, 1, 'dark_priest boss fight must appear exactly once');
  // Boss sits near the end: its exit leads (directly) to the end scene.
  assert.equal(byId.get(bossScenes[0].next)?.end, true);
});

test('new monsters exist with sane stats', () => {
  for (const key of ['giant_spider', 'zombie', 'mimic', 'dark_priest']) {
    const m = MONSTERS[key];
    assert.ok(m, `missing monster ${key}`);
    assert.ok(m.fa && m.en, `${key} needs fa/en names`);
    assert.ok(m.hp > 0 && m.ac > 0 && m.xp > 0, `${key} needs positive hp/ac/xp`);
    assert.match(m.damage, /^\d+d\d+([+-]\d+)?$/, `${key} damage expression`);
  }
  const boss = MONSTERS.dark_priest;
  assert.equal(boss.hp, 65);
  assert.equal(boss.ac, 15);
  assert.equal(boss.attackBonus, 6);
  assert.equal(boss.damage, '2d8+3');
  assert.equal(boss.xp, 1100);
});

test('campaign has a rest scene and loot before the end as well as at the end', () => {
  const restScenes = scenes.filter((s) => s.rest);
  assert.ok(restScenes.length >= 1, 'expected a rest scene');
  for (const scene of restScenes) {
    assert.ok(['long', 'short'].includes(scene.rest), `scene ${scene.id} rest must be long|short`);
  }
  const lootScenes = scenes.filter((s) => s.loot);
  assert.ok(lootScenes.some((s) => s.end), 'end scene should grant loot');
  assert.ok(lootScenes.some((s) => !s.end), 'expected a mid-campaign loot scene');
});
