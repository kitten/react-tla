import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';

// @ref LLP 0317#b4
const {react, reconciler, host, root, flush} = classHost({
  source: process.argv[2], mode: process.env.NODE_ENV, hostMode: 'mutation',
});
const h = react.createElement;
const frames = [];
const identities = new Map();
const rendered = new Set();
const callbackToken = (generation, key) => 4 * generation + 2 * key;
const Row = react.memo(function Row({callback, object}) {
  rendered.add(identities.get(callback));
  return h('item', {callback: identities.get(callback), object: identities.get(object)});
});
function List({generation}) {
  return [0, 1].map(key => {
    const callback = () => generation;
    const object = {generation};
    const id = callbackToken(generation, key);
    identities.set(callback, id);
    identities.set(object, id + 1);
    return h(Row, {key, callback, object});
  });
}
host.setCommitObserver(stage => {
  if (stage !== 'publish') return;
  frames.push(host.container.children.map(({props}, key) => ({
    rendered: rendered.has(callbackToken(frames.length, key)),
    observed: {callback: props.callback, object: props.object},
  })));
  rendered.clear();
});
for (const generation of [0, 1, 2]) {
  reconciler.updateContainer(h(List, {generation}), root, null, null);
  flush();
  assert.equal(frames.length, generation + 1);
}
console.log(JSON.stringify(frames));
