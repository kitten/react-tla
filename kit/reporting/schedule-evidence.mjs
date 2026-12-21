import { isDeepStrictEqual } from 'node:util';
import { fixtures, claimedOrdinaryFixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { onGestureHost, schedulerRenders, validView } from '../../tree/l0/root-schedule/host-trace.mjs';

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

// The gesture host saves each walk, but only the complete scheduler views
// include pending, sameTask and the scheduler/drain split. Do not reconstruct
// dropped-update positions or a microtask pending bit that was never saved.
function gestureEvidence(row, fixture) {
  const known = new Map([['r1', new Set(['mounted'])], ['r2', new Set(['mounted'])]]);
  const last = { r1: 'mounted', r2: 'mounted' };
  const masks = { r1: 0, r2: 0 };
  const lanes = { blocking: 8, default: 32, gesture: 64, concurrent: 0x3ff00, sync: 2 };
  const validTask = (root, bits, task) =>
    Number.isInteger(bits) && bits >= 0 && bits <= masks[root] && (bits & ~masks[root]) === 0 &&
    typeof task === 'boolean' && (!task || bits !== 0);

  function renders(log) {
    const result = schedulerRenders(log, known);
    if (!result) return -1;
    let gestures = 0;
    for (const [i, root] of result.events.entries()) {
      if (root === 'gesture') {
        if (!(masks.r1 & lanes.gesture)) return -1;
        gestures++;
      } else last[root] = result.vals[i];
    }
    return gestures;
  }

  let micro = 0, flush = 0, slice = 0;
  let canDrop = true;
  for (const step of fixture.steps) {
    const root = step.root ?? 'r1';
    if (step.op === 'update') {
      masks[root] |= lanes[step.lane];
      const value = step.lane === 'sync' ? 'discrete'
        : step.lane === 'concurrent' ? step.text ?? 'transition' : step.lane;
      if (step.lane !== 'gesture') known.get(root).add(value);
      if (step.lane === 'gesture' || step.lane === 'concurrent' || value !== last[root]) canDrop = false;
      continue;
    }
    if (step.op === 'microtask') {
      const walks = row.walks[micro++];
      if (!Array.isArray(walks) || (!walks.length && !canDrop)) return false;
      let started = false;
      for (const [index, walk] of walks.entries()) {
        if (!validTask('r1', walk?.r1?.lanes, walk?.r1?.task) || !validTask('r2', walk?.r2?.lanes, walk?.r2?.task) ||
            !Array.isArray(walk.log) || walk.log.some(entry => typeof entry !== 'string' || !entry || entry.includes('|')) ||
            (index && walk.log.some(entry => !entry.startsWith('r1:gesture:'))) ||
            typeof walk.gesture !== 'boolean' || renders(walk.log.join('|')) !== Number(walk.gesture) ||
            (walk.gesture && (started || !(walk.r1.lanes & lanes.gesture)))) return false;
        started ||= walk.gesture;
      }
      if (micro === row.walks.length && fixture.expect?.rendered !== undefined) {
        const { rendered, gesture, roots } = fixture.expect;
        const log = walks.flatMap(walk => walk.log);
        if (Boolean(log.length) !== rendered || (gesture !== undefined && started !== gesture) ||
            roots?.some(id => !log.some(entry => entry.startsWith(id + ':')))) return false;
      }
    } else {
      const view = step.op === 'flush' ? row.flushes[flush++] : row.slices[slice++];
      if (!validView(view, step.op, root) ||
          !validTask('r1', view.lanes1, view.task1) || !validTask('r2', view.lanes2, view.task2) ||
          (!view.pending && (view.task1 || view.task2)) ||
          typeof view.schedulerLog !== 'string' || typeof view.drainLog !== 'string' ||
          [view.schedulerLog, view.drainLog].filter(Boolean).join('|') !== view.log) return false;
      const scheduler = renders(view.schedulerLog);
      const drain = renders(view.drainLog);
      if (scheduler < 0 || drain < 0 || view.schedulerGesture !== scheduler || view.gesture !== scheduler + drain) return false;
      if (step.op === 'flush') {
        if (view.pending || view.sameTask !== undefined) return false;
      } else if (typeof view.sameTask !== 'boolean' || (view.sameTask && !(root === 'r1' ? view.task1 : view.task2))) return false;
    }
    canDrop = true;
  }
  return true;
}

export function scheduleEvidence(row, id) {
  const fixture = schedules.get(id);
  if (!fixture) return false;
  if (fixture.observeTasks || claimedOrdinaryFixtures.includes(fixture)) {
    if (!isDeepStrictEqual(row.observed, ordinaryViews(fixture, row.source))) return false;
  } else if (row.observed !== undefined) return false;
  const raw = onGestureHost(fixture);
  for (const [op, field] of [['microtask', 'walks'], ['flush', 'flushes'], ['slice', 'slices']]) {
    const size = raw ? fixture.steps.filter(step => step.op === op).length : 0;
    if (size || (raw && field === 'walks')) {
      if (!Array.isArray(row[field]) || row[field].length !== size) return false;
    } else if (row[field] !== undefined) return false;
  }
  return !raw || gestureEvidence(row, fixture);
}
