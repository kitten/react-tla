import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { Worker } from 'node:worker_threads';
import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { pool } from '../scripts/check-report.mjs';
import { evaluateGate } from './allowed.mjs';
import { selectLeaves } from './changed.mjs';
import { release } from '../harness/load-react.mjs';
import { fixtures } from '../tree/l0/update-queue/drive.mjs';
import { checkQueue, makeTraceChecker } from '../tree/l0/update-queue/checks.mjs';
import { run } from './run.mjs';
import { bound, explore, replay, seed, wordKey } from './explore.mjs';
import { gradeLeaves } from './leaves.mjs';
import { pinnedFlightFindings } from './flight-wire-findings.mjs';
import { reportDrift, writeCommittedReports } from './report-files.mjs';

const root = new URL('../', import.meta.url);
export const adjustmentCheck = 'update-queue/retain-render-adjustments';

const allSources = ['main', 'release'];
const allModes = ['development', 'production'];
const allHosts = ['mutation', 'persistence'];
const selectAxis = (value, choices) => value === 'both' ? choices : choices.includes(value) ? [value] : null;

export async function gradePair({ mode, hostMode, sources, strict, generate, scheduled, leaves, pin }) {
  const chosen = leaves ? new Set(leaves) : null;
  const want = (name) => !chosen || chosen.has(name);
  let pinned;
  const bySource = [];
  for (const source of sources) {
    const variant = { source, mode, hostMode };
    const produced = [];
    if (!chosen) {
      const check = {
        id: `empty-root/${source}/${mode}/${hostMode}`,
        sourceTag: 'DERIVED', level: 'MUST', ...variant,
      };
      try {
        const { version } = await run(variant);
        produced.push({ ...check, version, status: 'PASS' });
      } catch (error) {
        produced.push({ ...check, status: 'FAIL', finding: error.message });
      }
    }
    if (want('update-queue')) {
      for (const fixture of fixtures) produced.push(...await gradeFixture(variant, fixture, strict));
    }
    produced.push(...await gradeLeaves(variant, chosen));
    if (!chosen) produced.push(...pinnedFlightFindings(variant, pin));
    if (generate) {
      const limit = scheduled ? 5 : bound;
      if (source === 'release' && !pinned) {
        pinned = (await explore({ ...variant, source: 'main' }, undefined, limit)).publications;
      }
      const { publications, evidence } = await explore(variant, undefined, limit, pinned);
      if (source === 'main') pinned = publications;
      const line = `queue ${source} ${mode} ${hostMode} runs=${evidence.runs} words=${evidence.words} mismatches=${evidence.mismatches} different=${evidence.differential?.different ?? 0} ms=${evidence.wallMs}`;
      console.error(line);
      if (process.env.RTLA_PROGRESS) appendFileSync(process.env.RTLA_PROGRESS, `${line}\n`);
      produced.push({
        id: `update-queue/generated/${source}/${mode}/${hostMode}`,
        sourceTag: 'DERIVED', level: 'MUST', ...variant, ...evidence,
        status: evidence.mismatches === 0 ? 'PASS' : 'FAIL',
      });
    }
    bySource.push(produced);
  }
  return bySource;
}

function gradePairInWorker(data) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./pair-worker.mjs', import.meta.url), { workerData: data, execArgv: [] });
    let settled = false;
    worker.once('message', (result) => {
      settled = true;
      resolve(result);
    });
    worker.once('error', (error) => {
      settled = true;
      reject(error);
    });
    worker.once('exit', (code) => {
      if (!settled && code !== 0) reject(new Error(`Pair worker exited with status ${code}`));
    });
  });
}

function changedPaths() {
  const cwd = fileURLToPath(root);
  const tracked = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd, encoding: 'utf8' });
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd, encoding: 'utf8' });
  return [...tracked.split('\n'), ...untracked.split('\n')].filter(Boolean);
}

export async function report(args, { fullDefault = false, changed } = {}) {
  const { values } = parseArgs({
    args,
    options: {
      source: { type: 'string', default: 'both' },
      mode: { type: 'string', default: fullDefault ? 'both' : 'development' },
      host: { type: 'string', default: fullDefault ? 'both' : 'mutation' },
      strict: { type: 'boolean' },
      'write-reports': { type: 'boolean' },
      scheduled: { type: 'boolean' },
      'per-change': { type: 'boolean' },
    },
  });
  const sources = selectAxis(values.source, allSources);
  const modes = selectAxis(values.mode, allModes);
  const hosts = selectAxis(values.host, allHosts);
  if (!sources || !modes || !hosts) {
    throw new Error('Use --source main|release|both, --mode development|production|both, --host mutation|persistence|both');
  }
  if (values['write-reports'] && (!values.strict || values.scheduled || values['per-change'])) {
    throw new Error('--write-reports requires --strict and rejects --scheduled and --per-change');
  }
  if (values['write-reports'] && (sources.length !== 2 || modes.length !== 2 || hosts.length !== 2)) {
    throw new Error('--write-reports requires both sources, modes and hosts');
  }
  if (values.scheduled && !values.strict) throw new Error('--scheduled requires --strict');
  await import('../harness/generate-trace-types.mjs');
  const pin = (await readFile(new URL('react.sha', root), 'utf8')).trim();
  const reports = sources.flatMap((source) => modes.map((mode) => ({
    build: source === 'main' ? {
      source, mode, observation: 'grey-box', sha: pin, releaseChannel: 'experimental',
      patches: ['0001-enable-scheduling-profiler.patch'],
    } : { source, mode, observation: 'black-box', release },
    grading: values.strict ? 'strict' : 'standard',
    checks: [],
  })));
  const pairs = modes.flatMap((mode) => hosts.map((hostMode) => ({ mode, hostMode })));
  const variants = pairs.flatMap(({ mode, hostMode }) => sources.map((source) => ({ source, mode, hostMode })));
  const leaves = values['per-change'] ? selectLeaves(changed ?? changedPaths()) : null;
  const graded = await pool(pairs, 4, (pair) => gradePairInWorker({
    ...pair,
    sources,
    strict: values.strict,
    generate: values.strict && !values['per-change'],
    scheduled: values.scheduled,
    leaves,
    pin,
  }));
  graded.forEach((bySource, index) => {
    const { mode } = pairs[index];
    sources.forEach((source, sourceIndex) => {
      reports.find(({ build }) => build.source === source && build.mode === mode)
        .checks.push(...bySource[sourceIndex]);
    });
  });
  const checks = reports.flatMap(({ checks }) => checks);
  const generatedFailures = checks.filter((check) => check.id.startsWith('update-queue/generated/') &&
    check.status === 'FAIL');
  if (generatedFailures.length) await replayFailures(generatedFailures, makeTraceChecker({ seed }));
  return {
    reports, checks, variants, scheduled: values.scheduled, writeReports: values['write-reports'],
    scope: values['per-change'] ? checks.map(({ id }) => id) : null,
  };
}

