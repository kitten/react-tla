---------------- MODULE FlightDevProdNoninterferenceInduction ----------------
\* LLP 0167 B6: the inductive invariant behind every size of
\* FlightDevProdNoninterference. IndInit generates every state that
\* satisfies Inductive at these bounds, with clocks and callback times
\* 0, so checking Inductive on its successors checks the induction
\* step. LLP 0167 B6 gives the reduction from any size.
EXTENDS FlightDevProdNoninterference

Distinct(q) == \A i, j \in DOMAIN q : i # j => q[i] # q[j]
Before(q, i) == Range(SubSeq(q, 1, i - 1))
Ordered(q) == Distinct(q) /\ \A i \in DOMAIN q : deps[q[i]] \subseteq Before(q, i)
Orders == {q \in UNION {[1 .. n -> Slots] : n \in 0 .. N} : Ordered(q)}
Diag(r) == IF r = "dev" THEN dids ELSE {}
Made(r) == {key[s] : s \in Ready(r)}

\* One run is well formed: readiness respects the edges, one FIFO
\* callback per ready slot, references follow first materialization,
\* and the counter has charged exactly the ordinary and diagnostic IDs.
WellFormed(r) ==
  /\ Ordered(rlog[r])
  /\ clog[r] \o jobs[r] = rlog[r]
  /\ Len(ctime[r]) = Len(clog[r])
  /\ inst[r] = [s \in Slots |-> IF s \in Ready(r) THEN alloc[r][key[s]] ELSE 0]
  /\ \A k \in Keys : alloc[r][k] # 0 <=> k \in Made(r)
  /\ \A k, j \in Made(r) : k # j => alloc[r][k] # alloc[r][j]
  /\ \A k \in Made(r) : alloc[r][k] < next[r] /\ heap[r][alloc[r][k]] = val[k]
  /\ \A i \in Diag(r) : i < next[r] /\ heap[r][i] = "diag" /\ \A k \in Made(r) : alloc[r][k] # i
  /\ next[r] = 1 + Cardinality(Made(r)) + Cardinality(Diag(r))
  /\ \A i \in Ids : i >= next[r] => heap[r][i] = "none"

Related ==
  mode = "matched" =>
    /\ rlog["prod"] = rlog["dev"] /\ clog["prod"] = clog["dev"] /\ jobs["prod"] = jobs["dev"]

\* @ref LLP 0167#b6
Inductive ==
  /\ WellFormed("prod") /\ WellFormed("dev") /\ Related
  /\ dsteps = Cardinality(dids) + Cardinality(meta) /\ dsteps <= D

\* B2-B5 hold in every Inductive state.
\* @ref LLP 0167#b6
Implied ==
  ReadinessOrder /\ CallbackOrder /\ MatchedOutcome /\ CompletedOutcome /\ OrdinaryEnabled

Times == {0}
Bijections(M, n) ==
  {f \in [Keys -> 0 .. n] : /\ \A k \in Keys : f[k] = 0 <=> k \notin M
                            /\ \A k, j \in M : k # j => f[k] # f[j]}

IndInit ==
  /\ mode \in Modes
  /\ deps \in {f \in [Slots -> SUBSET Slots] : \A s \in Slots : \A t \in f[s] : t > s}
  /\ key \in [Slots -> Keys]
  /\ val \in [Keys -> Vals]
  /\ \E q \in [Runs -> Orders], c \in [Runs -> 0 .. N], d \in 0 .. D :
       /\ \A r \in Runs : c[r] <= Len(q[r])
       /\ mode = "matched" => q["prod"] = q["dev"] /\ c["prod"] = c["dev"]
       /\ rlog = q
       /\ clog = [r \in Runs |-> SubSeq(q[r], 1, c[r])]
       /\ jobs = [r \in Runs |-> SubSeq(q[r], c[r] + 1, Len(q[r]))]
       /\ ctime \in {t \in [Runs -> UNION {[1 .. n -> Times] : n \in 0 .. N}] :
                       \A r \in Runs : Len(t[r]) = c[r]}
       /\ clock \in [Runs -> Times]
       /\ LET M(r) == {key[s] : s \in Range(q[r])}
              extra(r) == IF r = "dev" THEN d ELSE 0
              top(r) == Cardinality(M(r)) + extra(r)
          IN /\ \A r \in Runs : top(r) <= MaxId
             /\ alloc \in {a \in [Runs -> [Keys -> 0 .. MaxId]] :
                             \A r \in Runs : a[r] \in Bijections(M(r), top(r))}
             /\ next = [r \in Runs |-> top(r) + 1]
             /\ dids = (1 .. top("dev")) \ {alloc["dev"][k] : k \in M("dev")}
             /\ inst = [r \in Runs |-> [s \in Slots |->
                          IF s \in Range(q[r]) THEN alloc[r][key[s]] ELSE 0]]
             /\ heap = [r \in Runs |-> [i \in Ids |->
                          IF \E k \in M(r) : alloc[r][k] = i
                            THEN val[CHOOSE k \in M(r) : alloc[r][k] = i]
                          ELSE IF i <= top(r) THEN "diag" ELSE "none"]]
       /\ meta \in {m \in SUBSET Slots : d + Cardinality(m) <= D}
       /\ dsteps = d + Cardinality(meta)
  /\ Inductive

IndSpec == IndInit /\ [][Next]_vars

\* Every action advances one or two clocks by one. IndInit has clocks 0,
\* so the states kept by this constraint are IndInit and its one-step
\* successors. TLC checks invariants on both and drops later states.
OneStep == \A r \in Runs : clock[r] <= 1
=============================================================================
