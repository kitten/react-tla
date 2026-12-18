import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import Module from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { captureReleaseTrace, checkModule, tlaTraceValue } from '../public/api.mjs';
import { replay } from '../tree/l1/suspense-transitions/conformance.mjs';
import { classHost } from '../harness/adapter/class-host.mjs';

function checkTrace(source, invariant, violated) {
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-frames-'));
  try {
    const file = join(dir, 'Trace.tla');
    const config = join(dir, 'Trace.cfg');
    writeFileSync(file, source);
    writeFileSync(config, `SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT ${invariant}\n`);
    const libraries = ['contracts', 'environments'].map(name =>
      fileURLToPath(new URL(`../public/${name}/`, import.meta.url)));
    const { status, output } = checkModule(file, config, dir, 1, libraries);
    expect(status, output).toBe(violated ? 12 : 0);
    expect(output).toContain(violated ? `Invariant ${invariant} is violated` : 'No error has been found');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function reduce(value, action) {
  if (action === 'identity') return value;
  return action === 'pop' ? value.slice(0, -1) : value + action;
}

function useString(React, hook) {
  if (hook === 'useReducer') return React.useReducer(reduce, '');
  const [value, set] = React.useState('');
  return [value, action => set(previous => reduce(previous, action))];
}

const emptyTrace = ['frame', 'drained'].map(kind => ({
  kind, value: '', snapshot: '', snapshots: [], text: '', gap: [],
}));

const pop = { kind: 'sync', call: { id: 2, kind: 'pop' } };
const appendThenPop = [{ kind: 'transition', call: { id: 1, kind: 'append' } }, pop];

function captureQueue(hook, mode, requests) {
  let send;
  let renders = 0;
  const { rows } = captureReleaseTrace({
    mode,
    component(React) {
      const [value, dispatch] = useString(React, hook);
      send = dispatch;
      renders++;
      return React.createElement('box', { value });
    },
    read: ([node]) => ({ value: node.props.value }),
    steps(s) {
      for (const { kind, call } of requests) {
        s.dispatch(kind, () => send(call.kind === 'append' ? String(call.id) : 'pop'));
      }
    },
  });
  return { rows, renders };
}

test.each(['useState', 'useReducer'])('%s can drain a remove-last without a host frame', hook => {
  for (const mode of ['development', 'production']) {
    expect(captureQueue(hook, mode, [pop])).toEqual({
      rows: emptyTrace, renders: hook === 'useState' ? 1 : 2,
    });
    expect(captureQueue(hook, mode, appendThenPop).rows).toEqual(emptyTrace);
  }
});

// React and the release reconciler select their mode on first require.
function mutationHost(source, mode) {
  const cache = Module._cache;
  const previous = process.env.NODE_ENV;
  try {
    Module._cache = Object.create(null);
    process.env.NODE_ENV = mode;
    return classHost({ source, mode, hostMode: 'mutation' });
  } finally {
    Module._cache = cache;
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  }
}

function observeQueue(source, mode, hook, steps) {
  const { react, reconciler, root, host, scheduler, sync, flush } = mutationHost(source, mode);
  expect(Object.isFrozen(react.createElement('box').props)).toBe(mode === 'development');
  const frames = [];
  let send;
  let renders = 0;
  function Box({ adjust }) {
    const [value, dispatch] = useString(react, hook);
    send = dispatch;
    renders++;
    if (adjust && !value.includes(adjust)) send(adjust);
    else scheduler.log('render');
    return react.createElement('box', { value }, react.createElement('tail'));
  }
  const render = props => reconciler.updateContainer(react.createElement(Box, props), root, null, null);
  const read = () => host.container.children[0].props.value;
  host.setCommitObserver(stage => {
    if (stage === 'publish') frames.push(read());
  });
  try {
    render({});
    flush();
    steps({ sync, transition: react.startTransition, send, render, host, scheduler });
    flush();
    expect(root.pendingLanes).toBe(0);
    return { frames, renders, drained: read() };
  } finally {
    host.setCommitObserver(null);
    reconciler.updateContainer(null, root, null, null);
    flush();
  }
}

test.each(['useState', 'useReducer'])('the pin drains %s remove-last with no new frame', hook => {
  for (const mode of ['development', 'production']) {
    const idle = observeQueue('main', mode, hook, ({ sync, send }) => sync(() => send('pop')));
    expect(idle).toEqual({ frames: [''], renders: hook === 'useState' ? 1 : 2, drained: '' });
    const pending = observeQueue('main', mode, hook, ({ sync, transition, send }) => {
      transition(() => send('1'));
      sync(() => send('pop'));
    });
    expect(pending).toMatchObject({ frames: [''], drained: '' });
  }
});

function queueTrace(rows, silent) {
  return String.raw`---- MODULE Trace ----
EXTENDS Naturals, Sequences
VARIABLES requests, acknowledged, value, calculations, cursor
queue == <<requests, acknowledged, value, calculations>>
Reduce(s, call) == IF call.kind = "append" THEN Append(s, call.id)
                   ELSE IF Len(s) = 0 THEN s ELSE SubSeq(s, 1, Len(s) - 1)
Env == INSTANCE UpdateQueueEnvironment WITH
  InitialValue <- <<>>, Apply <- Reduce, DeferredClasses <- {"deferred"}
Word == ${tlaTraceValue(rows)}
Publish == \E classes \in (SUBSET Env!Classes) \ {{}} :
             Env!Publish(classes, Len(requests) + 1, <<>>)
Read(row) ==
  CASE row.kind = "transition" -> Env!SubmitDeferred(row.call, "deferred")
    [] row.kind = "sync" -> Env!SubmitUrgent(row.call)
    [] row.kind = "frame" -> Publish /\ value' = row.value
    [] row.kind = "drained" -> Env!Quiescent /\ value = row.value /\ UNCHANGED queue
Init == Env!Init /\ cursor = 1
Next == /\ cursor <= Len(Word)
        /\ \/ Read(Word[cursor]) /\ cursor' = cursor + 1
           \/ ${silent ? 'TRUE' : 'FALSE'} /\ Publish /\ UNCHANGED <<value, cursor>>
Spec == Init /\ [][Next]_<<queue, cursor>>
BeforeDrain == cursor < Len(Word)
NeverAccepted == cursor <= Len(Word)
====`;
}

test('a deferred append and urgent remove-last need a silent publication to reach drain', () => {
  const { rows } = captureQueue('useReducer', 'production', appendThenPop);
  expect(rows).toEqual(emptyTrace);
  const word = rows.map(row => ({ ...row, value: [...row.value].map(Number) }));
  word.splice(1, 0, ...appendThenPop);
  const framesOnly = queueTrace(word, false);
  checkTrace(framesOnly, 'BeforeDrain', true);
  checkTrace(framesOnly, 'NeverAccepted', false);
  checkTrace(queueTrace(word, true), 'NeverAccepted', true);
  const tampered = word.with(-1, { kind: 'drained', value: [1] });
  checkTrace(queueTrace(tampered, true), 'NeverAccepted', false);
});

test.each(['identity', 'pop'])('interrupting a deferred %s after a render adjustment (R-158, R-166)', action => {
  for (const mode of ['development', 'production']) {
    for (const source of ['release', 'main']) {
      for (const hook of ['useState', 'useReducer']) {
        const result = observeQueue(source, mode, hook, ({ sync, transition, render, host, scheduler, send }) => {
          sync(() => render({ adjust: 'a' }));
          transition(() => send(action));
          host.drainMicrotasks();
          scheduler.unstable_clearLog();
          scheduler.unstable_flushNumberOfYields(1);
          expect(scheduler.unstable_clearLog()).toEqual(['render']);
          sync(() => send('2'));
        });
        const duplicate = source === 'release' || hook === 'useReducer';
        expect(result.frames, [source, mode, hook].join(' ')).toEqual(duplicate ? ['', 'a', '2a', '2a'] : ['', 'a', '2a']);
        expect(result.drained).toBe('2a');
      }
    }
  }
});

function transitionTrace(frames) {
  return String.raw`---- MODULE Trace ----
EXTENDS Naturals, Sequences
VARIABLES cursor, visible
Frames == INSTANCE SuspenseTransitionsContract
Word == ${tlaTraceValue(frames)}
Init == cursor = 1 /\ visible = Frames!Empty
Next ==
  /\ cursor <= Len(Word)
  /\ LET row == Word[cursor]
         after == Frames!Frame(row.view, row.identity, row.value, row.pending, 0, 10, 10, FALSE)
         kind == IF cursor = 1 THEN "urgent" ELSE "transition"
     IN /\ Frames!Allows(visible, after, kind, cursor # 2)
        /\ visible' = after
  /\ cursor' = cursor + 1
Spec == Init /\ [][Next]_<<cursor, visible>>
NeverAccepted == cursor <= Len(Word)
====`;
}

test('the release can supersede a suspended target without hiding revealed content', async () => {
  const { react, reconciler, root, host, scheduler, flush } =
    classHost({ source: 'release', mode: 'development', hostMode: 'mutation' });
  const resources = [null, Promise.withResolvers(), Promise.withResolvers()];
  const suspended = [];
  const frames = [];
  let transition;
  let serial = 0;
  function App() {
    const [identity] = react.useState(() => ++serial);
    const [value, set] = react.useState(0);
    const [pending, start] = react.useTransition();
    transition = target => start(() => set(target));
    if (resources[value]) {
      suspended.push(value);
      throw resources[value].promise;
    }
    return react.createElement('content', { identity, value, pending });
  }
  async function settle(target) {
    scheduler.unstable_advanceTime(1000);
    resources[target].resolve();
    resources[target] = null;
    await setImmediate();
    flush();
  }
  host.setCommitObserver(stage => {
    if (stage !== 'publish') return;
    const visible = host.container.children.filter(node => !node.hidden);
    expect(visible).toHaveLength(1);
    frames.push({ view: visible[0].type, ...visible[0].props });
  });
  try {
    const app = react.createElement(react.Suspense, {
      fallback: react.createElement('fallback'),
    }, react.createElement(App));
    reconciler.flushSyncFromReconciler(() => reconciler.updateContainer(app, root, null, null));
    flush();
    const initial = { view: 'content', identity: 1, value: 0, pending: false };
    expect(frames).toEqual([initial]);
    transition(1);
    flush();
    expect(suspended).toContain(1);
    expect(frames).toEqual([initial, { ...initial, pending: true }]);
    transition(2);
    flush();
    expect(suspended).toContain(2);
    expect(frames).toHaveLength(2);
    await settle(2);
    expect(frames).toEqual([initial, { ...initial, pending: true }, { ...initial, value: 2 }]);
    await settle(1);
    expect(frames).toHaveLength(3);
    checkTrace(transitionTrace(frames), 'NeverAccepted', true);
    const hidden = frames.with(1, { ...frames[1], view: 'fallback' });
    checkTrace(transitionTrace(hidden), 'NeverAccepted', false);
  } finally {
    host.setCommitObserver(null);
    reconciler.updateContainer(null, root, null, null);
    flush();
  }
});

const request = (kind, value) => ({ kind, value });
const fixed = { base: 10, optimistic: 10, actionPending: false };
const result = value => ({ kind: 'frame', view: 'content', identity: 1, value, pending: false, input: value, ...fixed });
const preview = input => ({ ...result(0), pending: true, input });
const revealed = [request('urgent', 0), request('settle', 0), result(0)];

async function observeTransitions(source, mode, steps, { mount = 'urgent', initial = 0 } = {}) {
  const { react, reconciler, root, host, scheduler, sync, flush } = mutationHost(source, mode);
  const resources = [null, Promise.withResolvers(), Promise.withResolvers(), Promise.withResolvers()];
  const word = [request(mount, initial)];
  if (!resources[initial]) word.push(request('settle', initial));
  const suspended = new Set();
  let serial = 0;
  let target = initial;
  let shown;
  let update;
  function App() {
    const [identity] = react.useState(() => ++serial);
    const [value, setValue] = react.useState(initial);
    const [input, setInput] = react.useState(initial);
    const [pending, start] = react.useTransition();
    update = (kind, next) => {
      setInput(next);
      if (kind === 'urgent') setValue(next);
      else start(() => setValue(next));
    };
    if (resources[value]) {
      suspended.add(value);
      throw resources[value].promise;
    }
    return react.createElement('content', { identity, value, pending, input, ...fixed });
  }
  function begin(value, kind = 'transition') {
    target = value;
    word.push(request(kind, value));
    if (!resources[value]) word.push(request('settle', value));
    sync(() => update(kind, value));
    flush();
    if (resources[value]) expect(suspended.has(value)).toBe(true);
  }
  async function settle(value, { deferFlush = false } = {}) {
    const before = word.length;
    if (value === target) word.push(request('settle', value));
    scheduler.unstable_advanceTime(1000);
    resources[value].resolve();
    resources[value] = null;
    await setImmediate();
    if (!deferFlush) flush();
    if (value !== target) expect(word).toHaveLength(before);
  }
  host.setCommitObserver(stage => {
    if (stage !== 'publish') return;
    const nodes = host.container.children;
    const [primary] = nodes;
    let frame;
    if (primary.type === 'fallback') {
      expect(nodes).toHaveLength(1);
      expect(primary.hidden).toBeFalsy();
      frame = { ...result(0), view: 'fallback', identity: 0 };
    } else {
      expect(primary.type).toBe('content');
      const view = primary.hidden ? 'fallback' : 'content';
      expect(nodes.filter(node => !node.hidden).map(node => node.type)).toEqual([view]);
      frame = { kind: 'frame', view, ...primary.props };
    }
    if (frame.view === 'fallback' && shown?.view === 'fallback') {
      expect(frame).toEqual(shown); // Identical commits stutter even across requests (LLP 0044 B6).
    } else word.push(frame);
    shown = frame;
  });
  try {
    const app = react.createElement(react.Suspense, {
      fallback: react.createElement('fallback'),
    }, react.createElement(App));
    const render = () => reconciler.updateContainer(app, root, null, null);
    if (mount === 'transition') react.startTransition(render);
    else reconciler.flushSyncFromReconciler(render);
    flush();
    if (resources[initial]) expect(suspended.has(initial)).toBe(true);
    await steps(begin, settle);
    return word;
  } finally {
    host.setCommitObserver(null);
    reconciler.updateContainer(null, root, null, null);
    flush();
  }
}

async function capturedWord(steps, expected, options) {
  let word;
  for (const source of ['release', 'main']) {
    for (const mode of ['development', 'production']) {
      const captured = await observeTransitions(source, mode, steps, options);
      expect(captured, [source, mode].join(' ')).toEqual(word ?? expected);
      word = captured;
    }
  }
  return word;
}

function transitionWord(steps, expected) {
  return capturedWord((begin, settle) => {
    begin(1);
    return steps(begin, settle);
  }, [...revealed, request('transition', 1), preview(1), ...expected]);
}

function replayTransitions(word, accepted) {
  const run = () => replay(word, { environment: true });
  if (accepted) run();
  else expect(run).toThrow('SuspenseTransitionsEnvironment rejected the observed word');
}

test.each([1, 2])('only the last target is published when %i settles first', async first => {
  const word = await transitionWord(async (begin, settle) => {
    begin(2);
    await settle(first);
    await settle(first === 1 ? 2 : 1);
  }, [request('transition', 2), preview(2), request('settle', 2), result(2)]);
  replayTransitions(word, true);
  replayTransitions(word.toSpliced(-2, 0, result(1)), false);
  replayTransitions(word.with(-1, result(1)), false);
  replayTransitions(word.with(-3, preview(1)), false);
  replayTransitions(word.with(-3, { ...preview(2), view: 'fallback' }), false);
  replayTransitions(word.with(-1, { ...result(2), pending: true }), false);
});

test('replacing ready but unpublished work resets readiness', async () => {
  const word = await transitionWord(async (begin, settle) => {
    await settle(1, { deferFlush: true });
    begin(2);
    await settle(2);
  }, [request('settle', 1), request('transition', 2), preview(2), request('settle', 2), result(2)]);
  replayTransitions(word, true);
  replayTransitions(word.toSpliced(-2, 1), false);
});

test('returning to the visible value previews that input before clearing pending', async () => {
  const word = await transitionWord(async (begin, settle) => {
    begin(0);
    await settle(1);
  }, [request('transition', 0), request('settle', 0), preview(0), result(0)]);
  replayTransitions(word, true);
});

test.each([1, 2])('urgent fallback retains preview %i on the hidden primary (R-167)', async input => {
  const word = await transitionWord(async (begin, settle) => {
    if (input === 2) begin(2);
    begin(3, 'urgent');
    await settle(3);
    if (input === 2) await settle(2);
    await settle(1);
  }, [
    ...(input === 2 ? [request('transition', 2), preview(2)] : []),
    request('urgent', 3), { ...preview(input), view: 'fallback' }, request('settle', 3), result(3),
  ]);
  const fallback = word.findIndex(row => row.view === 'fallback');
  replayTransitions(word.slice(0, fallback), true);
  replayTransitions(word.slice(0, fallback + 1), true);
  replayTransitions(word, true);
  replayTransitions(word.with(fallback, { ...word[fallback], pending: false, input: 3 }), false);
  replayTransitions(word.with(fallback, { ...word[fallback], value: 3 }), false);
  replayTransitions(word.with(fallback, { ...word[fallback], identity: 2 }), false);
});

test.each([3, 2])('urgent fallback keeps the committed input until target %i reveals', async last => {
  const fallback = { ...result(0), view: 'fallback' };
  const word = await capturedWord(async (begin, settle) => {
    begin(3, 'urgent');
    if (last === 2) begin(2, 'urgent');
    await settle(last);
    if (last === 2) await settle(3);
  }, [
    ...revealed, request('urgent', 3), fallback,
    ...(last === 2 ? [request('urgent', 2)] : []), request('settle', last), result(last),
  ]);
  replayTransitions(word, true);
  replayTransitions(word.with(4, { ...fallback, input: 3 }), false);
});

test('urgent fallback for the pending target keeps the pending marker', async () => {
  const fallback = { ...preview(1), view: 'fallback' };
  const word = await transitionWord(async (begin, settle) => {
    begin(1, 'urgent');
    await settle(1);
  }, [request('urgent', 1), fallback, request('settle', 1), result(1)]);
  replayTransitions(word, true);
  replayTransitions(word.with(-3, { ...fallback, pending: false }), false);
});

test.each(['urgent', 'transition'])('%s mount shows only fallback before first reveal', async mount => {
  const fallback = { ...result(0), view: 'fallback', identity: 0 };
  const word = await capturedWord((_, settle) => settle(1), [
    request(mount, 1), fallback, request('settle', 1), { ...result(1), identity: expect.any(Number) },
  ], { mount, initial: 1 });
  replayTransitions(word, true);
  // The old frame used the encoded target (React value 1 plus one) even without a primary.
  replayTransitions(word.with(1, { ...fallback, input: 2, pending: mount === 'transition' }), false);
});
