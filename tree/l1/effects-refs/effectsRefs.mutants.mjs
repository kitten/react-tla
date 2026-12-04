const file = 'EffectsRefs.tla';
export default [
  { file, name: 'publish the old host child after replacement', property: 'BoundaryReady',
    find: 'B!Publish(B!Target(tree))', replace: 'B!Publish(live)' },
  { file, name: 'keep the old object ref when deleting the child', property: 'RefsAfterCommit',
    find: 'THEN R!Detach', replace: 'THEN IF mode = "object" THEN UNCHANGED RVars ELSE R!Detach' },
  { file, name: 'skip the new callback ref during layout', property: 'RefPairing',
    config: 'EffectsRefs.alt.cfg',
    find: 'IF live # Clear /\\ ~R!attached THEN', replace: 'IF live # Clear /\\ ~R!attached /\\ requested # "callback" THEN' },
  { file, name: 'leave an empty passive batch outstanding after layout', property: 'EffectReader',
    find: 'IF passive THEN UNCHANGED EVars ELSE E!Passive', replace: 'UNCHANGED EVars' },
  { file, name: 'report the public layout window at commit start', property: 'RefinesPublic',
    find: 'Window == IF phase = "mutation"', replace: 'Window == IF phase # "idle"' },
];
