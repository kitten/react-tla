const file = 'FragmentListeners.tla';
const caller = 'FragmentListenersCaller.tla';
export default [
  {name: 'fragment-caller-may-also-skip-post-once-click', file: 'FragmentListenersCaller.tla', property: 'CallerProgress',
    find: "pos = 11 -> Click(\"a\")",
    replace: "pos = 11 -> (Click(\"a\") \\/ UNCHANGED vars)"},
  ...[[5, 'Click'], [8, 'Insert'], [11, 'Click']].map(([pos, action]) => ({
    name: 'fragment-caller-skips-step-' + pos, file: caller, property: 'CallerProgress',
    find: 'pos = ' + pos + ' -> ' + action + '("a")',
    replace: 'pos = ' + pos + ' -> UNCHANGED vars',
  })),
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
