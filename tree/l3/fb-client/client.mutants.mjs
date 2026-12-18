const file = 'FBClient.tla';
export default [
  {file: 'RootFlush.tla', name: 'flush-neighbor-default', property: 'LocalFlush',
    find: 'Cut(i) == IF sync[i]', replace: 'Cut(i) == IF sync[i] \\/ sync[3-i]'},
  {file: 'RootFlush.tla', name: 'flush-discrete-alone', property: 'LocalFlush',
    find: 'x # "I"', replace: 'x = "S"'},
  {file: 'RootFlush.tla', name: 'flush-idle-with-discrete', property: 'LocalFlush',
    find: 'x # "I"', replace: 'TRUE'},
  {file: 'RootFlush.tla', name: 'rebase-in-publication-order', property: 'LocalFlush',
    find: 'Roots |-> Word(i)', replace: 'Roots |-> IF sync[i] THEN Cut(i) \\o SelectSeq(queues[i], LAMBDA x : x = "I") ELSE Word(i)'},
  {file, name: 'repeat-render-warning', property: 'FindDOMNode',
    find: 'THEN <<"render", "strict">> ELSE <<>>\n  IN', replace: 'THEN <<"render", "render", "strict">> ELSE <<>>\n  IN'},
  {file, name: 'retain-removed-handle', property: 'EventHandles',
    find: 'Dispatch(FALSE)', replace: 'Dispatch(TRUE)'},
  {file, name: 'leak-discrete-after-throw', property: 'PriorityScope',
    find: '"discrete", "idle", "default"', replace: '"discrete", "discrete", "default"'},
];
