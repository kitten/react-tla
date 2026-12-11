const file = 'FlightAcceptedAbort.tla';
const enable = (fault, property) => ({
  name: 'accepted-abort-' + fault.replaceAll(' ', '-'),
  file,
  find: `Fault = "${fault}"`,
  replace: 'TRUE',
  property,
});
const removeFairness = (fault, property) => ({
  name: 'accepted-abort-' + property.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase(),
  file,
  find: `Fault # "${fault}"`,
  replace: 'FALSE',
  property,
});

export default [
  enable('overwrite prepared', 'CutPreserves'),
  enable('omit definition charge', 'OutputAccounting'),
  enable('foreign owner', 'OriginalOwners'),
  enable('definition after use', 'DefinitionAndPrefix'),
  enable('lifo', 'DefinitionAndPrefix'),
  enable('skip installation', 'GrantRequiresReceipt'),
  enable('skip slot receipt', 'GrantRequiresReceipt'),
  enable('wrong answer', 'IssuedAnswers'),
  enable('close grants', 'CloseIsSilent'),
  removeFairness('unserved', 'OwedService'),
  removeFairness('ungranted', 'ReceivedService'),
  removeFairness('unserved', 'PostCloseService'),
];
