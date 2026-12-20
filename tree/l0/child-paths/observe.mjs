import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {hasBuiltReactStamp} from '../../../harness/adapter/load-react.mjs';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';
const [source, mode] = process.argv.slice(2);
assert(['main','release'].includes(source));
assert.equal(mode, process.env.NODE_ENV);
const pin = source === 'main';
if (pin) {
  assertPinnedReactHead();
  assert(hasBuiltReactStamp());
}
const R = createRequire(new URL(pin ? '../../../.react/source/build/node_modules/react/package.json'
  : '../../../harness/package.json', import.meta.url))('react');
if (!pin) assert.equal(R.version, '19.3.1');
const C = R.Children;
const element = key => R.createElement('span', key === null ? {} : {key});
function show(value) {
  if (R.isValidElement(value)) return 'key:' + value.key;
  if (value === null) return 'null';
  const label = {number:'num', bigint:'big', string:'str', boolean:'bool'}[typeof value];
  assert(label);
  return label + ':' + value;
}

function gate(shape) {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  const child = shape === 'lazy' ? R.lazy(() => promise) : promise;
  return {child, promise, reject, resolve(value) {
    resolve(shape === 'lazy' ? {default: value} : value);
  }};
}

async function observe(shape) {
  const repeat = element('same');
  const items = [repeat,false,'x',null,4,6n,element(null),repeat];
  const wrapped = shape === 'iterable' ? {[Symbol.iterator]: () => items.values()}
    : shape === 'lazy' ? R.lazy(() => ({then(f) {f({default: items});}}))
    : shape === 'thenable' ? {status:'fulfilled', value:items, then() {}} : items;
  const tree = [[element(''),element('=:a//b')],wrapped,undefined];
  const seen = [], kept = C.toArray(tree).map(show);
  const mapped = C.map(tree, (value, i) => {
    seen.push([i, show(value)]);
    return [element('a//b:c'),[element(''),null,[element('x/y:z')],'keep'],
      value,false,7,undefined,12n,null,element(''),element('same'),true][i];
  }).map(show);
  const visits = [];
  C.forEach(tree, (v,i) => visits.push([i,show(v)]));
  assert.deepEqual(seen, visits);
  const trace = [{state: {shape,step: 0}}];
  seen.forEach((_, i) => trace.push({state:{step:i+1, seen:seen.slice(0,i+1)}}));
  Object.assign(trace.at(-1).state, {cursor:C.count(tree), kept, mapped});
  if (shape === 'lazy' || shape === 'thenable') {
    const good = gate(shape), bad = gate(shape);
    for (const {child, promise} of [good,bad]) assert.throws(() => C.toArray([child]), e => e === promise);
    trace.push({state:{step:12, resolution:'blocked'}});
    const failure = new Error('child rejection');
    good.resolve(items);
    bad.reject(failure);
    await Promise.allSettled([good.promise,bad.promise]);
    assert.deepEqual(C.toArray([good.child]).map(show), C.toArray([items]).map(show));
    assert.throws(() => C.toArray([bad.child]), e => e === failure);
    trace.push({state:{step:13, resolution:'retry+reject'}});
  } else {
    for (const step of [12,13]) {
      assert.deepEqual(C.toArray(tree).map(show), kept);
      trace.push({state:{step, resolution:'ready'}});
    }
  }
  return trace;
}

// Independent path oracle. An explicit key can be empty. An array edge
// always consumes one local index, including an empty nested array.
function oracle(xs, path = []) {
  return xs.flatMap((x,i) => {
    const segment = x?.key == null ? i.toString(36)
      : '$' + x.key.replaceAll('=', '=0').replaceAll(':', '=2');
    const next = [...path,segment];
    if (Array.isArray(x)) return oracle(x,next);
    return [{input: x == null || typeof x === 'boolean' ? null : x,
      path: '.' + next.join(':')}];
  });
}
function compare(tree) {
  const word = oracle(tree);
  assert.equal(C.count(tree), word.length);
  const visits = [];
  C.forEach(tree, (v,i) => visits.push([i,v]));
  assert.deepEqual(visits, word.map(({input},i) => [i,input]));
  assert.deepEqual(C.toArray(tree).map(show), word.filter(x => x.input !== null)
    .map(x => R.isValidElement(x.input) ? 'key:' + x.path : show(x.input)));
}
const atoms = [null,undefined,false,'',0,1n,element(null),element(''),element('=:/'),[]];
for (const a of atoms) for (const b of atoms) for (const c of atoms) compare([[a,b],[],[c,a]]);
compare(Array(38).fill(element(null)));
compare([[[[[[element('')]]]]]]);
const traces = await Promise.all(['array','iterable','lazy','thenable'].map(observe));
const rejects = structuredClone(traces);
rejects[0][11].state.kept[0] = 'key:.0:0';
rejects[1][11].state.mapped.splice(4,1);
rejects[2][12].state.resolution = 'ready';
rejects[3][11].state.seen[10][0] = 0;
checkObservations('l0/child-paths/ChildPaths', traces, {rejects});
console.log(JSON.stringify(traces));
