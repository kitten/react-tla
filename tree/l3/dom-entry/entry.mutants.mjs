const file = 'DOMEntry.tla';
export default [
  {file, name: 'omit-portal-key', property: 'PortalRecord',
    find: '<<"none", "12", "d"', replace: '<<"none", "none", "d"'},
  {file, name: 'miss-finally-flush', property: 'FlushCallback',
    find: '"two", "three", "inside"', replace: '"two", "two", "inside"'},
  {file, name: 'skip-root-teardown', property: 'ClientCreateRoot',
    find: "closed' = TRUE", replace: "closed' = FALSE"},
  {file, name: 'drop-root-prefix', property: 'ClientCreateRoot',
    find: "prefixed' = TRUE", replace: "prefixed' = FALSE"},
  {file, name: 'keep-mismatched-server-node', property: 'ClientHydrateRoot',
    find: "retained' = (Hydrating /\\ ~mismatch)", replace: "retained' = Hydrating"},
  {file, name: 'drop-fb-dialog', property: 'FBCreateRoot',
    find: 'IF FB /\\ ~override THEN "dialog" ELSE "caller"', replace: '"caller"'},
  {file, name: 'force-hydration-dialog', property: 'FBHydrateRoot',
    find: 'IF FB /\\ ~override THEN "dialog" ELSE "caller"', replace: '"dialog"'},
];
