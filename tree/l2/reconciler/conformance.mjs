import { stepWindows } from '../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { firstCheckerError, reachedTraceAcceptance, stageModelFiles, withScratch } from '../../../kit/host-replay.mjs';

const mount = { op: 'mount', id: 1, context: 0, children: [['a', 'item'], ['b', 'item']] };
const defer = { op: 'defer', id: 2, context: 1, children: [['b', 'item'], ['a', 'item']] };
const urgent = { op: 'urgent', id: 3, context: 2, notify: true, children: [['b', 'item'], ['a', 'replacement']] };
const slice = { op: 'slice' }, drain = { op: 'drain' };
export const cases = {
  'uninterrupted-move': [mount, defer, drain],
  'resume-keyed-move': [mount, defer, slice, drain],
  'preempt-notify-replace-and-rebase': [mount, defer, slice, urgent, drain],
  'wait-ping-and-move': [mount, { ...defer, wait: true }, drain, { op: 'ping' }, drain],
};

const tla = value => typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE')
  : value instanceof Set ? '{' + [...value].map(tla).join(', ') + '}'
  : Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'object' ? '[' + Object.entries(value).map(([k, v]) => k + ' |-> ' + tla(v)).join(', ') + ']'
  : JSON.stringify(value);

export async function replay(steps) {
  return withScratch('rtla-reconciler-', async scratch => {
    const files = [
      ...readdirSync(new URL('.', import.meta.url))
        .filter(name => name.endsWith('.tla') || name.endsWith('.trace.cfg')),
      '../../l0/child-reconcile/ChildReconcileContract.tla',
      '../../l1/concurrent-updates/ConcurrentUpdatesContract.tla',
      '../../l1/context-propagation/ContextPropagationContract.tla',
      '../../l1/effects-refs/EffectsRefsContract.tla',
      '../../l1/external-stores/ExternalStoresContract.tla',
      '../../../public/contracts/RenderCommitContract.tla',
      '../../../public/contracts/ReconcilerContract.tla',
      '../../l1/lanes-scheduler-work-loop/StarvationContract.tla',
      '../../../public/contracts/SuspenseTransitionsContract.tla',
    ];
    stageModelFiles(scratch, import.meta.url, files);
    writeFileSync(join(scratch, 'ReconcilerObservation.tla'),
      '---- MODULE ReconcilerObservation ----\nSteps == ' + tla(steps) + '\n====\n');
    const result = await checkModuleAsync('TraceReconciler.tla', 'TraceReconciler.trace.cfg', scratch);
    if (!reachedTraceAcceptance(result, { rows: steps.length, cursorStart: 1 })) {
      throw new Error(firstCheckerError(result.output) ?? 'The observed composition trace did not reach acceptance');
    }
  });
}

