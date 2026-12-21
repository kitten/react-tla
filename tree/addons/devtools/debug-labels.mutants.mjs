const file = 'DebugLabels.tla';
export default [
  {file, name: 'debug-drop-fiber-route', property: 'InspectedState',
    find: 'r \\in {"fiber", "function"} : Inspect(r)', replace: 'r \\in {"function"} : Inspect(r)'},
  {file, name: 'debug-stop-after-first-inspection', property: 'InspectedState',
    find: '/\\ count < 3', replace: '/\\ count < 1'},
  {file, name: 'debug-drop-update', property: 'InspectedState',
    find: "/\\ value' = 5\n", replace: "/\\ FALSE /\\ value' = 5\n"},
  {file, name: 'debug-preserve-inspection-across-render', property: 'InspectedState',
    find: "/\\ states' = <<>>", replace: "/\\ UNCHANGED states"},
  {file, name: 'label-on-sibling', property: 'Labels',
    find: '<<2, v + 11>>', replace: '<<3, v + 11>>'},
  {file, name: 'stale-labels', property: 'Labels',
    find: 'THEN Log(value)', replace: 'THEN Log(1)'},
  {file, name: 'double-format', property: 'Labels',
    find: 'THEN <<value + 1, value + 2>>', replace: 'THEN <<value + 1, value + 1, value + 2>>'},
  {file, name: 'reinitialize-mounted-state', property: 'InspectedState',
    find: 'IF r = "fiber" THEN 1 ELSE value', replace: 'value'},
];
