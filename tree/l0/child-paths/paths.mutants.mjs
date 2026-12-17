export default [
  ['restart-index', 'OccurrenceOrder', '<<cursor, Leaves', '<<0, Leaves'],
  ['erase-empty-key', 'ArrayPaths', 'i = 1 -> "key:.0:$"', 'i = 1 -> "key:.0:0"'],
  ['miss-slash-run', 'ReplacementPaths', 'i = 1 -> <<"key:a///', 'i = 1 -> <<"key:a//'],
  ['settle-on-first-call', 'Suspension', 'THEN "blocked" ELSE "ready"', 'THEN "ready" ELSE "ready"'],
].map(([name, property, find, replace]) => ({file: 'ChildPaths.tla', name, property, find, replace}));