export async function runReport(args, { gate = false } = {}) {
  const result = await report(gate ? [...args, '--strict'] : args, {
    fullDefault: gate || args.includes('--write-reports'),
  });
  const { reports, checks, variants, scope, scheduled, writeReports } = result;
  const { unexpected, unused } = await evaluateGate(checks, {
    reports, variants, complete: gate ? scope === null : writeReports,
  });
  const clean = unexpected.length === 0 && unused.length === 0;
  const drift = gate && !scheduled && !writeReports ? await reportDrift(reports, variants, scope) : null;
  if (writeReports && clean) await writeCommittedReports(reports);
  return { reports, checks, unexpected, unused, clean, drift };
}

export async function gradeFixture(variant, fixture, strict = true) {
  const { source, mode, hostMode } = variant;
  const check = {
    id: `update-queue/${fixture.id}/${source}/${mode}/${hostMode}`,
    sourceTag: fixture.sourceTag,
    level: fixture.sourceTag === 'OBSERVED' || (fixture.sourceTag === 'COMMENTED' && !strict) ? 'INFO' : 'MUST',
    source, mode, hostMode,
  };
  try {
    const { version, trace } = await run({ ...variant, fixture });
    if (source === 'release' && version !== release.react) throw new Error(`Unexpected React release ${version}`);
    const { accepted, ...evidence } = checkQueue(trace, variant);
    const retention = fixture.id === 'isolated-adjustment-retention' ? [gradeRetention(check, fixture, evidence)] : [];
    const divergence = fixture.expected.findIndex((value, index) => value !== evidence.publications[index]);
    const matched = divergence === -1 && evidence.publications.length === fixture.expected.length;
    if (!accepted || !matched) {
      const end = divergence < 0 ? fixture.expected.length + 1 : divergence + 1;
      return [{ ...check, ...evidence, version, status: check.level === 'INFO' ? 'INFO' : 'FAIL',
        finding: !accepted ? 'No matching update-queue behavior' : 'Unexpected host publication',
        ...(!matched ? { expectedPrefix: fixture.expected.slice(0, end),
          observedPrefix: evidence.publications.slice(0, end) } : {}) }, ...retention];
    }
    return [{ ...check, ...evidence, version, status: 'PASS' }, ...retention];
  } catch (error) {
    return [{ ...check, status: 'FAIL', finding: error.message }];
  }
}


function gradeRetention({ source, mode, hostMode }, fixture, { publications }) {
  const adjustment = String(fixture.steps.find(({ op }) => op === 'adjust').id);
  const first = publications.findIndex((value) => value.includes(adjustment));
  const lost = first !== -1 && publications.slice(first + 1).some((value) => !value.includes(adjustment));
  const retained = first !== -1 && !lost;
  return {
    id: `${adjustmentCheck}/${source}/${mode}/${hostMode}`,
    sourceTag: 'DERIVED', level: 'MUST', source, mode, hostMode, publications,
    status: retained ? 'PASS' : 'FAIL',
    ...(first === -1 ? { finding: 'The fixture did not publish the adjustment' } : {}),
    ...(lost ? { ruling: 'R-002', finding: 'A published adjustment disappears in a later publication' } : {}),
  };
}


async function replayFailures(failures, checker) {
  const bySequence = new Map();
  for (const { counterexamples } of failures) {
    for (const counterexample of counterexamples) {
      const key = wordKey(counterexample);
      if (!bySequence.has(key)) bySequence.set(key, []);
      bySequence.get(key).push(counterexample);
    }
  }
  const inputs = [...bySequence.values()].map(([{sequence, position}]) => ({ sequence, position }));
  for (const source of allSources) {
    for (const mode of allModes) {
      for (const hostMode of allHosts) {
        const variant = { source, mode, hostMode };
        for await (const { sequence, position, events } of replay(variant, inputs)) {
          const result = await checker(events, variant);
          for (const record of bySequence.get(wordKey({ sequence, position }))) {
            (record.replays ??= []).push({ ...variant, ...result });
          }
        }
      }
    }
  }
}
