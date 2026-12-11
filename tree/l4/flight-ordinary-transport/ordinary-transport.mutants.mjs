export default [
  ['overwrite E at EOF', 'CallbackHistory'],
  ['invent authored result', 'CallbackHistory'],
  ['erase root callback', 'CallbackHistory'],
  ['credit missing slot', 'ProducerCredit'],
  ['omit missing callback', 'ProgramService'],
].map(([fault, property]) => ({
  name: 'ordinary-transport-' + fault.toLowerCase().replaceAll(' ', '-'),
  file: 'FlightOrdinaryTransport.tla',
  config: 'FlightOrdinaryTransport.cfg',
  find: property === 'ProgramService' ? `Fault # "${fault}"` : `Fault = "${fault}"`,
  replace: property === 'ProgramService' ? 'FALSE' : 'TRUE',
  property,
}));
