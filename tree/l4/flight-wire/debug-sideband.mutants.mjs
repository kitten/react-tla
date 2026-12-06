export default [
  { name: 'debug-sideband-couple-value', file: 'FlightDebugSideband.tla', config: 'FlightDebugSideband.alt.cfg',
    find: 'Fault # "couple value"', replace: 'FALSE', property: 'Independent' },
];
