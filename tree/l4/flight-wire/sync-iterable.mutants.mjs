export default [
  ['inline-self', 'Wire'],
  ['encode-return', 'Wire'],
  ['discard-at-eof', 'Wire'],
  ['early-root', 'Publication'],
  ['rebuild-alias', 'Publication'],
  ['split-alias', 'Observation'],
  ['merge-equal', 'Observation'],
  ['return-leak', 'Observation'],
  ['restart-self', 'Observation'],
  ['reuse-distinct-cursor', 'Observation'],
  ['lose-late-read', 'Completes'],
].map(([fault, property]) => ({
  name: 'sync-iterable-' + fault,
  file: 'FlightSyncIterable.tla',
  find: 'Fault = "' + fault + '"',
  replace: 'TRUE',
  property,
}));
