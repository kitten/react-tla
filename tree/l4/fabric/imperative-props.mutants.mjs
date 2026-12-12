const file = 'FabricProp.tla';

export default [
  {name: 'fabric-prop-caller-needs-explorer-budget', file: 'FabricPropCaller.tla',
    property: 'CallerIndependent',
    find: 'WriteProp("local") /\\ UNCHANGED remaining', replace: 'Imperative("local")'},
  {name: 'fabric-prop-caller-skips-reset', file, config: 'FabricPropCaller.cfg',
    property: 'CallerObservations',
    find: "committed' = candidate.value\n  /\\ resolution' = \"publish\"",
    replace: "committed' = committed\n  /\\ resolution' = \"publish\""},
  {name: 'fabric-imperative-without-holder', file, property: 'Ownership',
    find: "holder' = Own(value)", replace: "holder' = holder"},
  {name: 'fabric-react-ignores-explicit-reset', file, property: 'CandidateValues',
    find: "holder' = ReactSlot(holder, patch)",
    replace: "holder' = IF patch.value = Reset THEN holder ELSE ReactSlot(holder, patch)"},
  {name: 'fabric-discard-publishes-prop', file, property: 'PublishOrDiscard',
    find: "/\\ UNCHANGED <<holder, committed, remaining>>",
    replace: "/\\ committed' = candidate.value\n  /\\ UNCHANGED <<holder, remaining>>"},
  {name: 'fabric-alt-react-ignores-explicit-reset', file, config: 'FabricProp.alt.cfg',
    property: 'CandidateValues', find: "holder' = ReactSlot(holder, patch)",
    replace: "holder' = IF patch.value = Reset THEN holder ELSE ReactSlot(holder, patch)"},
];
