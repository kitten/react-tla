const file = 'ChildrenContract.tla';
const module = 'ChildrenTraversal.tla';
const caller = 'ChildrenTraversalCaller.tla';
export default [
  {name: 'childrenTraversal-caller-can-skip-a-turn', file: 'ChildrenTraversalCaller.tla', property: 'CallerProgress',
    find: "pos' = pos + 1", replace: "pos' \\in {pos+1, pos+2}"},
  {name: 'childrenTraversal-caller-changes-budget', file: 'ChildrenTraversalCaller.tla', property: 'CallerProgress',
    find: "UNCHANGED remaining", replace: "remaining' = 1"},
  {name: 'children-drop-empty-visits', file, module, property: 'OrderedVisits',
    find: 'THEN <<Entry("null", "", path)>>', replace: 'THEN <<>>'},
  {name: 'children-array-keeps-empty-visits', file, module, property: 'FilteredWithPaths',
    find: 'SelectSeq(Visit(child), LAMBDA entry: entry.kind # "null")', replace: 'Visit(child)'},
  {name: 'children-only-accepts-array', file, module, property: 'SingleElement',
    find: '{"element", "fragment"}', replace: '{"element", "fragment", "array"}'},
  {name: 'children-alt-flattens-key-path', file, config: 'ChildrenTraversal.alt.cfg', property: 'OrderedVisits',
    find: 'Append(path, Segment(items[index], index - 1))', replace: '<<Segment(items[index], index - 1)>>'},
  {name: 'children-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 2', replace: '/\\ pos < 2 /\\ remaining > 0'},
  {name: 'children-caller-skips-nested', file: caller, property: 'CallerResults',
    find: 'IF pos = 0 THEN "nested" ELSE "wrapped"', replace: '"wrapped"'},
];
