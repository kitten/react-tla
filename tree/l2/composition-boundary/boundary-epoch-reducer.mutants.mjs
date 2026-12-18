const file = 'BoundaryEpochReducer.tla';

export default [
  {
    name: 'same-key reset clears the latched fallback', file,
    find: 'Cut(screen, EB!Event("reset"',
    replace: 'Cut([screen EXCEPT !.view = "child"], EB!Event("reset"',
    property: 'BoundaryOutcome',
  },
  {
    name: 'boundary cut drops the old owner without retiring it', file,
    find: "retired' = retired \\cup ({screen.owner} \\ {0, next.owner})",
    replace: "retired' = retired",
    property: 'RetiresAtCut',
  },
  {
    name: 'keyed reset initializes a lazy reducer from its raw argument', file,
    find: 'LET value == IF lazy THEN Initialize(arg) ELSE arg',
    replace: 'LET value == IF lazy /\\ screen.view # "fallback" THEN Initialize(arg) ELSE arg',
    property: 'FreshReducer',
  },
  {
    name: 'a saved dispatch crosses the reducer remount', file,
    find: 'LAMBDA m : screen.view = "child" /\\ m.owner = screen.owner',
    replace: 'LAMBDA m : screen.view = "child"',
    property: 'OwnedDispatch',
  },
  {
    name: 'a remounted reducer folds two current entries in reverse order', file,
    config: 'BoundaryEpochReducer.alt.cfg',
    find: 'value == Apply(screen.value, batch)',
    replace: `value == IF screen.epoch > 1
                  THEN Apply(screen.value, [i \\in DOMAIN batch |-> batch[Len(batch) + 1 - i]])
                  ELSE Apply(screen.value, batch)`,
    property: 'OwnedDispatch',
  },
];
