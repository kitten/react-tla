const file = 'FlightScalarIndependence.tla';
const alt = 'FlightScalarIndependence.alt.cfg';
const step = 'FlightScalarIndependenceStep.cfg';
const front = '!.impQ = Append(@, Row("imp", st.next, {}, v.c))]';
const frontKey = '!.impQ = IF v.c = Key0 THEN <<Row("imp", st.next, {}, v.c)>> \\o @ ' +
  'ELSE Append(@, Row("imp", st.next, {}, v.c))]';
export default [
  { name: 'scalar-independence-peeks-key', file,
    find: '/\\ Fault = "peek" =>', replace: '/\\ TRUE =>', property: 'GuardsAgree' },
  { name: 'scalar-independence-orders-by-key', file, config: alt,
    find: 'IF Fault = "keyorder" THEN ByKey', replace: 'IF TRUE THEN ByKey', property: 'Lockstep' },
  { name: 'scalar-independence-merges-contents', file,
    find: '(IF Fault = "collapse" THEN', replace: '(IF TRUE THEN', property: 'DistinguishPreserved' },
  { name: 'scalar-independence-drops-one-content', file,
    find: 't.t = "val" /\\ Fault = "dropone" /\\ t.c = Key0', replace: 't.t = "val" /\\ t.c = Key0',
    property: 'ViolationPreserved' },
  { name: 'scalar-independence-aliases-equal-epochs', file,
    find: 'IF Fault = "epochalias" THEN FirstEq(in, s) ELSE s', replace: 'FirstEq(in, s)',
    property: 'CompletedAgrees' },
  { name: 'scalar-independence-drops-late-fill', file, config: alt,
    find: '/\\ Fault # "lateplaceholder"', replace: '/\\ FALSE', property: 'CompletedAgrees' },
  // Unplanted action mutants. The first is benign: CompletedAgrees still holds.
  { name: 'scalar-independence-queues-one-key-first', file, find: front, replace: frontKey,
    property: 'Lockstep' },
  { name: 'scalar-step-queues-one-key-first', file, config: step, find: front, replace: frontKey,
    property: 'StepLockstep' },
  { name: 'scalar-step-reuses-any-written-id', file, config: step,
    find: 'KeyId(wr, c) == CHOOSE e \\in wr : e[1] = c', replace: 'KeyId(wr, c) == CHOOSE e \\in wr : TRUE',
    property: 'StepLockstep' },
  { name: 'scalar-independence-rereserves-written-key', file,
    find: 'Fresh(st, v) == v.k = "sym" /\\ ~Written(st.wr, v.c)', replace: 'Fresh(st, v) == v.k = "sym"',
    property: 'WellFormed' },
  { name: 'scalar-step-rereserves-written-key', file, config: step,
    find: 'Fresh(st, v) == v.k = "sym" /\\ ~Written(st.wr, v.c)', replace: 'Fresh(st, v) == v.k = "sym"',
    property: 'StepWellFormed' },
  { name: 'scalar-step-peeks-key', file, config: step,
    find: '/\\ Fault = "peek" =>', replace: '/\\ TRUE =>', property: 'StepGuardsAgree' },
  { name: 'scalar-step-keeps-decoded-dates', file, config: step,
    find: 'RenDec(r, d) == [d EXCEPT !.c = IF d.k \\in CK', replace: 'RenDec(r, d) == [d EXCEPT !.c = IF d.k = "sym"',
    property: 'StepViolationPreserved' },
  { name: 'scalar-step-allows-delivered-next-id', file, config: step,
    find: '/\\ \\A e \\in st.imps : e[1] < st.next', replace: '/\\ TRUE',
    property: 'StepWellFormed' },
  { name: 'scalar-step-allows-duplicate-queued-ids', file, config: step,
    find: '/\\ \\A i, j \\in DOMAIN st.impQ : i # j => st.impQ[i].id # st.impQ[j].id',
    replace: '/\\ TRUE', property: 'StepWellFormed' },
  { name: 'scalar-step-drops-one-resolved-symbol', file, config: step,
    find: 'Dec("sym", (CHOOSE e \\in st.imps : e[1] = t.id)[2], NoA)',
    replace: 'LET c == (CHOOSE e \\in st.imps : e[1] = t.id)[2] IN ' +
      'IF c = Key0 THEN Dec("null", 0, NoA) ELSE Dec("sym", c, NoA)',
    property: 'StepLockstep' },
];
