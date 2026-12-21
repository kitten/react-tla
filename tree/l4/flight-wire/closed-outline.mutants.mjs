const file = 'FlightClosedOutline.tla';

export default [
  { name: 'closed-outline-delay-set', file, property: 'NoResultDebt',
    find: 'Roles : Initialize(r)', replace: 'Roles : (r # "set" \\/ eof) /\\ Initialize(r)' },
  ...[
    ['open outline', 'Publication'],
    ['id overlap', 'Publication'],
    ['early observation', 'Publication'],
    ['settlement debt', 'NoResultDebt'],
    ['outline destination', 'Observation'],
    ['merge keys', 'Observation'],
    ['split handle', 'Observation'],
    ['reverse map', 'Observation'],
  ].map(([fault, property]) => ({
    name: 'closed-outline-' + fault.replaceAll(' ', '-'), file, property,
    find: 'Fault == "off"', replace: 'Fault == "' + fault + '"',
  })),
  { name: 'closed-outline-unfair', file, property: 'Finishes',
    find: ' /\\ WF_vars(Next)', replace: '' },
  ...['a before handle', 'b before handle', 'retained after eof', 'served after eof'].map(witness => ({
    name: 'closed-outline-witness-' + witness.replaceAll(' ', '-'), file, property: 'ExcludeWitness',
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"',
  })),
];
