const base = 'FlightRejectingXFlush.tla';
const module = 'FlightRejectingXReceipt.tla';
const alt = 'FlightRejectingXReceipt.alt.cfg';
export default [
  { name: 'rejecting-x-receipt-flat-produce-weight', file: module,
    find: '3 * (N + 1 - prod)', replace: '2 * (N + 1 - prod)', property: 'Measure' },
  { name: 'rejecting-x-receipt-late-rows-unserved', file: base, module,
    find: '/\\ rx < Len(wire)', replace: '/\\ rx < Len(wire) /\\ ~closed', property: 'CompleteReceipt' },
  { name: 'rejecting-x-receipt-flush-unfair', file: module,
    find: 'WF_vars(Flush)', replace: 'TRUE', property: 'ReceiptToFinal' },
  { name: 'rejecting-x-receipt-boundary-pending', file: base, module,
    find: 'IF i > from THEN Rej', replace: 'IF i > from + 1 THEN Rej', property: 'CompleteSettles' },
  { name: 'rejecting-x-receipt-no-dispatch-service', file: module, config: alt,
    find: ' /\\ WF_vars(Dispatch)', replace: '', property: 'IssuedSettle' },
];
