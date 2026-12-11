const file = 'FlightDensePromise.tla';

export default [
  ['edge-debt', 'Ledger'],
  ['omit-edge', 'BufferedEdge', 'Fault = "omit-edge"', 'TRUE'],
  ['declare-edge', 'Undeclared', 'Fault \\in {"edge-debt", "declare-edge"}', 'TRUE'],
  ['add-debt', 'Ledger', 'Fault \\in {"edge-debt", "add-debt"}', 'TRUE'],
  ['wrong-role', 'Fifo'],
  ['early-end', 'Fifo'],
  ['copy-handle', 'Alias'],
  ['wrong-role', 'Observation'],
  ['wrong-result', 'Observation'],
  ['drop-on-eof', 'Observation'],
  ['unowed', 'Complete'],
].map(([fault, property, find, replace]) => ({
  name: 'dense-promise-' + fault + '-' + property.toLowerCase(),
  file,
  ...(property === 'Complete' ? { config: 'FlightDensePromise.alt.cfg' } : {}),
  find: find ?? (fault === 'edge-debt'
    ? '!.declarations = IF Fault \\in {"edge-debt", "declare-edge"} THEN <<0>> ELSE <<>>,\n              !.debt = IF Fault \\in {"edge-debt", "add-debt"} THEN 3 ELSE 2]'
    : 'Fault = "' + fault + '"'),
  replace: replace ?? (fault === 'edge-debt' ? '!.declarations = <<0>>, !.debt = 3]' : 'TRUE'),
  property,
}));
