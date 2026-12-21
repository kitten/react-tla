import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadLLPs } from '../../src/reference/verification/llps.mjs';
import { adjustmentCheck, checkProofIndex, proofPointer } from './proof.mjs';
import { pool } from '../../src/checker/check-report.mjs';
import { evaluateGate, failAdjudicationFor } from './allowed.mjs';
import { selectLeaves } from './changed.mjs';
import { builtReactStampMessage, hasBuiltReactStamp, release } from '../../harness/adapter/load-react.mjs';
import { fixtures } from '../../tree/l0/update-queue/drive.mjs';
import { checkQueue, makeTraceChecker } from '../../tree/l0/update-queue/checks.mjs';
import { run, runWorker } from '../replay/run.mjs';
import { bound, explore, replay, seed, wordKey } from '../replay/explore.mjs';
import { adapterLeaves, allLeaves, gradeLeaves } from '../replay/leaves.mjs';
import { pinnedFlightFindings } from './flight-wire-findings.mjs';
import { reportDrift, writeCommittedReports } from './report-files.mjs';

const root = new URL('../../', import.meta.url);
const requireHarness = createRequire(new URL('../../harness/package.json', import.meta.url));
export { adjustmentCheck };
export const adapterAreas = Object.freeze(['empty-root', 'update-queue', ...adapterLeaves]);
export const allAreas = Object.freeze(['empty-root', 'update-queue', ...allLeaves]);
const adapterAreaSet = new Set(adapterAreas);
const allAreaSet = new Set(allAreas);
const workspaceHarnessLeafDeps = Object.freeze({
  'test-renderer': ['react-test-renderer'],
  fizz: ['react-dom'],
  'fizz-hydration': ['jsdom', 'react-dom'],
  hydration: ['jsdom', 'react-dom'],
  'dom-singletons': ['jsdom', 'react-dom'],
  'dom-resources': ['jsdom', 'react-dom'],
  'dom-host': ['jsdom', 'react-dom'],
  'class-components': ['jsdom', 'react-dom'],
  'core-api': ['jsdom', 'react-dom'],
});

function cliError(message) {
  return Object.assign(new Error(message), { cliError: true });
}

function canResolveHarnessPackage(name) {
  try {
    requireHarness.resolve(`${name}/package.json`);
    return true;
  } catch (error) {
    if (error?.code === 'MODULE_NOT_FOUND') return false;
    throw error;
  }
}

const allSources = ['main', 'release'];
const allModes = ['development', 'production'];
const allHosts = ['mutation', 'persistence'];
const selectAxis = (value, choices) => value === 'both' ? choices : choices.includes(value) ? [value] : null;

