export default [
  ['crossed reply', 'ReplyCorrelated'],
  ['duplicate effect', 'AuthorizedEffect'],
  ['forget reply', 'StableSettlement'],
  ['wrong result', 'CoherentResult'],
  ['unfair delivery', 'IssuedCallDelivered'],
].map(([fault, property]) => ({
  name: 'server-actions-' + fault.replaceAll(' ', '-'),
  file: 'FlightServerActions.tla',
  find: property === 'IssuedCallDelivered' ? 'Fault # "unfair delivery"' : 'Fault = "' + fault + '"',
  replace: property === 'IssuedCallDelivered' ? 'FALSE' : 'TRUE',
  property,
}));
