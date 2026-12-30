import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store } from '../src/store.js';
import { createCharacter } from '../src/character.js';

const tmp = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dnd-')), 'state.json');

test('multiple characters: add, switch, delete, active persists', () => {
  const file = tmp();
  const store = new Store(file);
  const a = store.addCharacter(createCharacter({ userId: 1, name: 'الف', race: 'elf', cls: 'wizard' }));
  const b = store.addCharacter(createCharacter({ userId: 1, name: 'ب', race: 'dwarf', cls: 'fighter' }));
  assert.equal(store.getCharacters(1).length, 2);
  assert.equal(store.getCharacter(1).name, 'ب'); // newest is active
  assert.equal(store.switchCharacter(1, a.id).name, 'الف');
  assert.equal(new Store(file).getCharacter(1).name, 'الف'); // persisted
  const removed = store.deleteCharacter(1, a.id);
  assert.equal(removed.name, 'الف');
  assert.equal(store.getCharacter(1).name, 'ب');
  store.deleteCharacter(1, b.id);
  assert.equal(store.getCharacter(1), null);
});

test('legacy single-character state migrates without losing the character', () => {
  const file = tmp();
  const legacy = createCharacter({ userId: 7, name: 'اصغر تبر', race: 'halfling', cls: 'fighter' });
  delete legacy.id; delete legacy.items; delete legacy.equipment;
  fs.writeFileSync(file, JSON.stringify({ characters: { 7: legacy }, games: {}, stats: { gamesPlayed: 0, combatsWon: 0, charactersCreated: 1 } }));
  const store = new Store(file);
  const c = store.getCharacter(7);
  assert.equal(c.name, 'اصغر تبر');
  assert.ok(c.id);
  assert.deepEqual(c.items, {});
  assert.equal(store.getCharacters(7).length, 1);
});

test('campaign progress save/resume/clear', () => {
  const store = new Store(tmp());
  store.setCampaignProgress(-100, { sceneId: 'crypt', savedAt: 1 });
  assert.equal(store.getCampaignProgress(-100).sceneId, 'crypt');
  store.setCampaignProgress(-100, null);
  assert.equal(store.getCampaignProgress(-100), null);
});
