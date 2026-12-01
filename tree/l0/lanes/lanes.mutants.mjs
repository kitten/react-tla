export default [
  {
    name: 'let a transition render ahead of sync',
    find: '  if (open("sync")) return "sync";\n  if (open("d1")) return "d1";',
    replace: '  if (open("d1")) return "d1";\n  if (open("sync")) return "sync";',
    property: 'syncBeforeDeferred',
  },
  {
    name: 'return every pending transition lane',
    find: '  lanesChosen = chosen;',
    replace: '  lanesChosen = chosen.union(new Set<Lane>(["d1", "d2"]));',
    property: 'oneDeferredClass',
  },
  {
    name: 'render the earlier transition lane after the counter wraps',
    find: '  if (open("d1")) return "d1";',
    replace: '  if (open("d1")) return claimed.d1 > claimed.d2 ? "d2" : "d1";',
    property: 'laterDeferredCanWin',
  },
  {
    name: 'render a suspended lane that was not pinged',
    find: 'pending.has(lane) && (suspended.has(lane) === false || pinged.has(lane))',
    replace: 'pending.has(lane)',
    property: 'suspendedNeedsPing',
  },
  {
    name: 'treat every lane as included',
    find: 'group.has(lane)',
    replace: 'true',
    property: 'classOfLaneAgrees',
  },
  {
    name: 'drop the root when entanglement is added',
    find: '  selected = chosen;',
    replace: '  selected = new Set<Lane>();',
    property: 'entanglementKeepsRoot',
  },
  {
    name: 'upgrade an expired transition lane to sync',
    find: 'const nextRoot = (): Root => {\n  if (open("sync")) return "sync";',
    replace: 'const nextRoot = (): Root => {\n  if (expired.has("d1") || expired.has("d2")) return "sync";\n  if (open("sync")) return "sync";',
    property: 'expiredDoesNotChangeRoot',
  },
  {
    name: 'finish every pending lane instead of the one root class',
    module: 'LanesRefinement.tla',
    find: 'pending.difference(new Set<Lane>([choice]))',
    replace: 'pending.difference(new Set<Lane>(["sync", "d1", "d2"]))',
    property: 'RefinesLaneSelection',
  },
];
