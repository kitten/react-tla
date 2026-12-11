const file = 'FlightOrdinaryDateSymbol.tla';
export default [
  {
    name: 'date-symbol-unpaid-definition', file, property: 'ProducerAccounting',
    find: "debt' = debt + Len(keys)", replace: "debt' = debt",
  },
  {
    name: 'date-symbol-merge-equal-epochs', file, property: 'AliasObservation',
    find: 'v[2], 10*i + pos', replace: 'v[2], v[2]',
  },
  {
    name: 'date-symbol-revive-wrong-key', file, property: 'OrderedObservation',
    find: 'recipes[v[2]].key', replace: '3 - recipes[v[2]].key',
  },
  {
    name: 'date-symbol-no-progress-fairness', file, config: 'FlightOrdinaryDateSymbol.alt.cfg',
    property: 'Completes', find: ' /\\ WF_vars(Next)', replace: '',
  },
];
