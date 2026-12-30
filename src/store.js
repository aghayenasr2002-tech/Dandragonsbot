import fs from 'node:fs';
import path from 'node:path';

// Simple JSON file store with atomic writes. State survives restart.
// Characters: data.characters[userId] = { activeId, list: [character...] }
// (legacy single-character objects are migrated in memory on load).
export class Store {
  constructor(file) {
    this.file = file;
    this.data = {
      characters: {}, games: {}, campaignProgress: {},
      stats: { gamesPlayed: 0, combatsWon: 0, charactersCreated: 0 },
    };
    if (fs.existsSync(file)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
        this.data = { ...this.data, ...parsed };
        this.data.stats = { ...this.data.stats, ...(parsed.stats || {}) };
      } catch { /* corrupted file: start fresh rather than crash */ }
    }
    for (const [userId, entry] of Object.entries(this.data.characters)) {
      this.data.characters[userId] = normalizeEntry(entry);
    }
  }
  save() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
    fs.renameSync(tmp, this.file);
  }
  // --- characters (multiple per user) ---
  getEntry(userId) {
    const entry = this.data.characters[String(userId)];
    return entry && entry.list.length ? entry : null;
  }
  getCharacters(userId) { return this.getEntry(userId)?.list || []; }
  getCharacter(userId) { // active character
    const entry = this.getEntry(userId);
    if (!entry) return null;
    return entry.list.find((c) => c.id === entry.activeId) || entry.list[0];
  }
  addCharacter(character) {
    if (!character.id) character.id = `c${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
    const key = String(character.userId);
    if (!this.data.characters[key]) this.data.characters[key] = { activeId: character.id, list: [] };
    const entry = this.data.characters[key];
    entry.list.push(character);
    entry.activeId = character.id;
    this.save();
    return character;
  }
  // Update an existing character (matched by id, else active). Legacy
  // callers pass the active character object they mutated.
  setCharacter(character) {
    const key = String(character.userId);
    const entry = this.data.characters[key];
    if (!entry || !entry.list.length) { this.addCharacter(character); return character; }
    const i = character.id ? entry.list.findIndex((c) => c.id === character.id) : -1;
    if (i >= 0) entry.list[i] = character;
    else {
      const active = this.getCharacter(character.userId);
      if (active && active !== character) Object.assign(active, character);
    }
    this.save();
    return character;
  }
  switchCharacter(userId, characterId) {
    const entry = this.getEntry(userId);
    const found = entry?.list.find((c) => c.id === characterId);
    if (!found) return null;
    entry.activeId = found.id;
    this.save();
    return found;
  }
  deleteCharacter(userId, characterId) {
    const entry = this.getEntry(userId);
    if (!entry) return null;
    const i = entry.list.findIndex((c) => c.id === characterId);
    if (i === -1) return null;
    const [removed] = entry.list.splice(i, 1);
    if (entry.activeId === removed.id) entry.activeId = entry.list[0]?.id || null;
    if (!entry.list.length) delete this.data.characters[String(userId)];
    this.save();
    return removed;
  }
  // --- games ---
  getGame(chatId) { return this.data.games[String(chatId)] || null; }
  setGame(game) { this.data.games[String(game.chatId)] = game; this.save(); }
  deleteGame(chatId) { delete this.data.games[String(chatId)]; this.save(); }
  // --- campaign progress (save/resume per group) ---
  getCampaignProgress(chatId) { return this.data.campaignProgress[String(chatId)] || null; }
  setCampaignProgress(chatId, progress) {
    if (progress) this.data.campaignProgress[String(chatId)] = progress;
    else delete this.data.campaignProgress[String(chatId)];
    this.save();
  }
}

function normalizeEntry(entry) {
  if (!entry) return { activeId: null, list: [] };
  if (Array.isArray(entry.list)) {
    entry.list.forEach(ensureCharacterFields);
    if (!entry.list.some((c) => c.id === entry.activeId)) entry.activeId = entry.list[0]?.id || null;
    return entry;
  }
  // Legacy: entry is a single character object.
  ensureCharacterFields(entry);
  return { activeId: entry.id, list: [entry] };
}

export function ensureCharacterFields(c) {
  if (!c.id) c.id = `c${c.createdAt || Date.now()}`;
  c.inventory = Array.isArray(c.inventory) ? c.inventory : [];
  c.items = c.items && typeof c.items === 'object' ? c.items : {};
  c.equipment = c.equipment && typeof c.equipment === 'object'
    ? { weapon: null, armor: null, shield: false, ...c.equipment }
    : { weapon: null, armor: null, shield: false };
  c.spellSlotsUsed = Array.isArray(c.spellSlotsUsed) ? c.spellSlotsUsed : [0, 0, 0];
  c.hitDiceUsed = Number(c.hitDiceUsed) || 0;
  c.conditions = c.conditions && typeof c.conditions === 'object' ? c.conditions : {};
  c.gold = Number(c.gold) || 0;
  c.maxFlasks = Math.max(1, Number(c.maxFlasks) || 3);
  c.flasks = Number.isFinite(c.flasks) ? Math.max(0, Math.min(c.maxFlasks, c.flasks)) : c.maxFlasks;
  return c;
}
