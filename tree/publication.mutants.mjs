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

// Remove only a driver choice. The named action remains enabled in isolation.
const omissions = {
  StrictModeReconcilerComposition: [
    ['unmount', '{"mount", "update", "unmount"}', '{"mount", "update"}'],
    ['replay', 'StrictReplay \\/ Complete', 'Complete'],
  ],
  SuspenseTransitions: [
    ['action', 'kind \\in Kinds, value', 'kind \\in Kinds \\ {"action"}, value'],
    ['urgent', 'kind \\in Kinds, value', 'kind \\in Kinds \\ {"urgent"}, value'],
    ['preview', '\\E newBase \\in {base, 20} : Preview(newBase)', 'FALSE'],
    ['resource', 'blockers \\in SUBSET B!Resources', 'blockers \\in {{}}'],
    ['settle', 'B!Async \\cup B!Actions : Settle(token)', 'B!Async : Settle(token)'],
  ],
  ActivityReconcilerComposition: [
    ['change', 'd \\in Changes : Submit(m, d)', 'd \\in Changes \\ {1} : Submit(m, d)'],
  ],
  RootScheduleWorkLoopComposition: [
    ['concurrent', 'l \\in {"sync", "ordinary", "concurrent", "continuous"}, c', 'l \\in {"sync", "ordinary", "continuous"}, c'],
    ['yield', 'YieldCallback \\/ CommitCallback', 'CommitCallback'],
  ],
  ErrorBoundariesReconcilerComposition: [
    ['retry-success', 'f \\in BOOLEAN : Retry(f)', 'f \\in {TRUE} : Retry(f)'],
  ],
  ReconcilerHostBridge: [
    ['empty', 'req \\in Inputs : Submit(req)', 'req \\in Inputs : req.context # 4 /\\ Submit(req)'],
  ],
  ClassReconciler: [
    ['deferred', 'a \\in Args, c \\in {"sync", "defer"} :\n          OfferClass', 'a \\in Args, c \\in {"sync"} :\n          OfferClass'],
  ],
  ContextPropagation: [
    ['provider', '\\E p \\in {1, 2}, v \\in Versions', '\\E p \\in {1}, v \\in Versions'],
  ],
  ExternalStores: [
    ['write', 'Write(value) \\/ Read(value)', 'Read(value)'],
  ],
  ClassLifecycle: [
    ['follow', 'remaining > 0 /\\ follow # "none" /\\ Follow', 'FALSE', 'FollowUp'],
  ],
  EffectEvent: [
    ['render-call', 'inRender \\in BOOLEAN : Invoke(inRender)', 'inRender \\in {FALSE} : Invoke(inRender)', 'Invocation'],
  ],
  ViewTransitionCommit: [
    ['add-type', 'type \\in Types : Add(type)', 'type \\in {} : Add(type)', 'TypeOrder'],
  ],
  ProfilerCommit: [
    ['enabled-mode', '\\E mode \\in Modes, duration', '\\E mode \\in Modes \\ {TRUE}, duration'],
  ],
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
    const missing = omissions[model].map(([choice, find, replace, property]) => ({
      ...target,
      property: property ?? target.property,
      name: name + '-omit-' + choice,
      file: path + '.tla',
      find,
      replace,
    }));
    return [witness, ...refusals, ...missing];
  }),
);
