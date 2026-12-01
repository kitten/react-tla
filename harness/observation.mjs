import { events, installEventLogger } from '2g';

export function observe(source) {
  installEventLogger();
  let sequence = 0;
  const host = events('host');
  const react = events('react');
  const emit = (log, name, fields = {}) => log(name, { ...fields, seq: sequence++ });

  if (source === 'main') {
    globalThis.__rtlaProbe = (name, fields) => emit(react, name, fields);
    globalThis.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true,
      checkDCE() {},
      inject(internals) {
        internals.injectProfilingHooks?.({
          markRenderScheduled: (lane) => profile('render-scheduled', lane),
          markRenderStarted: (lanes) => profile('render-started', lanes),
          markRenderYielded: () => profile('render-yielded'),
          markRenderStopped: () => profile('render-stopped'),
          markCommitStarted: (lanes) => profile('commit-started', lanes),
          markCommitStopped: () => profile('commit-stopped'),
          markLayoutEffectsStarted: (lanes) => profile('layout-effects-started', lanes),
          markLayoutEffectsStopped: () => profile('layout-effects-stopped'),
          markPassiveEffectsStarted: (lanes) => profile('passive-effects-started', lanes),
          markPassiveEffectsStopped: () => profile('passive-effects-stopped'),
          markStateUpdateScheduled: (_fiber, lane) => profile('state-update-scheduled', lane),
        });
        return 1;
      },
      onScheduleFiberRoot() {},
      onCommitFiberRoot(_id, { pendingLanes, suspendedLanes, pingedLanes }) {
        emit(react, 'root', { pendingLanes, suspendedLanes, pingedLanes });
      },
      onPostCommitFiberRoot() {},
      setStrictMode() {},
    };
  }

  function profile(marker, lanes = 0) {
    emit(react, 'profile', { marker, lanes });
  }

  return (name, fields) => emit(host, name, fields);
}
