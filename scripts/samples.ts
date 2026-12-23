/** Renders the README's sample cards from made-up accounts. */
import { mkdirSync, writeFileSync } from 'node:fs';
import type { Weapon } from '../src/loot.ts';
import { render } from '../src/render.ts';

const samples: [file: string, login: string, total: number, last7: number, activeDays30: number, streak: number, weapon: Weapon, elytra: boolean][] = [
  ['1-leather', 'rookie', 32, 4, 5, 2, 'sword', false],
  ['2-iron-spear', 'rider', 860, 22, 13, 8, 'spear', false],
  ['3-diamond-bow', 'archer', 3400, 70, 18, 12, 'bow', false],
  ['4-netherite-mace', 'skydiver', 7300, 95, 24, 15, 'mace', true],
  ['5-maxed', 'pvp-legend', 12500, 240, 29, 64, 'sword', false],
];
const folder = process.argv[2] ?? 'docs';
mkdirSync(folder, { recursive: true });
for (const [file, login, total, last7, activeDays30, streak, weapon, elytra] of samples) {
  writeFileSync(`${folder}/${file}.svg`, render({ login, total, last7, activeDays30, streak }, { weapon, elytra }));
}
