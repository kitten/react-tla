export default [
  { name: 'capture-before-discovery-delay-root', file: 'FlightCaptureBeforeDiscovery.tla', property: 'Ready',
    find: 'Flush \\/ ReadRoot', replace: 'Flush \\/ (eof /\\ ReadRoot)' },
  { name: 'capture-before-discovery-delay-service', file: 'FlightCaptureBeforeDiscovery.tla', property: 'Ready',
    find: 'Positions: Serve(i)', replace: 'Positions: eof /\\ Serve(i)' },
  { name: 'capture-before-discovery-delay-demand', file: 'FlightCaptureBeforeDiscovery.tla', property: 'Ready',
    find: 'Handlers: Demand(i)', replace: 'Handlers: eof /\\ Demand(i)' },
  {
    name: 'capture-before-discovery-no-progress-fairness',
    file: 'FlightCaptureBeforeDiscovery.tla',
    config: 'FlightCaptureBeforeDiscovery.alt.cfg',
    find: 'Spec == Init /\\ [][Next]_vars /\\ WF_vars(Progress)',
    replace: 'Spec == Init /\\ [][Next]_vars',
    property: 'Service',
  },
];
