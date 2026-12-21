const file = 'StoreBoundary.tla';
const terminal = 'IF Failure THEN "error" ELSE "content"';
export default [
  {name: 'suspense-omit-rejection-drain', file, property: 'Drained',
    find: "step = 0 /\\ step' = 1", replace: "step = 0 /\\ ~Failure /\\ step' = 1"},
  ...['zero', 'false', 'empty-string', 'null', 'ready', 'rejection'].map((name, index) => ({
    name: 'suspense-hangs-' + name, file, property: 'OutcomeAgrees',
    find: terminal, replace: `IF i = ${index + 1} THEN "fallback" ELSE ${terminal}`,
  })),
  {name: 'suspense-lost-rejection', file, property: 'OutcomeAgrees',
    find: "caught' = Failure", replace: "caught' = FALSE"},
  {name: 'suspense-wrong-payload', file, property: 'OutcomeAgrees',
    find: "payload' = Values[i]", replace: "payload' = Values[1]"},
  {name: 'store-pending-after-drain', file, property: 'Drained',
    find: "pending' = FALSE", replace: "pending' = TRUE"},
  {name: 'store-different-snapshot', file, property: 'Drained',
    find: 'pending, i, version, Project(i)', replace: 'pending, i, 1, Project(i)'},
  {name: 'store-window-no-request', file, property: 'RefreshAgrees',
    find: 'Update, i, TRUE', replace: 'Update, i, FALSE'},
  {name: 'store-window-text-stale', file, property: 'RefreshAgrees',
    find: 'Update, i, TRUE, payload, Project', replace: 'Update, i, TRUE, Project(1), Project'},
];
