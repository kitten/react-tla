const file = 'FlightNonfiniteDate.tla';
export default [
  {name: 'nested-nonfinite-kept', file, property: 'NestedNull',
    find: 'NestedNullImpl == TRUE',
    replace: 'NestedNullImpl == FALSE'},
  {name: 'bare-nonfinite-dropped', file, property: 'BareMarker',
    find: 'BareDateImpl == TRUE',
    replace: 'BareDateImpl == FALSE'},
  {name: 'finite-epoch-dropped', file, property: 'FiniteEpoch',
    find: 'FiniteImpl == TRUE',
    replace: 'FiniteImpl == FALSE'},
  {name: 'location-collapsed', file, config: 'FlightNonfiniteDate.alt.cfg', property: 'LocationSplit',
    find: 'NestedNullImpl == TRUE',
    replace: 'NestedNullImpl == FALSE'},
];
