export default [
  ['group-form', 'group form entries', 'CompletedProjection'],
  ['observe-early', 'allow early observation', 'SettledAtObservation'],
  ['omit-settlement', 'omit settlement', 'EventuallyObserved'],
].map(([name, fault, property]) => ({
  name: `reply-values-${name}`,
  file: 'FlightReplyValues.tla',
  find: 'ActiveFault == Fault',
  replace: `ActiveFault == "${fault}"`,
  property,
}));
