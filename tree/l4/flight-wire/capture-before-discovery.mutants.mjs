export default [
  {
    name: 'capture-before-discovery-no-progress-fairness',
    file: 'FlightCaptureBeforeDiscovery.tla',
    config: 'FlightCaptureBeforeDiscovery.alt.cfg',
    find: 'Spec == Init /\\ [][Next]_vars /\\ WF_vars(Progress)',
    replace: 'Spec == Init /\\ [][Next]_vars',
    property: 'Service',
  },
];
