const file = 'ChildrenMapping.tla';
const caller = 'ChildrenMappingCaller.tla';
export default [
  {name: 'childrenMapping-caller-can-skip-a-turn', file: 'ChildrenMappingCaller.tla', property: 'CallerProgress',
    find: "pos' = pos + 1", replace: "pos' \\in {pos+1, pos+2}"},
  {name: 'childrenMapping-caller-changes-budget', file: 'ChildrenMappingCaller.tla', property: 'CallerProgress',
    find: "UNCHANGED remaining", replace: "remaining' = 1"},
  {name: 'children-map-loses-replacement-key', file, property: 'ReplacementPaths',
    find: 'IF output.key = originalKey THEN "" ELSE output.key', replace: '""'},
  {name: 'children-map-alt-loses-source-path', file, config: 'ChildrenMapping.alt.cfg', property: 'ReplacementPaths',
    find: 'Path("array", input.path, "", ToArray(output)[i].path)',
    replace: 'Path("array", <<>>, "", ToArray(output)[i].path)'},
  {name: 'children-map-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 2', replace: '/\\ pos < 2 /\\ remaining > 0'},
  {name: 'children-map-caller-loses-array-elements', file, module: caller, property: 'CallerPaths',
    find: 'DOMAIN ToArray(output)', replace: '1..1'},
];
