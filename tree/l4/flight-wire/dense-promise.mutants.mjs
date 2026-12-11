const file = 'FlightDensePromise.tla';

export default [
  ['edge-debt', 'Ledger'],
  ['wrong-role', 'Fifo'],
  ['early-end', 'Fifo'],
  ['copy-handle', 'Alias'],
  ['wrong-role', 'Observation'],
  ['wrong-result', 'Observation'],
  ['drop-on-eof', 'Observation'],
  ['unowed', 'Complete'],
].map(([fault, property]) => ({
  name: 'dense-promise-' + fault + '-' + property.toLowerCase(),
  file,
  ...(property === 'Complete' ? { config: 'FlightDensePromise.alt.cfg' } : {}),
  find: fault === 'edge-debt'
    ? '!.declarations = IF Fault = "edge-debt" THEN {0} ELSE {},\n              !.debt = IF Fault = "edge-debt" THEN 3 ELSE 2]'
    : 'Fault = "' + fault + '"',
  replace: fault === 'edge-debt' ? '!.declarations = {0}, !.debt = 3]' : 'TRUE',
  property,
}));
