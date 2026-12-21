const file = 'ClassComparison.tla';
const caller = 'ClassShallowCaller.tla';
export default [
  {name: 'classShallow-caller-can-skip-a-turn', file: 'ClassShallowCaller.tla', property: 'CallerProgress',
    find: "position' = position + 1", replace: "position' \\in {position+1, position+2}"},
  {name: 'classShallow-caller-wrong-example', file: 'ClassShallowCaller.tla', property: 'CallerIdentity',
    find: "IF position = 0 THEN \"shared\" ELSE \"copied\"", replace: "IF position = 0 THEN \"equal\" ELSE \"copied\""},
  {name: 'pure-comparison-ignores-values', file, module: 'ClassShallow.tla', property: 'SameOwnKeysAndIdentity',
    find: ' /\\ a[key] = b[key]', replace: ''},
  {name: 'pure-comparison-alt-ignores-values', file, config: 'ClassShallow.alt.cfg', property: 'SameOwnKeysAndIdentity',
    find: ' /\\ a[key] = b[key]', replace: ''},
  {name: 'pure-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ position < 2', replace: '/\\ position < 2 /\\ Budget > 0'},
  {name: 'pure-caller-treats-copy-as-original', file: caller, property: 'CallerIdentity',
    find: 'IF position = 0 THEN "shared" ELSE "copied"', replace: '"shared"'},
];
