import { loadReact } from './load-react.mjs';
import { makeHost } from './host.mjs';

export function classHost({source, mode, hostMode}) {
  let host;
  const build = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, hostMode);
    return host.config;
  });
  const {reconciler, constants, scheduler} = build;
  const raise = error => {throw error;};
  const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
    null, false, null, '', raise, raise, raise, () => {}, null);
  function sync(run) {
    const previous = host.config.getCurrentUpdatePriority();
    host.config.setCurrentUpdatePriority(constants.DiscreteEventPriority);
    try {run();}
    finally {host.config.setCurrentUpdatePriority(previous);}
  }
  function flush() {
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
    scheduler.unstable_clearLog();
  }
  return {...build, host, root, sync, flush};
}
