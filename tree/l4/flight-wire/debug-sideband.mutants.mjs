export default [
  ...['', '.alt'].flatMap(suffix => [
    ['close-needs-value', 'EndpointClose', '\\/ CallClose', '\\/ (value /\\ CallClose)'],
    ['main-end-needs-side', 'EndpointClose', 'EndMain \\/ EndSide', '((~Paired \\/ sideEnd) /\\ EndMain) \\/ EndSide'],
    ['side-end-needs-main', 'EndpointClose', 'EndMain \\/ EndSide', 'EndMain \\/ (mainEnd /\\ EndSide)'],
    ['value-needs-close', 'Independent', 'PublishValue \\/ PublishNotice',
      '(closeCalled /\\ PublishValue) \\/ PublishNotice'],
    ['notice-needs-close', 'Independent', 'PublishValue \\/ PublishNotice',
      'PublishValue \\/ (closeCalled /\\ PublishNotice)'],
    ['debug-needs-main', 'Independent', 'MainRow \\/ DebugRow', 'MainRow \\/ (main = 2 /\\ DebugRow)'],
    ['resolve-needs-main', 'Independent', 'Resolve \\/ EndMain', '(main = 2 /\\ Resolve) \\/ EndMain'],
  ].map(([name, property, find, replace]) => ({
    file: 'FlightDebugSideband.tla', config: 'FlightDebugSideband' + suffix + '.cfg',
    name: 'debug-sideband-' + name + suffix, property, find, replace,
  }))),
  { name: 'debug-sideband-couple-value', file: 'FlightDebugSideband.tla', config: 'FlightDebugSideband.alt.cfg',
    find: 'Fault # "couple value"', replace: 'FALSE', property: 'Independent' },
];
