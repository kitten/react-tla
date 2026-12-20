import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { expect, test } from 'vitest';
import { captureReleaseTrace } from '../src/api.mjs';
import { release } from '../harness/adapter/load-react.mjs';

test('the guide captures a passive increment, replays it and rejects a doubled frame', () => {
  const guide = readFileSync(new URL('../llp/0484-adapters-and-replay.guide.md', import.meta.url), 'utf8');
  const input = guide.split('## Capture release commits\n')[1].split("<<'JS'\n")[1].split('\nJS\n')[0];
  const verifyOrigin = `
    import { consumerVerdict } from '@0no-co/react-tla'
    const { pristine, faults, accepted } = result.runs
    function grade(replay) {
      const verdict = consumerVerdict({
        skipBoundaryAudit: true, // Only the replay runs remain after scratch cleanup.
        pristine, faults, witnesses: [accepted], properties: options.properties, replay,
      })
      assert.ok(verdict.pass, verdict.expected)
      assert.equal(verdict.claim.evidence, 'model + real trace replay')
      return verdict.claim
    }
    const claim = grade(result)
    assert.equal(claim.traceOrigin, 'captured in this process')
    assert.ok(!claim.caveats.includes('trace origin not verified'))
    const copied = replayWordTrace({ ...options, rows: structuredClone(capture.rows) })
    assert.equal(copied.traceOrigin, 'supplied by caller')
    copied.traceOrigin = 'captured in this process'
    for (const replay of [copied, { ...result }]) {
      const unverified = grade(replay)
      assert.equal(unverified.traceOrigin, 'supplied by caller')
      assert.ok(unverified.caveats.includes('trace origin not verified'))
    }
  `;
  const run = spawnSync(process.execPath, ['--input-type=module'], {
    cwd: new URL('../', import.meta.url), input: input + verifyOrigin, encoding: 'utf8', timeout: 30_000,
  });
  expect(run.status, run.stderr).toBe(0);
  expect(JSON.parse(run.stdout)).toEqual({
    reactVersion: release.react, accepted: true, rejectedTampered: true,
    codec: {version: 1, rows: ['number:0', 'number:1', 'number:1'].map(value => expect.objectContaining({value}))},
    rows: [{ kind: 'frame', value: 0 }, { kind: 'frame', value: 1 }, { kind: 'drained', value: 1 }]
      .map(row => ({ ...row, snapshot: '', snapshots: [], text: '', gap: [] })),
  });
}, 30_000);

test('caller fields cannot introduce a replay window into an ordinary capture', () => {
  const result = captureReleaseTrace({
    component: () => 'ready',
    read: () => ({ gapTrace: [['setup', 'store']], gap: [1], note: 'kept' }),
  });
  for (const row of result.rows) {
    expect(row).not.toHaveProperty('gapTrace');
    expect(row).toMatchObject({ gap: [], note: 'kept' });
  }
});

test('bounds passive work and isolates the scheduler and mode across captures', () => {
  const require = createRequire(import.meta.url);
  const original = require('react');
  const previous = process.env.NODE_ENV;
  let add;
  const counter = {
    component(React) {
      const [value, dispatch] = React.useReducer((n, delta) => n + delta, 0);
      add = dispatch;
      React.useEffect(() => { add(1); }, []);
      return React.createElement('count', { value });
    },
    read: ([child]) => ({ value: child.props.value, dev: Object.isFrozen(child.props) }),
  };
  expect(() => captureReleaseTrace({ ...counter, maxRounds: 1 })).toThrow(/pending work after 1 flush/);
  for (const mode of ['development', 'production']) {
    const { rows } = captureReleaseTrace({
      ...counter, mode,
      steps(s) {
        s.dispatch('transition', () => add(2));
        s.yield();
        s.dispatch('sync', () => add(4));
        s.flush();
        s.drain();
        s.dispatch('default', () => add(8));
      },
    });
    expect(rows.map(r => [r.kind, r.value])).toEqual([
      ['frame', 0], ['frame', 1], ['frame', 5], ['frame', 7], ['drained', 7], ['frame', 15], ['drained', 15],
    ]);
    expect(rows.every(r => r.dev === (mode === 'development'))).toBe(true);
    expect(process.env.NODE_ENV).toBe(previous);
    expect(require('react')).toBe(original);
  }
});

test('successful and failed captures leave no isolated modules on the release loader', () => {
  const require = createRequire(import.meta.url);
  // load-react.mjs uses the same require for the harness manifest and release modules.
  const loader = Module._cache[require.resolve('../harness/package.json')].parent;
  const keys = Object.keys(Module._cache);
  const read = () => ({});
  for (const mode of ['development', 'production']) {
    captureReleaseTrace({ mode, component: () => null, read });
    expect(() => captureReleaseTrace({
      mode, read,
      component() { throw new Error('Failed render'); },
    })).toThrow('Failed render');
  }
  expect(loader.children.filter(child => Module._cache[child.filename] !== child)).toHaveLength(0);
  expect(Object.keys(Module._cache)).toEqual(keys);
});

test('preserves a render error when the failed mount has no host child to read', () => {
  expect(() => captureReleaseTrace({
    component() { throw new Error('Failed render'); },
    read: ([node]) => ({ value: node.props.value }),
  })).toThrow('Failed render');
});

