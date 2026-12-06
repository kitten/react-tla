export default [
  { name: 'async-diagnostic-lost-successor', file: 'FlightAsyncDiagnostic.tla',
    config: 'FlightAsyncDiagnostic.alt.cfg', find: 'Fault = "lost successor"', replace: 'TRUE',
    property: 'SameEndpointSuffix' },
];
