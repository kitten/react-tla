export default [
  ...['', '.alt'].flatMap(suffix => [
    ['defer-publish', 'OrdinaryObservation', 'Publish \\/ Log', '(timer /\\ Publish) \\/ Log'],
    ['defer-timer', 'Effects', 'Log \\/ Timer', 'Log \\/ (observed # "none" /\\ Timer)'],
    ['defer-log', 'Effects', 'Publish \\/ Log', 'Publish \\/ (timer /\\ Log)'],
    ['defer-result', 'CanDrain', 'Result \\/ Ordinary', '(ordinary /\\ Result) \\/ Ordinary'],
  ].map(([name, property, find, replace]) => ({
    file: 'FlightAsyncDiagnostic.tla', config: 'FlightAsyncDiagnostic' + suffix + '.cfg',
    name: 'async-diagnostic-' + name + suffix, property, find, replace,
  }))),
  { name: 'async-diagnostic-lost-successor', file: 'FlightAsyncDiagnostic.tla',
    config: 'FlightAsyncDiagnostic.alt.cfg', find: 'Fault = "lost successor"', replace: 'TRUE',
    property: 'SameEndpointSuffix' },
];
