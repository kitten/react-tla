import { fixtures, claimedOrdinaryFixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { onGestureHost } from '../../tree/l0/root-schedule/host-trace.mjs';

const schedules = new Map([...fixtures, ...claimedOrdinaryFixtures].map(f => [f.id, f]));

export function scheduleEvidence(row, id) {
  const fixture = schedules.get(id);
  const length = op => fixture.steps.filter(step => step.op === op).length;
  const count = (rows, op) => Array.isArray(rows) && rows.length === length(op);
  if (fixture.observeTasks || claimedOrdinaryFixtures.includes(fixture)) {
    if (!count(row.observed, 'microtask') || !row.observed.every(view => view.op === 'microtask')) return false;
  }
  if (!onGestureHost(fixture)) return true;
  return count(row.walks, 'microtask') && row.walks.every(Array.isArray) &&
    (!length('flush') || count(row.flushes, 'flush')) && (!length('slice') || count(row.slices, 'slice'));
}
