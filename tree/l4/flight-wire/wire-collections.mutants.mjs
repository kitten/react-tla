export default [
  { name: 'wire-collections-reverse', file: 'FlightWireCollections.tla',
    config: 'FlightWireCollections.alt.cfg', find: 'Fault = "reverse"', replace: 'TRUE',
    property: 'CollectionRoundTrip' },
];
