import assert from 'node:assert/strict';
import {classHost} from '../../../harness/adapter/class-host.mjs';

// @ref LLP 0317#b4
const {react, reconciler, host, root, flush} = classHost({
  source: process.argv[2], mode: process.env.NODE_ENV, hostMode: 'mutation',
});
const h = react.createElement;
const frames = [];
const identities = new Map();
const Row = react.memo(function Row({callback, object}) {
  return h('item', {callback: identities.get(callback), object: identities.get(object)});
});
function List({generation}) {
  return [0, 1].map(key => {
    const callback = () => generation;
    const object = {generation};
    const id = 2 * generation + key;
    identities.set(callback, id);
    identities.set(object, id);
    return h(Row, {key, callback, object});
  });
}
host.setCommitObserver(stage => {
  if (stage === 'publish') frames.push(host.container.children.map(({props}) => ({
    callback: props.callback, object: props.object,
  })));
});
for (const generation of [0, 1, 2]) {
  reconciler.updateContainer(h(List, {generation}), root, null, null);
  flush();
  assert.equal(frames.length, generation + 1);
}
console.log(JSON.stringify(frames));
