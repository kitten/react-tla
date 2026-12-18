import assert from 'node:assert/strict';
import { flushWithMicrotasks } from '../../../harness/adapter/drive.mjs';
import { makeHost } from '../../../harness/adapter/host.mjs';
import { loadReact } from '../../../harness/adapter/load-react.mjs';

const [source, mode, cases, probe] = process.argv.slice(2);
const probeLanes = probe === 'lanes';
if (probeLanes) assert.equal(source, 'main');
assert.ok(['main', 'release'].includes(source) && ['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);

function observe([site, route, slot, mounting]) {
  const lanes = [];
  if (probeLanes) globalThis.__rtlaProbe = (name, fields) => {
    if (name === 'commit') lanes.push(fields.lanes);
  };
  let host;
  const { react: R, reconciler, constants, scheduler } = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, 'mutation');
    return host.config;
  }, { instrumentMain: probeLanes });
  const h = R.createElement;
  const trace = [];
  const fault = new Error(site);
  let armed = false, held = null, setValue;
  const hosts = new Map();
  function record(name, index = 0, generation = 0) {
    trace.push([name, index, generation]);
    if (armed && name === site && index === slot) {
      armed = false;
      trace.push(['throw', index, generation]);
      throw fault;
    }
  }
  const report = name => error => record(error === fault ? name : 'unexpected');
  const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
    null, false, null, '', report('uncaught'), report('caught'), report('recoverable'), () => {}, null);
  function ref(node) {
    if (node === null) {
      const id = hosts.get(held);
      held = null;
      record('null-detach', id);
      return;
    }
    if (!hosts.has(node)) hosts.set(node, hosts.size + 1);
    held = node;
    record('attach', hosts.get(node));
    if (site === 'null-detach') return;
    return () => {
      held = null;
      record('detach', hosts.get(node));
    };
  }
  class Boundary extends R.Component {
    state = { failed: false };
    static getDerivedStateFromError(error) { return { failed: true, error }; }
    componentDidCatch(error) { record(error === fault ? 'catch' : 'unexpected', this.props.id); }
    render() {
      if (!this.state.failed) return this.props.children;
      return h('fallback', { value: this.state.error === fault ? this.props.id : -1 });
    }
  }
  class Lifecycle extends R.Component {
    componentDidUpdate() { record('update'); }
    componentWillUnmount() { record('unmount'); }
    render() { return this.props.children; }
  }
  function Primary({ generation }) {
    const [value, set] = R.useState(0);
    setValue = set;
    function effect(kind, i) {
      return () => {
        record(kind + '-setup', i, generation);
        return () => record(kind + '-clean', i, generation);
      };
    }
    R.useLayoutEffect(effect('layout', 1), [generation]);
    R.useLayoutEffect(effect('layout', 2), [generation]);
    R.useLayoutEffect(effect('layout', 3), [generation]);
    R.useEffect(effect('passive', 1), [generation]);
    R.useEffect(effect('passive', 2), [generation]);
    R.useEffect(effect('passive', 3), [generation]);
    return h('primary', { ref, value });
  }
  function Sibling({ generation }) {
    R.useLayoutEffect(() => record('sibling-layout', 0, generation), [generation]);
    R.useEffect(() => record('sibling-passive', 0, generation), [generation]);
    return null;
  }

  function snapshot() {
    const children = host.container.children;
    assert.ok(children.length <= 1 && !children[0]?.hidden);
    const child = children[0];
    if (held) assert.equal(held, child);
    record(child?.type ?? 'empty', child?.props.value ?? 0, hosts.get(held) ?? 0);
  }
  host.setCommitObserver(phase => { if (phase === 'publish') snapshot(); });
  const sync = fn => {
    reconciler.flushSyncFromReconciler(fn);
    const atReturn = trace.length;
    flushWithMicrotasks(host, scheduler);
    assert.equal(trace.length, atReturn, 'Work escaped the synchronous flush');
  };
  function render(generation) {
    const deleting = generation === 2 && (['unmount', 'detach', 'null-detach'].includes(site) || ['outer', 'lost'].includes(route));
    const key = generation === 3 ? 'fresh' : 'original';
    let tree = deleting ? h('pending', { value: 0 }) : h(R.Fragment, { key },
      h(Lifecycle, null, h(Primary, { generation })), h(Sibling, { generation }));
    if (route !== 'root' && !(deleting && route !== 'inner')) tree = h(Boundary, { id: 1, key }, tree);
    if (route === 'inner' || route === 'outer') tree = h(Boundary, { id: 2, key }, tree);
    const update = () => reconciler.updateContainer(tree, root, null, null);
    if (probeLanes && generation === 2) {
      lanes.length = 0;
      update();
      flushWithMicrotasks(host, scheduler);
      assert.deepEqual(lanes, [32, 2], site + ' ' + route);
    } else sync(update);
  }
  if (!mounting) {
    render(1);
    sync(() => setValue(7));
    assert.deepEqual(trace.at(-1), ['primary', 7, 1]);
    assert.equal(held, host.container.children[0]);
  }
  armed = true;
  render(2);
  record('settled');
  snapshot();
  render(3);
  record('settled');
  snapshot();
  assert.equal(armed, false, site + ' did not throw');
  return trace;
}

const inputs = JSON.parse(cases);
console.log(JSON.stringify(inputs.map(observe)));
