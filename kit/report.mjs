import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import { release } from '../harness/load-react.mjs';
import { fixtures } from '../tree/l0/update-queue/drive.mjs';
import { checkQueue, makeTraceChecker } from '../tree/l0/update-queue/checks.mjs';
import { run } from './run.mjs';
import { bound, explore, replay, seed, wordKey } from './explore.mjs';
import { gradeLeaves } from './leaves.mjs';

const root = new URL('../', import.meta.url);
export const adjustmentCheck = 'update-queue/retain-render-adjustments';

export async function report(args, { fullDefault = false } = {}) {
  const { values } = parseArgs({
    args,
    options: {
      source: { type: 'string', default: 'both' },
      mode: { type: 'string', default: fullDefault ? 'both' : 'development' },
      host: { type: 'string', default: fullDefault ? 'both' : 'mutation' },
      strict: { type: 'boolean' },
      'write-reports': { type: 'boolean' },
      scheduled: { type: 'boolean' },
    },
  });
  const sources = values.source === 'both' ? ['main', 'release'] : [values.source];
  const modes = values.mode === 'both' ? ['development', 'production'] : [values.mode];
  const hosts = values.host === 'both' ? ['mutation', 'persistence'] : [values.host];
  if (sources.some((source) => !['main', 'release'].includes(source)) ||
      modes.some((mode) => !['development', 'production'].includes(mode)) ||
      hosts.some((host) => !['mutation', 'persistence'].includes(host))) {
    throw new Error('Use --source main|release|both, --mode development|production|both, --host mutation|persistence|both');
  }
  if (values['write-reports'] && (!values.strict || values.scheduled)) {
    throw new Error('--write-reports requires the per-change --strict matrix');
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
  const variants = [];
  const generatedChecker = values.strict ? makeTraceChecker({ seed }) : undefined;
  for (const mode of modes) {
    for (const hostMode of hosts) {
      let pinned;
      for (const source of sources) {
        const variant = { source, mode, hostMode };
        variants.push(variant);
        const { checks } = reports.find(({ build }) => build.source === source && build.mode === mode);
        const check = {
          id: `empty-root/${source}/${mode}/${hostMode}`,
          sourceTag: 'DERIVED', level: 'MUST', ...variant,
        };
        try {
          const { version } = await run(variant);
          checks.push({ ...check, version, status: 'PASS' });
        } catch (error) {
          checks.push({ ...check, status: 'FAIL', finding: error.message });
        }
        for (const fixture of fixtures) {
          checks.push(...await gradeFixture(variant, fixture, values.strict));
        }
        checks.push(...await gradeLeaves(variant));
        if (generatedChecker) {
          const limit = values.scheduled ? 5 : bound;
          if (source === 'release' && !pinned) {
            pinned = (await explore({ ...variant, source: 'main' }, generatedChecker, limit)).publications;
          }
          const { publications, evidence } = await explore(variant, generatedChecker, limit, pinned);
          if (source === 'main') pinned = publications;
          checks.push({
            id: `update-queue/generated/${source}/${mode}/${hostMode}`,
            sourceTag: 'DERIVED', level: 'MUST', ...variant, ...evidence,
            status: evidence.mismatches === 0 ? 'PASS' : 'FAIL',
          });
        }
      }
    }
  }
  const checks = reports.flatMap(({ checks }) => checks);
  const generatedFailures = checks.filter((check) => check.id.startsWith('update-queue/generated/') &&
    check.status === 'FAIL');
  if (generatedFailures.length) await replayFailures(generatedFailures, generatedChecker);
  return { reports, checks, variants, scheduled: values.scheduled, writeReports: values['write-reports'] };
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
  for (const source of ['main', 'release']) {
    for (const mode of ['development', 'production']) {
      for (const hostMode of ['mutation', 'persistence']) {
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
