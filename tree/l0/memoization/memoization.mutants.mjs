const file = 'Memoization.tla';
const caller = 'MemoizationCaller.tla';
export default [
  {name: 'memoization-caller-can-skip-a-turn', file: 'MemoizationCaller.tla', property: 'CallerProgress',
    find: "pos' = pos + 1", replace: "pos' \\in {pos+1, pos+2}"},
  {name: 'memoization-caller-wrong-example', file: 'MemoizationCaller.tla', property: 'CallerResults',
    find: "IF pos = 0 THEN \"empty\" ELSE \"missing\"", replace: "IF pos = 0 THEN \"same\" ELSE \"missing\""},
  {name: 'memo-missing-deps-are-stable', file, property: 'Dependencies',
    find: 'previous.present /\\ incoming.present /\\ previous.deps = incoming.deps',
    replace: 'previous.deps = incoming.deps'},
  {name: 'memo-alt-ignores-dependency-value', file, config: 'Memoization.alt.cfg', property: 'Dependencies',
    find: 'previous.deps = incoming.deps', replace: 'Len(previous.deps) = Len(incoming.deps)'},
  {name: 'memo-bails-out-with-scheduled-work', file, property: 'ComponentDecision',
    find: '/\\ ~hasWork', replace: '/\\ TRUE'},
  {name: 'memo-bails-out-with-new-ref', file, property: 'ComponentDecision',
    find: '/\\ oldRef = nextRef', replace: '/\\ TRUE'},
  {name: 'memo-ignores-custom-compare', file, property: 'ComponentDecision',
    find: 'IF mode = "default" THEN Shallow(oldProps, nextProps) ELSE mode = "equal"',
    replace: 'Shallow(oldProps, nextProps)'},
  {name: 'memo-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 2', replace: '/\\ pos < 2 /\\ remaining > 0'},
  {name: 'memo-caller-confuses-no-deps-and-empty', file: caller, property: 'CallerResults',
    find: 'IF pos = 0 THEN "empty" ELSE "missing"', replace: '"empty"'},
];
