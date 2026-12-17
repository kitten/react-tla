const file = 'PriorityEntries.tla';
export default [
  ['deferred-keeps-outer-priority', 'DeferredScope', 'entered |-> Priority',
    'entered |-> IF Default THEN "Continuous" ELSE Priority'],
  ['discrete-loses-argument', 'DiscreteScope', 'THEN <<1,2,3,4>> ELSE', 'THEN <<1,2,3>> ELSE'],
  ['skip-finally-flush', 'FlushOnExit', 'after == IF Batch', 'after == IF Batch /\\ ~fail'],
  ['sync-context-missed', 'SyncContext', '<<label, TRUE, TRUE>>', '<<label, TRUE, FALSE>>'],
  ['render-context-missed', 'RenderContext', '<<label, TRUE, TRUE>>', '<<label, FALSE, TRUE>>'],
  ['passive-double-drain', 'PassiveDrain', 'second |-> FALSE', 'second |-> pending'],
  ['request-lane-always-default', 'QueuedRequest', 'lane |-> Priority', 'lane |-> "Default"'],
  ['sync-inherits-priority', 'SyncRequest', 'syncLane |-> "Discrete"', 'syncLane |-> "Continuous"'],
].map(([name, property, find, replace]) => ({name, file, property, find, replace}));
