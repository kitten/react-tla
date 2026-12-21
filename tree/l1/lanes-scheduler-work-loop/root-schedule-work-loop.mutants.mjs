export default [
  {
    name: 'resumed render includes a transition submitted after yield',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'CallbackPriority',
    find: 'cut == IF yielded THEN yieldCut ELSE Len(submitted) + 1',
    replace: 'cut == Len(submitted) + 1',
  },
  {
    name: 'resumed render clears the task for a later transition',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'TaskAlignedWithSchedule',
    find: 'IF remaining = {} THEN "idle"',
    replace: 'IF remaining = {} \\/ (yielded /\\ HasTransition /\\ ~schedule[Root].ordinary) THEN "idle"',
  },
  {
    name: 'resumed transition yields again with the same cut',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'CallbackPriority',
    find: '  /\\ ~yielded\n',
    replace: '  /\\ (~yielded \\/ yieldCut = Len(submitted) + 1)\n',
  },
  {
    name: 'same-class update cancels a task before its first start',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'CallbackPriority',
    find: 'installedClass # CallbackClass',
    replace: '(~yielded \\/ installedClass # CallbackClass)',
  },
  {
    name: 'a sync flush restarts the pending transition deadline',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'CallbackPriority',
    find: "Age!Scan(pending' \\cap TransitionKeys, now)",
    replace: "IF Sync \\in pending THEN (expired' = {} /\\ " +
      "deadline' = [k \\in TransitionKeys |-> IF k \\in pending THEN now + 3 ELSE -1]) " +
      "ELSE Age!Scan(pending' \\cap TransitionKeys, now)",
  },
  {
    name: 'a fresh callback yields on an expired transition lane',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'PublicationEnabled',
    find: '  /\\ expired = {}\n',
    replace: '',
  },
  {
    name: 'expired transition callback yields at its deadline',
    file: 'RootScheduleWorkLoopComposition.tla', property: 'PublicationEnabled',
    find: '  /\\ now < task[RootTask].expiration',
    replace: '  /\\ now <= task[RootTask].expiration',
  },
  ...[
    ['default preempts a yielded transition', 'IF Ordinary \\in pending THEN Ordinary ELSE CallbackClass'],
    ['transition outruns continuous work', 'IF Continuous \\in pending /\\ HasTransition THEN Transition ELSE CallbackClass'],
    ['unbegun transition outruns default work', 'IF Ordinary \\in pending /\\ HasTransition THEN Transition ELSE CallbackClass'],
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
    find: '          /\\ yielded\' = FALSE /\\ yieldCut\' = 0',
    replace: '          /\\ UNCHANGED <<yielded, yieldCut>>',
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
    find: '        /\\ U!Publication(cut, included)\n        /\\ RC!Publication(FrameFor(newReceipts), <<>>)',
    replace: '        /\\ U!Publication(cut, included)\n        /\\ visible\' = FrameFor(newReceipts) /\\ UNCHANGED <<requests, attached, phase, callbacks, painted, retired>>',
    property: 'RefinesRootScheduleAndWorkLoop',
  },
];
