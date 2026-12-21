import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { release } from '../../../harness/adapter/load-react.mjs';
import { run } from '../../../kit/replay/run.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { reachedTraceAcceptance, stageModelFiles, traceAccepted, withScratch } from '../../../kit/host-replay.mjs';

export const fixtures = {
  first: 'first a b',
  urgent: 'mount urgent a b',
  transition: 'mount transition a b',
  deferred: 'mount deferred a b',
  optimistic: 'mount optimistic rebase a b',
  async: 'mount async one two a b',
  action: 'mount action one two a b',
  'urgent-over-preview': 'mount preview interrupt b',
};

const empty = { view: 'empty', identity: 0, value: 0, pending: false,
  input: 0, base: 10, optimistic: 10, actionPending: false };
function frame(nodes) {
  assert.ok(Array.isArray(nodes));
  if (!nodes.length) return empty;
  const [primary] = nodes;
  if (primary.type === 'fallback') {
    assert.deepEqual(nodes, [{ type: 'fallback', hidden: false }]);
    return { ...empty, view: 'fallback' };
  }
  const { type, hidden, ...fields } = primary;
  assert.equal(type, 'primary');
  assert.equal(typeof hidden, 'boolean');
  assert.ok(!Object.hasOwn(fields, 'view'));
  assert.ok(Number.isSafeInteger(fields.identity) && fields.identity > 0);
  assert.deepEqual(nodes.slice(1), hidden ? [{ type: 'fallback', hidden: false }] : []);
  return { view: hidden ? 'fallback' : 'content', ...fields };
}

function transitionWindows(kind, ops, observations) {
  const windows = [];
  let cursor = 0;
  for (const op of ops) {
    const first = cursor;
    while (observations[cursor]?.step === op) cursor++;
    const events = observations.slice(first, cursor);
    assert.equal(events.at(-1)?.op, 'view', `Missing view for ${op}`);
    const prefix = [];
    if (['a', 'b', 'one', 'two'].includes(op)) {
      prefix.push(['settle', op], ['after-notify']);
      if (kind === 'action' && op === 'one') prefix.push(['action', [1, 'two']]);
    }
    if (['first', 'transition', 'optimistic', 'action', 'preview', 'async'].includes(op)) {
      prefix.push(['callback', true]);
      if (op === 'action') prefix.push(['action', [0, 'one']]);
      prefix.push(['returned', true]);
      if (op === 'async') prefix.push(['callback', true], ['returned', true]);
    }
    for (const [i, [name, value]] of prefix.entries()) {
      assert.equal(events[i]?.op, name, `Expected ${name} for ${op}`);
      if (value !== undefined) assert.deepEqual(events[i].data, value);
    }
    assert.ok(events.slice(prefix.length, -1).every(e => e.op === 'throw' || e.op === 'publish'),
      `Unexpected event for ${op}`);
    windows.push({ op, events });
  }
  assert.equal(cursor, observations.length, 'Unexpected trailing Suspense observation');
  return windows;
}

export function project(kind, ops, observations) {
  if (kind === 'urgent-over-preview') return projectOverlap(ops, observations);
  const value = kind === 'action' ? 2 : 1;
  const initial = kind === 'first' ? 'first' : kind;
  const token = op => ['one', 'two'].includes(op)
    ? (kind === 'action' ? 'action-' + op : op === 'one' ? 'async-a' : 'async-b') : op;
  const blockers = ['a', 'b', ...(['async', 'action'].includes(kind) ? ['one', 'two'].map(token) : [])];
  const id = frame(observations.at(-1).data).identity;
  const steps = [];
  const add = (op, fields = {}) => steps.push({ op, ...fields });
  let shown = empty;
  for (const { op, events } of transitionWindows(kind, ops, observations)) {
    if (op === initial) add('start', { kind: kind === 'first' ? 'transition' : kind, value, id, blockers });
    let blocked = false;
    const throws = events.filter(e => e.op === 'throw');
    const expectedThrow = op === 'a' ? 'b' : op === 'rebase' ||
      (op === initial && !['action', 'async'].includes(kind)) || op === 'two' ? 'a' : null;
    assert.equal(throws.length > 0, expectedThrow !== null);
    for (const event of events) {
      switch (event.op) {
        case 'settle': add('settle', { token: token(op) }); break;
        case 'throw':
          assert.equal(event.data, expectedThrow);
          if (!blocked && op !== 'rebase') add('blocked');
          blocked = true;
          break;
        case 'publish': {
          const next = frame(event.data);
          if (isDeepStrictEqual(next, shown)) break;
          if (op === 'mount') add('mount', { id });
          else if (op === 'b') add('admit');
          else if (next.view !== 'fallback') add('preview', { base: next.base });
          add('publish', { frame: next });
          add('layout');
          shown = next;
          break;
        }
        case 'view': case 'after-notify': add('view', { frame: frame(event.data) }); break;
      }
    }
    const fallback = (kind === 'first' || kind === 'urgent') && op !== 'mount' && op !== 'b';
    assert.equal(shown.view, fallback ? 'fallback' : 'content');
    assert.equal(shown.value, op === 'b' ? value : 0);
    const outstanding = op !== 'mount' && op !== 'b';
    assert.equal(shown.pending, outstanding && ['transition', 'optimistic', 'async'].includes(kind));
    assert.equal(shown.actionPending, outstanding && kind === 'action');
    assert.equal(shown.input, Number(kind === 'deferred' && op !== 'mount'));
    assert.equal(shown.base, kind === 'optimistic' && ['rebase', 'a', 'b'].includes(op) ? 20 : 10);
  }
  return steps;
}

