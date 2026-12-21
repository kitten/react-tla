const model = (name, property, find, replace, target = {}) =>
  ({ name, file: 'DOMResourcesContract.tla', property, find, replace, ...target });
const caller = { module: 'DOMResourcesCaller.tla' };

export default [
  model('resource-skips-zero-owner-settle', 'Window',
    "!.published = Snapshot(s)", "!.published = IF s.attached # {} /\\ \\A k \\in DOMAIN s.resources : s.resources[k].users = 0 THEN @ ELSE Snapshot(s)", caller),
  model('resource-caller-skips-staging', 'CallerIndependent',
    '!.waiting = @ \\cup {k}', '!.waiting = @', caller),
  model('resource-caller-keeps-waiting-after-end', 'CallerIndependent',
    '!.waiting = {}, !.pending = FALSE', '!.waiting = @, !.pending = FALSE', caller),
  {name: 'dom-resources-caller-substitutes-call', file: 'DOMResourcesCaller.tla', property: 'CallerIndependent',
    find: "Edit(\"retire\",M), Control(\"reset\"), Control(\"settle\")>>", replace: "Edit(\"retire\",M), Control(\"reset\"), Call(\"lookup\",K,\"stylesheet\")>>"},
  {name: 'dom-resources-caller-charges-budget', file: 'DOMResourcesCaller.tla', property: 'CallerIndependent',
    find: "UNCHANGED calls", replace: "calls' = calls + 1"},
  model('resource-acquire-does-not-install', 'Lifetime',
    'THEN "absent" ELSE "installed"', 'THEN "absent" ELSE "prepared"',
    { config: 'DOMResourcesContract.alt.cfg' }),
  model('resource-last-release-evicts', 'BalanceAndRetention',
    '!.resources[k].users = @ - 1]', '!.resources[k].users = @ - 1, !.resources[k].location = IF s.resources[k].users = 1 THEN "absent" ELSE @]', caller),
  model('hoistable-mount-accepts-unallocated-id', 'Placement',
    '"attach" -> s.phase \\in {"mutation","layout"} /\\ k \\in s.known \\ s.attached',
    '"attach" -> s.phase \\in {"mutation","layout"} /\\ k \\notin s.attached'),
  model('hoistable-reuses-retired-id', 'RejectInvalid',
    'k \\notin (s.known \\cup s.retired)', 'k \\notin s.known', caller),
  model('resource-settlement-keeps-old-ownership', 'Settled',
    '!.published = Snapshot(s)', '!.published = s.published'),
  model('resource-reset-publishes-before-layout', 'Window',
    '!.phase = "layout"]', '!.phase = "layout", !.published = Snapshot(s)]', caller),
  model('resource-import-requires-explorer-key', 'CallerIndependent',
    'Offer(s,a,t) == Allows(s,a)', 'Offer(s,a,t) == (a.op # "lookup" \\/ a.key \\in Keys) /\\ Allows(s,a)', caller),
];
