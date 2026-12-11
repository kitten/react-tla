const file = 'FlightSingleShot.tla';

export default [
  ...[
    ['comma dispatch', 'FramePrefix'],
    ['early terminal', 'OrdinalResults'],
    ['reserved extra repeats', 'OrdinalResults'],
    ['surplus repeats', 'OrdinalResults'],
  ].map(([fault, property]) => ({
    name: 'single-shot-' + fault.replaceAll(' ', '-'),
    file,
    find: 'Fault = "' + fault + '"',
    replace: 'TRUE',
    property,
  })),
  {
    name: 'single-shot-closed-growth',
    file,
    find: 'THEN /\\ UNCHANGED <<read, buffer>>',
    replace: 'THEN /\\ read\' = read + 1 /\\ buffer\' = Append(buffer, Extra)',
    property: 'NoClosedGrowth',
  },
  {
    name: 'single-shot-no-request-fairness',
    file,
    config: 'FlightSingleShot.alt.cfg',
    find: 'Fair == Transport /\\ WF_vars(Request)',
    replace: 'Fair == Transport',
    property: 'OwedProgram',
  },
];
