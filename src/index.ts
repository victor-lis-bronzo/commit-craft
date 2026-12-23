/** Entry point of the GitHub Action, and of the command line through the same inputs as flags. */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { fetchStats, graphql } from './github.ts';
import { minecraft } from './minecraft.ts';
import { WEAPONS, loadout, type Weapon } from './loot.ts';
import { render } from './render.ts';

export function readInputs(argv: string[], env: NodeJS.ProcessEnv) {
  const text = { type: 'string' } as const;
  const { values } = parseArgs({ args: argv, options: { login: text, name: text, weapon: text, elytra: text, textures: text, output: text } });
  const input = (name: keyof typeof values, fallback = '') => (values[name] ?? env[`INPUT_${name.toUpperCase()}`] ?? '').trim() || fallback;

  const login = input('login');
  if (!/^[a-z\d][a-z\d_-]*$/i.test(login)) throw new Error(login ? `"${login}" is not a GitHub username` : 'Missing the login input');
  const weapon = input('weapon', 'sword').toLowerCase() as Weapon;
  if (!WEAPONS.includes(weapon)) throw new Error(`Unknown weapon "${weapon}"; use one of ${WEAPONS.join(', ')}`);
  const elytra = input('elytra', 'false').toLowerCase();
  if (elytra !== 'true' && elytra !== 'false') throw new Error('elytra must be true or false');
  const textures = input('textures', 'minecraft').toLowerCase();
  if (textures !== 'minecraft' && textures !== 'drawn') throw new Error('textures must be minecraft or drawn');
  const token = env.INPUT_TOKEN || env.GITHUB_TOKEN;
  if (!token) throw new Error('Missing a token: set GITHUB_TOKEN');
  return { login, token, textures, output: input('output', 'commit-craft.svg'), options: { weapon, elytra: elytra === 'true', name: input('name') } };
}

async function main() {
  const { login, token, textures, output, options } = readInputs(process.argv.slice(2), process.env);
  const stats = await fetchStats(graphql(token), login);
  const gear = loadout(stats.total, options);
  const art = textures === 'minecraft' ? await minecraft(gear, options.weapon) : undefined;
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, render(stats, options, art));
  console.log(`${output}: ${stats.login} is level ${gear.level} with ${stats.total} contributions`);
}

if (import.meta.main ?? process.argv[1] === import.meta.filename) {
  main().catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(process.env.GITHUB_ACTIONS ? `::error::${message}` : `commit-craft: ${message}`);
    process.exitCode = 1;
  });
}
