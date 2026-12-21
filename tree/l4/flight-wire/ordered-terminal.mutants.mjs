const file = 'FlightOrderedTerminal.tla';
const alt = 'FlightOrderedTerminal.alt.cfg';
export default [
  { name: 'ordered-terminal-extra-rejects', file,
    find: 'ELSE "done"', replace: 'ELSE "error"', property: 'IteratorSlots' },
  { name: 'ordered-terminal-forgets-reserved-errors', file,
    find: 'THEN Max(Terminal, demand)', replace: 'THEN Terminal', property: 'IteratorSlots' },
  { name: 'ordered-terminal-omits-extra-call', file,
    find: 'demand < Cardinality(Slots)', replace: 'demand < Terminal', property: 'IteratorSlots' },
  { name: 'ordered-terminal-leaves-extra-pending', file, config: alt,
    find: 'i \\in 1..demand:', replace: 'i \\in 1..demand \\cap 1..Terminal:', property: 'IteratorSlots' },
  { name: 'ordered-terminal-end-unready', file,
    find: '/\\ ~ended /\\ received = Terminal /\\ ready = Needed', replace: '/\\ ~ended /\\ received = Terminal',
    property: 'OnlyLocalTerminal' },
  { name: 'ordered-terminal-eof-closes', file, config: alt,
    find: 'IF Fault = "eof closes" /\\', replace: 'IF TRUE /\\', property: 'EndIsSilent' },
  { name: 'ordered-terminal-retain-on-error', file, config: alt,
    find: 'Fault = "retain on error"', replace: 'TRUE', property: 'DiscardIsFinal' },
];
