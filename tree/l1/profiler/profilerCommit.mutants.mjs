const file = 'ProfilerCommit.tla';
const caller = 'ProfilerCommitCaller.tla';
export default [
  {name: 'profiler-swaps-render-commit-callbacks', file, property: 'CallbackOrder',
    find: '<<Notification("render"), Notification("commit")>>',
    replace: '<<Notification("commit"), Notification("render")>>'},
  {name: 'profiler-alt-always-reports-mount', file, config: 'ProfilerCommit.alt.cfg', property: 'PhaseAndTiming',
    find: '<<name, Phase, start, clock, cost>>', replace: '<<name, "mount", start, clock, cost>>'},
  {name: 'profiler-invalid-start-time', file, property: 'PhaseAndTiming',
    find: '<<name, Phase, start, clock, cost>>', replace: '<<name, Phase, clock + 1, clock, cost>>'},
  {name: 'profiler-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 8', replace: '/\\ pos < 8 /\\ left > 0'},
  {name: 'profiler-caller-loses-update-phase', file, module: caller, property: 'CallerPhases',
    find: '<<name, Phase, start, clock, cost>>', replace: '<<name, "mount", start, clock, cost>>'},
];
