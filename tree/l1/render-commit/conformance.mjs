import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { fixtures } from './drive.mjs';

const source = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const dependencies = Object.fromEntries([
  ['RenderCommit', './RenderCommit.tla'],
  ['EffectListBoundary', './EffectListBoundary.tla'],
  ['RenderCommitContract', '../../../public/contracts/RenderCommitContract.tla'],
  ['RenderPhaseContract', '../../l0/render-phase/RenderPhaseContract.tla'],
  ['CommitPhaseContract', '../../l0/commit-phase/CommitPhaseContract.tla'],
  ['EffectsContract', '../../l0/effects/EffectsContract.tla'],
].map(([name, file]) => [name, source(file)]));
const traceModel = source('./TraceCycle.tla');
const config = readFileSync(new URL('./TraceCycle.trace.cfg', import.meta.url), 'utf8');
const record = (fields) => `[${Object.entries(fields).map(([key, value]) => `${key} |-> ${tla(value)}`).join(', ')}]`;
function tla(value) {
  if (Array.isArray(value)) return `<<${value.map(tla).join(', ')}>>`;
  if (typeof value === 'object') return record(value);
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  return JSON.stringify(value);
}

const effectEvent = ({ type, node }) => ({
  kind: type, node, slot: type.startsWith('passive-') ? 2 : 1,
});

function project(fixture, windows) {
  const steps = [{ op: 'place' }];
  let screen = [];
  let previous = [];
  let attempt = null;
  let passive = null;
  let flag = false;

  const walk = (phase, size) => steps.push({ op: 'walk', phase, size, flag });
  const start = (values, isSync) => {
    if (!isSync && !flag) {
      flag = true;
      walk(attempt ? 'finished' : 'idle', attempt?.begun ?? 0);
    }
    attempt = { values, begun: 0, size: values.length + 1 };
    steps.push({ op: 'prepare', class: isSync ? 'sync' : 'deferred', size: attempt.size, values });
  };
  const flush = () => {
    if (passive) {
      steps.push({ op: 'flush', log: passive });
      passive = null;
    }
  };

  for (const [i, window] of windows.entries()) {
    const input = fixture.steps[i];
    assert.equal(window.op, input.op);
    assert.deepEqual(window.before, screen);
    steps.push({ op: 'observe', values: window.before });
    let began = false;
    let layout = null;
    let mutation = null;
    let prior;
    let published = false;
    let observedInsertion = false;
    let opened = false;
    const open = () => {
      if (opened) return;
      if (input.values) start(input.values, input.op === 'sync');
      else {
        assert(attempt, 'missing resumed render');
        walk('open', attempt.begun);
      }
      opened = true;
    };
    const finishLayout = () => {
      if (layout === null) return;
      steps.push({ op: 'layout', log: layout });
      if (JSON.stringify(prior) !== JSON.stringify(screen)) passive = [];
      layout = null;
    };
    for (const event of window.log) {
      if (event.type === 'render') {
        assert(!began, 'render during commit');
        flush();
        open();
        assert.equal(event.node, ++attempt.begun);
        assert.equal(event.value, attempt.values[event.node - 1]);
        walk('open', attempt.begun);
      } else if (event.type === 'begin') {
        assert(!began, 'multiple host commits in one stimulus');
        flush();
        open();
        assert.equal(attempt.begun, attempt.values.length, 'unvisited component');
        assert.deepEqual(event.screen, screen);
        walk('open', ++attempt.begun); // Only the unlogged host work is inferred.
        steps.push({ op: 'finish' }, { op: 'claim', values: event.screen });
        began = true;
        prior = screen;
        mutation = [];
      } else if (event.type === 'publish') {
        assert(mutation && !published, 'publication without mutation window');
        assert.deepEqual(event.screen, attempt.values);
        steps.push({ op: 'mutate', values: event.screen, log: mutation, flag: observedInsertion });
        screen = event.screen;
        layout = [];
        published = true;
      } else if (event.type === 'insertion' || event.type === 'layout-clean') {
        assert(mutation && !published, 'mutation callback outside mutation');
        if (event.type === 'insertion') observedInsertion = true;
        else assert.equal(event.value, prior[event.node - 1]);
        mutation.push(effectEvent(event));
      } else if (event.type === 'layout-setup') {
        assert(layout, 'layout setup outside layout');
        assert.deepEqual(event.screen, screen);
        assert.equal(event.value, screen[event.node - 1]);
        layout.push(effectEvent(event));
      } else if (event.type === 'passive-clean' || event.type === 'passive-setup') {
        finishLayout();
        assert(passive, 'passive callback without an outstanding batch');
        assert.deepEqual(event.screen, screen);
        assert.equal(event.value, (event.type === 'passive-clean' ? previous : screen)[event.node - 1]);
        passive.push(effectEvent(event));
      } else throw new Error(`Unknown observation ${event.type}`);

      if (event.type === 'publish') previous = prior;
    }
    finishLayout();
    assert.equal(observedInsertion, Boolean(input.insertion));
    if (input.op === 'slice') {
      assert(!began && opened && attempt.begun === 1 && window.pending);
      walk('paused', attempt.begun);
    } else if (input.op === 'paint') {
      assert(published && window.pending && passive?.length === 0, 'layout did not stop before passive');
      steps.push({ op: 'paint' });
    } else {
      assert(!window.pending, 'unfinished scheduler work after drain');
      if (input.op === 'sync') assert(published, 'sync did not publish');
      flush();
    }
    assert.deepEqual(window.after, screen);
    steps.push({ op: 'observe', values: window.after });
  }
  assert.equal(passive, null, 'fixture ended with passive still owed');
  return steps;
}

