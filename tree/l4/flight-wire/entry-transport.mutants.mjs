const flush = 'FlightIteratorHintsFlush.tla';
const live = 'FlightEntryTransportLive.tla';
const alt = 'FlightEntryTransportLive.alt.cfg';
// LLP 0176 B7: each one-edit mutant of the live transport breaks the named
// premise of the read order proof.
export default [
  { name: 'entry-live-pair-split', file: flush, module: live,
    find: 'Width == IF Head(rq)[1] = "P" THEN 2 ELSE 1', replace: 'Width == 1', property: 'TransportSteps' },
  { name: 'entry-live-duplicate-start', file: flush, module: live,
    find: "rq' = rq \\o Chunks(reg + 1)",
    replace: "rq' = rq \\o Chunks(reg + 1) \\o (IF reg = 0 THEN Chunks(1) ELSE <<>>)", property: 'Transport' },
  { name: 'entry-live-row-dropped', file: flush, module: live, config: alt,
    find: "/\\ rd' = rd + 1 /\\ dec' = Append(dec, wire[rd + 1][2])",
    replace: "/\\ rd' = rd + 1 /\\ dec' \\in {dec, Append(dec, wire[rd + 1][2])}", property: 'Transport' },
  { name: 'entry-live-hint-as-row', file: flush, module: live,
    find: "disp' = Append(disp, wire[rd + 1][2])\n            /\\ UNCHANGED dec",
    replace: "disp' = Append(disp, wire[rd + 1][2])\n            /\\ dec' = Append(dec, wire[rd + 1][2])", property: 'Transport' },
  { name: 'entry-live-prepend-handoff', file: flush, module: live,
    find: "wire' = wire \\o sub /\\ acc' = acc + st",
    replace: "wire' = sub \\o wire /\\ acc' = acc + st", property: 'TransportSteps' },
];
