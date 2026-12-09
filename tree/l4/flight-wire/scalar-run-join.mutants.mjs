const file = 'FlightScalarRunJoin.tla';
const module = file;
const config = 'FlightScalarRunJoin.cfg';
export default [
  // Commit points: the mappings read a caller step before it returns.
  { name: 'join-caller-commit-reads-live', file, property: 'JoinRefines',
    find: 'K(x, f) == IF cpc = "idle" THEN x ELSE ck[f]', replace: 'K(x, f) == x' },
  // Commit points: the mapping reads a client step before it returns.
  { name: 'join-client-commit-reads-live', file, property: 'JoinRefines',
    find: 'KC(x, f) == IF dpc = "idle" THEN x ELSE ckc[f]', replace: 'KC(x, f) == x' },
  // Transport: the client sees the producer IDs without the J2 renaming.
  { name: 'join-wire-no-renaming', file, property: 'JoinRefines',
    find: 'IN IF p \\in {Undef, 1} THEN i ELSE', replace: 'IN IF TRUE THEN i ELSE' },
  // Transport: the newest write reaches the client first.
  { name: 'join-wire-last-write-first', file, property: 'WireAgrees',
    find: "/\\ wire' = Append(wire, [tag |-> tag, json |-> j])",
    replace: "/\\ wire' = <<[tag |-> tag, json |-> j]>> \\o wire" },
  // Producer: a flush write does not count down pendingChunks.
  { name: 'join-flush-keeps-pending', file, property: 'SchedRefines',
    find: "  /\\ pend' = pend - 1\nFlushImp", replace: "  /\\ pend' = pend\nFlushImp" },
  // Producer: the retried Promise task stays in the snapshot.
  { name: 'join-settle-keeps-task', file, property: 'SchedRefines',
    find: "/\\ cpc' = \"idle\" /\\ batch' = batch \\ {1}", replace: "/\\ cpc' = \"idle\" /\\ batch' = batch" },
  // Producer: an early Promise field is not pinged at the end of its walk step.
  { name: 'join-early-promise-no-ping', file, property: 'SchedRefines',
    find: "THEN model' = [model EXCEPT ![1] = TRUE] /\\ S!Ping(1) /\\ UNCHANGED resQ",
    replace: "THEN model' = [model EXCEPT ![1] = TRUE] /\\ UNCHANGED <<resQ, pinged, wMic, wMac>>" },
  // Demand: the consumer reads the Promise field before it holds the root.
  { name: 'join-demand-promise-before-root', file, property: 'StepPremises',
    find: '/\\ ~demP /\\ cs[D!Root] = "init"', replace: '/\\ ~demP' },
  // Producer: the flush writes a regular row before the import rows.
  { name: 'join-flush-regular-first', file, property: 'NoPlaceholder',
    find: '/\\ cpc = "idle" /\\ ph = "reg" /\\ fd /\\ reg # <<>>',
    replace: '/\\ cpc = "idle" /\\ ph \\in {"imp", "reg"} /\\ fd /\\ reg # <<>>' },
  // Service: the client is not fair, so a written row can wait forever.
  { name: 'join-client-unfair', file, property: 'EventuallyServed',
    find: 'Fair == /\\ WF_fv(Producer) /\\ WF_fv(Client) /\\ WF_fv(BeginRead)',
    replace: 'Fair == /\\ WF_fv(Producer) /\\ WF_fv(BeginRead)' },
  // Profile G: positive control. The witness wake of B8 is reachable.
  { name: 'join-wake-witness-probe', file, property: 'WakeWitness',
    find: 'WakeProbe == FALSE', replace: 'WakeProbe == TRUE' },
  // Profile G: the LLP 0172 wake starts with an empty list.
  { name: 'join-live-0172-wake-empty-list', file: 'FlightScalarDecodeCompose.tla', module, config,
    property: 'WakeExact',
    find: "wl' = refs[rid]", replace: "wl' = <<>>" },
  // Profile G: the LLP 0172 wake keeps the list of the delivered symbol.
  { name: 'join-live-0172-wake-keeps-list', file: 'FlightScalarDecodeCompose.tla', module, config,
    property: 'WaitCovered',
    find: "refs' = [refs EXCEPT ![rid] = <<>>]", replace: "refs' = refs" },
  // The join binds the live texts of LLPs 0165, 0169, 0171 and 0172.
  { name: 'join-live-0171-flush-keeps-pending', file: 'FlightScalarSchedule.tla', module, config,
    property: 'SchedRefines',
    find: "/\\ imp' = imp - 1 /\\ pend' = pend - 1", replace: "/\\ imp' = imp - 1 /\\ pend' = pend" },
  { name: 'join-live-0169-promise-token-next', file: 'FlightScalarCallerCompose.tla', module, config,
    property: 'JoinRefines',
    find: "tok' = PromId(tid)", replace: "tok' = PromId(nci)" },
  { name: 'join-live-0172-text-as-null', file: 'FlightScalarDecodeCompose.tla', module, config,
    property: 'RunAgrees',
    find: "pv' = [pv EXCEPT ![pi] = TextV(t[2])]", replace: "pv' = [pv EXCEPT ![pi] = NullV]" },
  { name: 'join-live-0165-imp-skips-install', file: 'FlightScalarIndependence.tla', module, config,
    property: 'JoinRefines',
    find: '!.imps = @ \\cup {<<r.id, r.key>>}', replace: '!.imps = @' },
];
