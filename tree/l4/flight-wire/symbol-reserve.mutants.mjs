const file = 'FlightSymbolReserveRefine.tla';
const property = 'SymbolStepRefines';
export default [
  // Benign: IDs stay unique, one is skipped.
  { name: 'symbol-refine-preincrements-id', file, property,
    find: "/\\ sid' = nci\n", replace: "/\\ sid' = nci + 1\n" },
  // Benign: as the DEV debug branch (:7092), each visit queues its own row.
  { name: 'symbol-refine-skips-written-set', file, property,
    find: "/\\ ws' = [s \\in DOMAIN ws \\cup {v} |-> IF s = v THEN sid ELSE ws[s]]",
    replace: "/\\ ws' = ws" },
  // Benign: a repeated key gets a second definition at a fresh ID.
  { name: 'symbol-refine-hit-reserves-again', file, property,
    find: 'IF eid # Undef', replace: 'IF FALSE' },
  { name: 'symbol-refine-skips-pending-count', file, property,
    find: "/\\ pend' = pend + 1", replace: "/\\ pend' = pend" },
  { name: 'symbol-refine-row-uses-next-id', file, property,
    find: 'Append(imp, SymRow(sid, name))', replace: 'Append(imp, SymRow(nci, name))' },
  { name: 'symbol-refine-hit-returns-next-id', file, property,
    find: "ret' = ById(eid)", replace: "ret' = ById(nci)" },
  // The mapping binds the live abstract operators.
  { name: 'symbol-refine-abstract-rereserves-written-key', file: 'FlightScalarIndependence.tla',
    module: file, config: 'FlightSymbolReserveRefine.cfg', property,
    find: 'Fresh(st, v) == v.k = "sym" /\\ ~Written(st.wr, v.c)', replace: 'Fresh(st, v) == v.k = "sym"' },
];
