export default [
  ['replace stored error at EOF', 'StoredError'],
  ['repeat before EOF', 'ReadHistory'],
  ['done on repeat', 'ReadHistory'],
  ['omit first rejection', 'ReadHistory'],
].map(([fault, property]) => ({
  name: 'object-error-' + fault.toLowerCase().replaceAll(' ', '-'),
  file: 'FlightObjectError.tla',
  config: 'FlightObjectError.cfg',
  find: `Fault = "${fault}"`,
  replace: 'TRUE',
  property,
}));
