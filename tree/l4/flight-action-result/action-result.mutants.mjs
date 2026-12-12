export default [
  ['swap-first-offsets', 'swap first offsets', 'Receipt'],
  ['batch-one-byte-schedule', 'batch one-byte schedule', 'OneByteSteps'],
  ['close-before-full-receipt', 'close before full receipt', 'CompletionAfterEOF'],
  ['observe-before-eof', 'observe before EOF', 'CompletionAfterEOF'],
  ['reorder-fields', 'reorder fields', 'CompletedProjection'],
  ['wrong-total', 'wrong total', 'CompletedProjection'],
  ['omit-observation', 'omit observation', 'EventuallyObserved'],
].map(([name, fault, property]) => ({
  name: `action-result-${name}`,
  file: 'FlightActionResult.tla',
  find: 'ActiveFault == Fault',
  replace: `ActiveFault == "${fault}"`,
  property,
}));
