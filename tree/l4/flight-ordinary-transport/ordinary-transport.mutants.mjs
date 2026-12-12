const file = 'FlightOrdinaryTransport.tla';
const config = 'FlightOrdinaryTransport.cfg';

const faults = [
  ['overwrite E at EOF', 'CallbackHistory'],
  ['invent authored result', 'CallbackHistory'],
  ['erase root callback', 'CallbackHistory'],
  ['credit missing slot', 'ProducerCredit'],
  ['omit missing callback', 'ProgramService'],
  ['defer pending callback until EOF', 'InlineService'],
].map(([fault, property]) => ({
  name: 'ordinary-transport-' + fault.toLowerCase().replaceAll(' ', '-'),
  file,
  config,
  find: property === 'ProgramService' ? `Fault # "${fault}"`
    : `Fault = "${fault}"`,
  replace: property === 'ProgramService' ? 'FALSE' : 'TRUE',
  property,
}));

export default [
  ...faults,
  ...['pending fulfillment', 'pending explicit E', 'pending missing', 'retained explicit E', 'late missing']
    .map(witness => ({
      name: 'ordinary-transport-reaches-' + witness.toLowerCase().replaceAll(' ', '-'),
      file,
      config,
      find: 'Witness == "none"',
      replace: `Witness == "${witness}"`,
      property: 'ExcludeWitness',
    })),
];
