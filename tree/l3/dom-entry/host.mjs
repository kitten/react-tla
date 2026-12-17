import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {makeHost} from '../../../harness/adapter/host.mjs';
import {loadReact} from '../../../harness/adapter/load-react.mjs';
import {flushWithMicrotasks} from '../../../harness/adapter/drive.mjs';
import {source, mode} from './runtime.mjs';

export async function hostTraces() {
  const traces = [];
  for (const scenario of ['action', 'passive', 'nullIdle']) {
    const active = scenario === 'action';
    const idle = scenario === 'nullIdle' ? null : {pending: false};
    let host, form, instance, resets = 0, calls = 0;
    const {react, reconciler, constants, scheduler} = loadReact(source, mode, (React, constants) => {
      host = makeHost(React, constants, () => {}, 'mutation');
      host.config.NotPendingTransition = idle;
      host.config.HostTransitionContext = React.createContext(idle);
      const {createInstance} = host.config;
      host.config.createInstance = (...args) => {
        const node = createInstance(...args);
        if (args[0] === 'form') {
          form = args[4];
          instance = node;
        }
        return node;
      };
      host.config.resetFormInstance = node => {
        assert.equal(node, instance);
        resets++;
      };
      return host.config;
    }, {instrumentMain: false});
    const failures = [];
    const raise = e => { failures.push(e); };
    const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
      null, false, null, '', raise, raise, raise, () => {}, null);
    const flush = () => flushWithMicrotasks(host, scheduler);
    const data = {amount: 3};
    const status = {pending: true, data};
    const reads = [];
    function Child() {
      const value = react.useContext(host.config.HostTransitionContext);
      assert(value === idle || value === status);
      react.useLayoutEffect(() => { reads.push(value === status); });
      return null;
    }
    reconciler.updateContainer(react.createElement('form', null, react.createElement(Child)), root, null, null);
    flush();
    const trace = [{state: {scenario}}];
    const record = phase => trace.push({state: {phase, calls, resets, reads: [...reads], errors: failures.length}});
    record('mounted');
    const {promise, resolve} = Promise.withResolvers();
    function action(arg) {
      calls++;
      assert.equal(arg, data);
      return promise;
    }
    reconciler.startHostTransition(form, status, active ? action : null, data);
    record('start');
    host.drainMicrotasks();
    record('pending');
    resolve();
    await setImmediate();
    flush();
    for (const failure of failures) {
      assert(failure instanceof TypeError);
      assert.match(failure.message, /null.*then/);
    }
    record('settled');
    reconciler.updateContainer(null, root, null, null);
    flush();
    traces.push(trace);
  }
  return traces;
}
