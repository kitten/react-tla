export default [
  {
    name: 'skip setup of the first effect on mount',
    file: 'effects.ts',
    find: 'const setup0 = isLayout(kind0);',
    replace: 'const setup0 = false;',
    property: 'mountRunsSetup',
  },
  {
    name: 'treat every present effect as changed',
    file: 'effects.ts',
    find: 'const changed0 = kind0 !== "none" && dep0 !== prev0;',
    replace: 'const changed0 = kind0 !== "none";',
    property: 'equalDepsSkip',
  },
  {
    name: 'run setup before cleanup',
    file: 'effects.ts',
    find: `  if (c0 && index === 0) return 1;
  if (c1 && index === n0) return 2;
  if (c2 && index === n1) return 3;
  if (s0 && index === n2) return 4;
  if (s1 && index === n3) return 5;
  if (s2 && index === n4) return 6;`,
    replace: `  if (c0 && index === 0) return 4;
  if (c1 && index === n0) return 5;
  if (c2 && index === n1) return 6;
  if (s0 && index === n2) return 1;
  if (s1 && index === n3) return 2;
  if (s2 && index === n4) return 3;`,
    property: 'cleanupThenSetup',
  },
  {
    name: 'skip cleanup of the first effect on unmount',
    file: 'effects.ts',
    find: 'const drop0 = isLayout(kind0) && installed0;',
    replace: 'const drop0 = false;',
    property: 'unmountRunsCleanup',
  },
  {
    name: 'run a passive effect in the layout list',
    file: 'effects.ts',
    find: 'const isLayout = (kind: Kind) => kind === "layout";',
    replace: 'const isLayout = (kind: Kind) => kind === "layout" || kind === "passive";',
    property: 'passiveNotInLayout',
  },
];
