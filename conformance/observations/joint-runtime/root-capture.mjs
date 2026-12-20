import assert from 'node:assert/strict';
import { loadHost } from './host.mjs';

export function captureRoot(source) {
  const rows = [];
  const errors = [];
  const inspect = source === 'main';
  let turn = 0;
  let closing = false;
  let proposal;
  let started = 0;
  let scheduledLane;
  const profile = {
    markRenderScheduled(lane) { scheduledLane = lane; },
    markRenderStarted(lanes) {
      if (closing) return;
      assert.equal(lanes, scheduledLane);
      rows.push(['start', ++started]);
    },
    markCommitStarted(lanes) {
      if (!closing) assert.equal(lanes, scheduledLane);
    },
  };
  const { react, reconciler, host, root, constants, sync, flush } = loadHost(source, profile, error => errors.push(error));
  const Context = react.createContext(0);
  const refs = { a: react.createRef(), b: react.createRef() };

  function visible() {
    const item = host.container.children[0];
    return item ? [item.props.read, item.props.name] : [0, ''];
  }

  function attached() {
    return Object.entries(refs).filter(([, ref]) => ref.current !== null).map(([key, ref]) => {
      assert.equal(key, ref.current.props.name);
      assert(host.container.children.includes(ref.current));
      return key;
    });
  }

  function Panel({ name }) {
    const read = react.useContext(Context);
    const owner = started;
    proposal = [read, name];
    react.useLayoutEffect(() => {
      rows.push(['layout', visible(), attached(), ...(inspect ? [owner] : [])]);
      return () => { if (!closing) rows.push(['layout-clean', read]); };
    }, [read]);
    react.useEffect(() => {
      rows.push(['passive', visible(), ...(inspect ? [owner] : [])]);
      return () => { if (!closing) rows.push(['passive-clean', read]); };
    }, [read]);
    return react.createElement('item', { key: name, ref: refs[name], name, read });
  }

  host.setCommitObserver(stage => {
    if (stage === 'begin') {
      rows.push(['claim', visible(), attached(), proposal, ...(inspect ? [started] : [])]);
    } else {
      rows.push(['publish', visible(), attached()]);
    }
  });
  function drain() {
    for (let i = 0; i < 6; i++) flush();
    assert.deepEqual(errors, []);
  }

  try {
    for (const key of ['a', 'b']) {
      const value = ++turn;
      const element = react.createElement(Context.Provider, { value }, react.createElement(Panel, { name: key }));
      rows.push(['submit', value, key]);
      react.startTransition(() => reconciler.updateContainer(element, root, null, null));
      if (inspect) {
        assert(scheduledLane > 0 && (scheduledLane & (scheduledLane - 1)) === 0);
        assert.notEqual(scheduledLane, constants.DiscreteEventPriority);
        assert.notEqual(scheduledLane, constants.DefaultEventPriority);
        assert.equal(root.pendingLanes, scheduledLane);
      }
      drain();
    }
    return { version: react.version, rows };
  } finally {
    closing = true;
    host.setCommitObserver(null);
    sync(() => reconciler.updateContainer(null, root, null, null));
    drain();
  }
}
