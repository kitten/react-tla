const file = 'FlightMultiHandle.tla';
const alt = 'FlightMultiHandle.alt.cfg';
// LLP 0156 B8. Each fault breaks one cross-handle fact of B3-B6: a shared
// cursor or a shared write index across handles, a stream task without its
// own stop unit, a reservation that does not advance the shared counter, a
// root before the start rows, a definition after its item, an item with
// another ordinal, a missing C and a close loop that leaves an extra pending.
export default [
  { name: 'multi-shared-cursor', file,
    find: "ELSE [ri EXCEPT ![h] = ri[h] + 1]", replace: 'ELSE [g \\in Handles |-> ri[h] + 1]',
    property: 'CursorAgrees' },
  { name: 'multi-shared-write-index', file, config: alt,
    find: "wi' = [wi EXCEPT ![h] =", replace: "wi' = [g \\in Handles |->",
    property: 'CompletedAgrees' },
  { name: 'multi-no-stop-unit', file,
    find: "/\\ pend' = 1 + 2 * NH", replace: "/\\ pend' = 1 + NH", property: 'NoEarlyClose' },
  { name: 'multi-def-same-id', file,
    find: "nextId' = nextId + 1\n", replace: "nextId' = nextId\n", property: 'IdsFresh' },
  { name: 'multi-root-before-start', file, config: alt,
    find: 'regQ\' = [h \\in Handles |-> Row("start", h, h, 0, {}, "line")]\n             \\o <<Row("root", 0, 0, 0, Handles, "line")>>',
    replace: 'regQ\' = <<Row("root", 0, 0, 0, Handles, "line")>>\n             \\o [h \\in Handles |-> Row("start", h, h, 0, {}, "line")]',
    property: 'InstallBeforeRead' },
  { name: 'multi-def-after-item', file,
    find: '<<Row("def", h, nextId, 0, {}, "pair"),\n                                       Row("item", h, sid[h], k, {nextId}, "line")>>',
    replace: '<<Row("item", h, sid[h], k, {nextId}, "line"),\n                                       Row("def", h, nextId, 0, {}, "pair")>>',
    property: 'InstallBeforeRead' },
  { name: 'multi-item-wrong-ordinal', file,
    find: 'Row("item", h, sid[h], k, {},\n', replace: 'Row("item", h, sid[h], pos[h], {},\n',
    property: 'OrdinalOwned' },
  { name: 'multi-missing-terminal', file, config: alt,
    find: "/\\ UNCHANGED <<nextId, pend>> /\\ regQ' = Append(regQ, term)",
    replace: "/\\ UNCHANGED <<nextId, pend>> /\\ regQ' = regQ", property: 'EmptySuccessor' },
  { name: 'multi-close-loop-skips-extra', file,
    find: 'IF j > w THEN Done ELSE b[j]', replace: 'IF j > w THEN b[j] ELSE b[j]',
    property: 'EventuallyCompletes' },
  { name: 'multi-terminal-drops-return', file,
    find: 'ELSE Ret(h)\n', replace: 'ELSE Done\n', property: 'TerminalAtClose' },
  { name: 'multi-alt-close-leaves-reserved', file, config: alt,
    find: 'IF j > w THEN Done ELSE b[j]', replace: 'IF j > w THEN b[j] ELSE b[j]',
    property: 'SurplusAtClose' },
];
