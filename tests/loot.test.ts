import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_LEVEL, WEAPONS, condition, loadout, rank } from '../src/loot.ts';

const every = WEAPONS.flatMap((weapon) => [false, true].map((elytra) => ({ weapon, elytra })));

test('no contributions means empty slots and empty bars', () => {
  const g = loadout(0, { weapon: 'sword', elytra: false });
  assert.deepEqual([g.level, g.damage, g.protection, g.armor, g.weapon], [0, 0, 0, {}, undefined]);
  assert.deepEqual(g.next, { missing: 1, drop: 'wooden sword' });
});

test('10,000 contributions max out every class', () => {
  for (const o of every) {
    const g = loadout(10_000, o);
    assert.equal(g.level, MAX_LEVEL);
    assert.equal(g.damage, 20);
    assert.equal(g.protection, o.elytra ? 12 : 20);
    assert.equal(g.next, undefined);
    assert.ok(g.weapon!.enchanted && Object.values(g.armor).every((i) => i.enchanted));
    assert.equal(loadout(9_999, o).level, MAX_LEVEL - 1);
  }
});

test('the level depends only on contributions and never falls; damage never falls', () => {
  const previous = every.map(() => ({ level: 0, damage: 0 }));
  for (let total = 0; total <= 10_050; total++) {
    const all = every.map((o) => loadout(total, o));
    assert.equal(new Set(all.map((g) => g.level)).size, 1);
    all.forEach((g, i) => {
      assert.ok(g.level - previous[i]!.level <= 1 && g.level >= previous[i]!.level, `level at ${total}`);
      assert.ok(g.damage >= previous[i]!.damage, `damage at ${total}`);
      assert.ok(g.progress >= 0 && g.progress <= 1);
      previous[i] = g;
    });
  }
});

test('the promised drop is what the next level equips', () => {
  for (const o of every) for (let total = 0, g = loadout(0, o); g.next; g = loadout(total, o)) {
    total += g.next.missing;
    const after = loadout(total, o);
    assert.equal(after.level, g.level + 1);
    assert.notDeepEqual([after.armor, after.weapon, after.damage], [g.armor, g.weapon, g.damage], g.next.drop);
  }
});

test('the elytra replaces the chestplate only from the diamond tier on', () => {
  const o = { weapon: 'mace', elytra: true } as const;
  assert.equal(loadout(2_999, o).armor.chestplate!.name, 'iron plate');
  assert.equal(loadout(3_000, o).armor.chestplate!.name, 'elytra');
});

test('recent activity sets durability and effects', () => {
  assert.deepEqual(condition({ last7: 0, activeDays30: 0, streak: 0 }), { durability: 0.05, strength: 0, speed: 0 });
  assert.deepEqual(condition({ last7: 150, activeDays30: 30, streak: 30 }), { durability: 1, strength: 2, speed: 2 });
});

test('titles follow the weapon, the level, and the elytra once it is worn', () => {
  const bow = { weapon: 'bow', elytra: false } as const;
  assert.deepEqual([0, 1, 5, 15, 25, MAX_LEVEL].map((l) => rank(l, bow)), ['Newcomer', 'Rookie', 'Hunter', 'Archer', 'Sharpshooter', 'Eagle Eye']);
  assert.deepEqual([24, 25, MAX_LEVEL].map((l) => rank(l, { ...bow, elytra: true })), ['Archer', 'Skydiver', 'Sky Lord']);
  for (const o of every) assert.equal(loadout(2_999, o).level, 24);
});
