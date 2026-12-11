const file = 'FlightJointProduction.tla';

export default [
  ['unpublished', 'FIFO'],
  ['ignore dependency', 'FIFO'],
  ['ignore shared owner', 'FIFO'],
  ['late demand', 'ServiceRoles'],
  ['early surplus', 'ServiceRoles'],
  ['alias identity', 'Observed'],
  ['split result', 'Observed'],
  ['split retained item', 'Observed'],
  ['ignore short symbol', 'PressureReadiness'],
  ['wait for first result', 'PressureReadiness'],
  ['unfair service', 'Finishes'],
].map(([fault, property]) => ({
  name: 'joint-production-' + fault.replaceAll(' ', '-'),
  file,
  property,
  find: 'Fault == "none"',
  replace: `Fault == "${fault}"`,
}));
