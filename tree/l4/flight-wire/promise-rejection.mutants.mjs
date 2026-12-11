const file = 'FlightPromiseRejection.tla';

export default [
  ...[
    ['foreign owner', 'OwnersAndAccounting'],
    ['grant prefix', 'ReceiptAndGrant'],
    ['wrong reason', 'ProjectedAnswers'],
    ['close grants', 'CloseIsSilent'],
  ].map(([fault, property]) => ({
    name: 'promise-rejection-' + fault.replaceAll(' ', '-'),
    file,
    find: `Fault = "${fault}"`,
    replace: 'TRUE',
    property,
  })),
  ...[
    ['ungranted', 'ReceivedService'],
    ['unserved', 'PostCloseService'],
  ].map(([fault, property]) => ({
    name: 'promise-rejection-' + fault,
    file,
    find: `Fault # "${fault}"`,
    replace: 'FALSE',
    property,
  })),
];
