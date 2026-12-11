const file = 'FlightJointRoot.tla';

export default [
  ...[
    ['omit symbol', 'FIFO'],
    ['early surplus', 'FIFO'],
    ['early close', 'FIFO'],
    ['merge keys', 'Observation'],
    ['outline home', 'Observation'],
    ['merge dates', 'Observation'],
    ['wrong terminal', 'Observation'],
  ].map(([fault, property]) => ({
    name: 'joint-root-' + fault.replaceAll(' ', '-'), file, property,
    find: 'Fault == "off"', replace: 'Fault == "' + fault + '"',
  })),
  { name: 'joint-root-unfair', file, property: 'Finishes',
    find: ' /\\ WF_vars(Next)', replace: '' },
  ...['calls first', 'result first', 'late pipe', 'late demand', 'interposed result'].map(witness => ({
    name: 'joint-root-witness-' + witness.replaceAll(' ', '-'), file, property: 'ExcludeWitness',
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"',
  })),
];
