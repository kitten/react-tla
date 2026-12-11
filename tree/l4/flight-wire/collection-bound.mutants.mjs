const file = 'FlightCollectionBound.tla';

export default [
  ['early', 'Publication'],
  ['merge', 'ResultsMatch'],
  ['map-order', 'ResultsMatch'],
  ['set-order', 'ResultsMatch'],
  ['split', 'ResultsMatch'],
  ['destination', 'ResultsMatch'],
  ['reconstruct', 'ResultsMatch'],
].map(([fault, property]) => ({
  name: 'collection-bound-' + fault,
  file,
  find: 'Fault = "' + fault + '"',
  replace: 'TRUE',
  property,
}));
