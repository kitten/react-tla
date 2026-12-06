const module = 'FlightOrdinaryHints.tla';
const alt = 'FlightOrdinaryHints.alt.cfg';
export default [
  { name: 'ordinary-hints-no-dedupe', file: module,
    find: 'IF Key(pc) \\in seen', replace: 'IF FALSE', property: 'RegisteredCert' },
  { name: 'ordinary-hints-reserve-id', file: module,
    find: '/\\ UNCHANGED <<reg, ids, rq, piped,', replace: "/\\ ids' = ids + 1 /\\ UNCHANGED <<reg, rq, piped,", property: 'NoIdUse' },
  { name: 'ordinary-hints-slot-write', file: module,
    find: "touch' = IF Dollar THEN 1 ELSE touch", replace: "touch' = 1", property: 'NoSlotWrite' },
  { name: 'ordinary-hints-wrong-dispatch', file: module,
    find: "disp' = Append(disp, wire[rd + 1][2])", replace: "disp' = Append(disp, 1)", property: 'DispatchFifo' },
  { name: 'ordinary-hints-regular-first', file: module, config: alt,
    find: "wire' = wire \\o HRows(hq) \\o RRows(rq)", replace: "wire' = wire \\o RRows(rq) \\o HRows(hq)", property: 'HintsFirst' },
  { name: 'ordinary-hints-regular-reordered', file: module,
    find: "dec' = Append(dec, wire[rd + 1][2])", replace: "dec' = Append(dec, 1)", property: 'RegularFifo' },
  { name: 'ordinary-hints-early-close', file: module,
    find: "closed' = (reg = NReg)", replace: "closed' = TRUE", property: 'CloseAfterHints' },
  { name: 'ordinary-hints-hint-lost', file: module, config: alt,
    find: "THEN /\\ disp' = Append(disp, wire[rd + 1][2])", replace: "THEN /\\ disp' = disp", property: 'EofComplete' },
  { name: 'ordinary-hints-no-drain', file: module,
    find: '/\\ piped /\\ ~dest /\\ ~closed /\\ dest\' = TRUE', replace: '/\\ FALSE /\\ dest\' = TRUE', property: 'Completes' },
];
