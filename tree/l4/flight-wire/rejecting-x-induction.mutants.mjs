const file = 'FlightRejectingXFlush.tla';
const module = 'FlightRejectingXInduction.tla';
const alt = 'FlightRejectingXInduction.alt.cfg';
export default [
  { name: 'rejecting-x-induction-residue-dropped', file, module,
    find: 'IF Fault = "dropresidue" THEN <<>> ELSE kept', replace: '<<>>', property: 'ProducerFrame' },
  { name: 'rejecting-x-induction-uncounted-item', file, module, config: alt,
    find: "/\\ itemsIn' = itemsIn + 1 /\\ Enqueue", replace: "/\\ itemsIn' = itemsIn /\\ Enqueue", property: 'ReceiptFrame' },
  { name: 'rejecting-x-induction-read-past-end', file, module,
    find: 'IF cur[r] < Len(buf)', replace: 'IF cur[r] <= Len(buf)', property: 'ClientFrame' },
  { name: 'rejecting-x-induction-closed-guard', file, module,
    find: 'IF Fault = "closedguard" /\\ closed THEN', replace: 'IF closed THEN', property: 'Lifted' },
  { name: 'rejecting-x-induction-overwrite-item', file, module,
    find: 'IF i > from THEN Rej', replace: 'IF i >= from THEN Rej', property: 'Settled' },
];
