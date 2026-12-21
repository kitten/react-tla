// @ref LLP 0328#b8
// @ref LLP 0328#b9
// @ref LLP 0328#b10
import { traceCheck } from '../../../src/models/replay/trace-check.mjs';
import assert from 'node:assert/strict';
import { checkInspection, rootPacket, backendFixture, connect, fiberHost, turn } from './backend-fixture.mjs';

const { backend, hook } = await backendFixture();
const { root, render, flush } = fiberHost();
const a = root();
const b = root();
render(a, 'one');
render(b, 'two');

const reads = [];
const profiles = [];
const statuses = [];
const batches = [];
const take = (session, type) =>
  session.messages.filter((message) => message.event === type).map((m) => m.payload);
function oneSince(session, before, type) {
  const received = take(session, type).slice(before);
  assert.equal(received.length, 1, type);
  return received[0];
}
async function inspect(session, id, removed = false) {
  const requestID = reads.length + 1;
  const before = take(session, 'inspectedElement').length;
  await session.send('inspectElement', { id, rendererID: 1, requestID, path: null, forceFullData: true });
  const response = oneSince(session, before, 'inspectedElement');
  checkInspection(response, requestID, id, removed);
  if (removed) {
    const live = { ...response, type: 'full-data', value: { id, props: { data: { label: 'not-found' } } } };
    assert.throws(() => checkInspection(live, requestID, id, true), assert.AssertionError);
  }
  const label = response.type === 'full-data' ? response.value.props.data.label : response.type;
  reads.push([id, label]);
}
async function edit(session, id, value) {
  const before = take(session, 'overrideProps').length;
  await session.send('overrideValueAtPath', { rendererID: 1, id, type: 'props', path: ['label'], value });
  flush();
  const reply = oneSince(session, before, 'overrideProps');
  assert.deepEqual(reply, { rendererID: 1, id, path: ['label'], value, wasForwarded: true });
}
function recording(data) {
  assert.equal(data.rendererID, 1);
  return data.dataForRoots.map(({ rootID, commitData }) => {
    assert(Array.isArray(commitData));
    for (const commit of commitData) {
      assert.deepEqual(commit?.updaters?.map((updater) => updater.id), [rootID]);
      assert.deepEqual(commit.changeDescriptions.map(([id, change]) => [id, change.props]), [[rootID + 1, ['label']]]);
    }
    return [rootID, commitData.length];
  });
}
async function record(session, target, label) {
  await session.send('startProfiling', { recordChangeDescriptions: true });
  render(target, label);
  await session.send('stopProfiling');
  const before = take(session, 'profilingData').length;
  await session.send('getProfilingData', { rendererID: 1 });
  const data = oneSince(session, before, 'profilingData');
  profiles.push(recording(data));
  const other = structuredClone(data);
  other.dataForRoots[0].commitData[0].updaters[0].id++;
  assert.throws(() => recording(other), assert.AssertionError);
  other.dataForRoots[0].commitData = [null];
  assert.throws(() => recording(other), assert.AssertionError);
}
async function open() {
  const session = connect(backend);
  await turn();
  assert.equal(take(session, 'backendInitialized').length, 1);
  const packets = take(session, 'operations');
  batches.push(packets.map((batch) => rootPacket(batch, 'initial').slice(0, 2)));
  assert.throws(() => rootPacket(packets[0].slice(0, 2), 'initial'), assert.AssertionError);
  return session;
}

const first = await open();
await inspect(first, 2);
await inspect(first, 5);
await edit(first, 2, 'changed');
assert.equal(a.current.child.memoizedProps.label, 'changed');
assert.equal(b.current.child.memoizedProps.label, 'two');
await inspect(first, 2);
await inspect(first, 5);
await record(first, a, 'profile');
render(a, 'outside');
await record(first, b, 'after');
statuses.push(...take(first, 'profilingStatus'));
render(a, null);
await turn();
const warnings = [];
const warn = console.warn;
try {
  console.warn = (...args) => warnings.push(args);
  await edit(first, 2, 'removed');
  await inspect(first, 2, true);
} finally {
  console.warn = warn;
}
assert.deepEqual(
  warnings,
  Array.from({ length: 2 }, () => ['Could not find DevToolsInstance with id "2"'])
);
assert.equal(a.current.child, null);
first.disconnect();
const before = first.messages.length;
// An explicit operation on the hook tests the subscription in isolation.
hook.emit('operations', [1, 4, 0]);
await turn();
const forwarded = first.messages.length - before;
// The captured onSubscribe callback is still callable without a shutdown.
await inspect(first, 5);
await first.send('shutdown');
assert.equal(hook.reactDevtoolsAgent, null);
const after = first.messages.length;
await first.send('inspectElement', { id: 5, rendererID: 1, requestID: 99, path: null, forceFullData: true });
const second = await open();
await inspect(second, 5);
await inspect(second, 8);
assert.equal(b.current.child.memoizedProps.label, 'after');
await edit(second, 5, 'stale');
assert.equal(a.current.child, null);
assert.equal(b.current.child.memoizedProps.label, 'stale');
await inspect(second, 8);
render(b, null);
await turn();
await second.send('shutdown');
const oldMessages = first.messages.length - after;
const observation = { batches, reads, profiles, statuses, forwarded, oldMessages };
const compare = traceCheck(new URL('./', import.meta.url), 'TraceBackendSession', []);
const result = await compare(observation);
assert.equal(result.status, 'success', JSON.stringify(result));
assert.equal(result.distinctStates, reads.length + 1);
for (const [property, edit] of [
  ['Connection', (sample) => sample.batches[1].push([1, 4])],
  ['Connection', (sample) => sample.forwarded++],
  ['Connection', (sample) => sample.oldMessages++],
  ['Inspections', (sample) => (sample.reads[3][1] = 'changed')],
  ['Inspections', (sample) => (sample.reads[4][1] = 'removed')],
  ['Inspections', (sample) => (sample.reads.at(-1)[1] = 'after')],
  ['Recording', (sample) => sample.profiles[1].push([1, 1])],
  ['Recording', (sample) => sample.statuses.pop()],
]) {
  const bad = structuredClone(observation);
  edit(bad);
  const rejected = await compare(bad);
  assert.equal(rejected.status, 'invariant-violation');
  assert.equal(rejected.violation.name, property);
}
console.log('PASS two backend connections, nine reads, two recordings and eight altered observations');
console.log('Observed prior-ID edit on the surviving root after reconnect');
