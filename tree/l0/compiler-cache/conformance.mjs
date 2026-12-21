import assert from 'node:assert/strict';
import {checkTraceCursor} from '../../../kit/replay-validation.mjs';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const tla = readFileSync(new URL('CompilerCache.tla', import.meta.url), 'utf8');
const fixture = {
  main: createRequire(new URL('../../../.react/source/build/node_modules/react/package.json', import.meta.url)),
  release: createRequire(new URL('../../../harness/package.json', import.meta.url)),
};
const row = values => `<<${values.join(', ')}>>`;

async function accepts(observations) {
  const actions = observations.flatMap(({a, b, first, second, published}) => [
    'Begin /\\ UNCHANGED left',
    `Read(1, ${a}) /\\ reported' = ${row(first)}`,
    `Read(2, ${b}) /\\ reported' = ${row(second)}`,
    published ? 'Commit' : 'Discard',
  ]);
  const result = await check({
    source: `---- MODULE CompilerReplay ----
EXTENDS CompilerCache
VARIABLE pos
ReplayInit == InitWith(FALSE, 2) /\\ pos = 0
ReplayNext ==
  /\\ pos < ${actions.length} /\\ pos' = pos + 1
  /\\ CASE ${actions.map((action, i) => `pos = ${i} -> (${action})`).join('\n          [] ')}
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars,pos>>
NeverAccepted == pos < ${actions.length}
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Inputs = {} SlotCount = 0 Policies = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'CompilerCache' ? tla : undefined,
  });
  if (result.status === 'success') return false;
  checkTraceCursor(result, { rows: actions.length, start: 0, cursor: 'pos' });
  return true;
}

export async function observeCompilerCache(variant) {
  const {react, reconciler, root, sync, flush, host} = classHost(variant);
  const {createElement: h, Suspense, use} = react;
  const {c} = fixture[variant.source]('react/compiler-runtime');
  const sentinel = Symbol.for('react.memo_cache_sentinel');
  const pending = new Promise(() => {});
  const observations = [];
  function Child({blocked, a}) {
    if (blocked) use(pending);
    return h('cache-result', {value: a});
  }
  function Subject({a, b, blocked}) {
    const left = c(2);
    const right = c(2);
    const normalize = values => {
      assert.equal(values.length, 2);
      return Array.from(values, value => value === sentinel ? 0 : value);
    };
    observations.push({a, b, first: normalize(left), second: normalize(right), published: !blocked});
    if (left[0] !== a) {
      left[0] = a;
      left[1] = a * 10;
    }
    if (right[0] !== b) {
      right[0] = b;
      right[1] = b * 10;
    }
    return h(Child, {blocked, a: left[1] + right[1]});
  }
  const render = (a, b, blocked) => reconciler.updateContainer(
    h(Suspense, {fallback: null}, h(Subject, {a, b, blocked})), root, null, null);
  render(1, 2, false);
  flush();
  assert.equal(host.container.children[0].props.value, 30);
  react.startTransition(() => render(2, 1, true));
  flush();
  assert.equal(observations.length, 2);
  assert.equal(host.container.children[0].props.value, 30);
  sync(() => render(2, 2, false));
  flush();
  assert.equal(host.container.children[0].props.value, 40);
  assert.ok(observations.length >= 3);
  const frames = observations.slice(0, 3);
  assert.ok(await accepts(frames), `Compiler cache trace rejected ${JSON.stringify(frames)}`);
  const changed = [frames[0], frames[1], {...frames[2], first: [2, 20]}];
  assert.equal(await accepts(changed), false);
  return frames;
}
