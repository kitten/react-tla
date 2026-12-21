const file = 'FlightCapturePressureRoles.tla';
const config = 'FlightCapturePressureRoles.alt.cfg';

export default [
  { name: 'capture-pressure-roles-delay-root', file: 'FlightCapturePressureRoles.tla', property: 'BoundClient',
    find: '\\/ ReadRoot', replace: '\\/ (s.eof /\\ ReadRoot)' },
  { name: 'capture-pressure-roles-delay-service', file: 'FlightCapturePressureRoles.tla', property: 'BoundClient',
    find: '\\/ Serve', replace: '\\/ (s.eof /\\ Serve)' },
  { name: 'capture-pressure-roles-delay-root-demand', file: 'FlightCapturePressureRoles.tla', property: 'BoundClient',
    find: '\\/ DemandRoot', replace: '\\/ (s.eof /\\ DemandRoot)' },
  { name: 'capture-pressure-roles-delay-demand', file: 'FlightCapturePressureRoles.tla', property: 'BoundClient',
    find: '\\/ Demand \\/', replace: '\\/ (s.eof /\\ Demand) \\/' },
  { name: 'capture-pressure-roles-post-close-row', file, config,
    find: 'BoundNext == BoundProgress \\/ (Done /\\ UNCHANGED s)',
    replace: 'BoundNext == BoundProgress \\/ (Done /\\ UNCHANGED s) ' +
      '\\/ (s.closed /\\ Ends /\\ s\' = [s EXCEPT !.wire = Append(@, K)])',
    property: 'BoundNoPostClose' },
  { name: 'capture-pressure-roles-early-total', file: 'FlightCaptureFamily.tla',
    module: file, find: '(h \\in ToSet(Total) /\\ s.eof)\n\nServe',
    replace: '(h \\in ToSet(Total))\n\nServe', property: 'BoundClient' },
  { name: 'capture-pressure-roles-bypass-ledger', file,
    find: 'Fault = "ledger-bypass" /\\ stop', replace: 'stop',
    property: 'BoundTransport' },
  { name: 'capture-pressure-roles-pay-ledger', file,
    find: '(IF Fault = "ledger-debt" THEN l ELSE 0)', replace: 'l',
    property: 'BoundTransport' },
  { name: 'capture-pressure-roles-no-drain', file, config,
    find: '/\\ Fault # "no-drain"', replace: '/\\ FALSE',
    property: 'BoundService' },
];
