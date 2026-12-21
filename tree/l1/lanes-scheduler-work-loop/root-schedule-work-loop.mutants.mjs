export default [
  {
    name: 'expired transition callback yields at its deadline',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'PublicationEnabled',
    find: '  /\\ now < task[RootTask].expiration',
    replace: '  /\\ now <= task[RootTask].expiration',
  },
  ...[
    ['default preempts a yielded transition', 'IF Ordinary \\in pending THEN Ordinary ELSE CallbackClass'],
    ['transition outruns continuous work', 'IF Continuous \\in pending /\\ Transition \\in pending THEN Transition ELSE CallbackClass'],
    ['unbegun transition outruns default work', 'IF Ordinary \\in pending /\\ Transition \\in pending THEN Transition ELSE CallbackClass'],
  ].map(([name, selection]) => ({
    name, file: 'RootScheduleWorkLoopComposition.tla', property: 'CallbackPriority',
    find: 'cls == CallbackClass', replace: 'cls == ' + selection,
  })),
  ...['Update(lane, claimsTransition)', 'InstallTask', 'YieldCallback'].map(action => ({
    name: `RootScheduleWorkLoopComposition stalls ${action}`,
    file: 'RootScheduleWorkLoopComposition.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  {
    name: 'sync flush leaves yielded transition in progress without preemption',
    file: 'RootScheduleWorkLoopComposition.tla',
    find: '          /\\ yielded\' = FALSE',
    replace: '          /\\ UNCHANGED yielded',
    property: 'SyncPreemptsInFlightYield',
  },
  {
    name: 'scheduler callback starts while sync microtask is still pending',
    file: 'RootScheduleWorkLoopComposition.tla',
    find: 'BeginCallback ==\n  /\\ microtasks = 0 /\\ callback = "none" /\\ ~slicing /\\ phase = "settled"\n  /\\ schedule[Root].node # 0\n  /\\ S!Live(RootTask) /\\ installedNode = schedule[Root].node\n  /\\ RS!BeginCallback(Root)',
    replace: 'BeginCallback ==\n  /\\ callback = "none" /\\ ~slicing /\\ phase = "settled"\n  /\\ schedule[Root].node # 0\n  /\\ S!Live(RootTask) /\\ installedNode = schedule[Root].node\n  /\\ callback\' = Root /\\ seen\' = schedule[Root].node /\\ continued\' = FALSE /\\ UNCHANGED <<order, microtasks, mint, schedule, continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip>>',
    property: 'SyncPreemptsBeforeCallback',
  },
  {
    name: 'claimed ordinary flush forgets to cancel existing root scheduler task',
    file: 'RootScheduleWorkLoopComposition.tla',
    config: 'RootScheduleWorkLoopComposition.alt.cfg',
    find: '          /\\ IF S!Live(RootTask) THEN S!Cancel(RootTask) /\\ installedNode\' = 0',
    replace: '          /\\ IF S!Live(RootTask) THEN UNCHANGED <<sv, installedNode>>',
    property: 'TaskAlignedWithSchedule',
  },
  {
    name: 'yielded callback schedules a fresh task instead of continuing same expiration',
    file: 'RootScheduleWorkLoopComposition.tla',
    find: '  /\\ S!Continue',
    replace: '  /\\ task\' = [task EXCEPT ![RootTask].place = "ready"] /\\ UNCHANGED <<now, hostYield, checking, rememberedId, rememberedExpiration>>',
    property: 'TaskAlignedWithSchedule',
  },
  {
    name: 'callback commits transition without updating ReconcilerContract publication',
    file: 'RootScheduleWorkLoopComposition.tla',
    find: '        /\\ U!Publication(Len(submitted) + 1, included)\n        /\\ RC!Publication(FrameFor(newReceipts), <<>>)',
    replace: '        /\\ U!Publication(Len(submitted) + 1, included)\n        /\\ visible\' = FrameFor(newReceipts) /\\ UNCHANGED <<requests, attached, phase, callbacks, painted, retired>>',
    property: 'RefinesRootScheduleAndWorkLoop',
  },
];
