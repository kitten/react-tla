import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test, vi } from 'vitest';
import { captureEvents } from '2g/api';
import { explore } from './explore.mjs';
import { runReport } from '../reporting/report.mjs';
import { run, runWorker } from './run.mjs';
import { fixtures as contextFixtures } from '../../tree/l0/context/drive.mjs';

vi.mock('2g/api', async original => ({ captureEvents: vi.fn((await original()).captureEvents) }));
const variant = { source: 'release', mode: 'production', hostMode: 'persistence' };

test('the adapter rejects incomplete sessions, mixed routes and invalid deterministic choices', () => {
  const hello = { op: 'hello', protocol: 1 };
  const leaf = { op: 'leaf-mount', leaf: 'root-schedule' };
  const explore = { op: 'explore', cases: [] };
  for (const [messages, reason] of [
    [[{ ...hello, protocol: 2 }], 'Invalid handshake'],
    [[hello, { op: 'mount', fixture: 'empty' }], 'Incomplete adapter session'],
    [[hello, explore, explore], 'Explore on a fresh adapter'],
    [[hello, leaf, { op: 'flush' }], 'Mount before flushing'],
    [[{ ...hello, leaf: 'reconciler' }, leaf], 'Invalid leaf mount'],
    [[hello, leaf, { op: 'leaf-step', step: { op: 'yield' } }], 'Expected initial leaf drain'],
    [[hello, { ...explore, cases: [{ steps: [], position: 10 }] }], 'Invalid requested transition'],
    [[hello, { ...explore, cases: [{ steps: [{ op: 'update', id: 1, priority: 'other' }], position: null }] }], 'Invalid queue step'],
  ]) {
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('../../harness/adapter.mjs', import.meta.url)),
      variant.source, variant.mode, variant.hostMode], {
      input: messages.map(message => JSON.stringify(message) + '\n').join(''),
      env: { ...process.env, NODE_ENV: variant.mode }, encoding: 'utf8', timeout: 5000,
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Error: ' + reason);
  }
});

test('a ready reply must identify the exact version and stdout must end after the last reply', async () => {
  for (const [edit, reason] of [
    ["if (message.op === 'ready') message.version = 'other'", 'handshake'],
    ["if (message.op === 'idle') write(line)", 'trailing adapter reply'],
  ]) {
    const code = `const write = process.stdout.write.bind(process.stdout)
      process.stdout.write = line => {
        const message = JSON.parse(line)
        ${edit}
        return write(JSON.stringify(message) + '\\n')
      }`;
    vi.stubEnv('NODE_OPTIONS', '--import=data:text/javascript,' + encodeURIComponent(code));
    try { await expect(run(variant)).rejects.toThrow(reason); }
    finally { vi.unstubAllEnvs(); }
  }
});

test('a driver rejection remains a case result and the batch continues', async () => {
  const leafCases = [{ steps: [{ op: 'unknown' }] }, { steps: [{ op: 'begin' }] }];
  const { trace } = await run({ ...variant, leaf: 'render-phase', leafCases });
  expect(trace.filter(e => e.event === 'host:leaf-case-status').map(e => [e.index, e.ok]))
    .toEqual([[0, 0], [1, 1]]);
});

test('schedule observations follow the requested steps even with contiguous sequence numbers', async () => {
  const fixture = { steps: [{ op: 'microtask' }, { op: 'yield' }] };
  const input = { ...variant, leaf: 'root-schedule', leafCases: [fixture] };
  const { trace } = await run(input);
  expect(trace.at(-1)).toMatchObject({ event: 'host:leaf-case-status', index: 0, ok: 1 });
  const capture = captureEvents.getMockImplementation();
  for (const [change, reason] of [
    [events => {
      const [a, b] = events.filter(e => e._e === 'host:schedule-view');
      [a.op, b.op] = [b.op, a.op];
    }, 'schedule observation'],
    [events => events.splice(events.findLastIndex(e => e._e === 'host:schedule-view'), 1), 'schedule observation'],
    [events => events.at(-1).index++, 'case status'],
    [events => events.unshift({ _e: 'host:commit-start' }), 'outside a leaf case'],
    [events => events.push({ _e: 'host:ref-commit' }), 'outside a leaf case'],
  ]) {
    captureEvents.mockImplementationOnce(options => {
      const channel = capture(options);
      const attach = channel.attach.bind(channel);
      channel.attach = child => {
        const stream = attach(child);
        return { async collect() {
          const events = await stream.collect();
          change(events);
          return events.map((e, seq) => ({ ...e, seq }));
        } };
      };
      return channel;
    });
    await expect(run(input)).rejects.toThrow(reason);
  }
});

