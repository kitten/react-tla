export default [
  ['drop-definition-byte', 'Receipt'],
  ['dispatch-at-empty-comma', 'Receipt'],
  ['retarget-root-alias', 'Observation'],
  ['omit-promise-wake', 'Observation'],
  ['omit-demand-service', 'Completes'],
  ['omit-close-service', 'Completes'],
].map(([fault, property]) => ({
  name: 'binary-window-' + fault,
  file: 'FlightBinaryWindowBound.tla',
  config: 'FlightBinaryWindowBound' + (property === 'Completes' ? '.alt' : '') + '.cfg',
  find: 'Fault = "' + fault + '"',
  replace: 'TRUE',
  property,
}));
