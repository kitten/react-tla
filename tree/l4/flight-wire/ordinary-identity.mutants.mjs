const file = 'FlightOrdinaryIdentity.tla';
export default [
  { name: 'ordinary-identity-shifts-task-homes', file,
    find: 'THEN Handle(task[p])', replace: 'THEN Handle(task[p] + 1)', property: 'RoleBinding' },
  { name: 'ordinary-identity-rehomes-attached', file,
    find: 'ELSE home[p]\n', replace: 'ELSE Handle(task[p] + 1)\n', property: 'RoleBinding' },
  { name: 'ordinary-identity-invents-result-owner', file,
    find: 'fresh == Inline(task[p])', replace: 'fresh == Inline(nextID)', property: 'RoleBinding' },
  { name: 'ordinary-identity-shadows-task', file,
    find: "private' = private \\cup {nextID}", replace: "private' = private \\cup {1}", property: 'RoleBinding' },
  { name: 'ordinary-identity-split', file: 'FlightOrdinaryIdentity.tla',
    config: 'FlightOrdinaryIdentity.alt.cfg', find: 'Fault = "split"', replace: 'TRUE',
    property: 'AliasPartition' },
];
