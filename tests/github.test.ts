import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activity, fetchStats, graphql } from '../src/github.ts';
import { readInputs } from '../src/index.ts';

const days = (...counts: number[]) => counts.map((contributionCount, i) => ({ date: String(i), contributionCount }));
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const noWait = async () => {};

test('an empty today does not break the streak, but an empty yesterday does', () => {
  assert.equal(activity(days(0, 1, 2, 3, 0)).streak, 3);
  assert.equal(activity(days(0, 1, 2, 3)).streak, 3);
  assert.equal(activity(days(5, 0, 0)).streak, 0);
  assert.equal(activity(days(5, 0, 1)).streak, 1);
  assert.equal(activity([]).streak, 0);
  assert.equal(activity(days(...Array(40).fill(1))).activeDays30, 30);
});

test('the total sums every contribution year', async () => {
  const years = [2026, 2025, 2024, 2023, 2022, 2021];
  const stats = await fetchStats(async (query) => {
    if (query.includes('contributionYears')) return { user: { login: 'Octo', contributionsCollection: { contributionYears: years, contributionCalendar: { weeks: [{ contributionDays: days(1, 2) }] } } } };
    return { user: Object.fromEntries([...query.matchAll(/(y\d+):/g)].map((m) => [m[1], { contributionCalendar: { totalContributions: 10 } }])) };
  }, 'octo');
  assert.deepEqual(stats, { login: 'Octo', total: 60, last7: 3, activeDays30: 2, streak: 2 });
});

test('server errors are retried; a missing user or bad token is not', async () => {
  let calls = 0;
  assert.equal(await graphql('t', async () => (++calls < 3 ? reply({}, 502) : reply({ data: 'ok' })), noWait)('', {}), 'ok');
  assert.equal(calls, 3);
  calls = 0;
  await assert.rejects(graphql('t', async () => (calls++, reply({ data: { user: null }, errors: [{ type: 'NOT_FOUND', message: 'no such user' }] })), noWait)('', {}), /no such user/);
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(graphql('t', async () => (calls++, reply({}, 401)), noWait)('', {}), /HTTP 401/);
  assert.equal(calls, 1);
});

test('inputs come from flags or the Action environment and are validated', () => {
  const env = { INPUT_LOGIN: 'octocat', INPUT_WEAPON: 'Bow', INPUT_ELYTRA: 'true', INPUT_OUTPUT: '', INPUT_TOKEN: 't' };
  assert.deepEqual(readInputs([], env), { login: 'octocat', token: 't', textures: 'minecraft', output: 'commit-craft.svg', options: { weapon: 'bow', elytra: true, name: '' } });
  assert.equal(readInputs(['--login', 'other'], env).login, 'other');
  assert.throws(() => readInputs([], { ...env, INPUT_WEAPON: 'axe' }), /Unknown weapon/);
  assert.throws(() => readInputs([], { ...env, INPUT_ELYTRA: 'yes' }), /elytra/);
  assert.throws(() => readInputs([], { ...env, INPUT_TEXTURES: 'mine' }), /textures/);
  assert.throws(() => readInputs([], { ...env, INPUT_LOGIN: 'a"b' }), /not a GitHub username/);
  assert.throws(() => readInputs([], { ...env, INPUT_TOKEN: '' }), /token/);
});
