const file = 'FlightScalarCallerCompose.tla';
const property = 'CallerRefines';
const config = 'FlightScalarCallerCompose.cfg';
const rootLoopTail = `               [] OTHER ->
                    /\\ cpc' = "R3686" /\\ tok' = Inl(in[s])
                    /\\ UNCHANGED <<pc, v, eid, sid, name, ret>>
  /\\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid>>
  /\\ UNCHANGED <<ws, nci, pend, imp, a0, p0>>
`;
export default [
  // Benign: Promise IDs stay unique, one is skipped.
  { name: 'caller-promise-preincrements-id', file, property,
    find: `tid' = nci /\\ nci' = nci + 1 /\\ cpc' = "T3504"`,
    replace: `tid' = nci + 1 /\\ nci' = nci + 1 /\\ cpc' = "T3504"` },
  // Benign: an unrelated fresh reservation on the shared counter.
  { name: 'caller-promise-extra-reservation', file, property,
    find: `tid' = nci /\\ nci' = nci + 1 /\\ cpc' = "T3504"`,
    replace: `tid' = nci /\\ nci' = nci + 2 /\\ cpc' = "T3504"` },
  // Benign: a root text field is outlined to its own row at a fresh ID,
  // as a long text is; the client reads the same value.
  { name: 'caller-walk-outlines-text', file, property,
    find: rootLoopTail,
    replace: `               [] OTHER ->
                    /\\ cpc' = "R3686" /\\ tok' = B!ById(nci)
                    /\\ UNCHANGED <<pc, v, eid, sid, name, ret>>
  /\\ LET outl == rcur <= 2 /\\ cpc' = "R3686"
     IN /\\ nci' = IF outl THEN nci + 1 ELSE nci
        /\\ pend' = IF outl THEN pend + 1 ELSE pend
        /\\ reg' = IF outl THEN Append(reg, ValRow(nci, Inl(in[A!Order[rcur]]))) ELSE reg
  /\\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, tid>>
  /\\ UNCHANGED <<ws, imp, a0, p0>>
` },
  { name: 'caller-walk-skips-cursor', file, property,
    find: `/\\ rcur' = rcur + 1 /\\ cpc' = "ret"`, replace: `/\\ rcur' = rcur /\\ cpc' = "ret"` },
  { name: 'caller-promise-skips-pending-count', file, property,
    find: `/\\ pend' = pend + 1\n         /\\ ptask'`, replace: `/\\ pend' = pend\n         /\\ ptask'` },
  // The retry token goes to the root row instead of the Promise's own row.
  { name: 'caller-settle-token-in-root-row', file, property,
    find: `reg' = Append(reg, ValRow(ptask[P], tok))`, replace: `reg' = Append(reg, ObjRow(rid, {<<P, tok>>}))` },
  { name: 'caller-settle-row-uses-next-id', file, property,
    find: `reg' = Append(reg, ValRow(ptask[P], tok))`, replace: `reg' = Append(reg, ValRow(nci, tok))` },
  { name: 'caller-settle-ignores-status', file, property,
    find: `cpc' = IF done[P] THEN "ret" ELSE "T7763"`, replace: `cpc' = "T7763"` },
  { name: 'caller-walk-end-skips-root-row', file, property,
    find: `reg' = Append(reg, ObjRow(rid, rtoks))`, replace: `reg' = reg` },
  // The composition binds the live LLP 0165 and LLP 0168 texts.
  { name: 'caller-abstract-walk-promise-keeps-next', file: 'FlightScalarIndependence.tla',
    module: file, config, property,
    find: 'EXCEPT !.next = @ + 1, !.pid[s] = st.next]', replace: 'EXCEPT !.pid[s] = st.next]' },
  { name: 'caller-abstract-settle-row-at-next', file: 'FlightScalarIndependence.tla',
    module: file, config, property,
    find: 'Row("model", st.pid[s], {<<s, VisitTok(st, in[s])>>}, 0)',
    replace: 'Row("model", st.next, {<<s, VisitTok(st, in[s])>>}, 0)' },
  { name: 'caller-symbol-branch-preincrements-id', file: 'FlightSymbolReserveRefine.tla',
    module: file, config, property,
    find: "/\\ sid' = nci\n", replace: "/\\ sid' = nci + 1\n" },
];
