import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const modules = {
  FragmentNormalization: read('FragmentNormalization.tla'),
  ChildReconcileContract: read('../child-reconcile/ChildReconcileContract.tla'),
};

async function accepts(name, preserves) {
  const result = await check({
    source: `---- MODULE FragmentReplay ----
EXTENDS FragmentNormalization
ReplayNext ==
  /\\ chosen = "none"
  /\\ Probe(${JSON.stringify(name)})
  /\\ UNCHANGED remaining
  /\\ (observation'.visible[1][2] = observation'.before[1][2]) = ${preserves ? 'TRUE' : 'FALSE'}
ReplaySpec == Init /\\ [][ReplayNext]_vars
NeverAccepted == chosen = "none"
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Cases = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: module => modules[module],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeFragment(variant) {
  const observations = [];
  for (const name of ['transparent', 'nested', 'keyed', 'stable']) {
    const {react, reconciler, root, flush, host} = classHost(variant);
    const {createElement: h, Fragment, useState} = react;
    let mounts = 0;
    function Child() {
      const [token] = useState(() => ++mounts);
      return h('token', {value: token});
    }
    const element = h(Child, {key: 'item'});
    const plain = h(Fragment, null, element);
    const keyed = () => h(Fragment, {key: 'group'}, h(Child, {key: 'item'}));
    const pairs = {
      transparent: [element, plain],
      nested: [element, h(Fragment, null, plain)],
      keyed: [plain, keyed()],
      stable: [keyed(), keyed()],
    };
    const render = tree => {
      reconciler.updateContainer(tree, root, null, null);
      flush();
      assert.equal(host.container.children.length, 1);
      return host.container.children[0].props.value;
    };
    const [before, after] = pairs[name].map(render);
    const preserved = before === after;
    assert.ok(await accepts(name, preserved), `Fragment replay rejected ${name}`);
    assert.equal(await accepts(name, !preserved), false);
    observations.push({name, preserved});
  }
  return observations;
}
