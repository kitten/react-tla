const model = (name, property, find, replace, target = {}) =>
  ({ name, file: 'DOMHostContract.tla', property, find, replace, ...target });
const caller = { module: 'DOMHostCaller.tla' };

export default [
  {name: 'dom-host-caller-substitutes-call', file: 'DOMHostCaller.tla', property: 'CallerIndependent',
    find: "TextWrite, ShowText, ShowElement", replace: "HideText, ShowText, ShowElement"},
  {name: 'dom-host-caller-charges-budget', file: 'DOMHostCaller.tla', property: 'CallerIndependent',
    find: "UNCHANGED calls", replace: "calls' = calls + 1"},
  {name: 'dom-library-skip-hide', file: 'DOMHostLibrary.tla', property: 'ResetOutput',
    find: 'Host!Write("hide","box","element","")', replace: 'Host!Write("show","box","element","")'},
  model('dom-move-duplicates-node', 'WellFormed',
    'LET ys == Without(xs,x)', 'LET ys == xs', { config: 'DOMHostContract.alt.cfg' }),
  model('dom-remove-retires-only-branch-root', 'Lifetime',
    'Without(Children(s,p),x)),Branch(s,x))', 'Without(Children(s,p),x)),{x})'),
  model('dom-reuses-retired-identity', 'RejectInvalid',
    'x \\notin Known(s)', 'x \\notin Available(s)', caller),
  model('dom-writes-detached-text', 'RejectInvalid',
    'a.op = "update" -> s.open /\\ x \\in Live(s)', 'a.op = "update" -> s.open /\\ x \\in Known(s)', caller),
  model('dom-inserts-over-direct-text', 'RejectInvalid',
    '/\\ (IF p = "" THEN TRUE ELSE s.nodes[p].direct = "")', '/\\ TRUE', caller),
  model('dom-reveal-loses-display', 'ContentAndVisibility',
    'ELSE [s EXCEPT !.nodes[x].display = a.value]', 'ELSE [s EXCEPT !.nodes[x].display = ""]', caller),
  model('dom-clears-text-without-clearing-it', 'ContentAndVisibility',
    'a.op = "emptyText" -> [s EXCEPT !.nodes[x].direct = ""]', 'a.op = "emptyText" -> s', caller),
  model('dom-text-write-escapes-window', 'Window',
    'a.op = "update" -> s.open /\\ x \\in Live(s)', 'a.op = "update" -> x \\in Live(s)'),
  model('dom-reset-keeps-stale-snapshot', 'Settled',
    '!.published = Image(s.nodes,s.roots)', '!.published = s.published'),
  model('dom-import-leaks-explorer-alphabet', 'CallerIndependent',
    'Offer(s,a,t) == Allows(s,a)', 'Offer(s,a,t) == (a.op /= "create" \\/ a.x \\in Objects) /\\ Allows(s,a)', caller),
];