test.each(['development', 'production'])('captures a release empty mount in %s', async (mode) => {
  const result = await run({ source: 'release', mode, hostMode: 'mutation' });
  expect(result).toEqual({
    version: '19.3.1',
    trace: [
      { event: 'host:commit-start', seq: 0 },
      { event: 'host:commit-phase', seq: 1, phase: 'prepare' },
      { event: 'host:commit-phase', seq: 2, phase: 'reset' },
      { event: 'host:commit-end', seq: 3, childCount: 0 },
    ],
  });
});

test('a dispatch worker keeps its first outcome and labels an exit without a result', async () => {
  const dispatch = code => runWorker('data:text/javascript,' + encodeURIComponent(code), 'Pair worker', 42);
  await expect(dispatch(`
    import { parentPort, workerData } from 'node:worker_threads';
    parentPort.postMessage([workerData, process.execArgv]);
    process.exit(7);
  `)).resolves.toEqual([42, []]);
  await expect(dispatch('throw new Error("worker failed")')).rejects.toThrow('worker failed');
  await expect(dispatch('process.exit(0)')).rejects.toThrow('Pair worker exited without a result');
  await expect(dispatch('process.exit(7)')).rejects.toThrow('Pair worker exited with status 7');
});

const guide = readFileSync(new URL('../../llp/private/adapter-checks.md', import.meta.url), 'utf8');
const example = guide.split('## Try a local adapter\n')[1].split('```sh\n')[1].split('\n```')[0];
const empty = 'empty-root/release/production/mutation';
const rebase = 'update-queue/rebase/release/production/mutation';
const interrupt = 'update-queue/interrupt/release/production/mutation';

function trial(script, failure) {
  const result = spawnSync('sh', [], {
    cwd: new URL('../../', import.meta.url), input: script + '\n', encoding: 'utf8', timeout: 15000,
    env: { ...process.env, REACT_TLA_ENGINE: 'everystate', TLA_CHECKER: '' },
  });
  expect(result.status, result.stderr).toBe(failure ? 1 : 0);
  if (failure) {
    expect(result.stderr).toContain(failure);
    expect(result.stdout).toBe('');
    return;
  }
  return { checks: JSON.parse(result.stdout).checks, coverage: result.stderr };
}

function claims(...ids) {
  const declaration = JSON.stringify([empty, rebase]);
  expect(example).toContain(declaration);
  return example.replace(declaration, JSON.stringify(ids));
}

test('a local adapter runs the strict queue check and leaves an optional case unclaimed', () => {
  const { checks, coverage } = trial(example);
  expect(checks.map(row => [row.id, row.level, row.status, row.version])).toEqual([
    [empty, 'MUST', 'PASS', '19.3.1'], [rebase, 'MUST', 'PASS', '19.3.1'],
  ]);
  expect(checks[1].publications).toEqual(['', '13', '1234']);
  expect(coverage).toContain("unclaimed [ '" + interrupt + "' ]");
}, 20000);

test('claimed optional coverage needs a working adapter and follows request order', () => {
  const script = claims(interrupt, rebase, empty);
  trial(script, 'unsupported fixture');
  const { checks } = trial(script.replace("fixture === 'rebase'", "['rebase', 'interrupt'].includes(fixture)"));
  expect(checks.map(row => row.id)).toEqual([empty, rebase, interrupt]);
  expect(checks[2].publications).toEqual(['', '2', '12']);
}, 35000);

test('the caller rejects missing, repeated and unknown claims before grading', () => {
  trial(claims(empty), 'missing claim: ' + rebase);
  trial(claims(empty, rebase, rebase), 'duplicate ID');
  trial(claims(empty, rebase, rebase.replace('mutation', 'persistence')), 'unknown ID');
}, 50000);

test('a missing row, broken observer or crashed adapter cannot count as coverage', () => {
  trial(example.replace('checks.push(...await gradeFixture(variant, fixture, true, adapter))', ''), 'missing or unexpected row');
  trial(example.replace('log(name,', "if (name !== 'queue-request') log(name,"), 'Unexpected queue drain');
  trial(example.replace('installEventLogger()', 'process.exit(7)'), 'Adapter closed before ready');
}, 50000);

