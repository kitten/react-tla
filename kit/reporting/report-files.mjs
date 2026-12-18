import { renameSync, unlinkSync } from 'node:fs';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { release } from '../../harness/adapter/load-react.mjs';

import { flightCitations, publicCitations, rejectingRepeatableId, latePipeOwedItemId } from './flight-wire-findings.mjs';

// Only canonicalize the two exact ID/citation pairs when comparing or saving
// snapshots. Grading still requires the selected allow-list's exact citation.
function snapshotCheck({ wallMs, expectedDrained, observedDrained, drainedMatched, ...check }) {
  if (check.id === rejectingRepeatableId && check.ruling === flightCitations.surplus) check.ruling = publicCitations.surplus;
  if (check.id === latePipeOwedItemId && check.ruling === flightCitations.latePipe) check.ruling = publicCitations.latePipe;
  return check;
}

const directory = new URL('../../conformance/reports/', import.meta.url);

function filename({ build }) {
  const identity = build.source === 'main' ? build.sha.slice(0, 12) : build.release.react;
  return `${build.observation}-${identity}-${build.mode}.json`;
}

function stableReport(report) {
  return {
    ...report,
    checks: report.checks.map(snapshotCheck),
  };
}

export async function writeCommittedReports(reports, destination = directory) {
  const pin = (await readFile(new URL('../../react.sha', import.meta.url), 'utf8')).trim();
  const lanes = new Set(['main/development', 'main/production', 'release/development', 'release/production']);
  for (const report of reports) {
    const { source, mode, observation, sha } = report.build;
    const current = source === 'main' ? observation === 'grey-box' && sha === pin
      : observation === 'black-box' && isDeepStrictEqual(report.build.release, release);
    if (!current || !lanes.delete(`${source}/${mode}`) || report.grading !== 'strict' ||
        !['mutation', 'persistence'].every(host => report.checks.some(row =>
          row.id === `update-queue/generated/${source}/${mode}/${host}`))) {
      throw new Error('Expected full strict reports');
    }
  }
  if (lanes.size) throw new Error('Expected full strict reports');
  if (!destination.pathname.endsWith('/')) throw new Error('Expected a report directory URL');
  await mkdir(destination, { recursive: true });
  const stage = new URL('.staging/', destination);
  await mkdir(stage);
  const pending = [];
  const installed = [];
  try {
    for (const report of reports) {
      const name = filename(report);
      const file = new URL(name, destination);
      const staged = new URL(name, stage);
      const backup = new URL(name + '.old', stage);
      await writeFile(staged, JSON.stringify(stableReport(report), null, 2) + '\n');
      const exists = await copyFile(file, backup).then(() => true, error => {
        if (error.code !== 'ENOENT') throw error;
        return false;
      });
      pending.push({ file, staged, backup, exists });
    }
    for (const item of pending) {
      renameSync(item.staged, item.file);
      installed.push(item);
    }
  } catch (error) {
    while (installed.length) {
      const { file, backup, exists } = installed.at(-1);
      if (exists) renameSync(backup, file);
      else unlinkSync(file);
      installed.pop();
    }
    await rm(stage, { recursive: true });
    throw error;
  }
  await rm(stage, { recursive: true });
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
