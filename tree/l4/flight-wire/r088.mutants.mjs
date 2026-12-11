const file = 'FlightR088.tla';

export default [
  {
    name: 'r088-child-before-root',
    file,
    find: 'IF id = 0 THEN published = <<>> ELSE published # <<>>',
    replace: 'TRUE',
    property: 'Owners',
  },
  {
    name: 'r088-swapped-roles',
    file,
    find: 'IF Swap THEN <<2, 1>> ELSE <<1, 2>>',
    replace: '<<2, 1>>',
    property: 'Roles',
  },
  {
    name: 'r088-wrong-visible-value',
    file,
    find: 'visible\' = [visible EXCEPT ![i] = values[i]]',
    replace: 'visible\' = [visible EXCEPT ![i] = "wrong"]',
    property: 'Primary',
  },
  {
    name: 'r088-no-progress-fairness',
    file,
    config: 'FlightR088.alt.cfg',
    find: 'Spec == Init /\\ [][Next]_vars /\\ WF_vars(Progress)',
    replace: 'Spec == Init /\\ [][Next]_vars',
    property: 'Service',
  },
];
