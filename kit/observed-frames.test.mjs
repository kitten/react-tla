import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import Module from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { captureReleaseTrace, checkModule, tlaTraceValue } from '../public/api.mjs';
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

const emptyTrace = [{ kind: 'frame', value: '' }, { kind: 'drained', value: '' }];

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
function queueHost(source, mode) {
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
  const { react, reconciler, root, host, scheduler, sync, flush } = queueHost(source, mode);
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
