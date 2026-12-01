import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';

const directory = new URL('../conformance/reports/', import.meta.url);

function filename({ build }) {
  const identity = build.source === 'main' ? build.sha.slice(0, 12) : build.release.react;
  return `${build.observation}-${identity}-${build.mode}.json`;
}

function stableReport(report) {
  return { ...report, checks: report.checks.map(({ wallMs, ...check }) => check) };
}

export async function writeCommittedReports(reports) {
  await mkdir(directory, { recursive: true });
  for (const report of reports) {
    const file = new URL(filename(report), directory);
    await writeFile(file, JSON.stringify(stableReport(report), null, 2) + '\n');
  }
}

export async function reportDrift(reports, variants) {
  const drift = [];
  for (const report of reports) {
    const name = filename(report);
    const expected = JSON.parse(await readFile(new URL(name, directory), 'utf8'));
    const { source, mode } = report.build;
    const hosts = new Set(variants.filter((variant) => variant.source === source && variant.mode === mode)
      .map(({ hostMode }) => hostMode));
    const scoped = { ...expected, checks: expected.checks.filter(({ hostMode }) => hosts.has(hostMode)) };
    if (!isDeepStrictEqual(stableReport(report), scoped)) drift.push(name);
  }
  return drift;
}
