// @ref LLP 0142#b11
// @ref LLP 0143#b12
// @ref LLP 0144#b8
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { openPinnedFlightNode } from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { load } = openPinnedFlightNode('.react');
const React = load('react');
const { prefetchDNS } = load('react-dom');
let { renderToPipeableStream } = load('react-server-dom-webpack/server.node');
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
function start(id, hinted, ordinary) {
  const post = Promise.withResolvers();
  const writes = [],
    gate = Promise.withResolvers(),
    initial = Promise.withResolvers();
  const out = new PassThrough(),
    done = finished(out, timeout());
  out.on('data', (b) => writes.push(Buffer.from(b)));
  function hint(k) {
    if (hinted) prefetchDNS('https://' + k + '.' + id + '.invalid');
  }
  function Head() {
    hint('first');
    hint('first');
    return null;
  }
  async function* gen() {
    post.promise.then(() => hint('closed'));
    hint('first');
    hint('second');
    initial.resolve();
    await gate.promise;
    hint('second');
    hint('third');
    yield '';
    hint('fourth');
    yield { value: 1 };
    hint('fifth');
    return 42;
  }
  const same = { x: 1 };
  const value = ordinary ? { a: same, b: [same], later: gate.promise } : gen();
  const root = { h: React.createElement(Head), value };
  renderToPipeableStream(root, {}, { onError: (e) => out.destroy(e) }).pipe(out);
  return { post, writes, done, initial, gate, same, hint };
}
import { readFileSync } from 'node:fs';
import { compileFlightNodeProbe, flightProductionNodeBundlePath } from '../../../../src/flight/shared/node-artifacts.mjs';
const file = flightProductionNodeBundlePath(load, 'server');
const input = readFileSync(file, 'utf8');
const at =
  'function prefetchDNS(href) {\n  if ("string" === typeof href && href) {\n    var request = resolveRequest();';
assert.equal(input.split(at).length, 2);
const ids = new Map(),
  events = [],
  dispatched = [];
