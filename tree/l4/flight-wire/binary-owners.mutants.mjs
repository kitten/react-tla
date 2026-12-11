export default [
  ['return-reference-first', 'OwnerOrder'],
  ['reuse-outline-id', 'OwnerOrder'],
  ['install-at-comma', 'Receipt'],
  ['settle-at-outline', 'Service'],
  ['omit-terminal-wake', 'Service'],
  ['omit-next-service', 'Completes'],
  ['reserve-return-definition', 'OwnerOrder'],
].map(([fault, property]) => ({
  name: 'binary-owners-' + fault,
  file: 'FlightBinaryOwners.tla',
  config: 'FlightBinaryOwners' + (property === 'Completes' ? '.alt' : '') + '.cfg',
  find: 'Fault = "' + fault + '"',
  replace: 'TRUE',
  property,
}));
