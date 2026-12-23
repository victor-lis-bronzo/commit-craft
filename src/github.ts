/** Reads an account's public contributions through the GitHub GraphQL API. */
import type { Activity } from './loot.ts';

export type Query = (query: string, variables: Record<string, unknown>) => Promise<any>;
export interface Stats extends Activity { login: string; total: number }
interface Day { date: string; contributionCount: number }

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function graphql(token: string, fetcher: typeof fetch = fetch, wait = sleep): Query {
  return async (query, variables) => {
    for (let attempt = 1; ; attempt++) {
      let problem: string;
      let retry = true;
      try {
        const response = await fetcher('https://api.github.com/graphql', {
          method: 'POST',
          headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'commit-craft' },
          body: JSON.stringify({ query, variables }),
          signal: AbortSignal.timeout(30_000),
        });
        if (response.ok) {
          const body = (await response.json()) as { data?: any; errors?: { message: string; type?: string }[] };
          if (!body.errors?.length && body.data) return body.data;
          problem = body.errors?.map((e) => e.message).join('; ') || 'empty response';
          retry = !body.errors?.some((e) => e.type === 'NOT_FOUND' || e.type === 'FORBIDDEN');
        } else {
          problem = `HTTP ${response.status}`;
          retry = response.status >= 500 || response.status === 429;
        }
      } catch (error) {
        problem = error instanceof Error ? error.message : String(error);
      }
      if (!retry || attempt === 4) throw new Error(`GitHub API: ${problem}`);
      await wait(1000 * 2 ** (attempt - 1));
    }
  };
}

/** `days` runs oldest to newest and ends today, which may still be empty. */
export function activity(days: Day[]): Activity {
  const counts = days.map((d) => d.contributionCount);
  let end = counts.length;
  if (counts[end - 1] === 0) end--; // today is not over, so it cannot break the streak
  let streak = 0;
  while (streak < end && counts[end - 1 - streak]! > 0) streak++;
  return {
    last7: counts.slice(-7).reduce((a, b) => a + b, 0),
    activeDays30: counts.slice(-30).filter((n) => n > 0).length,
    streak,
  };
}

export async function fetchStats(query: Query, login: string): Promise<Stats> {
  const { user } = await query(
    `query($login: String!) { user(login: $login) { login contributionsCollection {
      contributionYears contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`,
    { login },
  );
  if (!user) throw new Error(`GitHub has no user named "${login}"`);
  const { contributionYears, contributionCalendar } = user.contributionsCollection as { contributionYears: number[]; contributionCalendar: { weeks: { contributionDays: Day[] }[] } };

  // The API covers at most one year per collection, so the lifetime total is a sum over years.
  // Four years per request, side by side: one request for every year is slow enough to time out.
  const batches: number[][] = [];
  for (let i = 0; i < contributionYears.length; i += 4) batches.push(contributionYears.slice(i, i + 4));
  const answers = await Promise.all(batches.map((years) => {
    const fields = years.map((y) =>
      `y${y}: contributionsCollection(from: "${y}-01-01T00:00:00Z", to: "${y}-12-31T23:59:59Z") { contributionCalendar { totalContributions } }`);
    return query(`query($login: String!) { user(login: $login) { ${fields.join(' ')} } }`, { login });
  }));
  const total = answers.flatMap((data) => Object.values<any>(data.user)).reduce((sum, year) => sum + year.contributionCalendar.totalContributions, 0);
  return { login: user.login, total, ...activity(contributionCalendar.weeks.flatMap((w) => w.contributionDays)) };
}
