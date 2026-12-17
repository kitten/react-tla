const file = 'ServerSnapshot.tla';
export default [
  {name: 'fizz-uses-live-getter', file, property: 'ServerRead',
    find: "shell' = Getter", replace: "shell' = Live"},
  {name: 'missing-server-getter-falls-back', file, config: 'ServerSnapshot.alt.cfg', property: 'ServerRead',
    find: 'scenario = "missing" -> "missing"', replace: 'scenario = "missing" -> "one"'},
  {name: 'hydrate-skips-server-commit', file, property: 'HydrationRead',
    find: 'First == IF Reuse THEN Hydrating ELSE Live', replace: 'First == Live'},
  {name: 'retain-mismatched-host', file, property: 'HydrationRead',
    find: 'Reuse == ~Failed /\\ Hydrating = shell', replace: 'Reuse == ~Failed'},
  {name: 'hydrate-drops-subscription', file, property: 'LiveSubscription',
    find: "subscriptions' = 1", replace: "subscriptions' = 0"},
  {name: 'leak-hydrated-listener', file, property: 'LiveSubscription',
    find: "cleanups' = subscriptions", replace: "cleanups' = 0"},
];
