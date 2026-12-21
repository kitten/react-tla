// Two one-attempt alternates stop after ID 1. Check reachability before
// blocking admission or publication at each participating contract.
const profiles = [
  ['l1/class-lifecycle/ClassLifecycle', 'both'],
  ['l1/context-propagation/ContextPropagation', 'host'],
  ['l1/effect-event/EffectEvent', 'host'],
  ['l1/external-stores/ExternalStores', 'host'],
  ['l1/lanes-scheduler-work-loop/RootScheduleWorkLoopComposition', 'root'],
  ['l1/profiler/ProfilerCommit', 'host'],
  ['l1/suspense-transitions/SuspenseTransitions', 'host'],
  ['l2/class-reconciler/ClassReconciler', 'both', 1],
  ['l2/reconciler/ActivityReconcilerComposition', 'both'],
  ['l2/reconciler/ErrorBoundariesReconcilerComposition', 'both'],
  ['l2/reconciler/StrictModeReconcilerComposition', 'both'],
  ['l3/host-config/ReconcilerHostBridge', 'both'],
  ['l3/view-transition/ViewTransitionCommit', 'host', 1],
];

const participants = {
  request: ['ReconcilerContract', "requests' = Append(requests, request)", 'Len(requests) + 1'],
  begin: ['RenderCommitContract', 'batch.id > screen.id', 'batch.id'],
  root: ['ReconcilerContract', 'frame.id = visible.id + 1', 'frame.id'],
  host: ['RenderCommitContract', 'Mutation(log) ==\n  /\\ window = "mutation"', 'ticket.id'],
};

const stages = {
  root: ['request', 'root'],
  host: ['begin', 'host'],
  both: ['request', 'begin', 'root', 'host'],
};

export default profiles.flatMap(([path, side, alternate = 2]) =>
  ['', '.alt'].flatMap(suffix => {
    const last = suffix ? alternate : 2;
    const model = path.split('/').at(-1);
    const name = model + suffix;
    const target = { config: path + suffix + '.cfg', property: 'PublicationEnabled' };
    const published = side === 'root' ? 'visible.id' : 'screen.id';
    // A false upper bound must fail even if an earlier edit disables
    // every action that could trigger a conditional enabledness check.
    const witness = {
      ...target,
      name: name + '-reach-publication-' + last,
      file: path + '.tla',
      find: 'PublicationEnabled ==',
      replace: 'PublicationEnabled ==\n  /\\ ' + published + ' < ' + last,
    };
    const refusals = stages[side].flatMap(stage => {
      const [contract, find, field] = participants[stage];
      return Array.from({ length: last }, (_, index) => ({
        ...target,
        name: name + '-block-' + stage + '-' + (index + 1),
        file: '../public/contracts/' + contract + '.tla',
        find,
        replace: find + ' /\\ ' + field + ' # ' + (index + 1),
      }));
    });
    return [witness, ...refusals];
  }),
);