test('a local adapter still rejects pinned, mutated, unsupported-leaf and malformed targets', async () => {
  const url = new URL('../../harness/adapter.mjs', import.meta.url);
  for (const overrides of [{ source: 'main' }, { mutatedBundle: 'other' }]) {
    await expect(run({ ...variant, ...overrides }, url)).rejects.toThrow('release build without a mutated bundle');
  }
  for (const leaf of ['lanes', 'unknown-leaf']) {
    await expect(run({ ...variant, leaf, fixture: { steps: [] } }, url)).rejects.toThrow(`does not support leaf: ${leaf}`);
  }
  await expect(run({ ...variant, leafCases: [] }, url)).rejects.toThrow('leafCases requires a release leaf');
  await expect(run({ ...variant, expectedVersion: '  ' }, url)).rejects.toThrow('non-empty adapter version');
  await expect(run({ ...variant, expectedVersion: '19.3.1' })).rejects.toThrow('expectedVersion requires a local adapter');
  for (const script of [null, 'adapter.mjs', new URL('data:,other'), new URL('?other', url)]) {
    await expect(run(variant, script)).rejects.toThrow('local adapter file URL');
  }
});

test('a local adapter can run release leaf fixtures, leaf batches and generated queue exploration', async () => {
  const url = new URL('../../harness/adapter.mjs', import.meta.url);
  const ctx = await run({ ...variant, leaf: 'context', fixture: contextFixtures[0] }, url);
  expect(ctx.version).toBe('19.3.1');
  expect(ctx.trace.length).toBeGreaterThan(0);
  expect(ctx.trace.every(e => e.event.startsWith('host:'))).toBe(true);

  const batch = await run({
    ...variant, leaf: 'render-phase',
    leafCases: [{ steps: [{ op: 'begin' }] }, { steps: [{ op: 'yield' }, { op: 'complete' }] }],
  }, url);
  expect(batch.trace.filter(e => e.event === 'host:leaf-case-status').map(e => [e.index, e.ok]))
    .toEqual([[0, 1], [1, 1]]);

  const queueBatch = await run({
    ...variant,
    cases: [{ steps: [{ op: 'update', priority: 'sync', id: 1 }], position: null }],
  }, url);
  expect(queueBatch.trace.filter(e => e.event === 'host:queue-case')).toHaveLength(1);

  const explored = await explore(variant, undefined, 1, undefined, url);
  expect(explored.evidence.words).toBe(16);
  expect(explored.evidence.mismatches).toBe(0);
  expect(explored.evidence.runs).toBeGreaterThan(16);
}, 30000);

