const file = 'FlightAddressableDAG.tla';

export default [
  ['split-shared', 'Identity', '<<target, target>>', '<<target, Site(r, 2)>>'],
  ['merge-equal', 'Identity', 'IF ~Rooted /\\ Len(word) = 1 THEN Site(r, 1) ELSE Home', 'Local'],
  ['swap-roles', 'Roles', 'handles |-> Handles', 'handles |-> [s \\in Slots |-> 3 - Role(s)]'],
  ['early-close', 'FIFO', '~closed /\\ offered = 3', '~closed /\\ offered > 0'],
  ['unowed-slot', 'Complete', 's \\in demanded /\\ observed[s] = Empty', 's # 4 /\\ s \\in demanded /\\ observed[s] = Empty'],
].map(([label, property, find, replace]) => ({
  name: 'addressable-dag-' + label, file, property, find, replace,
}));
