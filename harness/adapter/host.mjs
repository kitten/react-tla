export function makeHost(react, constants, emit, mode, { moveOnAppend = false } = {}) {
  const container = { children: [] };
  const microtasks = [];
  let priority = constants.NoEventPriority;
  let mutated = false;
  let observeCommit;
  const persistence = mode === 'persistence';
  const noteMutation = () => {
    if (mutated) return;
    mutated = true;
    emit('commit-phase', { phase: 'mutation' });
  };
  const append = (parent, child) => parent.children.push(child);
  const remove = (parent, child) => parent.children.splice(parent.children.indexOf(child), 1);
  const appendCommitted = (parent, child) => {
    if (moveOnAppend && parent.children.includes(child)) remove(parent, child);
    append(parent, child);
    noteMutation();
  };
  const insert = (parent, child, before) => {
    if (parent.children.includes(child)) remove(parent, child);
    parent.children.splice(parent.children.indexOf(before), 0, child);
  };
  const config = {
    supportsMutation: !persistence,
    supportsPersistence: persistence,
    supportsHydration: false,
    isPrimaryRenderer: true,
    noTimeout: -1,
    supportsMicrotasks: true,
    scheduleMicrotask: (fn) => microtasks.push(fn),
    scheduleTimeout: setTimeout,
    cancelTimeout: clearTimeout,
    getRootHostContext: () => ({}),
    getChildHostContext: (context) => context,
    shouldSetTextContent: () => false,
    createInstance: (type, props) => ({ type, props, children: [] }),
    createTextInstance: (text) => ({ text }),
      appendInitialChild: (parent, child) => { append(parent, child); noteMutation(); },
    finalizeInitialChildren: () => false,
    prepareForCommit() {
      observeCommit?.('begin');
      emit('commit-start');
      emit('commit-phase', { phase: 'prepare' });
      mutated = false;
      return null;
    },
    resetAfterCommit() {
      observeCommit?.('publish');
      emit('commit-phase', { phase: 'reset' });
      emit('commit-end', { childCount: container.children.length });
      const child = container.children[0];
      if (child?.type === 'queue-value') emit('queue-publication', { value: child.props.value });
    },
    getPublicInstance: (instance) => instance,
    getCurrentUpdatePriority: () => priority,
    setCurrentUpdatePriority: (value) => { priority = value; },
    resolveUpdatePriority: () => priority || constants.DefaultEventPriority,
    resolveEventType: () => null,
    resolveEventTimeStamp: () => -1.1,
    shouldAttemptEagerTransition: () => false,
    trackSchedulerEvent() {},
    maySuspendCommit: () => false,
    maySuspendCommitOnUpdate: () => false,
    maySuspendCommitInSyncRender: () => false,
    preloadInstance: () => true,
    startSuspendingCommit() {},
    suspendInstance() {},
    suspendOnActiveViewTransition() {},
    waitForCommitToBeReady: () => null,
    getSuspendedCommitReason: () => null,
    NotPendingTransition: null,
    HostTransitionContext: react.createContext(null),
    detachDeletedInstance() {},
    preparePortalMount() {},
    resetFormInstance() {},
    requestPostPaintCallback() {},
    getInstanceFromNode: () => null,
    beforeActiveInstanceBlur() {},
    afterActiveInstanceBlur() {},
    rendererPackageName: 'react-tla-harness',
    rendererVersion: react.version,
    extraDevToolsConfig: null,
    ...(persistence ? {
      cloneInstance: (instance, _type, _oldProps, props, keepChildren) => ({
        ...instance, props, children: keepChildren ? [...instance.children] : [],
      }),
      cloneHiddenInstance: (instance) => ({ ...instance, hidden: true }),
      cloneHiddenTextInstance: (instance) => ({ ...instance, hidden: true }),
      createContainerChildSet: () => [],
      appendChildToContainerChildSet: (set, child) => set.push(child),
      finalizeContainerChildren() {},
      replaceContainerChildren: (target, children) => { target.children = children; noteMutation(); },
    } : {
      appendChildToContainer: appendCommitted,
      appendChild: appendCommitted,
      insertBefore: insert,
      insertInContainerBefore: insert,
      removeChild: remove,
      removeChildFromContainer: remove,
      commitUpdate: (instance, _type, _oldProps, props) => { instance.props = props; noteMutation(); },
      hideInstance: (instance) => { instance.hidden = true; noteMutation(); },
      hideTextInstance: (instance) => { instance.hidden = true; noteMutation(); },
      unhideInstance: (instance) => { instance.hidden = false; noteMutation(); },
      unhideTextInstance: (instance) => { instance.hidden = false; noteMutation(); },
      commitTextUpdate: (instance, _oldText, text) => { instance.text = text; },
      clearContainer: (target) => { target.children.length = 0; },
    }),
  };
  return {
    config,
    setCommitObserver(observer) { observeCommit = observer; },
    container,
    drainMicrotasks() {
      while (microtasks.length) microtasks.shift()();
    },
  };
}
