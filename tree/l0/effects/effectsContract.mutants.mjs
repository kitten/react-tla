export default [
  {
    name: 'skip setup of the first effect on mount',
    file: 'EffectsContract.tla',
    find: 'setup == [slot \\in Slots |-> IsLayout(kinds[slot])]',
    replace: 'setup == [slot \\in Slots |-> slot # 1 /\\ IsLayout(kinds[slot])]',
    property: 'MountRunsSetup',
  },
  {
    name: 'treat every present effect as changed',
    file: 'EffectsContract.tla',
    find: 'Changed(kind, next, prior) == kind # "none" /\\ next # prior',
    replace: 'Changed(kind, next, prior) == kind # "none" /\\ TRUE',
    property: 'EqualDepsSkip',
  },
  {
    name: 'run setup before cleanup',
    file: 'EffectsContract.tla',
    find: 'codes == [i \\in Positions |-> i]',
    replace: 'codes == [i \\in Positions |-> IF i <= MaxSlots THEN i + MaxSlots ELSE i - MaxSlots]',
    property: 'CleanupThenSetup',
  },
  {
    name: 'skip cleanup of the first effect on unmount',
    file: 'EffectsContract.tla',
    find: 'drop == [slot \\in Slots |-> IsLayout(kinds[slot]) /\\ installed[slot]]',
    replace: 'drop == [slot \\in Slots |-> slot # 1 /\\ IsLayout(kinds[slot]) /\\ installed[slot]]',
    property: 'UnmountRunsCleanup',
  },
  {
    name: 'run a passive effect in the layout list',
    file: 'EffectsContract.tla',
    find: 'IsLayout(kind) == kind = "layout"',
    replace: 'IsLayout(kind) == kind = "layout" \\/ kind = "passive"',
    property: 'PassiveNotInLayout',
  },
];
