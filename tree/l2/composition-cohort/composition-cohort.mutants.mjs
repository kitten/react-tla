const change = (name, property, find, replace, alternate = false) => ({
  name, property, find, replace,
  file: 'CompositionCohort.tla',
  config: alternate ? 'CompositionCohort.alt.cfg' : 'CompositionCohort.cfg',
});

export default [
  change('resume paused cohort despite urgent arrival', 'WorkClassAndPreemption',
    '~Preempt /\\ arrival = "sealed" /\\ P!Resume', 'P!Resume'),
  change('drop the second deferred class from the capture', 'WorkClassAndPreemption',
    'ELSE ClassesOf(live) \\cap Deferred', 'ELSE ClassesOf(live) \\cap {root}', true),
  change('accept a stale reply by matching only cohort IDs', 'SelectedViewAndOwner',
    'packet.owner = slot.owner /\\ slot.seal = NoSeal', 'packet.ids = slot.ids /\\ slot.seal = NoSeal', true),
  change('replace content with fallback on blocked deferred work', 'SelectedViewAndOwner',
    'ELSE IF slot.root = Sync THEN "fallback" ELSE view.view', 'ELSE "fallback"'),
  change('report submitted IDs as applied instead of the selected receipts', 'AppliedReceiptsAndResult',
    'R!Publication(RootFrame(acknowledged\'), <<>>)', 'R!Publication(RootFrame(DOMAIN queue), <<>>)'),
  change('show a queue receipt as a result without a sealed reply', 'AppliedReceiptsAndResult',
    'ELSE [view EXCEPT !.view = slot.seal.view, !.pending = kind = "transition"]',
    'ELSE [view EXCEPT !.view = slot.seal.view, !.value = ReplyFor(slot).payload, !.pending = kind = "transition"]'),
  change('finish the cohort on acknowledgement alone', 'MembershipAndFinish',
    'IF ready THEN completed \\cup slot.ids ELSE completed', 'completed \\cup slot.ids'),
  change('omit fairness for replies after the mount', 'Serviced',
    'WF_vars(Replies)', "WF_vars(Replies /\\ (slot.ids = {1} \\/ staleDelivered' # staleDelivered))"),
];
