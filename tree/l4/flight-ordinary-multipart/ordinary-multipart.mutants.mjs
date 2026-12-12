export default [
  ['early-completion', 'Complete == /\\ handedOff', 'Complete == /\\ TRUE', 'CompletionOrder'],
  ['wrong-result', 'result\' = "authored"', 'result\' = "different"', 'PreservedValue'],
  ['omit-completion', 'Complete == /\\ handedOff', 'Complete == /\\ FALSE', 'NormalCompletion'],
].map(([fault, find, replace, property]) => ({
  name: 'ordinary-multipart-' + fault,
  file: 'FlightOrdinaryMultipart.tla',
  config: 'FlightOrdinaryMultipart.cfg',
  find,
  replace,
  property,
}));
