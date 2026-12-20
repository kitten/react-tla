import assert from 'node:assert/strict';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const source = process.argv[2];
const mode = process.env.NODE_ENV;
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));

function capture(strict) {
  const { react, host, root, reconciler, sync, flush } = classHost({
    source, mode, hostMode: 'mutation', instrumentMain: false,
  });
  const log = [];
  let mounted, held;
  const ref = node => {
    assert.equal(node, host.container.children[0]);
    mounted ??= node;
    assert.equal(node, mounted);
    assert.equal(held, undefined);
    held = node;
    log.push(['ref', 'root']);
    return () => {
      assert.equal(held, mounted);
      held = undefined;
      log.push(['ref', 'clear']);
    };
  };
  host.setCommitObserver(stage => {
    if (stage === 'publish') {
      const [row] = host.container.children;
      assert.equal(host.container.children.length, 1);
      if (held !== undefined) assert.equal(held, row);
      log.push(['publish', row.props.value], ['held', held === row ? 'root' : 'clear']);
    }
  });

  let sent = false;
  function Owner() {
    const [value, dispatch] = react.useReducer((n, action) => n + action, 0);
    log.push(['render', value]);
    react.useLayoutEffect(() => {
      log.push(['setup', ['layout', 1, value]]);
      return () => {
        log.push(['cleanup', ['layout', 1, value]]);
        if (!sent) {
          sent = true;
          log.push(['dispatch', 1]);
          dispatch(1);
        }
      };
    }, [value]);
    react.useEffect(() => {
      log.push(['setup', ['passive', 2, value]]);
      return () => log.push(['cleanup', ['passive', 2, value]]);
    }, [value]);
    return react.createElement('row', { value, ref });
  }
  const element = react.createElement(Owner);
  sync(() => reconciler.updateContainer(strict ? react.createElement(react.StrictMode, null, element) : element, root, null, null));
  flush();
  assert.equal(held, host.container.children[0]);
  return log;
}

console.log(JSON.stringify([capture(false), capture(true)]));