function greyEvidence(kind, trace, observations) {
  const of = name => trace.filter(e => e.event === 'react:' + name);
  const commits = of('commit');
  const roots = of('root');
  const screens = observations.filter(e => e.op === 'publish');
  const renders = of('render-start');
  assert.equal(screens.length, commits.length);
  assert.equal(screens.length, roots.length);
  const work = commits.map((commit, i) => {
    const render = renders.findLast(e => e.seq < commit.seq);
    assert.ok((roots[i - 1]?.seq ?? -1) < render?.seq && render.lanes === commit.lanes);
    assert.ok(commit.seq < screens[i].seq && screens[i].seq < roots[i].seq);
    return { step: screens[i].step, lanes: commit.lanes, pending: roots[i].pendingLanes };
  });
  assert.equal(work.at(-1).pending, 0);
  if (!['first', 'urgent'].includes(kind)) {
    assert.deepEqual(work.map(x => x.lanes === 2), kind === 'optimistic'
      ? [true, true, true, false] : [true, true, false]);
    assert.ok(work.slice(1, -1).every(entry => entry.pending === work.at(-1).lanes));
  }

  const listens = of('suspense-listen');
  const pings = of('suspense-ping');
  const retries = of('suspense-retry');
  for (const id of ['a', 'b']) {
    const thrown = observations.find(e => e.op === 'throw' && e.data === id);
    const settled = observations.find(e => e.op === 'settle' && e.data === id);
    const listener = listens.find(e => e.id === id);
    const ping = pings.find(e => e.id === id && e.seq > settled.seq);
    const resumed = id === 'a' ? observations.find(e => e.op === 'throw' && e.data === 'b') : screens.at(-1);
    assert.ok(thrown.seq < listener?.seq && listener.seq < settled.seq && settled.seq < ping?.seq &&
      ping.seq < resumed.seq, 'throw, listen, settle and ping must precede resumed work');
    if (['first', 'urgent'].includes(kind)) {
      assert.ok(retries.some(e => e.id === id && settled.seq < e.seq && e.seq < resumed.seq));
    } else {
      assert.equal(listener.lanes, work.at(-1).lanes);
      assert.ok(!retries.some(e => e.id === id));
    }
  }
  return { work, listens: listens.map(({ step, id, lanes }) => ({ step, id, lanes })),
    pinged: [...new Set(pings.map(e => e.id))], retried: [...new Set(retries.map(e => e.id))] };
}

const tla = value => Array.isArray(value) ? '<<' + value.map(tla).join(', ') + '>>'
  : typeof value === 'object' ? '[' + Object.entries(value).map(([key, v]) => key + ' |-> ' +
    (key === 'blockers' ? '{' + v.map(tla).join(', ') + '}' : tla(v))).join(', ') + ']'
  : typeof value === 'boolean' ? String(value).toUpperCase() : JSON.stringify(value);

function projectOverlap(ops, observations) {
  const content = { ...empty, view: 'content', identity: 1 };
  const preview = { ...content, pending: true, input: 1 };
  const expected = {
    mount: content, preview, interrupt: { ...preview, view: 'fallback' },
    b: { ...content, value: 3, input: 3 },
  };
  const steps = [];
  let shown = empty;
  for (const { op, events } of transitionWindows('urgent-over-preview', ops, observations)) {
    if (op === 'mount') steps.push({ kind: 'urgent', value: 0 }, { kind: 'settle', value: 0 });
    if (op === 'preview') steps.push({ kind: 'transition', value: 1 });
    if (op === 'interrupt') steps.push({ kind: 'urgent', value: 3 });
    const blocked = new Set();
    for (const event of events) {
      if (event.op === 'view') {
        assert.deepEqual(frame(event.data), shown);
        assert.deepEqual(shown, expected[op]);
        break;
      }
      if (event.op === 'throw') blocked.add(event.data);
      if (event.op === 'settle') {
        assert.equal(op, 'b');
        assert.equal(event.data, 'b');
        steps.push({ kind: 'settle', value: 3 });
      }
      if (event.op === 'after-notify') assert.deepEqual(frame(event.data), shown);
      if (event.op === 'publish') {
        const next = frame(event.data);
        if (isDeepStrictEqual(next, shown)) continue;
        steps.push({ kind: 'frame', ...next });
        shown = next;
      }
    }
    assert.deepEqual([...blocked], op === 'preview' ? ['a'] : op === 'interrupt' ? ['b'] : []);
  }
  return steps;
}

