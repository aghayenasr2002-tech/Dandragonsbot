import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOP_ITEMS, buyItem, ensureInventory, equipItem, equippedWeapon,
  formatShop, recomputeAc, sellItem, useItem,
} from '../src/shop.js';

const seq = (...values) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

const makeChar = (overrides = {}) => ({
  userId: 1, name: 'قهرمان', race: 'human', cls: 'fighter', level: 3, xp: 0,
  abilities: { str: 16, dex: 18, con: 14, int: 10, wis: 12, cha: 10 }, // dex mod +4
  maxHp: 30, hp: 30, ac: 18, inventory: [], gold: 200,
  ...overrides,
});

test('catalog has all required items with prices and types', () => {
  for (const key of ['potion_healing', 'potion_greater', 'dagger', 'shortsword',
    'longsword', 'greataxe', 'longbow', 'quarterstaff', 'leather_armor',
    'chain_shirt', 'chain_mail', 'shield_item', 'rope', 'torch',
    'thieves_tools', 'holy_symbol', 'spellbook', 'antidote']) {
    assert.ok(SHOP_ITEMS[key], `missing item ${key}`);
    assert.ok(SHOP_ITEMS[key].fa && SHOP_ITEMS[key].en && SHOP_ITEMS[key].desc);
    assert.ok(SHOP_ITEMS[key].price > 0);
  }
  assert.equal(SHOP_ITEMS.potion_healing.price, 50);
  assert.equal(SHOP_ITEMS.potion_healing.heal, '2d4+2');
  assert.equal(SHOP_ITEMS.potion_greater.price, 150);
  assert.equal(SHOP_ITEMS.potion_greater.heal, '4d4+4');
  assert.equal(SHOP_ITEMS.leather_armor.acBase, 11);
  assert.equal(SHOP_ITEMS.chain_shirt.acBase, 13);
  assert.equal(SHOP_ITEMS.chain_shirt.dexCap, 2);
  assert.equal(SHOP_ITEMS.chain_mail.acBase, 16);
});

test('ensureInventory initializes and is idempotent', () => {
  const c = makeChar();
  ensureInventory(c);
  assert.deepEqual(c.items, {});
  assert.deepEqual(c.equipment, { weapon: null, armor: null, shield: false });
  c.items.dagger = 2;
  c.equipment.weapon = 'dagger';
  ensureInventory(c);
  assert.equal(c.items.dagger, 2);
  assert.equal(c.equipment.weapon, 'dagger');
});

test('buyItem deducts gold and increments count', () => {
  const c = makeChar({ gold: 120 });
  const res = buyItem(c, 'potion_healing');
  assert.equal(res.ok, true);
  assert.equal(c.gold, 70);
  assert.equal(c.items.potion_healing, 1);
  buyItem(c, 'potion_healing');
  assert.equal(c.gold, 20);
  assert.equal(c.items.potion_healing, 2);
});

test('buyItem fails on insufficient gold or unknown item without changes', () => {
  const c = makeChar({ gold: 40 });
  const res = buyItem(c, 'potion_healing'); // 50g
  assert.equal(res.ok, false);
  assert.match(res.reason, /طلا/);
  assert.equal(c.gold, 40);
  assert.deepEqual(c.items, {});
  assert.equal(buyItem(c, 'dragon').ok, false);
  assert.equal(c.gold, 40);
});

test('sellItem pays half price (floored) and decrements', () => {
  const c = makeChar({ gold: 0 });
  buyItem(c, 'longsword'); // can't afford at 0 gold
  c.gold = 100;
  buyItem(c, 'longsword'); // 15g
  assert.equal(c.gold, 85);
  const res = sellItem(c, 'longsword');
  assert.equal(res.ok, true);
  assert.equal(res.gained, 7); // floor(15/2)
  assert.equal(c.gold, 92);
  assert.equal(c.items.longsword, undefined);
  assert.equal(sellItem(c, 'longsword').ok, false); // none left
  assert.equal(sellItem(c, 'nope').ok, false);
});

test('equipItem changes AC: armor formulas, dex cap, shield bonus', () => {
  const c = makeChar({ gold: 500 }); // fighter acBase 16, dex +4
  assert.equal(recomputeAc(c), 18); // 16 + min(2, 4)

  buyItem(c, 'leather_armor');
  let res = equipItem(c, 'leather_armor');
  assert.equal(res.ok, true);
  assert.equal(res.ac, 15); // 11 + 4 (uncapped)
  assert.equal(c.ac, 15);

  buyItem(c, 'chain_shirt');
  res = equipItem(c, 'chain_shirt');
  assert.equal(res.ac, 15); // 13 + min(2, 4)

  buyItem(c, 'chain_mail');
  res = equipItem(c, 'chain_mail');
  assert.equal(res.ac, 16); // flat, dex ignored

  buyItem(c, 'shield_item');
  res = equipItem(c, 'shield_item');
  assert.equal(res.ac, 18); // 16 + 2
  assert.equal(c.equipment.shield, true);
});

