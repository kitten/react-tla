const file = 'AnimatedHost.tla';
export default [
  {file, name: 'skip-opacity-midpoint', property: 'NestedCapture',
    find: 't = 60 THEN "0.5"', replace: 't = 60 THEN "1"'},
  {file, name: 'outer-callback-first', property: 'NestedCapture',
    find: "callbacks' = <<\"inner:inner\", \"outer:outer\">>",
    replace: "callbacks' = <<\"outer:outer\", \"inner:inner\">>"},
  {file, name: 'different-fork-symbol', property: 'AliasCapture',
    find: '(scenario = "public" \\/ Experimental)', replace: '(scenario = "public")'},
  {file, name: 'commit-midpoint-tie', property: 'GestureCommit',
    find: 'offset > 50', replace: 'offset >= 50'},
  {file, name: 'retain-gesture-animations', property: 'GestureCommit',
    find: "stopped' = TRUE", replace: "stopped' = FALSE"},
  {file, name: 'invent-release-gesture', config: 'AnimatedHost.alt.cfg', property: 'GestureCommit',
    find: "supported' = Experimental", replace: "supported' = TRUE"},
];
