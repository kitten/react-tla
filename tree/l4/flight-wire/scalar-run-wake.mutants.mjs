const file = 'FlightScalarRunWake.tla';
const module = file;
const config = 'FlightScalarRunWake.cfg';
const alt = 'FlightScalarRunWake.alt.cfg';
export default [
  // Commit points: the mappings read a caller step before it returns.
  { name: 'wake-caller-commit-reads-live', file, property: 'JoinRefines',
    find: 'K(x, f) == IF cpc = "idle" THEN x ELSE ck[f]', replace: 'K(x, f) == x' },
  // Transport: the newest write reaches the client first.
  { name: 'wake-wire-last-write-first', file, property: 'WireAgrees',
    find: "/\\ wire' = Append(wire, [tag |-> tag, json |-> j])",
    replace: "/\\ wire' = <<[tag |-> tag, json |-> j]>> \\o wire" },
  // Producer: a flush write does not count down pendingChunks.
  { name: 'wake-flush-keeps-pending', file, property: 'SchedRefines',
    find: "  /\\ pend' = pend - 1\nResults", replace: "  /\\ pend' = pend\nResults" },
  // Node: the regular write ignores the capacity latch.
  { name: 'wake-regular-ignores-latch', file, property: 'NodeCapacity',
    find: "reg' = Tail(reg) /\\ Write(\"reg\", Head(reg), C!AbsRow(Head(reg)), RegJ(Head(reg)))\n  /\\ \\E keep \\in Results :",
    replace: "reg' = Tail(reg) /\\ Write(\"reg\", Head(reg), C!AbsRow(Head(reg)), RegJ(Head(reg)))\n  /\\ \\E keep \\in BOOLEAN :" },
  // Client: the wake counts the listed references as outside dependencies.
  { name: 'wake-row-entry-external-deps', file, property: 'StepPremises',
    find: "oext' = [h \\in D!Ids |-> hdeps[h] - D!R!Cnt(refs[drid], h)]",
    replace: "oext' = [h \\in D!Ids |-> hdeps[h]]" },
  // Client: the root object takes its fields in reverse order.
  { name: 'wake-root-fields-reversed', file, property: 'RunAgrees',
    find: "obj' = [s \\in A!Slots |-> pv[A!Rank(s)]]", replace: "obj' = [s \\in A!Slots |-> pv[3 - A!Rank(s)]]" },
  // Service: the client is not fair.
  { name: 'wake-client-unfair', file, property: 'EventuallyServed',
    find: 'Fair == /\\ WF_fv(Producer) /\\ WF_fv(Client) /\\ WF_fv(BeginRead)',
    replace: 'Fair == /\\ WF_fv(Producer) /\\ WF_fv(BeginRead)' },
  // Positive control: the source-legal wake of B9 is reachable.
  { name: 'wake-witness-probe', file, property: 'WakeWitness',
    find: 'WakeProbe == FALSE', replace: 'WakeProbe == TRUE' },
  // The wake starts with an empty list.
  { name: 'wake-empty-list', file, property: 'WakeExact',
    find: "/\\ rpc' = \"L1019\" /\\ rsst' = cs[drid] /\\ ri' = 0 /\\ wl' = refs[drid]",
    replace: "/\\ rpc' = \"L1019\" /\\ rsst' = cs[drid] /\\ ri' = 0 /\\ wl' = <<>>" },
  // The wake keeps the list of the delivered symbol.
  { name: 'wake-keeps-list', file, property: 'WaitCovered',
    find: "/\\ refs' = [refs EXCEPT ![drid] = <<>>]", replace: "/\\ refs' = refs" },
  // B11 controls at NF = 4. Each passes at NF = 2 (hand probe, LLP 0173 B11).
  // Last wait: each reference resets the root count, so the first wake of
  // two awaited symbols releases the root.
  { name: 'wake-ref-resets-count', file, config: alt, property: 'ReleaseExact',
    find: "hdeps' = [hdeps EXCEPT ![own] = IF hcur THEN @ + 1 ELSE 1]",
    replace: "hdeps' = [hdeps EXCEPT ![own] = 1]" },
  // Repeated keys: the wake takes only the first reference of the list.
  { name: 'wake-list-first-ref-only', file, config: alt, property: 'WakeExact',
    find: "ri' = 0 /\\ wl' = refs[drid]",
    replace: "ri' = 0 /\\ wl' = SubSeq(refs[drid], 1, IF refs[drid] = <<>> THEN 0 ELSE 1)" },
  // Repeated keys before the last wait: a wake that does not release the
  // root fills only its first listed field. It also passes at NF = 3.
  { name: 'wake-unreleased-fills-first', file, config: alt, property: 'ReleaseExact',
    find: 'wl[j].h = Root /\\ wl[j].s = s /\\ wfill[j] = D!R!Sym',
    replace: 'wl[j].h = Root /\\ wl[j].s = s /\\ wfill[j] = D!R!Sym /\\ (j = 1 \\/ wost[Root] = "init")' },
  // The live texts of LLPs 0165, 0168, 0170, 0171 and 0172.
  { name: 'wake-live-0171-flush-keeps-pending', file: 'FlightScalarSchedule.tla', module, config,
    property: 'SchedRefines',
    find: "/\\ imp' = imp - 1 /\\ pend' = pend - 1", replace: "/\\ imp' = imp - 1 /\\ pend' = pend" },
  { name: 'wake-live-0168-written-skips-set', file: 'FlightSymbolReserveRefine.tla', module, config,
    property: 'JoinRefines',
    find: "ws' = [s \\in DOMAIN ws \\cup {v} |-> IF s = v THEN sid ELSE ws[s]]", replace: "ws' = ws" },
  { name: 'wake-live-0170-keeps-deps', file: 'FlightRefRelease.tla', module, config,
    property: 'StepPremises',
    find: "deps' = [deps EXCEPT ![L[Item(i)].h] = @ - 1]", replace: "deps' = deps" },
  { name: 'wake-live-0172-symbol-parse-null', file: 'FlightScalarDecodeCompose.tla', module, config,
    property: 'RunAgrees',
    find: "/\\ cval' = [cval EXCEPT ![i] = SymV(crow[i][1][2][2])]", replace: "/\\ cval' = [cval EXCEPT ![i] = NullV]" },
  { name: 'wake-live-0165-imp-skips-install', file: 'FlightScalarIndependence.tla', module, config,
    property: 'JoinRefines',
    find: '!.imps = @ \\cup {<<r.id, r.key>>}', replace: '!.imps = @' },
];
