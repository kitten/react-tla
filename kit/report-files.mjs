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

export async function reportDrift(reports, variants, ids = null) {
  const idSet = ids ? new Set(ids) : null;
  const drift = [];
  for (const report of reports) {
    const name = filename(report);
    const expected = await readFile(new URL(name, directory), 'utf8').then(JSON.parse, (error) => {
      if (error.code !== 'ENOENT') throw error;
      return null;
    });
    if (!expected) {
      drift.push(name);
      continue;
    }
    const { source, mode } = report.build;
    const hosts = new Set(variants.filter((variant) => variant.source === source && variant.mode === mode)
      .map(({ hostMode }) => hostMode));
    const keep = ({ hostMode, id }) => hosts.has(hostMode) && (!idSet || idSet.has(id));
    const scoped = { ...expected, checks: expected.checks.filter(keep) };
    const live = idSet ? { ...report, checks: report.checks.filter(({ id }) => idSet.has(id)) } : report;
    if (!isDeepStrictEqual(stableReport(live), scoped)) drift.push(name);
  }
  return drift;
}
