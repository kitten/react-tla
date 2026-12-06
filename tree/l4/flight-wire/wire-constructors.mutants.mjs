export default [
  { name: 'wire-constructors-byte', file: 'FlightWireConstructors.tla',
    config: 'FlightWireConstructors.alt.cfg', find: 'Fault = "byte"', replace: 'TRUE',
    property: 'BytePrefix' },
];
