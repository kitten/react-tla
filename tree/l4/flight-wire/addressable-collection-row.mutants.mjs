export default [
  ['publication', 'Publication', 'Fault = "publication"', 'TRUE'],
  ['readiness', 'Readiness', 'Fault = "readiness"', 'TRUE'],
  ['service', 'Finishes', 'Fault # "service"', 'FALSE'],
].map(([fault, property, find, replace]) => ({
  name: 'addressable-collection-row-' + fault,
  file: 'FlightAddressableCollectionRow.tla',
  config: 'FlightAddressableCollectionRow.cfg',
  find,
  replace,
  property,
}));
