import assert from 'node:assert/strict';
import { cpSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { fixtures } from './drive.mjs';
import { completedModelCheck, withScratch } from '../../../kit/host-replay.mjs';

const tla = value => Array.isArray(value) ? `<<${value.map(tla).join(', ')}>>`
  : typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);

function checkObservations(events) {
  return withScratch('rtla-activity-', scratch => {
    cpSync(new URL('../../../public/contracts/ActivityContract.tla', import.meta.url), join(scratch, 'ActivityContract.tla'));
    writeFileSync(join(scratch, 'Replay.tla'), [
      '---- MODULE Replay ----', 'EXTENDS ActivityContract',
      "ReplayNext == UNCHANGED observation", 'Agrees ==',
      ...events.map(([kind, args]) => `  /\\ Allows(Event(${tla(kind)}, ${tla(args)}))`),
      '====', '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Replay.cfg'),
      'CONSTANTS MaxDepth = 0\nMaxChanges = 0\nChanges = {}\n' +
      'INIT Init\nNEXT ReplayNext\nINVARIANT Agrees\nCHECK_DEADLOCK FALSE\n');
    const { status, output } = checkModule('Replay.tla', 'Replay.cfg', scratch);
    assert.ok(completedModelCheck({ status, output }), `Activity contract replay failed:\n${output}`);
  });
}

// ReactFiberLane.js:106 on the main pin. No lane labels are used for release.
const offscreen = 2 ** 29;
const visibility = {
  'hidden-mount': ['hidden'], 'nested-hidden': ['hidden', 'hidden'], hide: ['hidden'],
  reveal: ['visible'], 'urgent-reveal': ['visible'], 'outer-reveal': ['visible', 'hidden'],
  'inner-reveal': ['visible', 'visible'], 'outer-hide': ['hidden', 'visible'],
  'inner-hide': ['hidden', 'hidden'], 'outer-reveal-again': ['visible', 'hidden'],
};

function project(fixture, trace, grey) {
  const events = [];
  const record = (kind, ...args) => events.push([kind, args]);
  const raw = trace.filter(e => e.event === 'host:activity')
    .map(({ seq, step, op, payload }) => ({ seq, step, op, value: JSON.parse(payload) }));
  const views = raw.filter(e => e.op === 'view');
  assert.deepEqual(views.map(e => e.step), fixture.steps.map(e => e.op));
  let before = { shown: false, inside: null, outside: null };
  let modes = ['visible'];
  const samples = [];
  if (!grey) assert.ok(!trace.some(e => e.event.startsWith('react:')));
  for (const [i, { step, seq, value }] of views.entries()) {
    const slice = raw.filter(e => e.step === step);
    const of = op => slice.filter(e => e.op === op).map(e => e.value);
    const [begin] = slice.filter(e => e.op === 'begin');
    assert.ok(begin && begin.seq < seq);
    const publications = of('publish');
    assert.deepEqual(value, publications.at(-1) ?? before, 'View changed without publication');
    modes = visibility[step] ?? modes;
    for (const view of [...publications, value]) {
      record('display', modes, view.shown);
      if (fixture.id === 'paired-reveal' && view.shown) record('pair', view.outside, view.inside);
    }
    const layout = of('layout'), passive = of('passive'), rendered = of('render');
    record('effects', before.shown, modes, layout, passive);
    switch (step) {
      case 'hidden-mount':
      case 'nested-hidden':
        assert.deepEqual(rendered, [], 'Hidden mount rendered in the foreground turn');
        assert.deepEqual(value, { shown: false, inside: null, outside: 0 });
        break;
      case 'drain-hidden':
        assert.ok(rendered.includes(0), 'Deferred child did not render');
        record('state', 0, [], value.inside);
        break;
      case 'ordinary-pair':
        assert.deepEqual(value, { shown: false, inside: 0, outside: 1 });
        break;
      case 'urgent-reveal':
        assert.equal(value.outside, 1, 'Urgent reveal advanced the newer paired request');
        break;
      case 'drain-visible':
        assert.equal(value.outside, 2, 'Deferred pair did not finish');
        break;
      default:
        if (fixture.id !== 'paired-reveal') {
          assert.ok(Number.isInteger(value.inside), 'Retained child was removed');
          record('state', before.inside ?? 0,
            step === 'increment' ? [3] : step === 'hidden-increment' ? [5] : [], value.inside);
        }
    }
    const signals = trace.filter(e => e.seq > begin.seq && e.seq < seq);
    const renders = signals.filter(e => e.event === 'react:render-start').map(e => e.lanes);
    const commits = signals.filter(e => e.event === 'react:commit').map(e => e.lanes);
    const pending = signals.filter(e => e.event === 'react:root').map(e => e.pendingLanes);
    if (grey) {
      if (['hidden-mount', 'nested-hidden', 'ordinary-pair'].includes(step)) {
        assert.ok(renders.length === 1 && !(renders[0] & offscreen));
        assert.deepEqual(commits, renders);
        assert.deepEqual(pending, [offscreen]);
      }
      if (step === 'drain-hidden') {
        assert.deepEqual(renders, [offscreen]);
        assert.deepEqual(commits, [offscreen]);
        assert.deepEqual(pending, [0]);
      }
      if (step === 'hidden-increment') {
        assert.deepEqual(renders, [32, offscreen]);
        assert.deepEqual(commits, renders);
        assert.deepEqual(pending, [offscreen, 0]);
        const child = slice.find(e => e.op === 'render');
        assert.ok(child && child.seq > signals.filter(e => e.event === 'react:render-start')[1].seq);
      }
      if (step === 'urgent-reveal') {
        assert.deepEqual(commits, [2]);
        assert.ok(pending.length === 1 && pending[0] > 0 && !(pending[0] & offscreen));
      }
      if (step === 'drain-visible') {
        assert.deepEqual(commits, samples[i - 1].pending);
        assert.deepEqual(pending, [0]);
      }
    }
    samples.push({ step, view: value, publications, layout, passive, rendered,
      ...(grey ? { renders, commits, pending } : {}) });
    before = value;
  }
  checkObservations(events);
  return samples;
}

export async function gradeActivity(variant, fixture, mutatedBundle, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const row = { id: `activity/${fixture.id}/${variant.source}/${variant.mode}/${variant.hostMode}`,
    ...variant, sourceTag: 'DERIVED', level: 'MUST' };
  try {
    const { trace, version } = await run({
      ...variant, leaf: 'activity', fixture, mutatedBundle,
      ...(expectedVersion !== undefined ? { expectedVersion } : {}),
    }, adapter);
    if (variant.source === 'release') assert.equal(version, expectedVersion ?? release.react);
    return { ...row, status: 'PASS', observed: project(fixture, trace, variant.source === 'main') };
  } catch (error) {
    return { ...row, status: 'FAIL', finding: error.message };
  }
}

export async function gradeActivityFixtures(variant, target) {
  const rows = [];
  for (const fixture of fixtures) rows.push(await gradeActivity(variant, fixture, undefined, target));
  return rows;
}
