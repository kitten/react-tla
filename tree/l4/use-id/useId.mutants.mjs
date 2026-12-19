const file = 'UseId.tla';
const caller = 'UseIdCaller.tla';
export default [
  {name: 'id-infer-agreement-from-reuse', file: 'UseIdHydration.tla', property: 'RetainedIds',
    find: "hooks' = Tokens(client)", replace: "hooks' = attributes"},
  {name: 'id-recover-on-attribute-mismatch', file: 'UseIdHydration.tla', property: 'RetainedIds',
    find: 'UNCHANGED <<attributes,recoveries>>',
    replace: "UNCHANGED attributes /\\ recoveries' = IF server # client THEN 1 ELSE 0"},
  {name: 'id-hydration-uses-client-family', file, property: 'HydrationMatch',
    find: 'HydrationId(p, path, hook) == <<"server"', replace: 'HydrationId(p, path, hook) == <<"client"'},
  {name: 'id-rerender-switches-family', file, property: 'StableOnUpdate',
    find: "updated' = hydrated'", replace: "updated' = ClientIds(p, paths)"},
  {name: 'id-alt-ignores-hook-position', file, config: 'UseId.alt.cfg', property: 'ScopedTokens',
    find: 'ServerId(p, path, hook) == <<"server", p, path, hook>>',
    replace: 'ServerId(p, path, hook) == <<"server", p, path, 0>>'},
  {name: 'id-ignores-prefix', file, property: 'ScopedTokens',
    find: 'ClientId(p, serial) == <<"client", p, serial, 0>>',
    replace: 'ClientId(p, serial) == <<"client", "wrong", serial, 0>>'},
  {name: 'id-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ ~used', replace: '/\\ ~used /\\ remaining > 0'},
  {name: 'id-caller-collapses-occurrences', file: caller, property: 'CallerUsesOwnPaths',
    find: '<<"left", 1>>', replace: '<<"left", 0>>'},
];
