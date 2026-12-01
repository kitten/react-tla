export default [
  {
    name: 'skip setup of the first effect on mount',
    file: 'EffectsContract.tla',
    find: 'mount0 == IsLayout(kind0)',
    replace: 'mount0 == FALSE',
    property: 'MountRunsSetup',
  },
  {
    name: 'treat every present effect as changed',
    file: 'EffectsContract.tla',
    find: 'Changed(kind, next, previous) == kind # "none" /\\ next # previous',
    replace: 'Changed(kind, next, previous) == kind # "none" /\\ TRUE',
    property: 'EqualDepsSkip',
  },
  {
    name: 'run setup before cleanup',
    file: 'EffectsContract.tla',
    find: `  IN IF c0 /\\ index = 0 THEN 1
     ELSE IF c1 /\\ index = n0 THEN 2
     ELSE IF c2 /\\ index = n1 THEN 3
     ELSE IF s0 /\\ index = n2 THEN 4
     ELSE IF s1 /\\ index = n3 THEN 5
     ELSE IF s2 /\\ index = n4 THEN 6
     ELSE 0`,
    replace: `  IN IF c0 /\\ index = 0 THEN 4
     ELSE IF c1 /\\ index = n0 THEN 5
     ELSE IF c2 /\\ index = n1 THEN 6
     ELSE IF s0 /\\ index = n2 THEN 1
     ELSE IF s1 /\\ index = n3 THEN 2
     ELSE IF s2 /\\ index = n4 THEN 3
     ELSE 0`,
    property: 'CleanupThenSetup',
  },
  {
    name: 'skip cleanup of the first effect on unmount',
    file: 'EffectsContract.tla',
    find: 'drop0 == IsLayout(kind0) /\\ installed0',
    replace: 'drop0 == FALSE',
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
