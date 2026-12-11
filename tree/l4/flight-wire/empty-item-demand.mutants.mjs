const file = 'FlightEmptyItemDemand.tla';
export default [
  ['comma', 'Frame'],
  ['steal', 'Frame'],
  ['merge', 'Frame'],
  ['terminal', 'Frame'],
  ['no-wake', 'Outcomes'],
  ['no-late', 'Outcomes'],
  ['no-producer-service', 'Completes'],
  ['no-transport-service', 'Completes'],
  ['no-demand-service', 'Completes'],
].map(([fault, property]) => ({
  name: 'empty-item-demand-' + fault,
  file,
  config: property === 'Completes' ? 'FlightEmptyItemDemand.alt.cfg' : 'FlightEmptyItemDemand.cfg',
  find: `Fault = "${fault}"`,
  replace: 'TRUE',
  property,
}));
