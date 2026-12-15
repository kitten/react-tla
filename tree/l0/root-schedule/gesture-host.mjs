import { makeHost } from '../../../harness/adapter/host.mjs';

// Gesture host for the pinned experimental build. startViewTransition is
// absent: defining it sends ordinary commits down the view-transition path.
export function makeGestureHost(react, constants, emit, hostMode = 'mutation') {
  const calls = [];
  const microtasks = [];
  const host = makeHost(react, constants, emit, hostMode);
  const note = (name) => calls.push(name);

  function callFunctions(args) {
    for (const arg of args) if (typeof arg === 'function') arg();
  }

  Object.assign(host.config, {
    scheduleMicrotask: (fn) => microtasks.push(fn),
    getCurrentGestureOffset() {
      note('getCurrentGestureOffset');
      return 0;
    },
    startGestureTransition(...args) {
      note('startGestureTransition');
      callFunctions(args);
      return null;
    },
    cloneMutableInstance(instance, keepChildren) {
      note('cloneMutableInstance');
      return {
        type: instance.type,
        props: instance.props,
        children: keepChildren && instance.children ? [...instance.children] : [],
      };
    },
    cloneRootViewTransitionContainer() {
      note('cloneRootViewTransitionContainer');
      return { children: [] };
    },
    removeRootViewTransitionClone() { note('removeRootViewTransitionClone'); },
    cancelRootViewTransitionName() { note('cancelRootViewTransitionName'); },
    restoreRootViewTransitionName() { note('restoreRootViewTransitionName'); },
  });
  delete host.config.startViewTransition;
  if (typeof host.config.appendChild !== 'function') {
    const append = (parent, child) => {
      parent.children = parent.children ?? [];
      parent.children.push(child);
    };
    Object.assign(host.config, {
      appendChild: append,
      appendChildToContainer: append,
      unhideInstance() {},
      unhideTextInstance() {},
      cloneMutableTextInstance: (instance) => instance,
    });
  }

  host.calls = calls;
  host.drainMicrotasks = (afterWalk = () => {}) => {
    let ran = 0;
    while (microtasks.length) {
      if (++ran > 1000) {
        const error = new Error('microtask drain exceeded 1000');
        error.microtasksRemaining = microtasks.length;
        throw error;
      }
      microtasks.shift()();
      afterWalk(ran);
    }
    return ran;
  };
  return host;
}
