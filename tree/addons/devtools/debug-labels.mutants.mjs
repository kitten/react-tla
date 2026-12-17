const file = 'DebugLabels.tla';
export default [
  {file, name: 'label-on-sibling', property: 'Labels',
    find: '<<2, v + 11>>', replace: '<<3, v + 11>>'},
  {file, name: 'stale-labels', property: 'Labels',
    find: 'THEN Log(value)', replace: 'THEN Log(1)'},
  {file, name: 'double-format', property: 'Labels',
    find: 'THEN <<value + 1, value + 2>>', replace: 'THEN <<value + 1, value + 1, value + 2>>'},
  {file, name: 'reinitialize-mounted-state', property: 'InspectedState',
    find: 'IF r = "fiber" THEN 1 ELSE value', replace: 'value'},
];
