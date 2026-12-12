const faults = [
  ['admit-after-gate', 'admit after gate', 'Writer'],
  ['write-wake-outcome', 'write wake outcome', 'Writer'],
  ['late-weak-rejects', 'late weak rejects', 'Receiver'],
  ['rebind-target', 'rebind target', 'Receiver'],
  ['count-owed-halt', 'count owed halt', 'Qualification'],
  ['omit-receipt', 'omit receipt', 'Service'],
  ['omit-repeat', 'omit repeat', 'Service'],
].map(([name, fault, property]) => ({
  name: `outcome-slot-${name}`,
  file: 'FlightOutcomeSlot.tla',
  find: 'ActiveFault == Fault',
  replace: `ActiveFault == "${fault}"`,
  property,
}));

const witnesses = ['weak-admitted', 'weak-dropped', 'lazy-retry-differs', 'queued-owed-halt'];

export default [
  ...faults,
  ...witnesses.map(witness => ({
    name: `outcome-slot-reach-${witness}`,
    file: 'FlightOutcomeSlot.tla',
    find: 'Witness == "off"',
    replace: `Witness == "${witness}"`,
    property: 'ExcludeWitness',
  })),
];
