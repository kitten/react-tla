export default [
  { name: 'warning-replay-missing-text', file: 'FlightWarningReplay.tla',
    config: 'FlightWarningReplay.alt.cfg', find: 'Fault = "missing text"', replace: 'TRUE',
    property: 'InlineReplay' },
];
