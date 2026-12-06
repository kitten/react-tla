export default [
  { name: 'mixed-collections-early', file: 'FlightMixedCollections.tla',
    config: 'FlightMixedCollections.alt.cfg', find: 'Fault = "early"', replace: 'TRUE',
    property: 'WriterReady' },
];
