const file = 'FlightOrderedTerminal.tla';
const alt = 'FlightOrderedTerminal.alt.cfg';
export default [
  { name: 'ordered-terminal-end-unready', file,
    find: '/\\ ~ended /\\ received = Terminal /\\ ready = Needed', replace: '/\\ ~ended /\\ received = Terminal',
    property: 'OnlyLocalTerminal' },
  { name: 'ordered-terminal-eof-closes', file, config: alt,
    find: 'IF Fault = "eof closes" /\\', replace: 'IF TRUE /\\', property: 'EndIsSilent' },
  { name: 'ordered-terminal-retain-on-error', file, config: alt,
    find: 'Fault = "retain on error"', replace: 'TRUE', property: 'DiscardIsFinal' },
];
