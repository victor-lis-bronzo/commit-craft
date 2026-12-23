import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WEAPONS, loadout } from '../src/loot.ts';
import { drawn } from '../src/art.ts';
import { render, textWidth, title } from '../src/render.ts';
import { FONT, PALETTES, SPRITES } from '../src/sprites.ts';

test('sprites are square and use only palette keys', () => {
  for (const [name, rows] of Object.entries(SPRITES)) for (const row of rows) {
    assert.equal(row.length, rows.length, name);
    for (const key of row) assert.ok(key === '.' || key in PALETTES.iron!, `${name}: ${key}`);
  }
});

test('every drop fits its line and has glyphs for all its letters', () => {
  for (const weapon of WEAPONS) for (const elytra of [false, true]) for (let total = 0; total < 10_000; total++) {
    const { next, weapon: held } = loadout(total, { weapon, elytra });
    for (const line of [`${next!.missing} to ${next!.drop}`, held?.name ?? '', ...(held?.enchants ?? [])]) {
      assert.ok(textWidth(line, drawn.font) <= 134, line);
      for (const c of line.toUpperCase()) assert.ok(c in FONT, c);
    }
  }
});

test('the card is deterministic, self-contained, and free of bad numbers', () => {
  for (const weapon of WEAPONS) for (const total of [0, 1, 49, 1000, 6900, 9999, 10_000, 250_000]) {
    const stats = { login: 'a-very-long-username-that-is-39-chars-xx', total, last7: 60, activeDays30: 3, streak: 9 };
    const svg = render(stats, { weapon, elytra: total > 5000 });
    assert.equal(svg, render(stats, { weapon, elytra: total > 5000 }));
    assert.doesNotMatch(svg, /NaN|undefined|Infinity|<script|href/);
    assert.ok(svg.length < 60_000, `${svg.length} bytes`);
  }
});

test('labels are capitalized like item names', () => {
  assert.equal(title('300 to wind burst II'), '300 to Wind Burst II');
  assert.equal(title('6 to leather legs'), '6 to Leather Legs');
});
