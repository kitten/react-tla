const file = 'DeferredObjectIs.tla';
const defer = 'kind = "urgent" /\\ ~ObjectIs(input, previous)';
export default [
  {name: 'urgent-drops-background-commit', file, property: 'UrgentPublication',
    find: '<<previous, input>>', replace: '<<previous>>'},
  {name: 'urgent-immediate-edge', file, config: 'DeferredObjectIs.alt.cfg', property: 'UrgentPublication',
    find: defer, replace: 'FALSE'},
  {name: 'signed-zero-collapsed', file, property: 'UrgentPublication',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b \\/ {a, b} = {"pos0", "neg0"}'},
  {name: 'nan-treated-unequal', file, property: 'UrgentPublication',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b /\\ a # "NaN"'},
  {name: 'background-keeps-previous', file, property: 'BackgroundPublication',
    find: 'ELSE <<input>>', replace: 'ELSE <<previous>>'},
  {name: 'equal-urgent-schedules-follow', file, property: 'EqualSkipsFollow',
    find: defer, replace: 'kind = "urgent"'},
];
