const file = 'FlightJointProduction.tla';

export default [
  ['unpublished', 'FIFO'],
  ['ignore dependency', 'FIFO'],
  ['late demand', 'ServiceRoles'],
  ['early surplus', 'ServiceRoles'],
  ['alias identity', 'Observed'],
  ['split result', 'Observed'],
  ['split retained item', 'Observed'],
  ['unfair service', 'Finishes'],
].map(([fault, property]) => ({
  name: 'joint-production-' + fault.replaceAll(' ', '-'),
  file,
  property,
  find: 'Fault == "none"',
  replace: `Fault == "${fault}"`,
}));
