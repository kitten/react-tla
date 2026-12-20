// @ref LLP 0164#b14
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate as turn } from 'node:timers/promises';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  openPinnedFlightNode,
  flightProductionNodeBundlePath,
  compileFlightNodeProbe,
} from '../../../../src/flight/shared/node-artifacts.mjs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
const { load } = openPinnedFlightNode('.react');
const React = load('react');
const native = process.argv[2] === 'stock';
let inspect;
function probe() {
  const file = flightProductionNodeBundlePath(load, 'server');
  let js = readFileSync(file, 'utf8');
  const start = js.indexOf('function createTaskWithID(');
  const end = js.indexOf('\n}', start);
  const part = js.slice(start, end);
  const point = 'request.pendingChunks++;';
  assert.equal(part.split(point).length, 2);
  js =
    js.slice(0, start) +
    part.replace(
      point,
      'observe("task",model,id,request.pendingChunks);' +
        point +
        'observe("pending",model,id,request.pendingChunks,creatorUnit?.id);'
    ) +
    js.slice(end);
  const anchor = 'function recordUnitReference(unit, row) {';
  assert.equal(js.split(anchor).length, 2);
  js = js.replace(anchor, anchor + 'observe("reference",unit?.id,row);');
  return compileFlightNodeProbe(file, js, (...args) => inspect(...args));
}
const { renderToPipeableStream } = native ? load('react-server-dom-webpack/server.node') : probe();
const { createFromNodeStream } = load('react-server-dom-webpack/client.node');
const manifest = { moduleMap: {}, serverModuleMap: {}, moduleLoading: null };
const timeout = () => ({ signal: AbortSignal.timeout(5000) });
async function capture(layout, ledger, first) {
  const p = Promise.withResolvers(),
    q = Promise.withResolvers();
  const v = p.promise;
  const tasks = [],
    refs = [];
  let before;
  inspect = (event, arg, id, pending, creator) => {
    if (event === 'reference') {
      refs.push([arg, id]);
      return;
    }
    if (arg !== v) return;
    if (event === 'task') before = pending;
    else tasks.push([id, pending - before, creator]);
  };
  const twin = { left: v, right: [v] };
  const together = new Map([
    ['left', v],
    ['right', [v]],
  ]);
  const model = [
    { twin },
    { list: together },
    { other: q.promise },
    { direct: v, list: together, other: q.promise },
  ][layout];
  const wrapper = ledger ? React.captureLedgers(model, [React.createBitLedger()]) : null;
  const root = ledger ? { view: wrapper.data, total: wrapper.ledgers[0] } : model;
  const output = new PassThrough(),
    writes = [],
    done = finished(output, timeout());
  output.on('data', (b) => writes.push(Buffer.from(b)));
  renderToPipeableStream(root, {}, { onError: (e) => output.destroy(e) }).pipe(output);
  await turn();
  await turn();
  const settle = [() => p.resolve({ delivered: 42 }), () => q.resolve(twin)];
  settle[first]();
  await turn();
  await turn();
  settle[1 - first]();
  await done;
  return { parts: writes.map((b) => b.toString()), tasks, refs };
}
const cases = [];
for (let layout = 0; layout < 4; layout++)
  for (const ledger of [false, true])
    for (const first of layout === 3 ? [0, 1] : [layout === 2 ? 1 : 0]) cases.push([layout, ledger, first]);
async function replay(parts, layout, ledger, after) {
  const input = new PassThrough(),
    done = finished(input, timeout());
  const response = createFromNodeStream(input, manifest);
  const read = (h) => new Promise((ok, fail) => h.then(ok, fail));
  const demand = async () => {
    const root = await read(response);
    const model = ledger ? root.view : root;
    const handles = [];
    if (layout === 3) handles.push(model.direct);
    if (layout === 1 || layout === 3) {
      assert(model.list instanceof Map);
      assert.deepEqual([...model.list.keys()], ['left', 'right']);
      handles.push(model.list.get('left'), model.list.get('right')[0]);
    }
    if (layout !== 1) {
      const holder = layout === 0 ? model.twin : await read(model.other);
      handles.push(holder.left, holder.right[0]);
    }
    const answers = await Promise.all(handles.map(read));
    assert.deepEqual(answers[0], { delivered: 42 });
    const total = ledger ? await read(root.total) : false;
    return {
      aliases: handles.map((h) => h === handles[0]),
      results: answers.map((a) => a === answers[0]),
      total,
    };
  };
  const early = after ? null : demand();
  for (const part of parts) {
    input.write(part);
    await turn();
  }
  input.end();
  await done;
  return early ?? demand();
}
if (native) {
  const outputs = [];
  for (const spec of cases) outputs.push((await capture(...spec)).parts);
  process.stdout.write(JSON.stringify(outputs));
} else {
  const stock = JSON.parse(
    execFileSync(process.execPath, ['--conditions=react-server', fileURLToPath(import.meta.url), 'stock'])
  );
  const traces = [];
  for (const [layout, ledger, first] of cases) {
    const { parts, tasks, refs } = await capture(layout, ledger, first);
    assert.deepEqual(parts, stock.shift());
    const lines = parts.join('').trimEnd().split('\n');
    const edges = lines
      .filter((l) => /^\d:F/.test(l))
      .map((l) => [Number(l[0]), ...JSON.parse(l.slice(3)).map(Number)]);
    const models = lines.filter((l) => /^\d:[{[]/.test(l)).map((l) => [Number(l[0]), JSON.parse(l.slice(2))]);
    const ids = models.filter(([, v]) => v.delivered === 42).map(([id]) => id);
    assert.equal(ids.length, 1);
    const visits = [];
    const p = ids[0];
    for (const [holder, v] of models)
      for (const m of JSON.stringify(v).matchAll(/"\$@(\d+)"/g)) if (Number(m[1]) === p) visits.push(holder);
    for (const after of [false, true]) {
      const result = await replay(parts, layout, ledger, after);
      traces.push({ layout, ledger, tasks, refs, edges, p, visits, ...result });
    }
  }
  const compare = traceCheck(
    new URL('../../../../tree/l4/flight-wire/', import.meta.url),
    'TraceSharedPromise',
    []
  );
  const result = await compare(traces);
  assert.equal(result.status, 'success', JSON.stringify(result).slice(0, 370));
  assert.equal(result.distinctStates, 64);
  for (const [name, change] of [
    ['FirstVisit', (r) => r[0].tasks.push(r[0].tasks[0])],
    ['FirstVisit', (r) => r[1].tasks[0][1]++],
    ['FirstVisit', (r) => (r[18].tasks[0][2] = 5)],
    ['FirstVisit', (r) => r[16].visits.pop()],
    ['LedgerReferences', (r) => r[17].edges.push([5, 4])],
    ['LedgerReferences', (r) => (r[19].total = true)],
    ['SharedReads', (r) => (r[8].aliases[1] = false)],
    ['SharedReads', (r) => r[13].results.pop()],
  ]) {
    const bad = structuredClone(traces);
    change(bad);
    const failure = await compare(bad);
    assert.equal(failure.status, 'invariant-violation', name);
    assert.equal(failure.violation.name, name);
  }
  console.log('PASS ten shared Promise schedules, twenty readers, 64 states and eight controls');
}
