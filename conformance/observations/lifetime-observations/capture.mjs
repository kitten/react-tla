import assert from 'node:assert/strict';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const { react, host, root, reconciler, sync, flush } = classHost({
  source, mode, hostMode: 'mutation', moveOnAppend: true, instrumentMain: false,
});
assert.equal(react.version, source === 'main' ? '19.3.0' : '19.3.1');
const h = react.createElement;
const update = children => reconciler.updateContainer(children, root, null, null);
const ref = react.createRef();
let commits = 0;
let mutationRef;
host.setCommitObserver(phase => {
  if (phase === 'publish') {
    commits++;
    mutationRef = ref.current;
  }
});

function useItem({ tag = 'item', path, selected }) {
  const [value, dispatch] = react.useReducer((n, delta) => n + delta, 1, n => n + 10);
  return h(tag, { value, dispatch, path, ref: selected ? ref : null });
}
function Row(props) { return useItem(props); }
function Other(props) { return useItem(props); }

function transact(work) {
  const before = commits;
  sync(work);
  flush();
  assert.equal(commits, before + 1);
  return host.container.children;
}

function stale(dispatch) {
  const before = commits;
  sync(() => dispatch(100));
  flush();
  assert.equal(commits, before);
}

function paths(scenario) {
  const empty = h(Row, { key: '' });
  const dash = h(Row, { key: '-' });
  const numeric = h(Row, { key: '1' });
  const implicit = h(Row);
  const tags = [empty, implicit, dash, numeric];
  const nested = [[empty], [empty]];
  const inputs = scenario === 'tags'
    ? [tags, [numeric, implicit, empty, dash], [], tags]
    : [nested, [[empty], [[null, empty]]], nested];
  const births = new Map();
  let first = 1;
  let retired;
  const word = inputs.map((input, i) => {
    const flat = react.Children.toArray(input);
    const nodes = transact(() => update(flat.map(child => react.cloneElement(child, { path: child.key }))));
    const rows = nodes.map(({ props: { path, dispatch, value } }, index) => {
      if (!births.has(dispatch)) births.set(dispatch, first + index);
      return { path, epoch: births.get(dispatch), value };
    });
    first += nodes.length;
    if (!i) retired = nodes.at(-1).props.dispatch;
    return rows;
  });
  stale(retired);
  transact(() => update(null));
  return word;
}

function refWord(scenario) {
  const owners = new Map();
  const hosts = new Map();
  const hostName = node => {
    if (node === null) return 'clear';
    assert(hosts.has(node));
    return hosts.get(node);
  };
  const retained = h(Row, { key: '', tag: 'item', selected: true });
  const render = (Type = Row, tag = 'item', key = '', mode = 'visible') => {
    const child = scenario === 'activity' && key === '' ? retained : h(Type, { key, tag, selected: true });
    update(scenario === 'activity' ? h(react.Activity, { mode }, child) : child);
  };
  const word = [];
  function turn(work) {
    const [node] = transact(work);
    const step = word.length + 1;
    if (node && !hosts.has(node)) hosts.set(node, String(step));
    if (node && !owners.has(node.props.dispatch)) owners.set(node.props.dispatch, step);
    word.push({
      host: hostName(node ?? null), mutation: hostName(mutationRef), layout: hostName(ref.current),
      shown: !!node && !node.hidden,
      owner: node ? owners.get(node.props.dispatch) : 0, value: node?.props.value ?? 0,
    });
    return node?.props.dispatch;
  }
  const first = turn(() => render());
  turn(() => first(2));
  if (scenario === 'activity') {
    turn(() => render(Row, 'item', '', 'hidden'));
    turn(() => render());
    turn(() => render(Row, 'item', '-'));
  } else {
    turn(() => {
      if (scenario === 'ordinary') render(Other);
      else {
        first(3);
        first(4);
        render(Row, 'replacement');
      }
    });
    turn(() => update(null));
  }
  const last = turn(() => render());
  stale(first);
  transact(() => last(1));
  assert.equal(host.container.children[0].props.value, 12);
  transact(() => update(null));
  return word;
}

function freshChild() {
  const render = mode => update(h(react.Activity, { mode }, h(Row, { key: '', selected: true })));
  const [item] = transact(() => render('visible'));
  const before = commits;
  sync(() => render('hidden'));
  flush();
  const publications = commits - before;
  assert.equal(item, host.container.children[0]);
  assert.equal(item.hidden, true);
  assert.equal(ref.current, null);
  transact(() => update(null));
  return publications;
}

console.log(JSON.stringify({
  freshChild: freshChild(),
  tags: paths('tags'), deep: paths('deep'),
  activity: refWord('activity'), ordinary: refWord('ordinary'), replace: refWord('replace'),
}));
