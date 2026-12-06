export default [
  { name: 'ordinary-identity-split', file: 'FlightOrdinaryIdentity.tla',
    config: 'FlightOrdinaryIdentity.alt.cfg', find: 'Fault = "split"', replace: 'TRUE',
    property: 'AliasPartition' },
];
