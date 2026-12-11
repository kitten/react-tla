const file = 'FlightCapturedReuse.tla';

export default [
  {
    name: 'captured-reuse-ledger-paid',
    file,
    find: "pending' = pending - 1\n                ELSE",
    replace: "pending' = pending - 2\n                ELSE",
    property: 'Wire',
  },
  {
    name: 'captured-reuse-late-model-before-ledger',
    file,
    find: "wire' = LateWord",
    replace: "wire' = EarlyWord",
    property: 'Wire',
  },
  {
    name: 'captured-reuse-dropped-edge',
    file,
    find: '!.edge = IF graph.captureTotal = 3 THEN 1 ELSE -1',
    replace: '!.edge = -1',
    property: 'Graph',
  },
  {
    name: 'captured-reuse-split-alias',
    file,
    find: "handles' = <<1, 1, 3>>",
    replace: "handles' = <<1, 4, 3>>",
    property: 'Roles',
  },
  {
    name: 'captured-reuse-ignores-reached-write',
    file,
    find: 'graph.captureTotal = 3 /\\ graph.edge = 1 /\\ graph.bit',
    replace: 'FALSE',
    property: 'Roles',
  },
  {
    name: 'captured-reuse-total-before-eof',
    file,
    find: 'h = 3 /\\ reduced # "" /\\ observed\' = [observed EXCEPT ![i] = reduced]',
    replace: 'h = 3 /\\ observed\' = [observed EXCEPT ![i] = "false"]',
    property: 'Roles',
  },
  {
    name: 'captured-reuse-root-waits-for-eof',
    file,
    find: '/\\ 0 \\in demanded /\\ handles = <<>> /\\ Seen(8)',
    replace: '/\\ eof /\\ 0 \\in demanded /\\ handles = <<>> /\\ Seen(8)',
    property: 'Ready',
  },
  {
    name: 'captured-reuse-no-progress-fairness',
    file,
    config: 'FlightCapturedReuse.alt.cfg',
    find: 'Spec == Init /\\ [][Next]_vars /\\ WF_vars(Progress)',
    replace: 'Spec == Init /\\ [][Next]_vars',
    property: 'Service',
  },
];
