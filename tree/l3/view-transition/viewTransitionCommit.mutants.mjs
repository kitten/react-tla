const file = 'ViewTransitionCommit.tla';
const caller = 'ViewTransitionCommitCaller.tla';
export default [
  {name: 'view-duplicates-transition-type', file, property: 'TypeOrder',
    find: 'IF type \\in {types[i] : i \\in DOMAIN types} THEN types ELSE Append(types, type)',
    replace: 'Append(types, type)'},
  {name: 'view-runs-host-capture-on-sync', file, property: 'PublishedCapture',
    find: 'IF kind = "transition" THEN [before', replace: 'IF kind # "none" THEN [before'},
  {name: 'view-confuses-enter-with-exit', file, property: 'CallbackPhase',
    find: 'capture.after # "" THEN "enter"', replace: 'capture.after # "" THEN "exit"'},
  {name: 'view-alt-admits-disabled-gesture', file, config: 'ViewTransitionCommit.alt.cfg', property: 'GestureAdmission',
    find: 'IF ~GestureSupport THEN "missing"', replace: 'IF ~GestureSupport THEN "noop"'},
  {name: 'view-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 9', replace: '/\\ pos < 9 /\\ remaining > 0'},
  {name: 'view-caller-accepts-null-timeline', file, module: caller, property: 'CallerOutcome',
    find: 'IF valid THEN "noop" ELSE "reject"', replace: '"noop"'},
];
