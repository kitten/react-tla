import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import Module, { createRequire } from 'node:module';
import { expect, test } from 'vitest';
import { captureReleaseTrace } from '../public/api.mjs';
import { release } from '../harness/adapter/load-react.mjs';

test('the guide captures a passive increment, replays it and rejects a doubled frame', () => {
  const guide = readFileSync(new URL('../llp/0002-using-llp-in-react-tla.guide.md', import.meta.url), 'utf8');
  const input = guide.split('### Capture release commits\n')[1].split("<<'JS'\n")[1].split('\nJS\n')[0];
  const verifyOrigin = `
    import { consumerVerdict } from 'react-tla'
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
    rows: [{ kind: 'frame', value: 0 }, { kind: 'frame', value: 1 }, { kind: 'drained', value: 1 }],
  });
}, 30_000);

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
  expect(rows.at(-1)).toEqual({ kind: 'drained', value: 1 });
});
