export default [
  {
    name: 'schedule a second microtask for the same turn',
    find: 'pending === 0 ? 1 : pending',
    replace: 'pending + 1',
    property: 'OnePendingMicrotask',
  },
  {
    name: 'leave a scheduler task after flushing sync work',
    find: 'if (lane1 === "sync" || lane1 === "gesture") {\n      lane1 = "none";\n      node1 = 0;',
    replace: 'if (lane1 === "sync" || lane1 === "gesture") {\n      lane1 = "none";\n      node1 = mint;',
    property: 'SyncFlushLeavesNoTask',
  },
  {
    name: 'flush only the first sync root in the microtask',
    find: 'if (scheduled2) {',
    replace: 'if (false && scheduled2) {',
    property: 'IdleScheduleHasNoSyncWork',
  },
  {
    name: 'forget the task for a concurrent root',
    find: 'if (count1 === 0) {\n        node1 = mint;\n        count1 = 1;',
    replace: 'if (count1 === 0) {\n        node1 = mint;\n        count1 = 0;',
    property: 'OneConcurrentTask',
  },
  {
    name: 'continue after the task node changes',
    find: 'continued = false;\n  if (outcome === "fresh")',
    replace: 'continued = true;\n  if (outcome === "fresh")',
    property: 'ContinuationOnlyForSameNode',
  },
  {
    name: 'drop the root from the schedule when it is updated',
    module: 'RootScheduleRefinement.tla',
    find: 'lane1 = lane;\n    scheduled1 = true;',
    replace: 'lane1 = lane;\n    scheduled1 = false;',
    property: 'RefinesScheduleContract',
  },
  {
    name: 'forget that a sync flush happened',
    module: 'TraceRootSchedule.tla',
    find: 'scheduled1 = false;\n      flushed1 = true;',
    replace: 'scheduled1 = false;\n      flushed1 = false;',
    property: 'ScheduleTraceAccepted',
  },
  {
    name: 'drop microtask from the trace alphabet',
    file: 'TraceRootSchedule.tla',
    find: '{"update", "microtask", "begin", "finish", "reset", "expect"}',
    replace: '{"update", "begin", "finish", "reset", "expect"}',
    property: 'WellTyped',
  },
];