test('the terminal drain includes work queued directly after an explicit drain', () => {
  let increment;
  const { rows } = captureReleaseTrace({
    component(React) {
      const [value, add] = React.useReducer(n => n + 1, 0);
      increment = add;
      return React.createElement('count', { value });
    },
    read: ([node]) => ({ value: node.props.value }),
    steps(s) {
      s.drain();
      increment();
    },
  });
  expect(rows.at(-1)).toMatchObject({ kind: 'drained', value: 1 });
});

test.each(['main', 'release'])('store, strict replay, hook schedules and boundary captures on %s', source => {
  const run = spawnSync(process.execPath, ['kit/capture-fixtures.mjs', source], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8', timeout: 30_000,
  });
  expect(run.status, run.stderr).toBe(0);
  const { hooks, captures } = JSON.parse(run.stdout);
  expect(hooks.map(hook => hook.name)).toEqual(['observer', 'useObservable', 'useObserve', 'For']);
  expect(captures[0].strict[0].gap).toEqual([1]);
  expect(captures[0].reconnect[0].gap).toEqual([1]);
  expect(captures[0].reconnect.at(-1)).toMatchObject({snapshot: 1, text: 'after', kind: 'drained'});
  for (const capture of captures) {
    expect(capture.transition[1]).toMatchObject({ pending: true, text: 'draft' });
    expect(capture.outcomes).toHaveLength(6);
    expect(capture.store.at(-1)).toMatchObject({ snapshot: 1, text: 'after', kind: 'drained' });
  }
}, 30_000);

test('snapshot recording uses only published hooks, keeps falsy values and ignores user overrides', () => {
  const subscribe = () => () => {};
  let replace;
  const { rows } = captureReleaseTrace({
    component(R) {
      const [state, set] = R.useState(false);
      replace = set;
      const returned = R.useSyncExternalStore(subscribe, () => state);
      return R.createElement('item', null, String(returned));
    },
    steps(s) {
      s.dispatch('transition', () => replace('aborted'));
      s.yield();
      s.dispatch('sync', () => replace(0));
    },
    read: () => ({ text: 'wrong', snapshot: 'wrong', kind: 'wrong', snapshots: ['wrong'] }),
  });
  expect(rows[0]).toMatchObject({ snapshot: false, snapshots: [false], text: 'false' });
  expect(rows.at(-1)).toMatchObject({ snapshot: 0, snapshots: [0], text: '0', kind: 'drained' });
  expect(rows.every(row => row.snapshot !== 'aborted')).toBe(true);
});

test('a recorder must actually reach its requested replay window and drain asynchronous work', async () => {
  const { captureReleaseTraceAsync, checkHookOrder } = await import('./release-capture.mjs');
  const options = { strict: true, onReplayGap() {}, component: () => null };
  expect(() => captureReleaseTrace(options)).toThrow(/development StrictMode/);
  expect(() => captureReleaseTrace({ ...options, mode: 'development' })).toThrow(/Missing replay/);
  const original = console.error;
  const bad = checkHookOrder({ component() { throw new Error('hook fixture failed'); } });
  expect(bad.pass).toBe(false);
  expect(console.error).toBe(original);
  const promise = new Promise(() => {});
  const suspended = {
    maxRounds: 3,
    component(R) {
      const Read = () => R.use(promise);
      return R.createElement(R.Suspense, { fallback: 'waiting' }, R.createElement(Read));
    },
  };
  await expect(captureReleaseTraceAsync(suspended)).rejects.toThrow(/pending work/);
  const result = await captureReleaseTraceAsync({ ...suspended, allowPending: true });
  expect(result.rows.map(row => row.kind)).toEqual(['frame', 'pending']);
  expect(result.rows.at(-1).text).toBe('waiting');
});

test.each(['main', 'release'])('memoized reader stays recorded until actual unmount on %s', source => {
  const active = new Set();
  const listen = notify => {
    active.add(notify);
    return () => active.delete(notify);
  };
  let Child, update;
  let renders = 0;
  const { rows } = captureReleaseTrace({
    source,
    component(R) {
      Child ??= R.memo(function Reader() {
        renders++;
        return R.useSyncExternalStore(listen, () => 'held');
      });
      const [screen, set] = R.useState(0);
      update = set;
      return R.createElement('pane', null, String(screen), screen < 2 ? R.createElement(Child) : null);
    },
    steps(s) {
      update(1);
      s.drain();
      expect(active.size).toBe(1);
      update(2);
      s.drain();
      expect(active.size).toBe(0);
    },
  });
  expect(renders).toBe(1);
  expect(rows.map(row => [row.text, row.snapshots])).toEqual([
    ['0held', ['held']], ['1held', ['held']], ['1held', ['held']], ['2', []], ['2', []],
  ]);
});

test('a warning unrelated to hook order cannot fail an otherwise stable schedule', async () => {
  const { checkHookOrder } = await import('./release-capture.mjs');
  const result = checkHookOrder({
    component(R) {
      console.error('Unrelated library warning');
      return R.useRef('visible').current;
    },
  });
  expect(result.pass).toBe(true);
  expect(result.diagnostics).toEqual([]);
  expect(result.warnings).toContain('Unrelated library warning');
});