test('selling the last equipped armor/shield unequips and recomputes AC', () => {
  const c = makeChar({ gold: 500 });
  buyItem(c, 'chain_mail');
  buyItem(c, 'shield_item');
  equipItem(c, 'chain_mail');
  equipItem(c, 'shield_item');
  assert.equal(c.ac, 18);

  const soldArmor = sellItem(c, 'chain_mail');
  assert.equal(soldArmor.unequipped, true);
  assert.equal(c.equipment.armor, null);
  assert.equal(c.ac, 20); // back to class 16 + 2 dex + 2 shield

  const soldShield = sellItem(c, 'shield_item');
  assert.equal(soldShield.unequipped, true);
  assert.equal(c.equipment.shield, false);
  assert.equal(c.ac, 18);
});

test('equippedWeapon: class weapon by default, shop weapon once equipped', () => {
  const c = makeChar({ gold: 500 });
  assert.equal(equippedWeapon(c).damage, '1d8'); // fighter longsword
  assert.equal(equippedWeapon(c).key, null);

  assert.equal(equipItem(c, 'greataxe').ok, false); // not owned yet
  buyItem(c, 'greataxe');
  const res = equipItem(c, 'greataxe');
  assert.equal(res.ok, true);
  assert.equal(equippedWeapon(c).key, 'greataxe');
  assert.equal(equippedWeapon(c).damage, '1d12');

  sellItem(c, 'greataxe'); // last copy -> unequip
  assert.equal(c.equipment.weapon, null);
  assert.equal(equippedWeapon(c).damage, '1d8');
});

test('equipItem rejects gear and potions', () => {
  const c = makeChar({ gold: 500 });
  buyItem(c, 'rope');
  buyItem(c, 'potion_healing');
  assert.equal(equipItem(c, 'rope').ok, false);
  assert.equal(equipItem(c, 'potion_healing').ok, false);
});

test('useItem potion heals (capped), consumes, and revives', () => {
  const c = makeChar({ gold: 500, hp: 25, maxHp: 30 });
  buyItem(c, 'potion_healing');
  buyItem(c, 'potion_healing');
  const res = useItem(c, 'potion_healing', seq(0.99)); // 2d4 max 8 + 2 = 10 rolled
  assert.equal(res.ok, true);
  assert.equal(res.healed, 5); // capped at maxHp
  assert.equal(c.hp, 30);
  assert.equal(c.items.potion_healing, 1);

  // Full HP: not consumed.
  const full = useItem(c, 'potion_healing', seq(0.99));
  assert.equal(full.ok, false);
  assert.equal(c.items.potion_healing, 1);

  c.hp = 0;
  const revive = useItem(c, 'potion_healing', seq(0)); // 1+1+2 = 4
  assert.equal(revive.ok, true);
  assert.equal(revive.healed, 4);
  assert.equal(revive.revived, true);
  assert.equal(c.items.potion_healing, undefined);

  assert.equal(useItem(c, 'potion_healing').ok, false); // none left
  assert.equal(useItem(c, 'longsword').ok, false); // not owned / not drinkable
});

test('useItem antidote clears poisoned only when poisoned', () => {
  const c = makeChar({ gold: 500 });
  buyItem(c, 'antidote');
  assert.equal(useItem(c, 'antidote').ok, false); // not poisoned, not consumed
  assert.equal(c.items.antidote, 1);
  c.conditions = { poisoned: 2 };
  const res = useItem(c, 'antidote');
  assert.equal(res.ok, true);
  assert.equal(res.cured, 'poisoned');
  assert.equal(c.conditions.poisoned, undefined);
  assert.equal(c.items.antidote, undefined);
});

test('formatShop lists items grouped with prices and /buy keys', () => {
  const text = formatShop();
  assert.match(text, /\/buy potion_healing/);
  assert.match(text, /\/buy chain_mail/);
  assert.match(text, /معجون درمان/);
  assert.match(text, /50 طلا/);
  for (const key of Object.keys(SHOP_ITEMS)) {
    assert.ok(text.includes(`/buy ${key}`), `formatShop missing ${key}`);
  }
});
