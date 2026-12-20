import assert from 'node:assert/strict';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const source = process.argv[2];
const mode = process.env.NODE_ENV;
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));

function capture(depth, boundary, site, input) {
  const { react: R, reconciler, root, host, sync, flush } = classHost({
    source, mode, hostMode: 'mutation', instrumentMain: false,
  });
  assert.equal(R.version, source === 'main' ? '19.3.0' : '19.3.1');
  const events = [];
  const owners = new Map();
  let hiding = false;
  function Child() {
    const [value, dispatch] = R.useReducer((n, increment) => n + increment, 4);
    if (!owners.has(dispatch)) owners.set(dispatch, owners.size + 1);
    const owner = owners.get(dispatch);
    events.push(['body', owner, value]);
    const setup = phase => () => {
      events.push(['setup', phase, owner]);
      return () => {
        events.push(['cleanup', phase, owner]);
        if (hiding && phase === site) {
          for (const action of input) {
            events.push(['send', phase, owner, action]);
            dispatch(action);
          }
        }
      };
    };
    R.useLayoutEffect(setup('layout'), []);
    R.useEffect(setup('passive'), []);
    return R.createElement('output', { owner, value });
  }
  host.setCommitObserver(phase => {
    if (phase !== 'publish') return;
    const [node] = host.container.children;
    if (node) events.push(['host', node.props.owner, node.props.value, !node.hidden]);
  });
  const child = R.createElement(Child, { key: 'fixed' });
  function render(hide) {
    hiding = hide;
    let element = child;
    for (let i = depth; i > 0; --i) {
      const mode = hide && i === boundary ? 'hidden' : 'visible';
      element = R.createElement(R.Activity, { mode }, element);
    }
    sync(() => reconciler.updateContainer(element, root, null, null));
    flush();
    events.push(['drain']);
  }
  render(false);
  render(true);
  render(false);
  return { depth, boundary, site, input, events };
}

const traces = [];
for (const depth of [2, 3]) {
  for (let boundary = 1; boundary <= depth; ++boundary) {
    for (const site of ['layout', 'passive']) {
      for (const input of depth === 2 ? [[1]] : [[1, 2], [2, 1]]) {
        traces.push(capture(depth, boundary, site, input));
      }
    }
  }
}
console.log(JSON.stringify(traces));
