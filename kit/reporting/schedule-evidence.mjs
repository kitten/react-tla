import { expectedGesture } from '../../tree/l0/root-schedule/gesture-expectations.mjs';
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

// A single first update has no prior queue or detached callback. Its walk
// and first scheduler checkpoint can be predicted directly from its lane.
function initialTurn(row, [update, drain, turn]) {
  if (update?.op !== 'update' || drain?.op !== 'microtask') return true;
  const { lane, root = 'r1' } = update;
  const sync = lane === 'sync';
  const gesture = lane === 'gesture';
  const transition = lane === 'concurrent';
  const bits = { default: 32, blocking: 8, concurrent: 256, gesture: 64, sync: 0 }[lane];
  const text = sync ? 'discrete' : transition ? update.text ?? 'transition' : lane;
  const log = gesture ? 'r1:gesture:mounted' : (root === 'r1' ? 'r1:mounted:' : 'r2:') + text;
  const task = { lanes: bits, task: !sync };
  const idle = { lanes: 0, task: false };
  const walk = { gesture: false, log: sync ? [log] : [],
    r1: root === 'r1' ? task : idle, r2: root === 'r2' ? task : idle };
  const walks = sync ? [walk, { ...walk, log: [] }] : [walk];
  if (!isDeepStrictEqual(row.walks[0], walks)) return false;
  if (turn?.op !== 'slice' && turn?.op !== 'flush') return true;
  const slice = turn.op === 'slice';
  const target = turn.root ?? 'r1';
  const yielded = transition && slice && !turn.untilPaint;
  const remaining = yielded || gesture ? bits : 0;
  const schedulerLog = sync ? '' : log;
  return isDeepStrictEqual(slice ? row.slices[0] : row.flushes[0], {
    op: turn.op, root: target, pending: Number(transition && slice), log: schedulerLog,
    task1: yielded && root === 'r1', task2: yielded && root === 'r2',
    lanes1: root === 'r1' ? remaining : 0, lanes2: root === 'r2' ? remaining : 0,
    schedulerLog, drainLog: '', gesture: Number(gesture), schedulerGesture: Number(gesture),
    ...(slice ? { sameTask: yielded && root === target } : {}),
  });
}

function finalGesture(row, fixture) {
  const expected = expectedGesture(fixture);
  if (!expected) return true;
  const walks = row.walks.at(-1);
  const last = walks.at(-1);
  if (!last || walks.findIndex(walk => walk.gesture) + 1 !== expected.walk ||
      last.r1.task !== expected.task1 || last.r2.task !== expected.task2 ||
      (expected.lanes !== undefined && last.r2.lanes !== expected.lanes) ||
      (expected.lanes1 !== undefined && last.r1.lanes !== expected.lanes1) ||
      (expected.log !== undefined && walks.flatMap(walk => walk.log).join('|') !== expected.log)) return false;
  if (fixture.gestureTaskOrder || fixture.id === 'gesture-suspends-transition-task') {
    const detached = !fixture.steps.some(step => step.lane === 'sync');
    const lastLane = fixture.steps.findLast(step => step.lane && step.lane !== 'gesture').lane;
    const value = lastLane === 'concurrent' ? 'transition' : lastLane;
    const flush = row.flushes.at(-1);
    const log = detached ? 'r1:mounted:' + value + '|r1:gesture:' + value : '';
    return flush.schedulerLog === log && flush.drainLog === '' && flush.lanes1 === (detached ? 64 : 320);
  }
  return true;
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
            (index === walks.length - 1) !== (walk.log.length === 0) ||
            (index && walk.log.some(entry => !entry.startsWith('r1:gesture:'))) ||
            typeof walk.gesture !== 'boolean' || renders(walk.log.join('|')) !== Number(walk.gesture) ||
            (walk.gesture && (started || !(walk.r1.lanes & lanes.gesture)))) return false;
        started ||= walk.gesture;
      }
      // A nonempty drain ends on its single quiet walk. Outside a
      // suspended gesture commit the remaining lanes own a callback.
      if (walks.length) {
        const { r1, r2 } = walks.at(-1);
        if (r2.task !== Boolean(r2.lanes) || (!(r1.lanes & lanes.gesture) && r1.task !== Boolean(r1.lanes)) ||
            (started && r1.task)) return false;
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
  return !raw || (initialTurn(row, fixture.steps) && gestureEvidence(row, fixture) && finalGesture(row, fixture));
}
