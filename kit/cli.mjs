import { mkdir, writeFile } from 'node:fs/promises';
import { evaluateGate } from './allowed.mjs';
import { report } from './report.mjs';

const { reports, checks, writeReports } = await report(process.argv.slice(2));
const { unexpected } = await evaluateGate(checks);
if (writeReports && unexpected.length === 0) {
  const directory = new URL('../conformance/reports/', import.meta.url);
  await mkdir(directory, { recursive: true });
  for (const result of reports) {
    const { build } = result;
    const identity = build.source === 'main' ? build.sha.slice(0, 12) : build.release.react;
    const file = new URL(`${build.observation}-${identity}-${build.mode}.json`, directory);
    await writeFile(file, JSON.stringify(result, null, 2) + '\n');
  }
}
console.log(JSON.stringify({ reports, unexpected }, null, 2));
if (unexpected.length) process.exitCode = 1;