function replayEnvironment(steps) {
  // Zero is reserved for the empty primary. React values and inputs start at zero.
  const word = steps.map(({ kind, ...row }) => {
    if (kind !== 'frame') return { kind, value: row.value + 1 };
    const offset = row.identity === 0 ? 0 : 1;
    return { kind, frame: { ...row, value: row.value + offset, input: row.input + offset } };
  });
  const id = steps.find(row => row.view === 'content').identity;
  assert.ok(Number.isInteger(id) && id > 0);
  return withScratch('rtla-suspense-environment-', scratch => {
    stageModelFiles(scratch, import.meta.url, ['../../../public/contracts/SuspenseTransitionsContract.tla',
      '../../../public/environments/SuspenseTransitionsEnvironment.tla']);
    writeFileSync(join(scratch, 'Replay.tla'), String.raw`---- MODULE Replay ----
EXTENDS Naturals, Sequences
VARIABLES visible, workKind, target, ready, publishes, cursor
Env == INSTANCE SuspenseTransitionsEnvironment WITH
  Identities <- {${id}}, Values <- {1, 2, 3, 4}, MaxPublishes <- 6
Word == ${tla(word)}
Read(row) ==
  CASE row.kind = "urgent" -> Env!StartUrgent(row.value)
    [] row.kind = "transition" -> Env!StartTransition(row.value)
    [] row.kind = "settle" -> target = row.value /\ Env!Settle
    [] row.kind = "frame" -> /\ (Env!PublishPreview \/ Env!PublishFallback \/ Env!PublishResult(${id}))
                             /\ visible' = row.frame
Init == Env!Init /\ cursor = 1
Next == cursor <= Len(Word) /\ Read(Word[cursor]) /\ cursor' = cursor + 1
NeverAccepted == cursor <= Len(Word)
====
`);
    writeFileSync(join(scratch, 'Replay.cfg'), 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT NeverAccepted\n');
    assert.ok(traceAccepted(checkModule('Replay.tla', 'Replay.cfg', scratch), { rows: word.length, cursorStart: 1 }),
      'SuspenseTransitionsEnvironment rejected the observed word');
  });
}

export function replay(steps, { environment = false } = {}) {
  if (environment) return replayEnvironment(steps);
  return withScratch('rtla-suspense-transitions-', scratch => {
    stageModelFiles(scratch, import.meta.url, ['SuspenseTransitions.tla', '../../../public/contracts/SuspenseTransitionsContract.tla',
      'SuspenseTransitionBoundary.tla', '../../../public/contracts/SuspenseContract.tla',
      '../../../public/contracts/TransitionsContract.tla', '../../../public/contracts/RenderCommitContract.tla',
      'TraceSuspenseTransitions.tla', 'TraceSuspenseTransitions.trace.cfg']);
    writeFileSync(join(scratch, 'SuspenseTransitionObservation.tla'),
      '---- MODULE SuspenseTransitionObservation ----\nSteps == ' + tla(steps) + '\n====\n');
    const result = checkModule('TraceSuspenseTransitions.tla', 'TraceSuspenseTransitions.trace.cfg', scratch);
    assert.ok(reachedTraceAcceptance(result, { rows: steps.length, cursorStart: 1 }), result.output);
  });
}

export async function gradeSuspenseTransitions(variant, target = {}) {
  const { adapter, expectedVersion } = target instanceof URL ? { adapter: target } : target;
  return Promise.all(Object.entries(fixtures).map(async ([kind, script]) => {
    const { source, mode, hostMode } = variant;
    const row = { id: ['suspense-transitions', kind, source, mode, hostMode].join('/'),
      sourceTag: 'DERIVED', level: 'MUST', ...variant };
    try {
      const ops = script.split(' ');
      const { trace, version } = await run({
        ...variant, leaf: 'suspense-transitions',
        fixture: { steps: ops.map(op => ({ op, kind })) },
        ...(expectedVersion !== undefined ? { expectedVersion } : {}),
      }, adapter);
      if (source === 'release') {
        assert.equal(version, expectedVersion ?? release.react);
        assert.ok(!trace.some(e => e.event.startsWith('react:')));
      }
      const observations = trace.filter(e => e.event === 'host:suspense')
        .map(({ seq, step, op, payload }) => ({ seq, step, op, data: JSON.parse(payload) }));
      const steps = project(kind, ops, observations);
      if (kind === 'urgent-over-preview') {
        replay(steps, { environment: true });
        return { ...row, status: 'PASS', observed: { steps } };
      }
      replay(steps);
      const observed = { steps, ...(source === 'main' ? { internal: greyEvidence(kind, trace, observations) } : {}) };
      return { ...row, status: 'PASS', observed };
    } catch (error) {
      return { ...row, status: 'FAIL', finding: error.message };
    }
  }));
}