export function project(inputs, trace) {
  const windows = stepWindows(inputs, trace, 'end');
  let current, snapshot = 0, blocked;
  const steps = [], observed = [];
  const add = (op, fields) => steps.push({ op, ...fields });
  const names = new Map();
  let id = 0, paused = false, waiting = false, last;
  const refset = values => {
    assert.equal(values.length, new Set(values).size, 'Duplicate attached lifetime');
    return new Set(values.map(value => {
      assert.ok(names.has(value), 'Ref has no published component lifetime');
      return names.get(value);
    }));
  };
  const normalize = raw => {
    assert.deepEqual(raw.applied, [...new Set(raw.applied)].sort((a, b) => a - b));
    return { ...raw, id, applied: new Set(raw.applied),
      children: raw.children.map(([description, identity]) => {
        assert.ok(names.has(identity));
        return [description, names.get(identity)];
      }) };
  };
  for (const [index, input] of inputs.entries()) {
    const batch = windows[index];
    const end = batch.at(-1);
    assert.ok(batch.slice(1, -1).every(e => ['publish', 'effect', 'attach', 'detach', 'read', 'suspend'].includes(e.op)));
    const pubs = batch.filter(e => e.op === 'publish');
    const effects = batch.filter(e => e.op === 'effect');
    const refs = batch.filter(e => ['attach', 'detach'].includes(e.op));
    const reads = batch.filter(e => e.op === 'read');
    const suspension = input.op === 'drain' && blocked !== undefined;
    assert.deepEqual(batch.filter(e => e.op === 'suspend').map(e => e.data), suspension ? [blocked] : []);

    if (['mount', 'defer', 'urgent'].includes(input.op)) {
      current = input;
      if (input.wait) blocked = input.id;
      add('offer', { input: { class: input.op === 'defer' ? 'transition' : 'sync',
        context: input.context, children: input.children } });
    }
    if (input.notify) add('notify', { version: ++snapshot });
    if (input.op === 'ping') {
      assert.ok(waiting);
      blocked = undefined;
      waiting = false;
      add('ready', { flag: true });
    }
    const expectPublication = input.op === 'mount' || input.op === 'urgent' ||
      (input.op === 'drain' && !suspension);
    const resumed = input.op === 'drain' && paused;
    const nodes = input.op === 'slice' ? [3] : !expectPublication ? [] : resumed ? [4] : [3, 4];
    assert.deepEqual(reads, batch.slice(1, 1 + nodes.length), 'Readers must precede the commit');
    assert.deepEqual(reads.map(e => e.data), nodes.map(node => ({ node, value: current.context, snapshot })));
    if (input.op === 'slice') {
      add('start'); add('read'); add('yield');
      paused = true;
    }
    if (suspension) {
      assert.ok(!waiting);
      add('start'); add('ready', { flag: false }); add('discard');
      waiting = true;
    }

    assert.equal(pubs.length, Number(expectPublication), `publication in step ${index + 1}`);
    if (expectPublication) {
      const pub = pubs[0];
      if (paused && input.op === 'urgent') {
        add('discard'); paused = false;
      }
      if (paused) {
        add('resume'); add('read'); paused = false;
      } else {
        add('start'); add('read'); add('read');
      }
      id++;
      const before = last?.children.map(([, life]) => life) ?? [];
      pub.data.frame.children.forEach((child, i) => {
        assert.ok(Array.isArray(child) && child.length === 2, 'Expected a child description and lifetime');
        const life = child[1];
        assert.ok(Number.isSafeInteger(life) || (typeof life === 'string' && life.length > 0), 'Invalid child lifetime');
        if (!names.has(life)) names.set(life, [id, i + 1]);
      });
      const after = pub.data.frame.children.map(([, life]) => life);
      const began = after.filter(life => !before.includes(life));
      const ended = before.filter(life => !after.includes(life));
      assert.deepEqual(refs.filter(e => e.seq < pub.seq).map(e => [e.op, e.data]),
        ended.map(life => ['detach', life]));
      assert.deepEqual(refs.filter(e => e.seq > pub.seq).map(e => [e.op, e.data]),
        began.map(life => ['attach', life]));
      const mutation = effects.filter(e => e.seq < pub.seq);
      const afterPublish = effects.filter(e => e.seq > pub.seq);
      assert.ok(mutation.every(e => e.data.kind === 'layout-clean'));
      const layout = afterPublish.filter(e => e.data.kind.startsWith('layout-'));
      const passive = afterPublish.filter(e => e.data.kind.startsWith('passive-'));
      assert.deepEqual(afterPublish, [...layout, ...passive]);
      assert.ok(!passive.length || refs.every(e => e.seq < passive[0].seq));

      add('seal');
      add('publish', { frame: normalize(pub.data.frame), attached: refset(pub.data.attached),
        log: mutation.map(e => e.data) });
      add('layout', { attached: refset(end.data.attached), log: layout.map(e => e.data) });
      if (passive.length) add('passive', { log: passive.map(e => e.data) });
      last = pub.data.frame;
      observed.push({
        step: index + 1,
        acknowledged: last.applied.join(','),
        siblings: last.children.map(([[key, kind], life]) => `${key}:${kind}#${life}`).join(' '),
        context: [last.context, ...last.contextReads].join(','),
        store: last.storeReads.join(','),
        callbacks: effects.map(({ data }) => `${data.kind}@${data.node}.${data.slot}`).join(' '),
        refs: refs.map(e => `${e.op}#${e.data}`).join(' '),
      });
    } else {
      assert.equal(effects.length + refs.length, 0);
    }
    assert.deepEqual(end.data.frame, last);
    add('view', { frame: normalize(end.data.frame), attached: refset(end.data.attached) });
  }
  assert.deepEqual(last.applied, inputs.filter(e => e.id).map(e => e.id));
  return { steps, observed };
}

function grey(inputs, trace, events) {
  const commits = trace.filter(e => e.event === 'react:commit');
  const roots = trace.filter(e => e.event === 'react:root');
  const starts = trace.filter(e => e.event === 'react:render-start');
  const pubs = events.filter(e => e.op === 'publish');
  assert.equal(commits.length, pubs.length);
  assert.equal(roots.length, pubs.length);
  assert.equal(roots.at(-1).pendingLanes, 0);
  const sync = commits[0].lanes;
  const transition = commits.at(-1).lanes;
  assert.notEqual(sync, transition);
  const within = (e, index) => {
    const batch = events.filter(event => event.step === index + 1);
    return batch[0].seq < e.seq && e.seq < batch.at(-1).seq;
  };
  const sliced = inputs.findIndex(input => input.op === 'slice');
  if (sliced !== -1) {
    assert.ok(starts.some(e => within(e, sliced) && !e.forceSync && e.lanes === transition));
    assert.ok(!commits.some(e => within(e, sliced)));
  }
  if (inputs.includes(urgent)) {
    assert.equal(commits[1].lanes, sync);
    assert.equal(roots[1].pendingLanes, transition);
  }
  return commits.map((e, i) => {
    assert.ok(e.seq < pubs[i].seq && pubs[i].seq < roots[i].seq);
    return { lanes: e.lanes, pending: roots[i].pendingLanes };
  });
}

export async function gradeReconciler(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  const rows = [];
  for (const [name, inputs] of Object.entries(cases)) {
    const row = { id: ['reconciler', name, variant.source, variant.mode, variant.hostMode].join('/'),
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    try {
      const { trace, version } = await run({
        ...variant, leaf: 'reconciler', fixture: { steps: inputs },
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      const events = trace.filter(e => e.event === 'host:reconciler')
        .map(e => ({ ...e, data: JSON.parse(e.data) }));
      if (variant.source === 'release') {
        assert.equal(version, expectedVersion ?? release.react);
        assert.ok(!trace.some(e => e.event.startsWith('react:')));
      }
      const { steps, observed } = project(inputs, events);
      if (name === 'resume-keyed-move') {
        const control = rows[0].observed?.publications;
        assert.ok(control, 'Missing uninterrupted control');
        assert.deepEqual(observed.map(({ step, ...rest }) => rest),
          control.map(({ step, ...rest }) => rest));
      }
      const commits = variant.source === 'main' ? grey(inputs, trace, events) : undefined;
      await replay(steps);
      rows.push({ ...row, status: 'PASS', observed: { publications: observed, ...(commits ? { commits } : {}) } });
    } catch (error) {
      rows.push({ ...row, status: 'FAIL', finding: error.message });
    }
  }
  return rows;
}
