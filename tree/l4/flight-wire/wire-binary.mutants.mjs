export default [
  { name: 'wire-binary-drop', file: 'FlightWireBinary.tla',
    config: 'FlightWireBinary.alt.cfg', find: 'Fault = "drop"', replace: 'TRUE',
    property: 'PayloadPrefix' },
];
