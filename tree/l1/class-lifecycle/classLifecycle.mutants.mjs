const file = 'ClassLifecycle.tla';
const caller = 'ClassLifecycleCaller.tla';
export default [
  {name: 'class-derived-state-skipped', file, property: 'PreparedState',
    find: 'IF cmd.derived THEN Merge(processed, ("y" :> cmd.props)) ELSE processed', replace: 'processed'},
  {name: 'class-force-obeys-veto', file: 'ClassComparison.tla', module: file, property: 'RenderDecision',
    find: 'force \\/ contextChanged', replace: 'contextChanged'},
  {name: 'class-update-before-host-publish', file, property: 'EffectOrder',
    find: 'trace \\o lifecycle \\o', replace: 'lifecycle \\o trace \\o'},
  {name: 'class-publishes-state-during-render', file, property: 'AtomicHost',
    find: '/\\ UNCHANGED <<instance, host, commitVars, rootVars>>',
    replace: "/\\ instance' = work'.next\n  /\\ UNCHANGED <<host, commitVars, rootVars>>"},
  {name: 'class-drops-render-request', file, property: 'FollowUp',
    find: "follow' = IF work.render /\\ work.cmd.followUp = \"render\" THEN \"render\" ELSE follow",
    replace: "follow' = follow"},
  {name: 'class-calls-legacy-with-derived', file, property: 'LegacyCallbacks',
    find: 'cmd.legacy /\\ ~cmd.derived', replace: 'cmd.op = "mount"'},
  {name: 'class-lifecycle-alt-skips-derivation', file, config: 'ClassLifecycle.alt.cfg', property: 'PreparedState',
    find: 'IF cmd.derived THEN Merge(processed, ("y" :> cmd.props)) ELSE processed', replace: 'processed'},
  {name: 'class-lifecycle-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ position < 12', replace: '/\\ position < 12 /\\ Budget > 0'},
  {name: 'class-lifecycle-caller-ignores-veto', file: caller, property: 'CallerObserves',
    find: 'Offer(ExamplesFor("deny"))', replace: 'Offer([ExamplesFor("deny") EXCEPT !.policy = "allow"])'},
];
