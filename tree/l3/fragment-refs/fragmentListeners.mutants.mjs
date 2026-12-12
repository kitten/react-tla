const file = 'FragmentListeners.tla';
const caller = 'FragmentListenersCaller.tla';
export default [
  {name: 'fragment-listener-misses-added-child', file, property: 'LiveAttachment',
    find: "bound' = IF registered THEN bound \\cup {child} ELSE bound", replace: "bound' = bound"},
  {name: 'fragment-listener-alt-keeps-removed-child', file, config: 'FragmentListeners.alt.cfg', property: 'LiveAttachment',
    find: "bound' = bound \\ {child}", replace: "bound' = bound"},
  {name: 'fragment-listener-counts-detached-click', file, property: 'ClickAccounting',
    find: "IF called' THEN delivered + 1 ELSE delivered", replace: "delivered + 1"},
  {name: 'fragment-listener-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 13', replace: '/\\ pos < 13 /\\ left > 0'},
  {name: 'fragment-listener-once-fires-twice', file, module: caller, property: 'CallerOutcome',
    find: "registered' = (registered /\\ ~(called' /\\ once))", replace: "registered' = registered"},
];