export async function gradePair({
  mode, hostMode, sources, strict, generate, scheduled, leaves, pin, adapterHref, expectedVersion, projection,
}) {
  const adapter = adapterHref ? new URL(adapterHref) : undefined;
  const target = adapter ? { adapter, expectedVersion } : {};
  const chosen = leaves ? new Set(leaves) : null;
  const want = (name) => !chosen || chosen.has(name);
  let pinned;
  const bySource = [];
  for (const source of sources) {
    const variant = { source, mode, hostMode };
    const produced = [];
    if (want('empty-root')) {
      const check = {
        id: `empty-root/${source}/${mode}/${hostMode}`,
        sourceTag: 'DERIVED', level: 'MUST', ...variant,
      };
      try {
        const { version } = await run({
          ...variant,
          ...(expectedVersion !== undefined ? { expectedVersion } : {}),
        }, adapter);
        produced.push({ ...check, version, status: 'PASS' });
      } catch (error) {
        produced.push({ ...check, status: 'FAIL', finding: error.message });
      }
    }
    if (want('update-queue')) {
      for (const fixture of fixtures) produced.push(...await gradeFixture(variant, fixture, strict, adapter, expectedVersion, projection));
    }
    produced.push(...await gradeLeaves(variant, chosen, target));
    if (!chosen) produced.push(...pinnedFlightFindings(variant, pin));
    if (generate && want('update-queue')) {
      const limit = scheduled ? 5 : bound;
      if (!adapter && source === 'release' && !pinned) {
        pinned = (await explore({ ...variant, source: 'main' }, undefined, limit)).publications;
      }
      const { publications, evidence } = await explore(variant, undefined, limit, adapter ? undefined : pinned, target);
      if (!adapter && source === 'main') pinned = publications;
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

function changedPaths() {
  const cwd = fileURLToPath(root);
  const tracked = execFileSync('git', ['diff', '--name-only', 'HEAD'], { cwd, encoding: 'utf8' });
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd, encoding: 'utf8' });
  return [...tracked.split('\n'), ...untracked.split('\n')].filter(Boolean);
}

export async function report(args, { fullDefault = false, changed, gate = false, repoRoot = root } = {}) {
  const { values } = parseArgs({
    args,
    options: {
      source: { type: 'string' },
      mode: { type: 'string', default: fullDefault ? 'both' : 'development' },
      host: { type: 'string', default: fullDefault ? 'both' : 'mutation' },
      strict: { type: 'boolean' },
      'write-reports': { type: 'boolean' },
      scheduled: { type: 'boolean' },
      'per-change': { type: 'boolean' },
      adapter: { type: 'string' },
      'adapter-version': { type: 'string' },
      projection: { type: 'string' },
      leaf: { type: 'string', multiple: true },
      report: { type: 'string' },
    },
  });
  const hasAdapter = values.adapter !== undefined;
  const hasProjection = values.projection !== undefined;
  if (gate && (hasAdapter || values['adapter-version'] !== undefined || hasProjection ||
      values.leaf !== undefined || values.report !== undefined)) {
    throw cliError('gate rejects --adapter, --adapter-version, --projection, --leaf and --report');
  }
  if (hasProjection) {
    if (values.projection !== 'drained') throw cliError('--projection only supports "drained"');
    if (!hasAdapter) throw cliError('--projection drained requires --adapter');
    if (values['write-reports'] || values.scheduled || values['per-change']) {
      throw cliError('--projection drained cannot be used with --write-reports, --scheduled or --per-change');
    }
  }
  if (values['adapter-version'] !== undefined) {
    if (!hasAdapter) throw cliError('--adapter-version requires --adapter');
    if (!values['adapter-version'].trim()) throw cliError('--adapter-version must be non-empty');
  }
  let adapterUrl;
  if (hasAdapter) {
    if (!values.adapter.trim()) throw cliError('--adapter must be a non-empty file path');
    const adapterPath = resolve(values.adapter);
    let isFile = false;
    try { isFile = statSync(adapterPath).isFile(); } catch { isFile = false; }
    if (!isFile) throw cliError(`Local adapter not found: ${values.adapter}`);
    adapterUrl = pathToFileURL(adapterPath);
    if (values['write-reports'] || values.scheduled || values['per-change']) {
      throw cliError('--adapter cannot be used with --write-reports, --scheduled or --per-change');
    }
    if (values.source !== undefined && values.source !== 'release') {
      throw cliError('--adapter requires --source release');
    }
  }
  const sourceArg = values.source ?? (hasAdapter ? 'release' : 'both');
  const sources = selectAxis(sourceArg, allSources);
  const modes = selectAxis(values.mode, allModes);
  const hosts = selectAxis(values.host, allHosts);
  if (!sources || !modes || !hosts) {
    throw cliError('Use --source main|release|both, --mode development|production|both, --host mutation|persistence|both');
  }
  const rawLeaves = values.leaf?.flatMap((entry) => entry.split(',')).map((entry) => entry.trim()) ?? [];
  if (values.leaf !== undefined) {
    if (values['write-reports'] || values['per-change']) {
      throw cliError('--leaf cannot be used with --write-reports or --per-change');
    }
    if (!rawLeaves.length || rawLeaves.some((name) => !name)) {
      throw cliError('--leaf requires a non-empty area name');
    }
    for (const name of rawLeaves) {
      if (!allAreaSet.has(name)) throw cliError(`Unknown leaf: ${name}`);
      if (hasAdapter && !adapterAreaSet.has(name)) {
        throw cliError(`Local adapter does not support leaf: ${name}`);
      }
    }
  }
  if (values.report !== undefined) {
    if (!values.report.trim()) throw cliError('--report requires a file path');
    if (values['write-reports']) throw cliError('--report cannot be used with --write-reports');
  }
  if (values['write-reports'] && (!values.strict || values.scheduled || values['per-change'])) {
    throw cliError('--write-reports requires --strict and rejects --scheduled and --per-change');
  }
  if (values['write-reports'] && (sources.length !== 2 || modes.length !== 2 || hosts.length !== 2)) {
    throw cliError('--write-reports requires both sources, modes and hosts');
  }
  if (values.scheduled && values['per-change']) throw cliError('--scheduled cannot be used with --per-change');
  if (values.scheduled && !values.strict) throw cliError('--scheduled requires --strict');
  const expectedVersion = values['adapter-version']?.trim();
  const projection = values.projection;
  const reportPath = values.report !== undefined ? resolve(values.report) : null;
  const leaves = values['per-change'] ? selectLeaves(changed ?? changedPaths())
    : values.leaf !== undefined ? [...new Set(rawLeaves)]
    : hasAdapter ? [...adapterAreas] : null;
  const hasWork = !leaves || leaves.length > 0;
  const generate = Boolean(values.strict && !values['per-change'] && !adapterUrl);
  const wantsUpdateQueue = !leaves || leaves.includes('update-queue');
  const wantsNoop = !adapterUrl && (!leaves || leaves.includes('noop'));
  const needsBuiltReact = hasWork && (sources.includes('main') || wantsNoop || (generate && wantsUpdateQueue && !adapterUrl));
  if (needsBuiltReact && !hasBuiltReactStamp(repoRoot)) {
    throw cliError(builtReactStampMessage);
  }
  if (hasWork && !adapterUrl) {
    const requested = leaves ?? allAreas;
    for (const name of requested) {
      const deps = workspaceHarnessLeafDeps[name];
      if (!deps) continue;
      const missing = deps.filter((pkg) => !canResolveHarnessPackage(pkg));
      if (missing.length) {
        throw cliError(
          `Leaf "${name}" requires workspace harness packages (${missing.join(', ')}); ` +
          'run this leaf from a prepared source checkout.' +
          (adapterAreaSet.has(name) ? ' Alternatively, pass --adapter <path> with --adapter-version <version>.' :
            name === 'test-renderer' ? ' For installed evidence run react-tla explain react-test-renderer or react-tla explain 0072#b1.' :
              ' For installed coverage run react-tla explain coverage.'),
        );
      }
    }
  }
  if ((!leaves || leaves.includes('update-queue')) &&
      existsSync(new URL('../../harness/node_modules/typescript', import.meta.url))) {
    await import('../../harness/trace/generate-trace-types.mjs');
  }
  const pin = (await readFile(new URL('react.sha', root), 'utf8')).trim();
  const reports = sources.flatMap((source) => modes.map((mode) => ({
    build: source === 'main' ? {
      source, mode, observation: 'grey-box', sha: pin, releaseChannel: 'experimental',
      patches: ['0001-enable-scheduling-profiler.patch'],
    } : adapterUrl ? {
      source, mode, observation: 'black-box', adapter: values.adapter,
      ...(expectedVersion !== undefined ? { version: expectedVersion } : { release }),
    } : { source, mode, observation: 'black-box', release },
    grading: values.strict ? 'strict' : 'standard',
    ...(projection ? { projection } : {}),
    checks: [],
  })));
  const pairs = modes.flatMap((mode) => hosts.map((hostMode) => ({ mode, hostMode })));
  const variants = pairs.flatMap(({ mode, hostMode }) => sources.map((source) => ({ source, mode, hostMode })));
  const graded = await pool(pairs, 4, (pair) => runWorker('./pair-worker.mjs', 'Pair worker', {
    ...pair,
    sources,
    strict: values.strict,
    generate,
    scheduled: values.scheduled,
    leaves,
    pin,
    ...(adapterUrl ? { adapterHref: adapterUrl.href } : {}),
    ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    ...(projection ? { projection } : {}),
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
  if (generatedFailures.length) {
    await replayFailures(generatedFailures, makeTraceChecker({ seed }),
      adapterUrl ? { variants, adapter: adapterUrl, expectedVersion } : undefined);
  }
  return {
    reports, checks, variants, scheduled: values.scheduled, writeReports: values['write-reports'],
    reportPath,
    adapter: Boolean(adapterUrl),
    expectedVersion,
    ...(projection ? { projection } : {}),
    scope: values['per-change'] || leaves ? checks.map(({ id }) => id) : null,
  };
}

function ownRuling(value) {
  return value && Object.hasOwn(value, 'ruling') && typeof value.ruling === 'string'
    ? value.ruling.trim() : '';
}

function failureEvidence(check) {
  const match = /\/(main|release)\/(development|production)\/(mutation|persistence)$/.exec(check.id);
  const name = match ? check.id.slice(0, match.index) : check.id;
  const configuration = match ? match[0].slice(1) : 'unspecified';
  const examples = Object.hasOwn(check, 'counterexamples') && Array.isArray(check.counterexamples)
    ? check.counterexamples : [];
  const items = name === 'update-queue/generated' ? examples : [check];
  const rulings = new Set(items.map(ownRuling).filter(Boolean));
  // A generated row can contain several rulings. Replays are evidence for the same witness.
  const witnesses = new Map();
  for (const item of items) {
    const ruling = ownRuling(item) || 'unattributed';
    witnesses.set(ruling, (witnesses.get(ruling) ?? 0) + 1);
  }
  return { name, configuration, rulings, witnesses };
}

export function summarizeReport({ checks = [], unexpected = [], unused = [], drift = null, projection } = {}) {
  const adjudication = failAdjudicationFor(unexpected, checks, unused);
  let passed = 0, failed = 0, skipped = 0, info = 0;
  let allowedFails = 0, unexpectedFails = 0;
  const rulingCounts = new Map();
  const failGroups = new Map();
  const classes = new Map();
  function recordAllowed({ name, configuration, rulings, witnesses }, rows = 1) {
    for (const id of rulings) rulingCounts.set(id, (rulingCounts.get(id) ?? 0) + rows);
    for (const [ruling, count] of witnesses) {
      const key = JSON.stringify([ruling, name]);
      const entry = classes.get(key) ?? { ruling, name, byConfiguration: {}, total: 0 };
      const counts = entry.byConfiguration;
      counts[configuration] = (counts[configuration] ?? 0) + count * rows;
      entry.total += count * rows;
      classes.set(key, entry);
    }
  }

  for (const [index, check] of checks.entries()) {
    if (check.status === 'PASS') passed++;
    else if (check.status === 'SKIP') skipped++;
    else if (check.status === 'INFO') info++;
    else if (check.status === 'FAIL') {
      failed++;
      if (adjudication) {
        if (adjudication.allowedFailIndices.has(index)) {
          allowedFails++;
          recordAllowed(failureEvidence(check));
        } else {
          unexpectedFails++;
        }
      } else {
        const group = failGroups.get(check.id) ?? [];
        group.push(failureEvidence(check));
        failGroups.set(check.id, group);
      }
    }
  }

  if (!adjudication) {
    const remainingUnexpected = new Map();
    for (const id of unexpected) {
      remainingUnexpected.set(id, (remainingUnexpected.get(id) ?? 0) + 1);
    }
    for (const [id, group] of failGroups) {
      const unexpCount = Math.min(group.length, remainingUnexpected.get(id) ?? 0);
      const allowCount = group.length - unexpCount;
      unexpectedFails += unexpCount;
      allowedFails += allowCount;
      if (allowCount === 0) continue;
      if (unexpCount === 0) {
        for (const evidence of group) recordAllowed(evidence);
      } else {
        const keys = group.map(({ rulings: ids }) => JSON.stringify([...ids].sort()));
        if (keys.every((key) => key === keys[0])) {
          // Without adjudicated indices, identical ruling sets need not imply identical counts.
          const totals = group.map(({ witnesses }) => JSON.stringify([...witnesses].sort()));
          const witnesses = totals.every((total) => total === totals[0]) ? group[0].witnesses : [];
          recordAllowed({ ...group[0], witnesses }, allowCount);
        }
      }
    }
  }
  const rulings = [...rulingCounts.keys()].sort();
  const allowedFailureClasses = [...classes.values()].sort((a, b) =>
    a.ruling.localeCompare(b.ruling) || a.name.localeCompare(b.name));
  const sortedRulingCounts = Object.fromEntries(rulings.map((id) => [id, rulingCounts.get(id)]));
  const clean = unexpected.length === 0 && unused.length === 0 && !(drift?.length);
  const verdict = !clean ? 'FAIL' : checks.length === 0 ? 'no checks run' : 'checked at bounds';
  return {
    verdict,
    ...(projection ? { projection } : {}),
    checks: checks.length,
    passed,
    failed,
    allowedFails,
    unexpectedFails,
    skipped,
    info,
    rulings,
    rulingCounts: sortedRulingCounts,
    allowedFailureClasses,
    allowedWitnesses: allowedFailureClasses.reduce((sum, entry) => sum + entry.total, 0),
    unexpected: unexpected.length,
    unused: unused.length,
    drift: drift?.length ?? 0,
    clean,
  };
}

export function formatReportSummary(summary, checks = []) {
  const counts = summary.rulingCounts && typeof summary.rulingCounts === 'object' ? summary.rulingCounts : {};
  const rulingsText = summary.rulings.length
    ? summary.rulings.map((id) => `${id} (${Object.hasOwn(counts, id) ? counts[id] : 0})`).join(', ')
    : 'none';
  const countsLine = `${summary.verdict}: ${summary.checks} checks (${summary.passed} PASS, ${summary.failed} FAIL ` +
    `[${summary.allowedFails} allowed FAIL, ${summary.unexpectedFails} unexpected FAIL], ` +
    `${summary.skipped} SKIP, ${summary.info} INFO); allowed FAIL rulings: ${rulingsText}; ` +
    `unexpected: ${summary.unexpected}, unused: ${summary.unused}` +
    (summary.drift ? `, drift: ${summary.drift}` : '') +
    (summary.projection ? `; projection: ${summary.projection}` : '');
  const witnesses = [];
  if (summary.allowedFailureClasses?.length) {
    witnesses.push(`allowed witnesses: ${summary.allowedWitnesses} total (source/mode/host)`);
    for (const { ruling, name, byConfiguration, total } of summary.allowedFailureClasses) {
      const counts = Object.entries(byConfiguration).sort().map(([config, count]) => {
        const key = config.replace('/development/', '/dev/').replace('/production/', '/prod/')
          .replace('/mutation', '/mut').replace('/persistence', '/pers');
        return `${key}=${count}`;
      });
      witnesses.push(`  ${ruling} ${name}: ${counts.join(' ')} (${total} total)`);
    }
  }
  const failures = checks.filter(check => check.status === 'FAIL' && check.proof)
    .map(check => `FAIL  ${check.id} · ${proofPointer(check.proof)}` +
      (check.failedRule ? ' · ' + check.finding : ''));
  return [countsLine, ...witnesses, ...failures].join('\n');
}

export async function runReport(args, { gate = false, repoRoot = root } = {}) {
  const result = await report(gate ? [...args, '--strict'] : args, {
    fullDefault: gate || args.includes('--write-reports'),
    gate,
    repoRoot,
  });
  const { reports, checks, variants, scope, scheduled, writeReports, reportPath, adapter, expectedVersion, projection } = result;
  const nonReactAdapter = Boolean(adapter && expectedVersion !== undefined && expectedVersion !== release.react);
  const ignoreUnused = Boolean(adapter && (nonReactAdapter || projection === 'drained'));
  const { unexpected, unused } = await evaluateGate(checks, {
    reports, variants, scheduled, complete: gate ? scope === null : writeReports, ignoreUnused,
  });
  const clean = unexpected.length === 0 && unused.length === 0;
  const drift = gate && !scheduled && !writeReports ? await reportDrift(reports, variants, scope) : null;
  const summary = summarizeReport({ checks, unexpected, unused, drift, projection });
  // Annotate only after grading and drift comparison. IDs can repeat across rows.
  if (summary.unexpectedFails) {
    const checkProof = checkProofIndex(loadLLPs(fileURLToPath(root)));
    for (const index of failAdjudicationFor(unexpected, checks).unexpectedFailIndices) {
      const check = checks[index];
      const proof = checkProof(check.id);
      if (proof) {
        const key = proof.area === 'render-commit' && check.failedRule === '0040#b4' ? check.failedRule : proof.key;
        check.proof = { llp: proof.llp, key };
      }
    }
  }
  if (writeReports && clean) await writeCommittedReports(reports);
  if (reportPath) {
    mkdirSync(dirname(reportPath), { recursive: true });
    writeFileSync(reportPath, JSON.stringify({ reports, unexpected, unused, summary }, null, 2) + '\n');
  }
  return { reports, checks, unexpected, unused, clean, drift, reportPath, summary };
}

export async function gradeFixture(variant, fixture, strict = true, adapter, expectedVersion, projection) {
  const { source, mode, hostMode } = variant;
  const expectedDrained = Array.isArray(fixture.expected) && fixture.expected.length ? fixture.expected.at(-1) : null;
  const check = {
    id: `update-queue/${fixture.id}/${source}/${mode}/${hostMode}`,
    sourceTag: fixture.sourceTag,
    level: fixture.sourceTag === 'OBSERVED' || (fixture.sourceTag === 'COMMENTED' && !strict) ? 'INFO' : 'MUST',
    source, mode, hostMode,
  };
  try {
    const { version, trace } = await run({
      ...variant, fixture,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (source === 'release' && version !== (expectedVersion ?? release.react)) {
      throw new Error(`Unexpected React release ${version}`);
    }
    const { accepted, ...evidence } = checkQueue(trace, variant);
    const observedDrained = Array.isArray(evidence.publications) && evidence.publications.length
      ? evidence.publications.at(-1)
      : null;
    const drainedMatched = expectedDrained !== null && observedDrained !== null && observedDrained === expectedDrained;
    const drainedInfo = { expectedDrained, observedDrained, drainedMatched };
    const drainedMode = projection === 'drained';
    const retention = !drainedMode && fixture.id === 'isolated-adjustment-retention'
      ? [gradeRetention(check, fixture, evidence)]
      : [];
    const divergence = fixture.expected.findIndex((value, index) => value !== evidence.publications[index]);
    const matched = divergence === -1 && evidence.publications.length === fixture.expected.length;
    const passed = drainedMode ? (accepted && drainedMatched) : (accepted && matched);
    if (!passed) {
      const end = divergence < 0 ? fixture.expected.length + 1 : divergence + 1;
      const finding = !accepted
        ? 'No matching update-queue behavior'
        : drainedMode ? 'Unexpected drained publication' : 'Unexpected host publication';
      return [{
        ...check, ...evidence, ...drainedInfo, version,
        status: check.level === 'INFO' ? 'INFO' : 'FAIL',
        finding,
        ...(!drainedMode && !matched ? { expectedPrefix: fixture.expected.slice(0, end),
          observedPrefix: evidence.publications.slice(0, end) } : {}),
      }, ...retention];
    }
    return [{ ...check, ...evidence, ...drainedInfo, version, status: 'PASS' }, ...retention];
  } catch (error) {
    return [{ ...check, expectedDrained, observedDrained: null, drainedMatched: false, status: 'FAIL', finding: error.message }];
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


async function replayFailures(failures, checker, target) {
  const bySequence = new Map();
  for (const { counterexamples } of failures) {
    for (const counterexample of counterexamples) {
      const key = wordKey(counterexample);
      if (!bySequence.has(key)) bySequence.set(key, []);
      bySequence.get(key).push(counterexample);
    }
  }
  const inputs = [...bySequence.values()].map(([{sequence, position}]) => ({ sequence, position }));
  const replayVariants = target?.variants ?? allSources.flatMap((source) =>
    allModes.flatMap((mode) => allHosts.map((hostMode) => ({ source, mode, hostMode }))));
  const options = target ? { adapter: target.adapter, expectedVersion: target.expectedVersion } : undefined;
  for (const variant of replayVariants) {
    for await (const { sequence, position, events } of replay(variant, inputs, 4, options)) {
      const result = await checker(events, variant);
      for (const record of bySequence.get(wordKey({ sequence, position }))) {
        (record.replays ??= []).push({ ...variant, ...result });
      }
    }
  }
}
