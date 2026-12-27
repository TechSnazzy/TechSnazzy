#!/usr/bin/env node
// Usage: node royale/generate.mjs [--user NAME] [--out DIR] [--data calendar.json] [--results win,win,lose,win]
// Reads GITHUB_TOKEN (the free token every Action already has) unless --data is given.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { buildSVGs } from './game.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const user = arg('user', process.env.GITHUB_REPOSITORY_OWNER), out = arg('out', 'dist');
const results = arg('results', 'win,win,lose,win').split(',');
if (results.some(r => r !== 'win' && r !== 'lose')) throw new Error('--results only accepts win and lose');

async function calendar() {
  if (arg('data')) return JSON.parse(readFileSync(arg('data'), 'utf8'));
  if (!user || !process.env.GITHUB_TOKEN) throw new Error('Need --user and GITHUB_TOKEN, or --data');
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'Content-Type': 'application/json', 'User-Agent': 'pixel-royale' },
    body: JSON.stringify({ query: 'query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}}', variables: { u: user } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data?.user) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json;
}
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const cal = (await calendar()).data.user.contributionsCollection.contributionCalendar;
const weeks = cal.weeks.map(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel], weekday: d.weekday })));
const svgs = buildSVGs(weeks, results);
mkdirSync(out, { recursive: true });
for (const [name, svg] of Object.entries(svgs)) {
  const file = join(out, name === 'dark' ? 'pixel-royale-dark.svg' : 'pixel-royale.svg');
  writeFileSync(file, svg);
  console.log(file, (svg.length / 1024).toFixed(0) + ' KB');
}
console.log(`${cal.totalContributions} contributions, ${weeks.flat().filter(d => d.level).length} active days, ${results.length} game(s)`);
