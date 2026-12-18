import { loadReact } from './load-react.mjs';
import { flushWithMicrotasks, withUpdatePriority } from './drive.mjs';
import { makeHost } from './host.mjs';

export function classHost({source, mode, hostMode, instrumentMain, onCaughtError, onRecoverableError, moveOnAppend}, raise = error => { throw error; }) {
  let host;
  const build = loadReact(source, mode, (react, constants) => {
    host = makeHost(react, constants, () => {}, hostMode, {moveOnAppend});
    return host.config;
  }, {instrumentMain});
  const {reconciler, constants, scheduler} = build;
  const root = reconciler.createContainer(host.container, constants.ConcurrentRoot,
    null, false, null, '', raise, onCaughtError ?? raise, onRecoverableError ?? raise, () => {}, null);
  function sync(run) {
    withUpdatePriority(host, constants.DiscreteEventPriority, run);
  }
  function flush() {
    flushWithMicrotasks(host, scheduler);
    scheduler.unstable_clearLog();
  }
  return {...build, host, root, sync, flush};
}
