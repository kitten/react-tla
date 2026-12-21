export default [
  { name: 'warning-replay-stutter-publication', file: 'FlightWarningReplay.tla', property: 'OrdinaryValue',
    find: "value' = TRUE", replace: "value' = FALSE" },
  { name: 'warning-replay-skip-ordinary-row-option', file: 'FlightWarningReplay.tla', property: 'OrdinaryValue',
    find: "ordinary' = ordinary + 1", replace: "ordinary' \\in {ordinary + 1, 2}" },
  { name: 'warning-replay-stutter-diagnostic', file: 'FlightWarningReplay.tla', property: 'InlineReplay',
    find: "cursor' = cursor + 1", replace: "cursor' = cursor" },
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
