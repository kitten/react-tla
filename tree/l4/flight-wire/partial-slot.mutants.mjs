const file = 'FlightPartialSlot.tla';

const faults = [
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

const witnesses = ['retained-owed-halt', 'late-weak-halt', 'late-ordinary-error', 'received-before-eof'];

export default [
  ...faults,
  ...witnesses.map(witness => ({
    name: `partial-slot-reach-${witness}`,
    file,
    find: 'Witness == "off"',
    replace: `Witness == "${witness}"`,
    property: 'ExcludeWitness',
  })),
];
