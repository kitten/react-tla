const file = 'FlightPartialSlot.tla';

export default [
  ['replace-at-eof', 'replace at eof', 'Retention'],
  ['recreate-late-handle', 'recreate late handle', 'Retention'],
  ['eof-invents-value', 'eof invents value', 'EOFPolicy'],
  ['late-weak-rejects', 'late weak rejects', 'EOFPolicy'],
  ['count-owed-halt', 'count owed halt', 'Qualification'],
  ['omit-repeat', 'omit repeat', 'Service'],
].map(([name, fault, property]) => ({
  name: `partial-slot-${name}`,
  file,
  find: 'ActiveFault == Fault',
  replace: `ActiveFault == "${fault}"`,
  property,
}));