test('a local adapter verifies an explicit expectedVersion on the ready handshake', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rtla-adapter-version-'));
  try {
    const file = join(dir, 'custom-adapter.mjs');
    writeFileSync(file, `
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
const require = createRequire(resolve(${JSON.stringify(fileURLToPath(new URL('../../harness/package.json', import.meta.url)))}));
const { installEventLogger, events, flushEventLogger } = require('2g');
const [source, mode, hostMode] = process.argv.slice(2);
installEventLogger();
const log = events('host');
let seq = 0;
const emit = (name, fields = {}) => log(name, { ...fields, seq: seq++ });
const input = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
const next = async () => JSON.parse((await input.next()).value);
const reply = row => process.stdout.write(JSON.stringify(row) + '\\n');
await next();
reply({ op: 'ready', protocol: 1, source, mode, hostMode, version: '19.4.0-custom' });
await next();
reply({ op: 'mounted' });
await next();
emit('commit-start');
emit('commit-phase', { phase: 'prepare' });
emit('commit-phase', { phase: 'reset' });
emit('commit-end', { childCount: 0 });
await flushEventLogger();
reply({ op: 'idle', childCount: 0 });
`);
    const url = pathToFileURL(file);
    const ok = await run({ ...variant, expectedVersion: '19.4.0-custom' }, url);
    expect(ok.version).toBe('19.4.0-custom');
    await expect(run(variant, url)).rejects.toThrow('handshake');
    await expect(run({ ...variant, expectedVersion: '19.3.1' }, url)).rejects.toThrow('handshake');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('conformance CLI runs selected adapter areas, writes a report file and rejects invalid combinations', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'rtla-conformance-cli-'));
  try {
    const out = join(dir, 'nested', 'report.json');
    const cli = spawnSync(process.execPath, [
      fileURLToPath(new URL('../reporting/cli.mjs', import.meta.url)),
      '--adapter', 'harness/adapter.mjs',
      '--leaf', 'empty-root',
      '--leaf', 'context',
      '--leaf', 'root-schedule',
      '--mode', 'production',
      '--host', 'mutation',
      '--report', out,
    ], { cwd: new URL('../../', import.meta.url), encoding: 'utf8', timeout: 30000 });
    expect(cli.status, cli.stderr).toBe(0);
    const summary = JSON.parse(cli.stdout);
    expect(summary).toMatchObject({ report: out, failed: 0, skipped: 0, unexpected: 0, unused: 0, clean: true });
    expect(summary.checks).toBeGreaterThan(15);
    const saved = JSON.parse(readFileSync(out, 'utf8'));
    expect(saved.unexpected).toEqual([]);
    expect(saved.unused).toEqual([]);
    expect(saved.reports).toHaveLength(1);
    expect(saved.reports[0].build).toMatchObject({
      source: 'release', mode: 'production', observation: 'black-box', adapter: 'harness/adapter.mjs',
    });
    const ids = saved.reports[0].checks.map(row => row.id);
    expect(ids).toContain('empty-root/release/production/mutation');
    expect(ids.some(id => id.startsWith('context/'))).toBe(true);
    expect(ids).toContain('root-schedule/generated/release/production/mutation');
    expect(saved.reports[0].checks.every(row => row.status === 'PASS')).toBe(true);

    await expect(runReport(['--adapter', 'harness/adapter.mjs'], { gate: true })).rejects.toThrow('gate rejects');
    await expect(runReport(['--leaf', 'context'], { gate: true })).rejects.toThrow('gate rejects');
    await expect(runReport(['--projection', 'drained'], { gate: true })).rejects.toThrow('gate rejects');
    await expect(runReport(['--projection', 'drained'])).rejects.toThrow('--projection drained requires --adapter');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--projection', 'invalid'])).rejects.toThrow('--projection only supports "drained"');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--projection', 'drained', '--write-reports', '--strict'])).rejects.toThrow('--projection drained cannot be used with');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--projection', 'drained', '--scheduled', '--strict'])).rejects.toThrow('--projection drained cannot be used with');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--projection', 'drained', '--per-change'])).rejects.toThrow('--projection drained cannot be used with');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--projection', 'drained', '--leaf', 'lanes'])).rejects.toThrow('does not support leaf: lanes');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--source', 'main'])).rejects.toThrow('--source release');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--leaf', 'noop'])).rejects.toThrow('does not support leaf: noop');
    await expect(runReport(['--adapter', 'harness/adapter.mjs', '--leaf', 'lanes'])).rejects.toThrow('does not support leaf: lanes');
    await expect(runReport(['--leaf', 'not-a-leaf'])).rejects.toThrow('Unknown leaf: not-a-leaf');
    await expect(runReport(['--adapter-version', '19.4.0'])).rejects.toThrow('--adapter-version requires --adapter');
    await expect(runReport(['--adapter', 'harness/missing-adapter.mjs'])).rejects.toThrow('Local adapter not found');

    // Strict release checks that need a React build must fail before workers start.
    const unbuilt = join(dir, 'unbuilt-repo');
    mkdirSync(unbuilt, { recursive: true });
    writeFileSync(join(unbuilt, 'react.sha'), readFileSync(new URL('../../react.sha', import.meta.url)));
    await expect(runReport(['--source', 'release', '--strict'], { repoRoot: unbuilt }))
      .rejects.toThrow('Run pnpm build react for the current pin');
    await expect(runReport(['--source', 'release', '--strict', '--leaf', 'update-queue'], { repoRoot: unbuilt }))
      .rejects.toThrow('Run pnpm build react for the current pin');
    await expect(runReport(['--source', 'main', '--leaf', 'strict-mode'], { repoRoot: unbuilt }))
      .rejects.toThrow('Run pnpm build react for the current pin');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 40000);

const comparison = guide.split('## Compare two queue adapters\n')[1];
const pair = comparison.split('```sh\n')[1].split('\n```')[0];
const fault = comparison.split('```js\n')[1].split('\n```')[0];

