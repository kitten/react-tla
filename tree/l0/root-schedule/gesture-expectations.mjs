// Expected last drain shared by the live pinned gesture fixtures and
// the check of their retained host views.
const gestures = {
  'gesture-schedules-task': { walk: 0, task1: true, task2: false },
  'gesture-other-root-renders': { walk: 1, task1: false, task2: false },
  'gesture-same-event-discrete': { log: 'r2:discrete|r1:gesture:mounted', walk: 2, task1: false, task2: false },
  'gesture-discrete-and-transition': { walk: 2, task1: false, task2: true },
  'gesture-default-walk': { walk: 1, task1: false, task2: true, lanes: 32 },
  'gesture-continuous-walk': { walk: 1, task1: false, task2: true, lanes: 8 },
  'gesture-same-root-discrete': { log: 'r1:mounted:discrete|r1:gesture:discrete', walk: 1, task1: false, task2: false },
  'gesture-claimed-default-followup': { log: 'r2:default|r1:gesture:mounted', walk: 2, task1: false, task2: false },
  'gesture-suspends-transition-task': { walk: 2, task1: false, task2: false, lanes1: 320 },
  'detached-default-before-gesture': { walk: 2, task1: false, task2: false, lanes1: 320 },
  'detached-continuous-before-gesture': { walk: 2, task1: false, task2: false, lanes1: 320 },
  'detached-gesture-default-before-transition': { walk: 2, task1: false, task2: false, lanes1: 576 },
  'detached-gesture-continuous-before-transition': { walk: 2, task1: false, task2: false, lanes1: 576 },
  'detached-idle-turn-consumes-residue': { walk: 2, task1: false, task2: false, lanes1: 576 },
  'gesture-renders-in-scheduler-task': { walk: 1, task1: false, task2: false, lanes1: 64, log: 'r1:mounted:discrete|r1:gesture:discrete' },
  'gesture-rerenders-after-same-root-update': { walk: 1, task1: false, task2: false, lanes1: 64, log: 'r1:mounted:discrete|r1:gesture:discrete' },
  'gesture-after-sync-drain': { walk: 0, task1: true, task2: false, lanes1: 64 },
  'gesture-transition-claim': { walk: 0, task1: true, task2: true },
  'gesture-same-root-default': { walk: 0, task1: true, task2: false, lanes1: 96, log: '' },
  'gesture-same-root-default-with-discrete-other-root': { walk: 0, task1: true, task2: false, lanes1: 96, log: 'r2:discrete' },
  'gesture-same-root-continuous': { walk: 0, task1: true, task2: false, lanes1: 72, log: '' },
  'gesture-same-root-continuous-with-discrete-other-root': { walk: 0, task1: true, task2: false, lanes1: 72, log: 'r2:discrete' },
  'gesture-claimed-same-root-default': { walk: 2, task1: false, task2: false, log: 'r1:mounted:default|r1:gesture:default' },
  'gesture-claimed-same-root-continuous': { walk: 2, task1: false, task2: false, log: 'r1:mounted:blocking|r1:gesture:blocking' },
};

export function expectedGesture(fixture) {
  return fixture.gestureTaskOrder ? gestures['gesture-suspends-transition-task'] : gestures[fixture.id];
}
