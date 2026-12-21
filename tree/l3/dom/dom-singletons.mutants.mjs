const model = (name, property, find, replace, target = {}) =>
  ({ name, file: 'DOMSingletonsContract.tla', property, find, replace, ...target });
const caller = { module: 'DOMSingletonsCaller.tla' };

export default [
  {name: 'dom-singletons-caller-substitutes-during-dispatch', file: 'DOMSingletonsCaller.tla', property: 'CallerIndependent',
    find: "Submit(Word[pos+1])", replace: "Submit(IF pos = 19 THEN E(\"unchanged\") ELSE Word[pos+1])"},
  {name: 'dom-singletons-caller-substitutes-call', file: 'DOMSingletonsCaller.tla', property: 'CallerIndependent',
    find: "E(\"release\"), E(\"release\")", replace: "E(\"release\"), E(\"unchanged\")"},
  {name: 'dom-singletons-caller-charges-budget', file: 'DOMSingletonsCaller.tla', property: 'CallerIndependent',
    find: "UNCHANGED calls", replace: "calls' = calls + 1"},
  model('singleton-release-removes-document-node', 'Lifetime',
    '!.acquired = @ \\ {k}, !.nodes[k].value = ""',
    '!.acquired = @ \\ {k}, !.nodes[k].value = "", !.nodes[k].attached = FALSE'),
  model('singleton-acquire-clears-unmanaged-child', 'Lifetime',
    '!.nodes[k].before = FALSE,', '!.nodes[k].before = FALSE, !.nodes[k].kept = FALSE,',
    { config: 'DOMSingletonsContract.alt.cfg' }),
  model('singleton-head-is-not-a-scope', 'Classification',
    'IsScope(tag) == tag = "head"', 'IsScope(tag) == FALSE', caller),
  model('singleton-double-acquire', 'Use',
    'k \\in s.resolved \\ s.acquired', 'k \\in s.resolved', caller),
  model('singleton-release-keeps-managed-attribute', 'Use',
    '!.acquired = @ \\ {k}, !.nodes[k].value = ""', '!.acquired = @ \\ {k}', caller),
  model('singleton-release-clears-imperative-attribute', 'Use',
    '!.acquired = @ \\ {k}, !.nodes[k].value = ""',
    '!.acquired = @ \\ {k}, !.nodes[k].value = "", !.nodes[k].outside = FALSE', caller),
  model('singleton-publishes-at-reset', 'Window',
    '!.phase = "layout"]', '!.phase = "layout", !.published = Snapshot(s)]', caller),
  model('singleton-settlement-keeps-old-snapshot', 'Settled',
    '!.phase = "idle", !.published = Snapshot(s)', '!.phase = "idle", !.published = s.published'),
  model('singleton-import-enforces-explorer-budget', 'CallerIndependent',
    'Offer(s,a,t) == Allows(s,a)', 'Offer(s,a,t) == calls < MaxCalls /\\ Allows(s,a)', caller),
];
