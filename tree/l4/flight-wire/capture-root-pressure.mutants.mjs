const file = 'FlightCaptureRootPressure.tla';

export default [
  { name: 'capture-root-pressure-delay-root', file: 'FlightCaptureRootPressure.tla', property: 'Client',
    find: '\\/ ReadRoot', replace: '\\/ (s.eof /\\ ReadRoot)' },
  { name: 'capture-root-pressure-delay-service', file: 'FlightCaptureRootPressure.tla', property: 'Client',
    find: '\\/ Serve', replace: '\\/ (s.eof /\\ Serve)' },
  { name: 'capture-root-pressure-delay-root-demand', file: 'FlightCaptureRootPressure.tla', property: 'Client',
    find: '\\/ DemandRoot', replace: '\\/ (s.eof /\\ DemandRoot)' },
  { name: 'capture-root-pressure-delay-demand', file: 'FlightCaptureRootPressure.tla', property: 'Client',
    find: '\\/ Demand \\/', replace: '\\/ (s.eof /\\ Demand) \\/' },
  { name: 'capture-root-pressure-pays-ledger', file,
    find: '!.debt = @ - Len(regular)', replace: '!.debt = @ - Len(regular) - Len(s.ledger)',
    property: 'Transport' },
  { name: 'capture-root-pressure-bypasses-stop', file,
    find: 'Offer(<<RC,R0>>, SubSeq(s.models, 3, Len(s.models)))',
    replace: 'Offer(s.models, <<>>)', property: 'Transport' },
  { name: 'capture-root-pressure-foreign-bit', file: 'FlightCaptureFamily.tla', module: file,
    find: 'Reached(i) \\cap s.bits # {}', replace: 's.bits # {}', property: 'Client' },
  { name: 'capture-root-pressure-no-drain', file, config: 'FlightCaptureRootPressure.alt.cfg',
    find: '/\\ s.stage = "detached"', replace: '/\\ FALSE',
    property: 'PressureService' },
];
