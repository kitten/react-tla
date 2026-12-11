const file = 'FlightObjectCancel.tla';

export default [
  ...[
    ['retain unread', 'LocalDiscard'],
    ['erase delivered', 'LocalDiscard'],
    ['early EOF', 'TailAndEOF'],
    ['cancel before EOF', 'TailAndEOF'],
    ['wrong done value', 'CompletedProgram'],
  ].map(([fault, property]) => ({
    name: 'object-cancel-' + fault.toLowerCase().replaceAll(' ', '-'),
    file,
    find: `Fault = "${fault}"`,
    replace: 'TRUE',
    property,
  })),
  ...['before close', 'after close'].map(cut => ({
    name: 'object-cancel-witness-' + cut.replaceAll(' ', '-'),
    file,
    find: 'Witness == "off"',
    replace: `Witness == "${cut}"`,
    property: 'ExcludeWitness',
  })),
];
