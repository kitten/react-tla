const resource = 'ResourceLRU.tla';
const types = 'TypePredicates.tla';
const refresh = 'RefreshFamilies.tla';
const store = 'StoreAdapters.tla';
const shared = 'SharedHelpers.tla';
export default [
  {file: resource, name: 'preload-suspends', property: 'ResourceRead',
    find: 'n = 2 -> <<"void","wait-a"', replace: 'n = 2 -> <<"wait-a","wait-a"'},
  {file: resource, name: 'evict-most-recent', property: 'GlobalEviction',
    find: 'victim == IF touchA', replace: 'victim == IF ~touchA'},
  {file: types, name: 'lose-wrapper-kind', property: 'ElementCategory',
    find: 'IF input \\in Other THEN', replace: 'IF input \\in Other \\cup Wrappers THEN'},
  {file: types, name: 'accept-element-instance', property: 'AdmissibleType',
    find: "valid' = (input \\notin Invalid)", replace: "valid' = (input \\notin Invalid \\/ input = \"element\")"},
  {file: refresh, name: 'keep-custom-hook-change', property: 'FamilyPolicy',
    find: 'preserve == edit = "same"', replace: 'preserve == edit \\in {"same","nested"}'},
  {file: refresh, name: 'preserve-added-hook', property: 'TransformState',
    find: 'mounted /\\ n = 2', replace: 'mounted /\\ n >= 2'},
  {file: refresh, name: 'production-registration', property: 'DevelopmentOnly',
    find: 'blocked -> "blocked"', replace: 'blocked -> "keep"'},
  {file: 'PostTask.tla', name: 'background-user-visible', property: 'PostContinuation',
    find: '5 -> "background"', replace: '5 -> "user-visible"'},
  {file: 'NativeScheduler.tla', name: 'ignore-native-scheduler', property: 'NativeBinding',
    find: 'bound THEN 10', replace: 'bound THEN 0'},
  {file: 'MockControls.tla', name: 'advance-while-disabled', property: 'FlushControls',
    find: 'step \\in {3,4}', replace: 'step \\in {2,3,4}'},
  {file: store, name: 'legacy-server-snapshot', property: 'ShimFallback',
    find: 'server -> "0"', replace: 'server -> "9"'},
  {file: store, name: 'subscription-leak', property: 'SubscriptionBridge',
    find: "left' = IF n = 4", replace: "left' = IF n = 4 /\\ ~wrapper"},
  {file: 'SelectorMemo.tla', name: 'ignore-selection-equality', property: 'SelectionIdentity',
    find: 'compare /\\ nextKey', replace: 'FALSE /\\ nextKey'},
  {file: shared, name: 'treat-signed-zero-equal', property: 'OwnValues',
    find: 'Equal(i) == Values', replace: 'Equal(i) == i = 3 \\/ Values'},
  {file: shared, name: 'native-gesture-enabled', property: 'EnvironmentFork',
    find: 'THEN <<TRUE,FALSE,FALSE>> ELSE <<>>', replace: 'THEN <<TRUE,TRUE,FALSE>> ELSE <<>>'},
];
