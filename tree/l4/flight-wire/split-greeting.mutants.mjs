export default [
  { name: 'split-greeting-early-close', file: 'FlightSplitGreeting.tla',
    config: 'FlightSplitGreeting.alt.cfg', find: 'Fault = "early close"', replace: 'TRUE',
    property: 'CloseCut' },
];