function record(request, url, prior) {
  if (!request) {
    dispatched.push(url);
    return;
  }
  if (!ids.has(request)) ids.set(request, ids.size + 1);
  const [, label, site] = url.match(/^https:\/\/([a-z]+)\.([ab])\.invalid$/);
  events.push([site, label, ids.get(request), request.abortableTasks.size, prior]);
}
async function capture(ordinary, hinted, reverse) {
  ids.clear();
  events.length = 0;
  const a = start('a', hinted, ordinary),
    b = start('b', hinted, ordinary);
  await turn();
  await turn();
  assert.equal(a.writes.length, 1);
  assert.equal(b.writes.length, 1);
  for (const req of reverse ? [b, a] : [a, b]) {
    req.gate.resolve(req.same);
    await req.done;
    req.post.resolve();
    await turn();
  }
  return [a, b].map((r) => r.writes);
}
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
if (process.argv[2] === 'stock') {
  const stock = [];
  for (const ordinary of [false, true])
    for (const reverse of [false, true])
      for (const hinted of [false, true]) stock.push(await capture(ordinary, hinted, reverse));
  process.stdout.write(
    JSON.stringify(stock.map((pair) => pair.map((writes) => writes.map((b) => b.toString('base64')))))
  );
  process.exit(0);
}
const stock = JSON.parse(
  execFileSync(process.execPath, ['--conditions=react-server', fileURLToPath(import.meta.url), 'stock'], {
    encoding: 'utf8',
  })
);
renderToPipeableStream = compileFlightNodeProbe(
  file,
  input.replace(at, at + '\nobserve(request,href,request?.hints.has("D|"+href));'),
  record
).renderToPipeableStream;
async function deliver(ordinary, parts, split) {
  const stream = new PassThrough(),
    done = finished(stream, timeout());
  const response = createFromNodeStream(stream, manifest);
  const calls = [],
    samples = [];
  const bad = (e) => {
    throw e;
  };
  response.then((r) => {
    assert.equal(r.h, null);
    calls.push('root');
    if (ordinary) {
      const { a, b, later } = r.value;
      assert.deepEqual(a, { x: 1 });
      assert.equal(b[0], a);
      later.then((item) => {
        assert.equal(item, a);
        calls.push('alias');
      }, bad);
    } else {
      const reader = r.value[Symbol.asyncIterator]();
      for (let i = 0; i < 4; i++) {
        reader.next().then((item) => {
          assert.deepEqual(
            item,
            i === 3 ? { done: true } : { done: i > 1, value: ['', { value: 1 }, 42][i] }
          );
          calls.push(String(i));
        }, bad);
      }
    }
  }, bad);
  for (const part of parts) {
    if (split) {
      let rest = part.toString();
      while (rest.startsWith(':HD')) {
        const end = rest.indexOf('\n') + 1;
        assert(end > 0);
        stream.write(rest.slice(0, end - 1));
        await turn();
        const before = calls.length;
        stream.write('\n');
        await turn();
        assert.equal(calls.length, before);
        rest = rest.slice(end);
      }
      if (rest.startsWith('1:T0,')) {
        stream.write(rest.slice(0, 5));
        await turn();
        samples.push(calls.length);
        stream.write(rest.slice(5, 6));
        await turn();
        samples.push(calls.length);
        rest = rest.slice(6);
      }
      stream.write(rest);
    } else stream.write(part);
    await turn();
  }
  stream.end();
  await done;
  return { calls, samples, dispatch: dispatched.splice(0) };
}
const runs = [];
for (const ordinary of [false, true])
  for (const reverse of [false, true]) {
    let omitted;
    for (const hinted of [false, true]) {
      const pair = await capture(ordinary, hinted, reverse);
      assert.deepEqual(
        pair.map((writes) => writes.map((b) => b.toString('base64'))),
        stock.shift()
      );
      for (const [i, writes] of pair.entries()) {
        const site = ['a', 'b'][i];
        const hints = [];
        const regular = writes.map((b) => {
          const rows = [];
          let rest = b.toString();
          while (rest.startsWith(':HD')) {
            const end = rest.indexOf('\n') + 1;
            const url = JSON.parse(rest.slice(3, end - 1));
            const match = url.match(/^https:\/\/([a-z]+)\.([ab])\.invalid$/);
            assert.equal(match[2], site);
            rows.push(match[1]);
            rest = rest.slice(end);
          }
          hints.push(rows);
          return rest;
        });
        assert.deepEqual(
          regular,
          ordinary
            ? ['0:{"h":null,"value":{"a":{"x":1},"b":["$0:value:a"],"later":"$@1"}}\n', '1:"$0:value:a"\n']
            : ['1:x\n0:{"h":null,"value":"$1"}\n', '1:T0,1:{"value":1}\n2:42\n1:C"$2"\n']
        );
        if (!hinted) omitted = regular;
        else assert.deepEqual(regular, omitted);
        const jobs = events.filter((row) => row[0] === site).map((row) => row.slice(1));
        for (const split of [false, true]) {
          runs.push({
            ordinary,
            owner: i + 1,
            hinted,
            split,
            hints,
            jobs,
            ...(await deliver(ordinary, writes, split)),
          });
        }
      }
    }
  }
for (const r of runs) {
  const site = r.owner === 1 ? 'a' : 'b';
  assert.deepEqual(
    r.dispatch,
    r.hints.flat().map((k) => 'https://' + k + '.' + site + '.invalid')
  );
  delete r.dispatch;
}
const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url), 'TraceHintOwners', []);
const result = await compare(runs);
assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 500));
assert.equal(result.distinctStates, 32);
for (const [name, change] of [
  ['OrdinaryGrants', (r) => r[20].hints[0].push('first')],
  ['OrdinaryGrants', (r) => r[17].calls.pop()],
  ['IteratorGrants', (r) => r[5].samples[0]++],
  ['IteratorGrants', (r) => r[7].samples[1]--],
  ['IteratorGrants', (r) => r[13].calls.reverse()],
  ['HintLifetime', (r) => (r[6].jobs[5][1] = 1)],
  ['HintLifetime', (r) => r[4].jobs.at(-1)[2]++],
  ['HintLifetime', (r) => r[4].hints[1].push('closed')],
  ['HintLifetime', (r) => (r[7].jobs[4][3] = false)],
]) {
  const bad = structuredClone(runs);
  change(bad);
  const failure = await compare(bad);
  assert.equal(failure.status, 'invariant-violation', name);
  assert.equal(failure.violation.name, name);
}
console.log('PASS 16 paired hint captures, 32 deliveries and nine controls');