function compareQueue(input, status, change) {
  if (change) {
    const setup = example.split('\nclaims=')[0]
      .replace("fixture === 'rebase'", "['rebase', 'interrupt', 'isolated-adjustment-retention'].includes(fixture)")
      .replace('const queue = makeQueueFixture(build, host, root, emit)', change);
    input = setup + '\n' + input.replace('candidate=$baseline', 'candidate="$dir/adapter.mjs"');
  }
  const run = spawnSync('sh', [], {
    cwd: new URL('../../', import.meta.url), input: input + '\n', encoding: 'utf8', timeout: 30000,
    env: { ...process.env, revision: '1'.repeat(40), REACT_TLA_ENGINE: 'everystate', TLA_CHECKER: '' },
  });
  expect(run.status, run.stderr).toBe(status);
  return JSON.parse(run.stdout);
}

test('independent queue sessions can arrive in reverse order without hiding either known failure', () => {
  const { baseline, candidate, changes } = compareQueue(pair, 0);
  expect(changes).toEqual([]);
  expect(candidate).toEqual(baseline);
  expect(baseline.rows).toHaveLength(8);
  expect(baseline.rows.filter(r => r.status === 'FAIL').map(r => r.ruling)).toEqual(['R-002', 'R-002']);
  expect(baseline.gate).toEqual({ unexpected: [], unused: [] });
}, 35000);

test('a changed publication keeps both grades and the first replayable request word', () => {
  const { baseline, candidate, changes, witness, scope } = compareQueue(pair, 1, fault);
  expect(candidate.sha256).not.toBe(baseline.sha256);
  expect(candidate.gate.unexpected).toEqual([rebase, rebase.replace('mutation', 'persistence')]);
  expect(baseline.gate.unexpected).toEqual([]);
  expect(changes).toEqual(candidate.gate.unexpected.map(id => ({ id, change: 'PASS to FAIL' })));
  expect(witness.fixture).toBe('rebase');
  expect(witness.steps).toEqual([{ op: 'drain' }, ...scope.jobs[0].fixture.steps]);
  expect(witness.baseline.publications).toEqual(['', '13', '1234']);
  expect(witness.candidate.publications).toEqual(['', '1', '1234']);
  expect(witness.candidate.finding).toBe('No matching update-queue behavior');
}, 35000);

test('retaining an adjustment exposes stale allowances alongside the strict fixture failures', () => {
  const retain = fault.replace("'rebase'", "'isolated-adjustment-retention'")
    .replace("'13'", "'12'").replace("'1'", "'123'");
  const { candidate, changes } = compareQueue(pair, 1, retain);
  expect(candidate.gate.unused).toHaveLength(2);
  expect(candidate.gate.unexpected).toHaveLength(2);
  expect(changes.filter(c => c.change === 'FAIL to PASS').map(c => c.id)).toEqual(candidate.gate.unused);
  expect(changes.filter(c => c.change === 'PASS to FAIL').map(c => c.id)).toEqual(candidate.gate.unexpected);
}, 35000);

test('a duplicate, extra case and missing host prevent a queue comparison', () => {
  const partial = pair.replace('structuredClone(jobs).reverse()', '[jobs[0], jobs[0]]')
    .replace('return { path, sha256, rows }',
      "if (order.length === 2) rows.push({ ...rows[0], id: 'extra' })\n  return { path, sha256, rows }");
  const { baseline, candidate, changes } = compareQueue(partial, 1);
  expect(baseline.gate).toEqual({ unexpected: [], unused: [] });
  expect(changes).toBeUndefined();
  expect(candidate.errors).toContain('duplicate ' + rebase);
  expect(candidate.errors).toContain('extra extra');
  expect(candidate.errors).toContain('missing ' + rebase.replace('mutation', 'persistence'));
}, 35000);

