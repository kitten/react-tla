const model = (name, property, find, replace, target = {}) =>
  ({ name, file: 'TestHostContract.tla', property, find, replace, ...target });
const caller = { module: 'TestHostCaller.tla' };

export default [
  {name: 'test-host-caller-forwards-clear-for-remove', file: 'TestHostCaller.tla', property: 'CallerIndependent',
    find: "Offer(host,Word[position+1],host')",
    replace: "Offer(host,IF position = 14 THEN Control(\"clear\") ELSE Word[position+1],host')"},
  model('test-hide-discards-text', 'Visibility',
    "!.nodes[x].hidden = TRUE]", "!.nodes[x].hidden = TRUE, !.nodes[x].value = \"\"]", caller),
  {name: 'test-host-caller-substitutes-call', file: 'TestHostCaller.tla', property: 'CallerIndependent',
    find: "RemoveOuter, Control(\"reset\")>>", replace: "RemoveOuter>>"},
  {name: 'test-host-caller-charges-budget', file: 'TestHostCaller.tla', property: 'CallerIndependent',
    find: "UNCHANGED calls", replace: "calls' = calls + 1"},
  model('append-move-duplicates-child', 'WellFormed',
    'LET ys == Without(xs,x)', 'LET ys == xs', { config: 'TestHostContract.alt.cfg' }),
  model('remove-retires-only-subtree-root', 'Lifetime',
    'Without(Children(s,p),x)),Branch(s,x))', 'Without(Children(s,p),x)),{x})'),
  model('write-live-text-outside-commit', 'Window',
    'a.op = "update" -> s.open /\\ x \\in Live(s)', 'a.op = "update" -> x \\in Live(s)'),
  model('close-with-stale-snapshot', 'Settled',
    '!.published = Image(s.nodes,s.roots)', '!.published = s.published'),
  model('reuse-retired-object-id', 'RejectInvalid',
    'x \\notin Known(s)', 'x \\notin Available(s)', caller),
  model('write-detached-text', 'RejectInvalid',
    'a.op = "update" -> s.open /\\ x \\in Live(s)', 'a.op = "update" -> s.open /\\ x \\in Known(s)', caller),
  model('reveal-leaves-text-hidden', 'Visibility',
    'a.op = "show" -> [s EXCEPT !.nodes[x].hidden = FALSE]', 'a.op = "show" -> s', caller),
  model('import-leaks-explorer-identity-alphabet', 'CallerIndependent',
    'Offer(s,a,t) == Allows(s,a)', 'Offer(s,a,t) == (a.op /= "create" \\/ a.x \\in Objects) /\\ Allows(s,a)', caller),
];
