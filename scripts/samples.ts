/** Renders the README's sample cards from made-up accounts. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadout, type Weapon } from '../src/loot.ts';
import { minecraft } from '../src/minecraft.ts';
import { render } from '../src/render.ts';

const samples: [file: string, total: number, last7: number, activeDays30: number, streak: number, weapon: Weapon, elytra: boolean, textures: 'minecraft' | 'drawn'][] = [
  ['sword', 32, 4, 5, 2, 'sword', false, 'minecraft'],
  ['spear', 860, 22, 13, 8, 'spear', false, 'minecraft'],
  ['bow', 3400, 70, 18, 12, 'bow', false, 'minecraft'],
  ['mace-elytra', 7300, 95, 24, 15, 'mace', true, 'minecraft'],
  ['drawn', 12500, 240, 29, 64, 'sword', false, 'drawn'],
];
const folder = process.argv[2] ?? 'docs';
mkdirSync(folder, { recursive: true });
await Promise.all(samples.map(async ([file, total, last7, activeDays30, streak, weapon, elytra, textures]) => {
  const options = { weapon, elytra };
  const art = textures === 'minecraft' ? await minecraft(loadout(total, options), weapon) : undefined;
  writeFileSync(`${folder}/${file}.svg`, render({ login: 'sample', total, last7, activeDays30, streak }, options, art));
}));