// Diagnose a rejected trace only. A batch can span a paint and the next stimulus.
// @ref LLP 0040#b4
export function passiveMismatch(windows) {
  const events = windows.flatMap(window => window.log);
  let previous = [];
  for (let i = 0; i < events.length; i++) {
    if (events[i].type !== 'publish') continue;
    const screen = events[i].screen;
    const expected = [];
    const cleanup = previous.map((_, n) => n).filter(n => previous[n] !== screen[n]);
    if (screen.length) cleanup.reverse();
    for (const n of cleanup) expected.push(['passive-clean', n + 1, previous[n]]);
    for (let n = screen.length - 1; n >= 0; n--) {
      if (screen[n] !== previous[n]) expected.push(['passive-setup', n + 1, screen[n]]);
    }
    const actual = [];
    while (i + 1 < events.length && events[i + 1].type !== 'publish') {
      const { type, node, value } = events[++i];
      if (type === 'passive-clean' || type === 'passive-setup') actual.push([type, node, value]);
    }
    if (JSON.stringify(expected) !== JSON.stringify(actual)) {
      const show = log => log.map(([type, node, value]) => type + '(' + node + ', ' + value + ')').join(' → ') || 'none';
      return '0040#b4 passive callbacks (cleanup before setup, deleted subtree parent first, live child first). ' +
        'Expected ' + show(expected) + '. Observed ' + show(actual) + '.';
    }
    previous = screen;
  }
}

function pinnedEvidence(fixture, trace, mode) {
  const markers = trace.filter((item) => item.event === 'host:cycle-window');
  let last = -1;
  return markers.map((end, index) => {
    const interval = trace.slice(last + 1, end.seq);
    last = end.seq;
    const profile = interval.filter(({ event }) => event === 'react:profile');
    const window = JSON.parse(end.data);
    const hostStart = interval.find(({ event }) => event === 'host:commit-start');
    const hostEnd = interval.find(({ event }) => event === 'host:commit-end');
    const internal = interval.filter(({ event }) => event === 'react:commit');
    if (window.log.some(({ type }) => type === 'publish')) {
      assert(hostStart && hostEnd, 'missing host publication probes');
      assert(internal.some(({ seq }) => seq < hostStart.seq), 'missing internal commit before prepare');
      assert(interval.some(({ event, seq }) => event === 'react:render-start' && seq < hostStart.seq),
        'missing internal render before prepare');
      if (mode === 'development') {
        assert(profile.some(({ marker, seq }) => marker === 'render-stopped' && seq < hostStart.seq),
          'missing finished render before publication');
        assert(profile.findLast(({ marker }) => marker === 'commit-stopped')?.seq > hostEnd.seq,
          'commit stopped before host reset');
      }
    }
    if (fixture.steps[index].op === 'slice') {
      if (mode === 'development') assert(profile.some(({ marker }) => marker === 'render-yielded'));
      assert(interval.some(({ event }) => event === 'react:render-start'));
      assert.equal(internal.length, 0, 'a yielding slice reached commitRoot');
    }
    return interval.flatMap(({ event, marker }) => {
      if (event === 'react:render-start' || event === 'react:commit') return [event];
      return event === 'react:profile' ? [marker] : [];
    });
  });
}

export async function gradeCycle(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const results = [];
  for (const fixture of fixtures) {
    const { source: build, mode, hostMode } = variant;
    const base = { id: `render-commit/${fixture.id}/${build}/${mode}/${hostMode}`,
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    let windows;
    try {
      const { trace } = await run({
        ...variant, leaf: 'render-commit', fixture,
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      windows = trace.filter(({ event }) => event === 'host:cycle-window').map(({ data }) => JSON.parse(data));
      assert.equal(windows.length, fixture.steps.length);
      const phases = build === 'main' ? pinnedEvidence(fixture, trace, mode) : undefined;
      const steps = project(fixture, windows).map((step) => ({
        op: '', class: '', size: 0, values: [], phase: '', flag: false, log: [], ...step,
      }));
      const input = `---- MODULE CycleObservation ----\nSteps == ${tla(steps)}\n====\n`;
      const result = await check({
        source: traceModel, workers: 1, config,
        loadModule: (name) => name === 'CycleObservation' ? input : dependencies[name],
      });
      assert(result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted',
        `cycle trace did not reach its endpoint (${result.status}: ${result.failure?.message ?? result.violation?.name ?? 'disabled step'})`);
      checkTraceCursor(result, { rows: steps.length, cursor: 'position' });
      results.push({ ...base, status: 'PASS', observed: windows, ...(phases ? { phases } : {}) });
    } catch (error) {
      let mismatch;
      // A malformed adapter record must retain its original projection error.
      if (windows?.length === fixture.steps.length && windows.every(w => Array.isArray(w?.log) &&
          w.log.every(e => e && (e.type !== 'publish' || Array.isArray(e.screen))))) {
        mismatch = passiveMismatch(windows);
      }
      results.push({ ...base, status: 'FAIL', observed: windows,
        finding: mismatch ?? error.message, ...(mismatch ? { failedRule: '0040#b4' } : {}) });
    }
  }
  return results;
}
