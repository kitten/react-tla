const file = 'FlightScalarDecodeCompose.tla';
const property = 'DecodeRefines';
const config = 'FlightScalarDecodeCompose.cfg';
export default [
  // The wake return drops the symbol of a filled root slot.
  { name: 'decode-wake-skips-root-slot', file, property,
    find: "THEN [obj EXCEPT ![F] = SymV(c)] ELSE obj", replace: 'THEN obj ELSE obj' },
  // A released owner keeps its function listeners.
  { name: 'decode-wake-keeps-listeners', file, property,
    find: "/\\ fn' = [j \\in Ids |-> IF rel(j) THEN FALSE ELSE fn[j]]", replace: "/\\ fn' = fn" },
  // An existing pending symbol chunk is replaced as if it were missing.
  { name: 'decode-import-ignores-pending', file, property,
    find: '/\\ IF cs[rid] = "none"\n     THEN', replace: '/\\ IF cs[rid] \\in {"none", "pending"}\n     THEN' },
  // waitForReference does not append the reference.
  { name: 'decode-wait-skips-listener', file, property,
    find: "refs' = [refs EXCEPT ![i] = Append(@, [h |-> own, e |-> KeyE(own)])]", replace: "refs' = refs" },
  // waitForReference does not count the dependency.
  { name: 'decode-wait-skips-deps', file, property,
    find: "hdeps' = [hdeps EXCEPT ![own] = IF hcur THEN @ + 1 ELSE 1]", replace: "hdeps' = hdeps" },
  // A resolved symbol chunk is waited on instead of initialized.
  { name: 'decode-outlined-waits-on-resolved', file, property,
    find: 'IN CASE cs[i] = "resolved" ->\n',
    replace: 'IN CASE cs[i] = "resolved" -> cpc\' = "P2357" /\\ UNCHANGED <<cs, crow, cval>>\n                 [] cs[i] = "resolved" ->\n' },
  // completeChunkInitialization ignores the handler's dependencies.
  { name: 'decode-complete-ignores-deps', file, property,
    find: 'blocked == hcur /\\ hdeps[own] > 0', replace: 'blocked == FALSE' },
  // '$@' does not create the Promise chunk.
  { name: 'decode-promise-ref-skips-getchunk', file, property,
    find: "/\\ cs' = [cs EXCEPT ![t[2]] = IF @ = \"none\" THEN \"pending\" ELSE @]", replace: "/\\ UNCHANGED cs" },
  // A new reference loses the '' key of a Promise row.
  { name: 'decode-wait-drops-empty-key', file, property,
    find: "[h |-> own, e |-> KeyE(own)]", replace: "[h |-> own, e |-> FALSE]" },
  // The wake is loaded without the owner's other dependencies.
  { name: 'decode-wake-drops-other-deps', file, property: 'WakeAdmitted',
    find: "/\\ oext' = [h \\in Ids |-> hdeps[h] - R!Cnt(refs[rid], h)]", replace: "/\\ oext' = [h \\in Ids |-> 0]" },
  // The composition binds the live LLP 0170 and LLP 0165 texts.
  { name: 'decode-release-skips-last-slot', file: 'FlightRefRelease.tla', module: file, config, property,
    find: "/\\ fill' = [fill EXCEPT ![Item(i)] = Sym]",
    replace: "/\\ fill' = [fill EXCEPT ![Item(i)] = IF i = Len(L) THEN Null ELSE Sym]" },
  { name: 'decode-release-no-empty-key-update', file: 'FlightRefRelease.tla', module: file, config, property,
    find: 'IF L[Item(i)].e /\\ hv[h] = Null THEN', replace: 'IF FALSE THEN' },
  { name: 'decode-abstract-imp-keeps-waits', file: 'FlightScalarIndependence.tla', module: file, config, property,
    find: '!.waits = @ \\ fill,', replace: '!.waits = @,' },
  { name: 'decode-abstract-reg-no-late-wait', file: 'FlightScalarIndependence.tla', module: file, config, property,
    find: "[st EXCEPT !.regQ = Tail(@), !.waits = @ \\cup late,", replace: "[st EXCEPT !.regQ = Tail(@), !.waits = @," },
];
