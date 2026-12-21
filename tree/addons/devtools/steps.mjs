// @ref LLP 0328#b19
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { loadHook } from './load-hook.mjs';

const compare = traceCheck(new URL('./', import.meta.url), 'TraceHookSteps', ['DevToolsHook']);
const settings = new Promise(() => {});
for (const mode of ['development', 'production']) {
  let outputs, items;
  const install = loadHook(mode, (hook, id, renderer) => {
    if (!renderer.ok) return undefined;
    function send(kind, item) {
      outputs.push({ kind, id, item: items.get(item), members: members(hook, id) });
    }
    return {
      handleCommitFiberRoot: (r) => send('commit', r),
      handlePostCommitFiberRoot: (r) => send('post', r),
      handleCommitFiberUnmount: (r) => send('unmount', r),
    };
  });
  function members(hook, id) {
    return Array.from(hook.getFiberRoots(id), (x) => items.get(x)).sort();
  }
  function snapshot(hook) {
    return {
      count: hook.renderers.size,
      attached: [...hook.rendererInterfaces.keys()],
      unsupported: hook.hasUnsupportedRendererAttached,
      roots: [1, 2].map((id) => members(hook, id)),
    };
  }
  function replay(word, override) {
    const hook = install({}, [], settings);
    const roots = { a: { current: {} }, b: { current: {} } };
    items = new Map([
      [roots.a, 'a'],
      [roots.b, 'b'],
    ]);
    for (const [index, { kind, id, item, flag }] of word.entries()) {
      outputs = [];
      const root = roots[item];
      if (kind === 'inject')
        assert.equal(
          hook.inject({ version: '19.0.0', bundleType: mode === 'development' ? 1 : 0, ok: flag }),
          id
        );
      else if (kind === 'commit') {
        root.current.memoizedState = index === word.length - 1 && override
          ? override.memoizedState : { element: flag ? {} : null };
        hook.onCommitFiberRoot(id, root, 3);
      } else if (kind === 'post') hook.onPostCommitFiberRoot(id, root);
      else hook.onCommitFiberUnmount(id, root);
    }
    return snapshot(hook);
  }
  function* inputs(n) {
    if (n < 2) for (const flag of [true, false]) yield { kind: 'inject', id: n + 1, item: '', flag };
    for (let id = 1; id <= n; id++)
      for (const item of ['a', 'b']) {
        for (const flag of [false, true]) yield { kind: 'commit', id, item, flag };
        for (const kind of ['post', 'unmount']) yield { kind, id, item, flag: false };
      }
  }
  const words = [],
    states = [],
    ids = new Map();
  function intern(word, state) {
    const key = JSON.stringify(state);
    if (!ids.has(key)) {
      words.push(word);
      states.push({ state, steps: [] });
      ids.set(key, states.length);
    }
    return ids.get(key);
  }
  intern([], replay([]));
  for (const [index, word] of words.entries()) {
    const node = states[index];
    for (const event of inputs(node.state.count)) {
      const next = word.concat(event);
      const target = intern(next, replay(next));
      node.steps.push({ event, target, outputs });
    }
  }
  assert.equal(states.length, 73);
  assert.equal(
    states.reduce((n, s) => n + s.steps.length, 0),
    1106
  );
  const result = await compare(states);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 470));
  assert.equal(result.distinctStates, 73);
  // Retain the incoming edge as history and compare every legal continuation.
  let pairs = 0, variants = 0;
  for (const [index, node] of states.entries())
    for (const edge of node.steps) {
      // B2 distinguishes nullish values from falsy React children. Exercise
      // both an absent state and an absent element for each prior root set.
      if (edge.event.kind === 'commit') {
        const alternatives = edge.event.flag
          ? [{ element: false }, { element: 0 }, { element: '' }]
          : [null, undefined, { element: undefined }];
        for (const memoizedState of alternatives) {
          const reached = replay(words[index].concat(edge.event), { memoizedState });
          assert.deepEqual(reached, states[edge.target - 1].state);
          assert.deepEqual(outputs, edge.outputs);
          variants++;
        }
      }
      for (const step of states[edge.target - 1].steps) {
        const reached = replay(words[index].concat(edge.event, step.event));
        assert.deepEqual(reached, states[step.target - 1].state);
        assert.deepEqual(outputs, step.outputs);
        pairs++;
      }
    }
  const unmount = (node) => node.steps.find(({ event }) => event.kind === 'unmount' && event.item === 'a');
  for (const [name, change] of [
    ['HookInputs', (r) => r.push(r[1])],
    ['HookInputs', (r) => r[0].state.roots.push(['a'])],
    ['HookInputs', (r) => r[1].state.attached.push(1)],
    ['HookInputs', (r) => r.find(n => n.state.roots[0].includes('a')).state.roots[0].push('a')],
    ['HookStep', (r) => (r[0].steps[0].target = 0)],
    ['HookStep', (r) => r[1].steps[3].outputs[0].members.push('a')],
    ['HookInputs', (r) => r[1].steps.pop()],
    ['HookInputs', (r) => (r[2].steps[0] = r[2].steps[1])],
    ['HookStep', (r) => (r[0].steps[1].target = r[0].steps[0].target)],
    ['HookStep', (r) => (r[1].steps[3].target = 2)],
    ['HookStep', (r) => (r[1].steps[3].outputs[0].members = [])],
    ['HookStep', (r) => (unmount(r[1]).outputs = [])],
    ['HookStep', (r) => (unmount(r[2]).outputs = unmount(r[1]).outputs)],
  ]) {
    const bad = structuredClone(states);
    change(bad);
    const failure = await compare(bad);
    assert.equal(failure.status, 'invariant-violation', name);
    assert.equal(failure.violation.name, name);
  }
  assert.equal(variants, 1632);
  assert.equal(pairs, 17300);
  assert.equal(Math.max(...words.map((w) => w.length)), 6);
  console.log(
    'PASS',
    mode,
    states.length,
    'hook projections,',
    pairs,
    'two-call continuations and thirteen controls'
  );
}
