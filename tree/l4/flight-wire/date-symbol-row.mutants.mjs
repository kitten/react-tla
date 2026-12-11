const file = 'FlightDateSymbolRow.tla';
export default [
  {
    name: 'date-symbol-row-unpaid-key', file, property: 'Accounting',
    find: "debt' = debt + Len(keys)", replace: "debt' = debt",
  },
  {
    name: 'date-symbol-row-epoch-is-identity', file, property: 'Observation',
    find: '<<r.id, part, j>>', replace: '<<v[2], 0, 0>>',
  },
  {
    name: 'date-symbol-row-wrong-key', file, property: 'Observation',
    find: 'Recipe(v[2]).key, 0', replace: '1, 0',
  },
  {
    name: 'date-symbol-row-early-publication', file, property: 'Observation',
    find: 'v[1] = "symbol-ref" => Recipe(v[2]) # Missing', replace: 'TRUE',
  },
  {
    name: 'date-symbol-row-no-fair-progress', file, property: 'Completes',
    find: ' /\\ WF_vars(Next)', replace: '',
  },
];
