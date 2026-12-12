const file = 'FlightObjectStreamEmptyUint8.tla';

export default [
  ...[
    ['dispatch at comma', 'RegistrationAndCursor'],
    ['consume trigger', 'RegistrationAndCursor'],
    ['duplicate registration', 'RegistrationAndCursor'],
    ['overtake head', 'FifoDrain'],
    ['done before drain', 'FifoDrain'],
  ].map(([fault, property]) => ({
    name: 'empty-uint8-' + fault.replaceAll(' ', '-'),
    file,
    find: `Fault = "${fault}"`,
    replace: 'TRUE',
    property,
  })),
  {
    name: 'empty-uint8-drop-fair-progress',
    file,
    find: ' /\\ WF_vars(Next)',
    replace: '',
    property: 'Drains',
  },
  ...['nonfinal', 'final'].flatMap(placement => ['retained', 'live'].map(demand => ({
    name: `empty-uint8-witness-${placement}-${demand}`,
    file,
    find: 'Witnesses == {}',
    replace: `Witnesses == {<<${placement === 'final' ? 'TRUE' : 'FALSE'}, ${demand === 'live' ? 'TRUE' : 'FALSE'}>>}`,
    property: 'ExcludeWitness',
  }))),
];
