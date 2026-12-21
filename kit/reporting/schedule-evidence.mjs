import { isDeepStrictEqual } from 'node:util';
import { fixtures, claimedOrdinaryFixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { onGestureHost } from '../../tree/l0/root-schedule/host-trace.mjs';

const schedules = new Map([...fixtures, ...claimedOrdinaryFixtures].map(f => [f.id, f]));

// These fixtures begin with one ordinary update. A second update either
// batches into sync or claims the transition lane, possibly on another root.
function ordinaryViews(fixture, source) {
  const text = fixture.steps[0].lane;
  const ordinary = text === 'default' ? 32 : 8;
  const views = [];
  let next;
  for (const step of fixture.steps.slice(1)) {
    if (step.op === 'update') next = step;
    else {
      const sync = next?.lane === 'sync';
      const claimed = next?.lane === 'concurrent';
      const promoted = claimed && source === 'main';
      const other = claimed && next.root === 'r2';
      const lanes1 = (sync || promoted ? 0 : ordinary) | (claimed && !other ? 256 : 0);
      const lanes2 = other ? 256 : 0;
      views.push({
        op: 'microtask', root: step.root ?? 'r1',
        // A cancelled mock callback can leave pending work after its node clears.
        pending: Number(!sync || views.length > 0),
        log: sync ? 'r1:parent|r1:r1' : promoted ? 'r1:parent|r1:' + text : '',
        task1: Boolean(lanes1), task2: Boolean(lanes2), lanes1, lanes2,
      });
    }
  }
  return views;
}

export function scheduleEvidence(row, id) {
  const fixture = schedules.get(id);
  const length = op => fixture.steps.filter(step => step.op === op).length;
  const count = (rows, op) => Array.isArray(rows) && rows.length === length(op);
  if (fixture.observeTasks || claimedOrdinaryFixtures.includes(fixture)) {
    if (!isDeepStrictEqual(row.observed, ordinaryViews(fixture, row.source))) return false;
  } else if (row.observed !== undefined) return false;
  if (!onGestureHost(fixture)) return true;
  return count(row.walks, 'microtask') && row.walks.every(Array.isArray) &&
    (!length('flush') || count(row.flushes, 'flush')) && (!length('slice') || count(row.slices, 'slice'));
}
