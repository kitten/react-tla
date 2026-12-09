------------------- MODULE FlightDevProdNoninterference -------------------
\* LLP 0167: one fixed authored ordinary instance decoded by a production
\* run and a main-only development run with replay off, no ledger work and
\* only null async-sequence lookups. The development run adds fresh
\* diagnostic reservations and scalar timing attachments. In "matched"
\* mode the two runs take the same ordinary steps together and the
\* diagnostic steps interleave freely. In "free" mode each run takes its
\* own ordinary schedule. Fault selects one benign abstract mutation.
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS N, K, D, Modes, Fault
ASSUME /\ N \in Nat \ {0} /\ K \in Nat \ {0} /\ D \in Nat
       /\ Modes \subseteq {"matched", "free"} /\ Modes # {}
       /\ Fault \in {"none", "shadow id", "timing field", "clone shared",
                     "attach resolves", "attach wakes", "lifo job",
                     "attach gates"}

Slots == 1 .. N
Keys == 1 .. K
Vals == {"v1", "v2"}
Runs == {"prod", "dev"}
MaxId == N + D
Ids == 1 .. MaxId

\* Rigid instance: readiness edges point to higher slots (a topological
\* numbering of a finite DAG), each slot returns one authored allocation
\* key, and each key has fixed content. Distinct keys may share content.
VARIABLES mode, deps, key, val
\* Per run: readiness order, pending callback jobs (one registration per
\* slot), callback order with then-job times, the run clock, concrete
\* reference IDs, installed slot references, client heap and counter.
VARIABLES rlog, jobs, clog, ctime, clock, alloc, inst, heap, next
\* Development diagnostics: diagnostic IDs, timing attachments, budget.
VARIABLES dids, meta, dsteps

rigid == <<mode, deps, key, val>>
ordinary == <<rlog, jobs, clog, ctime, alloc, inst, heap, next>>
diagnostic == <<dids, meta, dsteps>>
vars == <<rigid, ordinary, clock, diagnostic>>

Range(s) == {s[i] : i \in DOMAIN s}
Ready(r) == Range(rlog[r])
Complete(r) == Ready(r) = Slots /\ jobs[r] = <<>>

Init ==
  /\ mode \in Modes
  /\ deps \in {f \in [Slots -> SUBSET Slots] : \A s \in Slots : \A t \in f[s] : t > s}
  /\ key \in [Slots -> Keys]
  /\ val \in [Keys -> Vals]
  /\ rlog = [r \in Runs |-> <<>>] /\ jobs = [r \in Runs |-> <<>>]
  /\ clog = [r \in Runs |-> <<>>] /\ ctime = [r \in Runs |-> <<>>]
  /\ clock = [r \in Runs |-> 0]
  /\ alloc = [r \in Runs |-> [k \in Keys |-> 0]]
  /\ inst = [r \in Runs |-> [s \in Slots |-> 0]]
  /\ heap = [r \in Runs |-> [i \in Ids |-> "none"]]
  /\ next = [r \in Runs |-> 1]
  /\ dids = {} /\ meta = {} /\ dsteps = 0

\* An ordinary row can resolve slot s once its readiness edges are ready.
\* "attach gates" makes a timing attachment a readiness prerequisite.
CanResolve(r, s) ==
  /\ s \notin Ready(r) /\ deps[s] \subseteq Ready(r)
  /\ Fault = "attach gates" /\ r = "dev" => s \in meta

Fresh(r, s) == alloc[r][key[s]] = 0
IdOf(r, s) == IF Fresh(r, s) THEN next[r] ELSE alloc[r][key[s]]
Lifo(r) == Fault = "lifo job" /\ r = "dev"

\* The runs in R resolve slot s together: first materialization of its key
\* takes the next counter value, a reused key keeps its reference.
Resolve(R, s) ==
  /\ \A r \in R : CanResolve(r, s)
  /\ alloc' = [r \in Runs |-> IF r \in R THEN [alloc[r] EXCEPT ![key[s]] = IdOf(r, s)] ELSE alloc[r]]
  /\ heap' = [r \in Runs |-> IF r \in R /\ Fresh(r, s)
                              THEN [heap[r] EXCEPT ![next[r]] = val[key[s]]] ELSE heap[r]]
  /\ next' = [r \in Runs |-> IF r \in R /\ Fresh(r, s) THEN next[r] + 1 ELSE next[r]]
  /\ inst' = [r \in Runs |-> IF r \in R THEN [inst[r] EXCEPT ![s] = IdOf(r, s)] ELSE inst[r]]
  /\ rlog' = [r \in Runs |-> IF r \in R THEN Append(rlog[r], s) ELSE rlog[r]]
  /\ jobs' = [r \in Runs |-> IF r \notin R THEN jobs[r]
                              ELSE IF Lifo(r) THEN <<s>> \o jobs[r] ELSE Append(jobs[r], s)]
  /\ clock' = [r \in Runs |-> IF r \in R THEN clock[r] + 1 ELSE clock[r]]
  /\ UNCHANGED <<rigid, clog, ctime, diagnostic>>