test('update-queue rows attach drained fields, React 19.3.1 keeps R-002 allowance, and non-React / --projection drained suppresses spurious unused failures', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-drained-'));
  try {
    // 1. React 19.3.1 via --adapter keeps conformance/allowed.json (R-002) active and attaches drained fields.
    const reactRun = await runReport([
      '--adapter', 'harness/adapter.mjs',
      '--leaf', 'update-queue',
      '--strict',
      '--mode', 'production',
      '--host', 'mutation',
    ]);
    expect(reactRun.clean).toBe(true);
    expect(reactRun.unexpected).toEqual([]);
    expect(reactRun.unused).toEqual([]);
    expect(reactRun.summary.allowedFails).toBe(1);
    expect(reactRun.summary.rulings).toEqual(['R-002']);
    expect(reactRun.summary).not.toHaveProperty('projection');
    const reactRebase = reactRun.checks.find(c => c.id === 'update-queue/rebase/release/production/mutation');
    expect(reactRebase).toMatchObject({
      status: 'PASS',
      expectedDrained: '1234',
      observedDrained: '1234',
      drainedMatched: true,
    });

    // Explicit --adapter-version 19.3.1 matches release.react and still enforces R-002 allowance.
    const reactExplicit = await runReport([
      '--adapter', 'harness/adapter.mjs',
      '--adapter-version', '19.3.1',
      '--leaf', 'update-queue',
      '--strict',
      '--mode', 'production',
      '--host', 'mutation',
    ]);
    expect(reactExplicit.clean).toBe(true);
    expect(reactExplicit.summary.allowedFails).toBe(1);
    expect(reactExplicit.summary.rulings).toEqual(['R-002']);

    // 2. Non-React synchronous-draining adapter (version 10.29.8):
    // Replays the release adapter protocol, draining synchronously in one commit per drain step.
    const syncAdapter = join(dir, 'sync-alt-adapter.mjs');
    writeFileSync(syncAdapter, `
import { createInterface } from 'node:readline';

const [source, mode, hostMode] = process.argv.slice(2);
const version = process.env.ALT_VERSION || '10.29.8';
const breakDrain = process.env.ALT_BREAK_DRAIN === '1';
const keepAdj = process.env.ALT_KEEP_ADJ === '1';
const send = m => process.stdout.write(JSON.stringify(m) + '\\n');
let seq = 0;
let fixtureId = '';
let mounted = false;
let callId = 0;
let value = '';
let lastPublished = '';
let pending = [];
let pendingAdj = null;

function emit(event, fields) {
  send({ op: 'event', event, seq: seq++, fields });
}

function applyAdj() {
  if (!pendingAdj) return;
  const { id, unless } = pendingAdj;
  if (!value.includes(String(id)) && (!unless || !value.includes(unless))) {
    emit('host:queue-adjustment', { id: ++callId, label: id });
    value += String(id);
  }
}

function applyPending() {
  for (const u of pending) {
    if (u.kind === 'append') value += String(u.label);
    else if (u.kind === 'value') value = String(u.label);
  }
  pending = [];
}

for await (const line of createInterface({ input: process.stdin })) {
  const req = JSON.parse(line);
  if (req.op === 'hello') {
    send({ op: 'ready', protocol: 1, source, mode, hostMode, version, events: 'ndjson' });
  } else if (req.op === 'mount') {
    fixtureId = req.fixture;
    mounted = false;
    callId = 0;
    value = '';
    lastPublished = '';
    pending = [];
    pendingAdj = null;
    send({ op: 'mounted' });
  } else if (req.op === 'drain') {
    emit('host:queue-run', {});
    if (!mounted) {
      mounted = true;
      emit('host:queue-publication', { value: '' });
      emit('host:queue-drain', { value: '' });
    } else if (keepAdj && fixtureId === 'isolated-adjustment-retention' && pendingAdj) {
      applyPending();
      emit('host:queue-adjustment', { id: ++callId, label: pendingAdj.id });
      value += String(pendingAdj.id);
      emit('host:queue-publication', { value });
      lastPublished = value;
      emit('host:queue-drain', { value });
    } else {
      applyPending();
      applyAdj();
      if (breakDrain && fixtureId === 'rebase') value = '134';
      if (value !== lastPublished) {
        emit('host:queue-publication', { value });
        lastPublished = value;
      }
      emit('host:queue-drain', { value });
    }
    send({ op: 'stepped' });
  } else if (req.op === 'update') {
    const kind = req.kind ?? 'append';
    emit('host:queue-request', { id: ++callId, priority: req.priority, kind, label: req.id });
    pending.push({ label: req.id, kind });
    send({ op: 'stepped' });
  } else if (req.op === 'adjust') {
    pendingAdj = { id: req.id, unless: req.unless };
    send({ op: 'stepped' });
  } else if (req.op === 'clear-adjustment') {
    pendingAdj = null;
    send({ op: 'stepped' });
  } else if (req.op === 'yield' || req.op === 'commit') {
    emit('host:queue-run', {});
    if (pendingAdj && pending.every(u => u.kind === 'identity')) {
      applyAdj();
    }
    emit('host:queue-yield', {});
    send({ op: 'stepped' });
  } else if (req.op === 'flush') {
    send({ op: 'idle', childCount: 1 });
  } else if (req.op === 'unmount') {
    send({ op: 'unmounted' });
  } else if (req.op === 'close') {
    send({ op: 'closed' });
    break;
  }
}
`);

    // 2a. Default every-frame mode on non-React version: rebase fails every-frame but reports drainedMatched: true,
    // and passing retain-render-adjustments (no R-002 bug) produces zero spurious unused allowance failures.
    const prevKeep = process.env.ALT_KEEP_ADJ;
    process.env.ALT_KEEP_ADJ = '1';
    try {
      const nonReactFrames = await runReport([
        '--adapter', syncAdapter,
        '--adapter-version', '10.29.8',
        '--leaf', 'update-queue',
        '--strict',
        '--mode', 'production',
        '--host', 'mutation',
      ]);
      expect(nonReactFrames.unused).toEqual([]);
      const retentionRow = nonReactFrames.checks.find(c => c.id === 'update-queue/retain-render-adjustments/release/production/mutation');
      expect(retentionRow.status).toBe('PASS');
      const altRebase = nonReactFrames.checks.find(c => c.id === 'update-queue/rebase/release/production/mutation');
      expect(altRebase).toMatchObject({
        status: 'FAIL',
        finding: 'Unexpected host publication',
        expectedDrained: '1234',
        observedDrained: '1234',
        drainedMatched: true,
      });
    } finally {
      if (prevKeep === undefined) delete process.env.ALT_KEEP_ADJ;
      else process.env.ALT_KEEP_ADJ = prevKeep;
    }

    // 2b. --projection drained on non-React runtime: marks report & summary with projection: "drained" and passes cleanly.
    const outPath = join(dir, 'drained-report.json');
    const drainedRun = await runReport([
      '--adapter', syncAdapter,
      '--adapter-version', '10.29.8',
      '--projection', 'drained',
      '--leaf', 'update-queue',
      '--strict',
      '--mode', 'production',
      '--host', 'mutation',
      '--report', outPath,
    ]);
    expect(drainedRun.clean, JSON.stringify(drainedRun.checks.filter(c => c.status !== 'PASS'))).toBe(true);
    expect(drainedRun.unexpected).toEqual([]);
    expect(drainedRun.unused).toEqual([]);
    expect(drainedRun.reports[0].projection).toBe('drained');
    expect(drainedRun.summary.projection).toBe('drained');
    const savedDrained = JSON.parse(readFileSync(outPath, 'utf8'));
    expect(savedDrained.summary.projection).toBe('drained');
    expect(savedDrained.reports[0].projection).toBe('drained');

    // 2c. --projection drained still catches wrong drained value AND still enforces version matching.
    const prevBreak = process.env.ALT_BREAK_DRAIN;
    process.env.ALT_BREAK_DRAIN = '1';
    try {
      const broken = await runReport([
        '--adapter', syncAdapter,
        '--adapter-version', '10.29.8',
        '--projection', 'drained',
        '--leaf', 'update-queue',
        '--strict',
        '--mode', 'production',
        '--host', 'mutation',
      ]);
      expect(broken.clean).toBe(false);
      const badRebase = broken.checks.find(c => c.id === 'update-queue/rebase/release/production/mutation');
      expect(badRebase).toMatchObject({
        status: 'FAIL',
        expectedDrained: '1234',
        observedDrained: '134',
        drainedMatched: false,
      });
    } finally {
      if (prevBreak === undefined) delete process.env.ALT_BREAK_DRAIN;
      else process.env.ALT_BREAK_DRAIN = prevBreak;
    }

    const versionMismatch = await runReport([
      '--adapter', syncAdapter,
      '--adapter-version', '10.29.7',
      '--projection', 'drained',
      '--leaf', 'empty-root',
      '--mode', 'production',
      '--host', 'mutation',
    ]);
    expect(versionMismatch.clean).toBe(false);
    expect(versionMismatch.checks[0].finding).toBe('Adapter handshake did not identify the requested build');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 45000);

test('documented --adapter recipe catches drop-replay-copy on npm react-reconciler with exit 1', () => {
  const adapters = readFileSync(new URL('../../llp/0484-adapters-and-replay.guide.md', import.meta.url), 'utf8');
  const section = adapters.split('## Test a patched npm `react-reconciler` bundle via `--adapter`\n')[1];
  expect(section).toBeTruthy();
  const recipe = section.split('```sh\n')[1].split('\n```')[0];
  const dir = mkdtempSync(join(tmpdir(), 'rtla-adapter-recipe-'));
  try {
    const outReport = join(dir, 'report.json');
    const script = recipe.replaceAll('"$scratch/report.json"', JSON.stringify(outReport));
    mkdirSync(join(dir, 'node_modules/.bin'), { recursive: true });
    mkdirSync(join(dir, 'node_modules/@0no-co'));
    symlinkSync(fileURLToPath(new URL('../../', import.meta.url)), join(dir, 'node_modules/@0no-co/react-tla'));
    symlinkSync('../@0no-co/react-tla/src/cli/react-tla.mjs', join(dir, 'node_modules/.bin/react-tla'));
    writeFileSync(join(dir, 'package.json'), '{"private":true}');
    const run = spawnSync('sh', ['-e'], {
      cwd: dir,
      env: { ...process.env, PATH: join(dir, 'node_modules/.bin') + delimiter + process.env.PATH },
      input: script + '\n',
      encoding: 'utf8',
      timeout: 30000,
    });
    expect(run.status, run.stderr).toBe(1);
    const saved = JSON.parse(readFileSync(outReport, 'utf8'));
    expect(saved.summary.verdict).toBe('FAIL');
    expect(saved.summary.allowedFails).toBe(1);
    expect(saved.summary.unexpectedFails).toBe(4);
    expect(saved.unused).toEqual([]);
    expect(saved.unexpected).toContain('update-queue/rebase/release/production/mutation');
    const rebase = saved.reports[0].checks.find(c => c.id === 'update-queue/rebase/release/production/mutation');
    expect(rebase).toMatchObject({
      status: 'FAIL',
      finding: 'No matching update-queue behavior',
      publications: ['', '13', '124'],
      expectedDrained: '1234',
      observedDrained: '124',
      drainedMatched: false,
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 40000);

test('single fixtures accept the same queue commit cut as generated batches', async () => {
  const steps = [{ op: 'update', id: 1, priority: 'sync' }, { op: 'commit' }];
  const single = await run({ ...variant, fixture: { id: 'rebase', steps: [...steps, { op: 'drain' }] } });
  const batch = await run({ ...variant, cases: [{ steps, position: null }] });
  const cuts = result => result.trace.filter(e => e.event.startsWith('host:queue-') && e.event !== 'host:queue-case')
    .map(({ seq, ...e }) => e);
  expect(cuts(single).filter(e => e.event === 'host:queue-yield')).toHaveLength(1);
  expect(cuts(single)).toEqual(cuts(batch));
});

test('a release queue cannot silently skip a requested yield or commit', async () => {
  const capture = captureEvents.getMockImplementation();
  for (const steps of [
    [{ op: 'yield', optional: true }], [{ op: 'commit' }],
    [{ op: 'update', priority: 'transition', group: 'transition-a', id: 1 },
      { op: 'commit' }, { op: 'update', priority: 'transition', group: 'transition-b', id: 2 }],
  ]) {
    captureEvents.mockImplementationOnce(options => {
      const channel = capture(options);
      const attach = channel.attach.bind(channel);
      channel.attach = child => {
        const stream = attach(child);
        return { async collect() {
          const events = await stream.collect();
          const index = events.findIndex(e => e._e === 'host:queue-yield');
          events.splice(index - 1, 2);
          return events.map((e, seq) => ({ ...e, seq }));
        } };
      };
      return channel;
    });
    await expect(run({ ...variant, cases: [{ steps, position: steps.length > 1 ? 0 : null }] }))
      .rejects.toThrow(/Unexpected queue drain|Invalid queue request/);
  }
});

test('adjustments cannot borrow a future or another case’s label', async () => {
  const capture = captureEvents.getMockImplementation();
  const adjust = id => ({ op: 'adjust', priority: 'sync', id });
  const cases = [{ steps: [adjust(2)], position: null },
    { steps: [adjust(1), { op: 'drain' }, adjust(3)], position: null }];
  for (const label of [2, 3]) {
    captureEvents.mockImplementationOnce(options => {
      const channel = capture(options);
      const attach = channel.attach.bind(channel);
      channel.attach = child => {
        const stream = attach(child);
        return { async collect() {
          const events = await stream.collect();
          const changed = events.find(e => e._e === 'host:queue-adjustment' && e.label === 1);
          changed.label = label;
          return events;
        } };
      };
      return channel;
    });
    await expect(run({ ...variant, cases })).rejects.toThrow('Unsubmitted queue adjustment');
  }
});
