const fault = (name, property, find, replace) => ({name, file: 'HookObservations.tla', property, find, replace});
export default [
  fault('observation-skip-strict-init', 'MountAndIdentity', 'THEN <<arg,arg>>', 'THEN <<arg>>'),
  fault('observation-call-stored-function', 'MountAndIdentity', 'ELSE "fn",', 'ELSE "called",'),
  fault('observation-replace-dispatch', 'MountAndIdentity', 'dispatch |-> "first"', 'dispatch |-> "new"'),
  fault('observation-skip-queue', 'ValueAndFrames', 'IF queued THEN "nine" ELSE before', 'before'),
  fault('observation-always-publish', 'ValueAndFrames', 'frames |-> IF equal /\\ ~restart THEN 0 ELSE 1', 'frames |-> 1'),
  fault('observation-eager-reducer', 'BodyEntry', 'kind = "state" /\\ ~restart', '~restart'),
  fault('observation-keep-discarded-deps', 'CommitCache', 'hit |-> dep = "same" \\/ dep = "aborted"', 'hit |-> dep = "same"'),
  fault('observation-restore-retired-ref', 'CommitCache', 'refCell |-> dep # "remount"', 'refCell |-> TRUE'),
  fault('observation-ignore-selected-work', 'CommitCache', 'skip |-> compared /\\ ~(work \\/ refChanged)', 'skip |-> compared /\\ ~refChanged'),
  {...fault('observation-eager-queued-state', 'BodyEntry', 'pending = "none" /\\ equal', 'equal'),
    config: 'HookObservations.alt.cfg'},
];