\* The runs in R run their oldest pending callback job.
RunJob(R) ==
  /\ \A r \in R : jobs[r] # <<>>
  /\ clog' = [r \in Runs |-> IF r \in R THEN Append(clog[r], Head(jobs[r])) ELSE clog[r]]
  /\ ctime' = [r \in Runs |-> IF r \in R THEN Append(ctime[r], clock[r]) ELSE ctime[r]]
  /\ jobs' = [r \in Runs |-> IF r \in R THEN Tail(jobs[r]) ELSE jobs[r]]
  /\ clock' = [r \in Runs |-> IF r \in R THEN clock[r] + 1 ELSE clock[r]]
  /\ UNCHANGED <<rigid, rlog, alloc, inst, heap, next, diagnostic>>

\* A development diagnostic reservation: a fresh ID, a row with no
\* ordinary reader. "shadow id" reuses the last reserved ID instead.
Reserve ==
  /\ dsteps < D /\ next["dev"] <= MaxId
  /\ LET shadow == Fault = "shadow id" /\ next["dev"] > 1
         id == IF shadow THEN next["dev"] - 1 ELSE next["dev"]
     IN /\ heap' = [heap EXCEPT !["dev"][id] = "diag"]
        /\ dids' = dids \cup {id}
        /\ next' = IF shadow THEN next ELSE [next EXCEPT !["dev"] = @ + 1]
  /\ dsteps' = dsteps + 1
  /\ clock' = [clock EXCEPT !["dev"] = @ + 1]
  /\ UNCHANGED <<rigid, rlog, jobs, clog, ctime, alloc, inst, meta>>

\* A development scalar timing attachment on the task of slot s. It may
\* create the pending slot early and records metadata only.
Attach(s) ==
  LET installed == inst["dev"][s] # 0
      field == installed /\ Fault = "timing field"
      clone == installed /\ Fault = "clone shared" /\ next["dev"] <= MaxId
  IN /\ dsteps < D /\ s \notin meta
     /\ meta' = meta \cup {s}
     /\ dsteps' = dsteps + 1
     /\ clock' = [clock EXCEPT !["dev"] = @ + 1]
     /\ rlog' = IF Fault = "attach resolves" /\ s \notin Ready("dev")
                  THEN [rlog EXCEPT !["dev"] = Append(@, s)] ELSE rlog
     /\ jobs' = IF Fault = "attach wakes" THEN [jobs EXCEPT !["dev"] = Append(@, s)] ELSE jobs
     /\ heap' = IF field THEN [heap EXCEPT !["dev"][inst["dev"][s]] = "diag"]
                ELSE IF clone THEN [heap EXCEPT !["dev"][next["dev"]] = heap["dev"][inst["dev"][s]]]
                ELSE heap
     /\ inst' = IF clone THEN [inst EXCEPT !["dev"][s] = next["dev"]] ELSE inst
     /\ next' = IF clone THEN [next EXCEPT !["dev"] = @ + 1] ELSE next
     /\ UNCHANGED <<rigid, clog, ctime, alloc, dids>>

Diagnostic == Reserve \/ \E s \in Slots : Attach(s)

Ordinary ==
  IF mode = "matched"
    THEN (\E s \in Slots : Resolve(Runs, s)) \/ RunJob(Runs)
    ELSE \E r \in Runs : (\E s \in Slots : Resolve({r}, s)) \/ RunJob({r})

Done == Complete("prod") /\ Complete("dev")

Next == Ordinary \/ Diagnostic \/ (Done /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars

\* The normalized user outcome of a slot: pending, or ready with the
\* content at its reference and the slots that share that reference.
\* Concrete IDs, diagnostic rows, timing metadata and clocks are erased.
Out(r) == [s \in Slots |->
  IF inst[r][s] = 0 THEN [st |-> "pending", v |-> "none", same |-> {}]
  ELSE [st |-> "ready", v |-> heap[r][inst[r][s]],
        same |-> {t \in Slots : inst[r][t] = inst[r][s]}]]
Authored == [s \in Slots |->
  [st |-> "ready", v |-> val[key[s]], same |-> {t \in Slots : key[t] = key[s]}]]

\* @ref LLP 0167#b2
ReadinessOrder == mode = "matched" => rlog["prod"] = rlog["dev"]

\* @ref LLP 0167#b3
CallbackOrder ==
  mode = "matched" => clog["prod"] = clog["dev"] /\ jobs["prod"] = jobs["dev"]

\* @ref LLP 0167#b4
MatchedOutcome == mode = "matched" => Out("prod") = Out("dev")

\* @ref LLP 0167#b4
CompletedOutcome ==
  Complete("prod") /\ Complete("dev") =>
    /\ Out("prod") = Out("dev")
    /\ Out("prod") = Authored

\* @ref LLP 0167#b5
OrdinaryEnabled ==
  \A r \in Runs : ~Complete(r) => (\E s \in Slots : CanResolve(r, s)) \/ jobs[r] # <<>>
=============================================================================
