export default [
  { name: 'development-resources-pooled-length', file: 'FlightDevelopmentResources.tla',
    config: 'FlightDevelopmentResources.alt.cfg', find: 'Fault = "pooled length"', replace: 'TRUE',
    property: 'LengthAccounting' },
];
