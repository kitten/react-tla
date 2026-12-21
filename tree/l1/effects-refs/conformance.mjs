import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { fixtures } from './drive.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const dependencies = Object.fromEntries([
  ['EffectsRefs', 'EffectsRefs.tla'],
  ['EffectsRefsContract', 'EffectsRefsContract.tla'],
  ['RefAttachmentBoundary', 'RefAttachmentBoundary.tla'],
  ['EffectsContract', '../../l0/effects/EffectsContract.tla'],
  ['RefsContract', '../../l0/refs/RefsContract.tla'],
  ['CommitPhaseContract', '../../l0/commit-phase/CommitPhaseContract.tla'],
].map(([name, file]) => [name, read(file)]));
const model = read('TraceEffectsRefs.tla');
const config = read('TraceEffectsRefs.trace.cfg');
const tla = value => Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'object' ? '[' + Object.entries(value).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
    : JSON.stringify(value);

const codes = { 'layout-clean': 1, 'layout-setup': 3, 'passive-clean': 2, 'passive-setup': 4 };
function project(input, log, hostMode) {
  const begin = log[0];
  const end = log.at(-1);
  if (log.length === 1) {
    assert.equal(end.op, 'end');
    assert.equal(end.live, input.id);
    return [{ op: 'observe', ...input, live: end.live, held: end.held, codes: [], values: [], callback: [] }];
  }
  const publish = log.find(e => e.op === 'publish');
  assert.equal(begin.op, 'begin');
  assert.equal(end.op, 'end');
  assert.ok(publish);
  const mutation = log.slice(1, log.indexOf(publish));
  const afterPublish = log.slice(log.indexOf(publish) + 1, -1);
  // The two callback lists below lose their relative order. Check it
  // before splitting the mutation interval into effects and refs.
  const clean = mutation.find(e => e.op === 'layout-clean');
  const detach = mutation.find(e => e.op === 'detach');
  const replacing = input.id !== 'clear' && input.id !== begin.live;
  if (clean && detach) {
    assert.equal(mutation.indexOf(detach) < mutation.indexOf(clean), replacing, 'Wrong ref detach order');
  }
  if (detach) assert.deepEqual([detach.live, detach.held], [begin.live, 'clear'], 'Wrong detach snapshot');
  if (clean) {
    const live = replacing && hostMode === 'mutation' ? input.id : begin.live;
    assert.deepEqual([clean.live, clean.held], [live, replacing ? 'clear' : begin.held],
      'Wrong layout cleanup snapshot');
  }
  const passive = afterPublish.filter(e => e.op.startsWith('passive-'));
  const layout = afterPublish.slice(0, afterPublish.length - passive.length);
  assert.deepEqual(afterPublish, [...layout, ...passive]);
  assert.ok(mutation.every(e => ['layout-clean', 'detach'].includes(e.op)));
  assert.ok(layout.every(e => ['attach', 'layout-setup'].includes(e.op)));
  assert.ok(passive.every(e => ['passive-clean', 'passive-setup'].includes(e.op)));
  const setup = layout.find(e => e.op === 'layout-setup');
  if (setup) assert.equal(layout.at(-1), setup, 'parent layout setup preceded child attach');
  for (const e of [...layout, ...passive]) {
    assert.deepEqual([e.live, e.held], [end.live, end.held]);
  }
  const { id, kind, dep } = input;
  assert.equal(publish.live, id);
  const fields = (op, { live, held }, effects = [], refs = []) => ({
    op, id, kind, dep, live, held, codes: effects.map(e => codes[e.op]),
    values: effects.map(e => e.value), callback: refs.map(e => e.value),
  });
  return [
    fields('begin', begin),
    fields('publish', publish, mutation.filter(e => e.op === 'layout-clean'), mutation.filter(e => e.op === 'detach')),
    fields('layout', setup ?? end, layout.filter(e => e.op === 'layout-setup'), layout.filter(e => e.op === 'attach')),
    fields('flush', end, passive),
  ];
}

function internalEvidence(trace, marker, prior) {
  const events = trace.filter(e => prior < e.seq && e.seq < marker.seq);
  const render = events.filter(e => e.event === 'react:render-start');
  const commit = events.filter(e => e.event === 'react:commit');
  const root = events.filter(e => e.event === 'react:root');
  const start = events.find(e => e.event === 'host:commit-start');
  const end = events.find(e => e.event === 'host:commit-end');
  assert.equal(render.length, 1);
  assert.equal(commit.length, 1);
  assert.equal(root.length, 1);
  assert.ok(render[0].seq < commit[0].seq && commit[0].seq < root[0].seq);
  if (JSON.parse(marker.payload).length > 1) {
    assert.ok(commit[0].seq < start?.seq && start.seq < end?.seq && end.seq < root[0].seq);
  } else assert.ok(!start && !end);
  assert.equal(root[0].pendingLanes, 0);
  return { renderLanes: render[0].lanes, commitLanes: commit[0].lanes, pending: root[0].pendingLanes };
}

export async function gradeEffectsRefs(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const rows = [];
  for (const fixture of fixtures) {
    const { source, mode, hostMode } = variant;
    const row = { id: ['effects-refs', fixture.id, source, mode, hostMode].join('/'),
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    let observed;
    try {
      const { trace, version } = await run({
        ...variant, leaf: 'effects-refs', fixture,
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      if (source === 'release') {
        assert.equal(version, expectedVersion ?? release.react);
        assert.ok(!trace.some(e => e.event.startsWith('react:')));
      }
      const markers = trace.filter(e => e.event === 'host:effects-refs');
      assert.equal(markers.length, fixture.steps.length);
      observed = markers.map((marker, i) => ({
        log: JSON.parse(marker.payload),
        ...(source === 'main' ? { internal: internalEvidence(trace, marker, markers[i - 1]?.seq ?? -1) } : {}),
      }));
      for (const [i, { log }] of observed.entries()) {
        if (log.length === 1) assert.deepEqual(fixture.steps[i], fixture.steps[i - 1],
          'only an unchanged request may omit host publication');
      }
      const projected = observed.flatMap(({ log }, i) => project(fixture.steps[i], log, hostMode));
      const steps = [{ ...projected[0], op: 'place' }, ...projected];
      const input = '---- MODULE RefObservation ----\nSteps == ' +
        tla(steps) + '\n====\n';
      const result = await check({
        source: model, config, workers: 1,
        loadModule: name => name === 'RefObservation' ? input : dependencies[name],
      });
      assert.ok(result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted',
        'effects+refs trace did not reach its endpoint: ' + (result.failure?.message ?? result.status));
      checkTraceCursor(result, { rows: steps.length });
      rows.push({ ...row, status: 'PASS', observed });
    } catch (error) {
      rows.push({ ...row, status: 'FAIL', finding: error.message, observed });
    }
  }
  return rows;
}
