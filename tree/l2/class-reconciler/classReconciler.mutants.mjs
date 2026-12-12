const file = 'ClassReconciler.tla';
const caller = 'ClassReconcilerCaller.tla';
export default [
  {name: 'class-frame-admits-recursive-write-after-seal', file, property: 'RepreparedFrame',
    find: 'OfferDuringScan(arg, class, callback) ==\n  /\\ window = "idle"',
    replace: 'OfferDuringScan(arg, class, callback) =='},
  {name: 'class-frame-acknowledges-skipped-updates', file, property: 'AcknowledgedFrame',
    find: "applied |-> acknowledged'", replace: 'applied |-> DOMAIN rootRequests'},
  {name: 'class-frame-seals-stale-state', file, property: 'RepreparedFrame',
    find: 'values |-> ToHost(candidate.result.state)', replace: 'values |-> ToHost(value)'},
  {name: 'class-frame-duplicates-host-commit-id', file, property: 'WholeFrame',
    find: 'id |-> screen.id + 1', replace: 'id |-> screen.id + 2'},
  {name: 'class-frame-omits-layout', file, property: 'ClassLayout',
    find: 'Root!Layout(setup, FALSE)', replace: 'Root!Layout(<<>>, FALSE)'},
  {name: 'class-frame-alt-drops-root-offer', file, config: 'ClassReconciler.alt.cfg', property: 'AcknowledgedFrame',
    find: '/\\ Submit(kind, key, arg, class, callback)\n  /\\ Root!Request([children |-> Children, context |-> 0])',
    replace: '/\\ Submit(kind, key, arg, class, callback)\n  /\\ UNCHANGED rootVars'},
  {name: 'class-frame-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ position < 12', replace: '/\\ position < 12 /\\ MaxCalls > 0'},
  {name: 'class-frame-caller-uses-wrong-lanes', file: caller, property: 'CallerFrames',
    find: 'position \\in {2, 4} -> PrepareClass({"sync"})',
    replace: 'position \\in {2, 4} -> PrepareClass({"sync", "defer"})'},
];
