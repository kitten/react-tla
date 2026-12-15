import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';
import { captureEvents } from '2g/api';
import { run, runWorker } from './run.mjs';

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
  await expect(dispatch('process.exit(7)')).rejects.toThrow('Pair worker exited with status 7');
});

const guide = readFileSync(new URL('../../llp/0002-using-llp-in-react-tla.guide.md', import.meta.url), 'utf8');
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

test('a local adapter cannot replace pinned, mutated, leaf or generated runs', async () => {
  const url = new URL('../../harness/adapter.mjs', import.meta.url);
  for (const overrides of [{ source: 'main' }, { mutatedBundle: 'other' }, { leaf: 'lanes' }, { cases: [] }]) {
    await expect(run({ ...variant, ...overrides }, url)).rejects.toThrow('release empty root or queue fixture');
  }
  for (const script of [null, 'adapter.mjs', new URL('data:,other'), new URL('?other', url)]) {
    await expect(run(variant, script)).rejects.toThrow('local adapter file URL');
  }
});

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
