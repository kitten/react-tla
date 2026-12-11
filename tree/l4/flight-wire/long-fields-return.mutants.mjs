const file = 'FlightLongFieldsReturn.tla';

export default [
  ['surplus-replay', 'OrdinalResults'],
  ['unowed', 'OwedProgram'],
].map(([fault, property]) => ({
  name: 'long-fields-' + fault,
  file,
  ...(property === 'OwedProgram' ? { config: 'FlightLongFieldsReturn.alt.cfg' } : {}),
  find: 'Fault = "' + fault + '"',
  replace: 'TRUE',
  property,
})).concat({
  name: 'long-fields-wrong-slot',
  file,
  find: 'LET Ref(j) == <<Slot(j),',
  replace: 'LET Ref(j) == <<"wrong",',
  property: 'FieldValues',
}, {
  name: 'long-fields-no-transport-service',
  file: 'FlightLongFieldsTransport.tla',
  config: 'FlightLongFieldsTransport.alt.cfg',
  find: 'TransportFair == TransportSafety /\\ Service',
  replace: 'TransportFair == TransportSafety',
  property: 'TransportDone',
});
