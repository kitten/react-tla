import { events, installEventLogger } from '2g';

export function observe(source) {
  installEventLogger();
  let sequence = 0;
  const host = events('host');
  const react = events('react');
  let muted = false;
  let suspenseStep;
  let transitionsStep;
  let storeProbes = false;
  const emit = (log, name, fields = {}) => {
    if (!muted) log(name, { ...fields, seq: sequence++ });
  };

  const valueCalls = new Map();
  if (source === 'main') {
    globalThis.__rtlaProbe = (name, fields) => {
      if (name.startsWith('transitions-')) {
        if (transitionsStep) emit(react, name, { step: transitionsStep, ...fields });
        return;
      }
      if (name.startsWith('store-') && !storeProbes) return;
      if (name.startsWith('suspense-')) {
        if (suspenseStep && fields.id) emit(react, name, {
          step: suspenseStep, id: fields.id, ...(name === 'suspense-listen' ? { lanes: fields.lanes } : {}),
        });
        return;
      }
      if (name === 'queue-render') {
        if (muted) return;
        const { hook, current, renderLanes } = fields;
        const queued = [...queueEntries(current.baseQueue, valueCalls), ...queueEntries(hook.queue.pending, valueCalls)];
        emit(react, name, { classes: renderLanes, base: hook.baseState, queued: JSON.stringify(queued) });
      } else {
        emit(react, name, fields);
      }
    };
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

  const emitHost = (name, fields) => {
    if (name === 'queue-case') valueCalls.clear();
    if (name === 'queue-request' && fields.kind === 'value') valueCalls.set(String(fields.label), fields.id);
    emit(host, name, fields);
  };
  emitHost.setTransitionsStep = step => { transitionsStep = step; };
  emitHost.setSuspenseStep = (step) => { suspenseStep = step; };
  emitHost.enableStoreProbes = () => { storeProbes = true; };
  emitHost.suppress = (run) => {
    muted = true;
    try { run(); } finally { muted = false; }
  };
  return emitHost;
}

function queueEntries(tail, valueCalls) {
  if (tail === null) return [];
  const entries = [];
  let entry = tail;
  do {
    entry = entry.next;
    entries.push([typeof entry.action === 'function' ? entry.action.rtlaId : valueCalls.get(entry.action), entry.lane, entry.hasEagerState, entry.eagerState]);
  } while (entry !== tail);
  return entries;
}
