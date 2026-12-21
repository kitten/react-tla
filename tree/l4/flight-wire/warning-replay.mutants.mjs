export default [
  ...['', '.alt'].flatMap(suffix => [
    ['skip-diagnostic', 'InlineReplay', 'Diagnostic \\/ OrdinaryRow', 'OrdinaryRow'],
    ['skip-publication', 'OrdinaryValue', 'OrdinaryRow \\/ Publish', 'OrdinaryRow'],
    ['skip-ordinary-row', 'OrdinaryValue', 'OrdinaryRow \\/ Publish', 'Publish'],
  ].map(([name, property, find, replace]) => ({
    file: 'FlightWarningReplay.tla', config: 'FlightWarningReplay' + suffix + '.cfg',
    name: 'warning-replay-' + name + suffix, property, find, replace,
  }))),
  { name: 'warning-replay-missing-text', file: 'FlightWarningReplay.tla',
    config: 'FlightWarningReplay.alt.cfg', find: 'Fault = "missing text"', replace: 'TRUE',
    property: 'InlineReplay' },
];
