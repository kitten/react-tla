import { expect, test } from 'vitest';
import { classHost } from '../../harness/adapter/class-host.mjs';
import { captureReleaseTrace } from '../../kit/release-capture.mjs';

test.each(['main', 'release'])('%s separates memo skips, hook rerenders and dropped Strict Mode bodies', source => {
  const ordinary = classHost({ source, mode: 'production', hostMode: 'mutation', instrumentMain: false });
  const entries = [];
  let dispatch;
  const Memo = ordinary.react.memo(function Target({ adjust }) {
    const [value, set] = ordinary.react.useReducer((_, next) => next, 0);
    dispatch = set;
    entries.push(value);
    if (adjust && value === 0) set(1);
    return ordinary.react.createElement('row', null, String(value));
  });
  const frames = [];
  const ordinaryRoot = ordinary.host.container;
  ordinary.host.setCommitObserver(phase => {
    if (phase === 'publish') frames.push(ordinaryRoot.children[0]?.children[0]?.text);
  });
  function render(adjust) {
    ordinary.sync(() => ordinary.reconciler.updateContainer(
      ordinary.react.createElement(Memo, { adjust }), ordinary.root, null, null,
    ));
    ordinary.flush();
  }
  render(false);
  expect(entries.splice(0)).toEqual([0]);
  render(false);
  expect(entries.splice(0)).toEqual([]);
  ordinary.sync(() => dispatch(0));
  ordinary.flush();
  expect(entries.splice(0)).toEqual([0]);
  expect(frames).toEqual(['0']);
  render(true);
  expect(entries).toEqual([0, 1]);
  expect(frames).toEqual(['0', '1']);

  const strict = classHost({ source, mode: 'development', hostMode: 'mutation', instrumentMain: false });
  const calls = [];
  const publications = [];
  let update;
  const Target = strict.react.memo(function Target({ value }) {
    calls.push(value);
    strict.scheduler.log(value);
    return strict.react.createElement('row', null, value);
  });
  function Parent() {
    const [value, set] = strict.react.useState('base');
    update = set;
    return strict.react.createElement(Target, { value });
  }
  strict.host.setCommitObserver(phase => {
    if (phase === 'publish') publications.push(strict.host.container.children[0]?.children[0]?.text);
  });
  strict.sync(() => strict.reconciler.updateContainer(
    strict.react.createElement(strict.react.StrictMode, null, strict.react.createElement(Parent)),
    strict.root, null, null,
  ));
  strict.flush();
  expect(calls.splice(0)).toEqual(['base', 'base']);
  strict.react.startTransition(() => update('continued'));
  strict.host.drainMicrotasks();
  strict.scheduler.unstable_flushNumberOfYields(1);
  expect(calls.splice(0)).toEqual(['continued', 'continued']);
  expect(publications).toEqual(['base']);
  strict.flush();
  expect(calls).toEqual([]);
  expect(publications).toEqual(['base', 'continued']);

  strict.react.startTransition(() => update('dropped'));
  strict.host.drainMicrotasks();
  strict.scheduler.unstable_flushNumberOfYields(1);
  expect(calls.splice(0)).toEqual(['dropped', 'dropped']);
  expect(publications).toEqual(['base', 'continued']);
  strict.sync(() => update('winner'));
  strict.flush();
  expect(calls).toEqual(['winner', 'winner']);
  expect(publications).toEqual(['base', 'continued', 'winner']);
});

test.each(['main', 'release'])('%s keeps a replayed host ref on the same lifetime across a store refresh', source => {
  let snapshot = 0;
  let host;
  let Context;
  let Target;
  const listeners = new Set();
  const log = [];
  const subscribe = listener => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const getSnapshot = () => snapshot;
  const ref = instance => {
    host ??= instance;
    log.push(['attach', instance === host]);
    return () => { log.push(['ref-cleanup', instance === host]); };
  };

  const { rows } = captureReleaseTrace({
    source, mode: 'development', strict: true,
    read: () => ({ log: log.slice() }),
    component(react) {
      Context ??= react.createContext(-1);
      Target ??= function Target() {
        const leftContext = react.useContext(Context);
        const rightContext = react.useContext(Context);
        const left = react.useSyncExternalStore(subscribe, getSnapshot);
        const right = react.useSyncExternalStore(subscribe, getSnapshot);
        log.push(['body', left, right, leftContext, rightContext]);
        react.useLayoutEffect(() => {
          log.push(['layout-setup']);
          return () => { log.push(['layout-cleanup']); };
        }, []);
        react.useEffect(() => {
          log.push(['passive-setup', listeners.size]);
          return () => {
            log.push(['passive-cleanup', listeners.size]);
            snapshot = 1;
            for (const notify of listeners) notify();
          };
        }, []);
        return react.createElement('row', { ref }, String(left));
      };
      return react.createElement(Context, { value: 0 }, react.createElement(Target, { key: 'target-key' }));
    },
  });

  const frames = rows.filter(row => row.kind === 'frame');
  expect(frames.map(row => [row.text, row.snapshots])).toEqual([
    ['0', [0, 0]], ['1', [1, 1]],
  ]);
  expect(frames[0].log).toEqual([['body', 0, 0, 0, 0], ['body', 0, 0, 0, 0]]);
  expect(rows.at(-1).kind).toBe('drained');
  expect(frames[1].log).toEqual([
    ['body', 0, 0, 0, 0], ['body', 0, 0, 0, 0], ['attach', true], ['layout-setup'], ['passive-setup', 2],
    ['layout-cleanup'], ['ref-cleanup', true], ['passive-cleanup', 0],
    ['attach', true], ['layout-setup'], ['passive-setup', 2], ['body', 1, 1, 0, 0], ['body', 1, 1, 0, 0],
  ]);
  expect(rows.at(-1).log).toEqual(frames[1].log);
});
