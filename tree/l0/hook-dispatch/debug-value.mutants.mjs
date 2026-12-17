const file = 'DebugValue.tla';
export default [
  {file, name: 'production-dispatch', property: 'Forwarding',
    find: 'IF dev THEN args ELSE <<>>', replace: 'args'},
  {file, name: 'lost-formatter', property: 'Forwarding',
    find: 'THEN sent ELSE', replace: 'THEN (IF dev THEN <<v, FALSE>> ELSE <<>>) ELSE'},
  {file, name: 'eager-update-format', property: 'NoEagerFormat',
    find: "formatted' = <<>>", replace: "formatted' = IF f /\\ s = \"update\" THEN <<v>> ELSE <<>>"},
];
