export default [
  { name: 'wire-value-eof-forget', file: 'FlightWireValueEOF.tla',
    config: 'FlightWireValueEOF.alt.cfg', find: 'Fault = "forget"', replace: 'TRUE',
    property: 'Framing' },
];
