export default [
  ['wrong-count', 'wrong completed count', 'CompletedProjection'],
  ['omit-second', 'omit second completion', 'BothComplete'],
].map(([name, fault, property]) => ({
  name: `ordinary-reply-${name}`,
  file: 'FlightOrdinaryReply.tla',
  find: 'ActiveFault == Fault',
  replace: `ActiveFault == "${fault}"`,
  property,
}));
