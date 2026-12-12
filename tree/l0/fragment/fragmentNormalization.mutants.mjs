const file = 'FragmentNormalization.tla';
const caller = 'FragmentNormalizationCaller.tla';
export default [
  {name: 'fragment-keeps-transparent-wrapper', file, property: 'Continuity',
    find: 'THEN node.child', replace: 'THEN node'},
  {name: 'fragment-alt-unwraps-refed', file, config: 'FragmentNormalization.alt.cfg', property: 'OuterShape',
    find: ' /\\ ~node.hasRef', replace: ''},
  {name: 'fragment-unconditionally-unwraps-keyed', file, property: 'OuterShape',
    find: ' /\\ node.key = ""', replace: ''},
  {name: 'fragment-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 2', replace: '/\\ pos < 2 /\\ remaining > 0'},
  {name: 'fragment-caller-loses-nesting', file: caller, property: 'CallerContinuity',
    find: 'IF pos = 0 THEN "transparent" ELSE "nested"', replace: '"transparent"'},
];
