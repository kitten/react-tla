const fault = (name, property, find, replace, alternate = false) => ({
  name, property, file: 'CommitErrors.tla', find, replace,
  ...(alternate ? { config: 'CommitErrors.alt.cfg' } : {}),
});

export default [
  fault('starve an admitted commit', 'Completes', ' /\\ WF_vars(Next)', ''),
  fault('unmounting boundary captures', 'Capture',
    'B!Handler(MountedPath(FirstMounted))', 'B!Handler(MountedPath(1))'),
  fault('outer steals mounted capture', 'Capture',
    'B!Handler(MountedPath(FirstMounted))', 'B!Handler(MountedPath(2))'),
  fault('defer synchronous recovery', 'Capture', "sync' = (sync \\/ fails)", "sync' = sync"),
  fault('continue after failed setup', 'EffectAccounting',
    'IF fails /\\ Setup(name)', 'IF FALSE'),
  fault('install a failed setup', 'EffectAccounting',
    'row[3], fails)', 'row[3], FALSE)', true),
  fault('abort later cleanups', 'EffectAccounting',
    'IF fails /\\ Setup(name)', 'IF fails'),
  fault('enter destroy with debt still installed', 'ConsumeOnce',
    'E!ClearDestroy(@, row[2])', '@'),
  fault('drop sibling after capture', 'CommitContinues',
    'ELSE Tail(todo)', 'ELSE IF fails /\\ name = "update" THEN <<>> ELSE Tail(todo)'),
  fault('leak released host', 'Replacement',
    'F!Publish(Ref)', 'F!Publish(IF Removing THEN published ELSE Ref)'),
  fault('restore failed state on reset', 'Replacement',
    'IF state = <<>> THEN 0', 'IF state = <<>> THEN (IF turn = 5 THEN 7 ELSE 0)', true),
];
