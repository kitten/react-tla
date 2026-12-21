const change = (name, property, find, replace) =>
  ({ file: 'CompositionResource.tla', name, property, find, replace });

const mutants = [
  {
    name: "resource Write silently stutters",
    property: "CompositionResourceEnabled",
    find: "Write ==\n",
    replace: "Write == UNCHANGED vars\nDisabledWrite ==\n",
    file: "CompositionResource.tla",
  },
  {
    name: "resource Notify silently stutters",
    property: "CompositionResourceEnabled",
    find: "Notify ==\n",
    replace: "Notify == UNCHANGED vars\nDisabledNotify ==\n",
    file: "CompositionResource.tla",
  },
  {
    name: "resource Supersede silently stutters",
    property: "CompositionResourceEnabled",
    find: "Supersede ==\n",
    replace: "Supersede == UNCHANGED vars\nDisabledSupersede ==\n",
    file: "CompositionResource.tla",
  },
  {
    name: "resource WakeOld(b) silently stutters",
    property: "CompositionResourceEnabled",
    find: "WakeOld(b) ==\n",
    replace: "WakeOld(b) == UNCHANGED vars\nDisabledWakeOld(b) ==\n",
    file: "CompositionResource.tla",
  },
  {
    name: "resource ShowWaiting silently stutters",
    property: "CompositionResourceEnabled",
    find: "ShowWaiting ==\n",
    replace: "ShowWaiting == UNCHANGED vars\nDisabledShowWaiting ==\n",
    file: "CompositionResource.tla",
  },
  {
    name: "CompositionResource omits settlement",
    file: "CompositionResource.tla",
    property: "CompositionResourceEnabled",
    find: "Supersede \\/ Resolve \\/",
    replace: "Supersede \\/",
  },
  {
    name: "CompositionResource omits writes",
    file: "CompositionResource.tla",
    property: "CompositionResourceEnabled",
    find: "Write \\/ Notify \\/ Host",
    replace: "Notify \\/ Host",
  },
  {
    name: "CompositionResource omits host work",
    file: "CompositionResource.tla",
    property: "CompositionResourceEnabled",
    find: "Write \\/ Notify \\/ Host",
    replace: "Write \\/ Notify",
  },
  {
    name: "CompositionResource omits one fulfillment payload",
    file: "CompositionResource.tla",
    property: "CompositionResourceEnabled",
    find: "payload \\in {\"0\", \"ready\"}",
    replace: "payload \\in {\"ready\"}",
  },
  {
    name: "CompositionResource omits rejection",
    file: "CompositionResource.tla",
    property: "CompositionResourceEnabled",
    find: "\\/ Settle(\"rejected\", \"reason\")",
    replace: "\\/ FALSE",
  },
  change('resource old wake consumes a current blocker', 'WakeOwnership',
    String.raw`oldWake' = oldWake \ {b}
  /\ UNCHANGED <<job, visible`,
    String.raw`oldWake' = oldWake \ {b}
  /\ job' = [job EXCEPT !.waiting = @ \ {b}]
  /\ UNCHANGED <<visible`),
  change('resource rejection invents an enclosing handler', 'RejectedRoute',
    'IF handlers = {} THEN 0', 'IF handlers = {} THEN 1'),
  change('resource fault changes the frozen primary frame', 'FaultSeparate',
    'job\' = [job EXCEPT !.phase = "failed"]\n  /\\ UNCHANGED <<oldWake, visible,',
    'job\' = [job EXCEPT !.phase = "failed"]\n  /\\ visible\' = [visible EXCEPT !.view = "error"]\n  /\\ UNCHANGED <<oldWake,'),
  change('resource ignores delivered store urgency', 'StoreUrgency',
    'IF notified \\/ retried THEN "urgent" ELSE job.origin\nPaired',
    'IF retried THEN "urgent" ELSE job.origin\nPaired'),
  change('resource replacement retains a valid old store pair', 'StoreUrgency',
    String.raw`oldWake' = job.waiting
  /\ Store!Clear`,
    String.raw`oldWake' = job.waiting
  /\ IF Store!Values = <<version, version>> THEN UNCHANGED storeVars ELSE Store!Clear`),
  change('resource commits a coherent stale store pair', 'CommonSample',
    'Ready /\\ Paired /\\ Fresh', 'Ready /\\ Paired /\\ O!Coherent(Store!Values)'),
  change('resource appends an unregistered reader to a coherent batch', 'CommonSample',
    "published' = Batch", "published' = [Batch EXCEPT !.values = Append(@, version)]"),
  change('resource publishes the failed Action result', 'RejectedAction',
    'job\' = [job EXCEPT !.phase = "failed"]\n  /\\ UNCHANGED <<oldWake, visible,',
    'job\' = [job EXCEPT !.phase = "failed"]\n  /\\ visible\' = [visible EXCEPT !.value = job.payload]\n  /\\ UNCHANGED <<oldWake,'),
  change('resource starts a successor Action after failure', 'RejectedAction',
    String.raw`Start(kind, action, path) ==
  /\ job.phase = "idle"`,
    String.raw`Start(kind, action, path) ==
  /\ (job.phase = "idle" \/ (job.phase = "failed" /\ job.action /\ action))`),
  change('resource completes without source readiness', 'ReadyView',
    'Ready /\\ Paired /\\ Fresh', 'job.waiting = {} /\\ job.status # "rejected" /\\ Paired /\\ Fresh'),
  change('resource replaces protected content with fallback', 'ReadyView',
    'ELSE [visible EXCEPT !.pending = TRUE, !.actionPending = job.action]',
    'ELSE [visible EXCEPT !.view = "fallback"]'),
  change('resource clears pending with an outstanding cohort', 'PendingFlags',
    '!.pending = TRUE, !.actionPending = job.action', '!.pending = FALSE, !.actionPending = job.action'),
  change('resource clears Action pending before its result', 'PendingFlags',
    '!.actionPending = job.action', '!.actionPending = FALSE'),
  change('resource omits fair host service', 'Progress',
    'Spec /\\ WF_vars(Host) /\\ WF_vars(Resolve)', 'Spec /\\ WF_vars(Resolve)'),
  change('resource omits fair settlement', 'Progress',
    'Spec /\\ WF_vars(Host) /\\ WF_vars(Resolve)', 'Spec /\\ WF_vars(Host)'),
];

export default mutants.flatMap(mutant => [
  mutant,
  { ...mutant, name: mutant.name + ' at alternate bound', config: 'CompositionResource.alt.cfg' },
]);
