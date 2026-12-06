const file = 'FlightFlushCut.tla';
const alt = 'FlightFlushCut.alt.cfg';
export default [
  { name: 'flush-cut-capacity-resets', file,
    find: 'Sticky == Fault # "nonsticky"', replace: 'Sticky == FALSE', property: 'FlushRefines' },
  { name: 'flush-cut-direct-before-staged', file,
    find: 'inv == hw = 1 /\\ Fault = "directfirst" /\\ view # <<>>', replace: 'inv == hw = 1 /\\ view # <<>>', property: 'QueueFifo' },
  { name: 'flush-cut-final-view-dropped', file,
    find: 'IF Fault = "nofinal" THEN <<>> ELSE view', replace: '<<>>', property: 'CloseComplete' },
  { name: 'flush-cut-pair-split', file,
    find: 'Fault = "splitpair" /\\ Len(e0) = 2', replace: 'Len(e0) = 2', property: 'PairAdjacent' },
  { name: 'flush-cut-ledger-break', file,
    find: 'm = Led /\\ Fault # "ledgerbreak"', replace: 'FALSE', property: 'LedgerFirst' },
  { name: 'flush-cut-error-loop-first', file, config: alt,
    find: 'IF Fault = "errfirst" THEN', replace: 'IF TRUE THEN', property: 'ErrorAfterRegular' },
  { name: 'flush-cut-drain-inside-write', file,
    find: 'Fault # "syncdrain"', replace: 'FALSE', property: 'EventuallyClosed' },
];
