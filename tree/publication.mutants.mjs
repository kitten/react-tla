// Two one-attempt alternates stop after ID 1. Block publication at each contract.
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
  root: ['ReconcilerContract', 'frame.id = visible.id + 1', 'frame.id'],
  host: ['RenderCommitContract', 'Mutation(log) ==\n  /\\ window = "mutation"', 'ticket.id'],
};

const stages = {
  root: ['root'],
  host: ['host'],
  both: ['root', 'host'],
};

export default profiles.flatMap(([path, side, alternate = 2]) =>
  ['', '.alt'].flatMap(suffix => {
    const last = suffix ? alternate : 2;
    const model = path.split('/').at(-1);
    const name = model + suffix;
    const target = { config: path + suffix + '.cfg', property: 'PublicationEnabled' };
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
    return refusals;
  }),
);
