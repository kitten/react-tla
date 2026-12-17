const file = 'ReplaySchedule.tla';
export default [
  {file, name: 'stale-mouse-delivery', property: 'ReplayRefinement',
    find: 'IF clear THEN 0 ELSE 2', replace: 'IF clear THEN 0 ELSE 1'},
  {file, name: 'microtask-before-eager-replay', property: 'ServiceOrder',
    find: '(~Eager \\/ slot = 0)', replace: '(phase # "service")'},
  {file, config: 'ReplaySchedule.alt.cfg', name: 'early-queued-replay', property: 'ServiceOrder',
    find: '(Eager \\/ tick)', replace: 'TRUE'},
];
