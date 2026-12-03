import { expect, test } from 'vitest';
import { instrument } from './probes/transform.mjs';

const source = [
  'function markUpdateLaneFromFiberToRoot(fiber, update, lane) {}',
  'function performWorkOnRoot(root, lanes, forceSync) {}',
  'function commitRoot(root, lanes, updatedLanes) {}',
  'function isRenderConsistentWithExternalStores(finishedWork) { if (!objectIs(getSnapshot(), check)) return !1; }',
  'function checkIfSnapshotChanged(inst) {}',
  'function throwException(root, returnFiber, sourceFiber, value, rootRenderLanes) {}',
  'function attachPingListener(root, wakeable, lanes) {}',
  'function pingSuspendedRoot(root, wakeable, pingedLanes) {}',
  'function resolveRetryWakeable(boundaryFiber, wakeable) {}',
  'function updateReducerImpl(hook, current, reducer) {}',
  'function entangleAsyncAction(transition, thenable) {}',
  'function pingEngtangledActionScope() {}',
].join('\n');

test('instruments the required function entries with their named parameters', () => {
  expect(instrument(source)).toContain('globalThis.__rtlaProbe?.("render-start", {lanes, forceSync});');
  expect(instrument(source)).toContain('globalThis.__rtlaProbe?.("queue-render", {hook, current, renderLanes});');
  expect(instrument(source)).toContain('"store-consistency-sample", {before: check, current: rtlaSnapshot}');
  expect(() => instrument(source.replace('objectIs(getSnapshot(), check)', 'true'))).toThrow('one store consistency comparison');
  expect(instrument(source)).toContain('"transitions-join", {count: currentEntangledPendingCount, lane: currentEntangledLane}');
  expect(instrument(source)).toContain('"transitions-settle", {count: currentEntangledPendingCount, lane: currentEntangledLane}');
  expect(instrument(source)).not.toContain('root-updated');
});

test('fails for missing or ambiguous functions and drifted parameters', () => {
  expect(() => instrument('')).toThrow('expected one function, found 0');
  expect(() => instrument(source + '\n' + source)).toThrow('expected one function, found 2');
  expect(() => instrument(source.replace('forceSync', 'force'))).toThrow('missing parameters forceSync');
});
