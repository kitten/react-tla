import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadReact } from '../../../harness/load-react.mjs';
import { makeHost } from '../../../harness/host.mjs';
import { check } from '../../../scripts/model-check.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const modules = {
  ClassQueue: read('ClassQueue.tla'),
  ClassPayload: read('ClassPayload.tla'),
  UpdateQueueContract: read('../update-queue/UpdateQueueContract.tla'),
};
const config = read('ClassQueue.alt.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION ReplaySpec')
  .replace(/^INVARIANTS .+$/m, 'INVARIANT NeverAccepted')
  .replace('MaxCalls = 2', 'MaxCalls = 0');

const sequence = items => `<<${items.join(', ')}>>`;
const toState = state => `(${Object.entries(state).map(([key, val]) => `(${JSON.stringify(key)} :> ${val})`).join(' @@ ')})`;

async function replay(actions) {
  const cases = actions.map((action, index) => `     ${index ? '[]' : '  '} pos = ${index} -> (${action})`).join('\n');
  const source = `---- MODULE ClassQueueReplay ----
EXTENDS ClassQueue
VARIABLE pos
ReplayInit == Init /\\ pos = 0
ReplayNext ==
  /\\ pos < ${actions.length}
  /\\ CASE
${cases}
  /\\ pos' = pos + 1
ReplaySpec == ReplayInit /\\ [][ReplayNext]_<<vars, pos>>
NeverAccepted == pos < ${actions.length}
====`;
  const result = await check({source, config, loadModule: name => modules[name]});
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

function fixture(variant) {
  const {source, mode, hostMode} = variant;
  let host;
  const {react, scheduler, constants, reconciler} = loadReact(source, mode, (r, c) => {
    host = makeHost(r, c, () => {}, hostMode);
    return host.config;
  });
  const {createElement: h, Component} = react;
  const raise = error => {throw error;};
  const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
    null, false, null, '', raise, raise, raise, () => {}, null);
  const actions = [];
  const callbacks = [];
  const publications = [];
  const lanes = [];
  if (source === "main") globalThis.__rtlaProbe = (event, data) => {
    if (event === "commit") lanes.push(data.lanes);
  };
  let instance;
  let id = 0;
  class Subject extends Component {
    state = {x: 0, y: 0};
    render() {
      scheduler.log(this.state.x);
      return h('class-value', {value: this.state}, h('tail'));
    }
  }
  const sync = run => {
    host.config.setCurrentUpdatePriority(constants.DiscreteEventPriority);
    try {run();}
    finally {host.config.setCurrentUpdatePriority(constants.NoEventPriority);}
  };
  const flush = () => {
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
    scheduler.unstable_clearLog();
  };
  reconciler.updateContainer(h(Subject, {step: 1, ref: ref => {instance = ref;}}), root, null, null);
  flush();
  lanes.length = 0;
  assert.equal(typeof instance.setState, 'function');
  assert.equal(typeof instance.forceUpdate, 'function');
  assert.throws(() => instance.setState(17), /takes an object/);
  assert.notEqual(typeof Object.getOwnPropertyDescriptor(Component.prototype, 'replaceState')?.value, 'function');
  const submit = (kind, key, arg, priority) => {
    const request = ++id;
    const cb = function () {
      assert.equal(this, instance);
      callbacks.push(request);
    };
    const update = () => {
      switch (kind) {
        case 'force': instance.forceUpdate(cb); break;
        case 'noop': instance.setState(() => null, cb); break;
        case 'append': instance.setState((state, props) => ({x: 10 * (state.x ?? 0) + props.step}), cb); break;
        case 'merge': instance.setState({[key]: arg}, cb); break;
        case 'replace': instance.updater.enqueueReplaceState(instance, {x: arg}, cb); break;
        default: throw Error(kind);
      }
    };
    if (priority === 'sync') sync(update);
    else react.startTransition(update);
    actions.push(`Submit("${kind}", "${key}", ${arg}, "${priority}", TRUE)`);
  };
  host.setCommitObserver(stage => {
    if (stage === 'publish') publications.push({...host.container.children[0].props.value});
  });
  const yieldBeforeMutation = () => {
    host.drainMicrotasks();
    scheduler.unstable_clearLog();
    scheduler.unstable_flushNumberOfYields(1);
    assert.equal(scheduler.unstable_clearLog().length, 1);
    assert.deepEqual(publications, []);
    assert.deepEqual(callbacks, []);
    actions.push('Prepare({"sync", "defer"})', 'Discard');
  };
  const commit = (classes, drainAll) => {
    const before = publications.length;
    if (drainAll) flush();
    else {
      host.drainMicrotasks();
      reconciler.flushSyncWork();
      scheduler.unstable_clearLog();
    }
    assert.equal(publications.length, before + 1);
    if (source === "main") {
      assert.equal(lanes.length, publications.length);
      if (!drainAll) assert.equal(lanes.at(-1), constants.DiscreteEventPriority);
      if (before) assert.notEqual(lanes.at(-1), lanes.at(-2));
    }
    const observed = publications.at(-1);
    assert.deepEqual(instance.state, observed);
    actions.push(`Prepare({${classes.map(item => JSON.stringify(item)).join(', ')}})`, 'Publish');
    actions.push('Layout');
    actions.push(`UNCHANGED vars /\\ value = ${toState(observed)} /\\ delivered = ${sequence(callbacks)}`);
  };
  return {actions, callbacks, publications, lanes, submit, yieldBeforeMutation, commit};
}

export async function observeQueue(variant) {
  const all = ['sync', 'defer'];
  const cases = [
    ['rebase', unit => {
      unit.submit('append', 'x', 0, 'defer');
      unit.submit('merge', 'y', 1, 'sync');
      unit.commit(['sync'], false);
      unit.commit(all, true);
    }],
    ['interrupt', unit => {
      unit.submit('append', 'x', 0, 'defer');
      unit.yieldBeforeMutation();
      unit.submit('force', 'x', 0, 'sync');
      unit.commit(['sync'], false);
      unit.commit(all, true);
    }],
    ['replace', unit => {
      unit.submit('merge', 'y', 1, 'sync');
      unit.submit('replace', 'x', 2, 'sync');
      unit.commit(all, true);
    }],
    ['nullish', unit => {
      unit.submit('append', 'x', 0, 'sync');
      unit.submit('noop', 'x', 0, 'sync');
      unit.commit(all, true);
    }],
  ];
  const observed = [];
  for (const [name, run] of cases) {
    const unit = fixture(variant);
    try {run(unit);}
    finally {delete globalThis.__rtlaProbe;}
    assert.ok(await replay(unit.actions), `${name}: class trace rejected`);
    if (name === 'rebase') {
      const wrong = [...unit.actions];
      wrong[wrong.length - 1] = wrong.at(-1).replace(/delivered = <<.*>>$/, 'delivered = <<2, 1, 2>>');
      assert.equal(await replay(wrong), false, 'duplicate callback trace accepted');
    }
    observed.push({name, publications: unit.publications, callbacks: unit.callbacks, lanes: unit.lanes});
  }
  return observed;
}
