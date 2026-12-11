const file = 'FlightHintDemand.tla';

export default [
  ...[
    ['naive', 'FrameAgreement'],
    ['early done', 'OrdinalResults'],
    ['surplus yields', 'OrdinalResults'],
  ].map(([fault, property]) => ({
    name: 'hint-demand-' + fault.replaceAll(' ', '-'),
    file,
    find: 'Fault = "' + fault + '"',
    replace: 'TRUE',
    property,
  })),
  {
    name: 'hint-demand-no-request-fairness',
    file,
    config: 'FlightHintDemand.alt.cfg',
    find: 'DFair == DTransport /\\ WF_dv(Request)',
    replace: 'DFair == DTransport',
    property: 'OwedProgram',
  },
];
