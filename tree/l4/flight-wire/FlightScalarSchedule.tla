----------------------- MODULE FlightScalarSchedule -----------------------
\* LLP 0171: the request schedule around the scalar caller steps of LLP 0169
\* at React f732f2ad70f3, for the successful ordinary scalar family. One
\* action is one source segment of renderToPipeableStream, startWork,
\* performWork, pingTask, retryTask, the root key loop, the thenable
\* callbacks and flushCompletedChunks. Field contents are abstract: a field
\* visit may or may not reserve one symbol ID. The checks discharge the
\* scheduler and queue conditions that LLP 0169 premise C3 fixes in its
\* initial states. The binding and the overapproximations are in LLP 0171.
EXTENDS Integers, Sequences, FiniteSets

CONSTANTS NF, NP, Univ

ASSUME NF \in Nat /\ NP \in Nat /\ Univ \in BOOLEAN

VARIABLES st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic,
          wMac, resQ, rs, cur, ts, model, mode, resd, imp, reg, nci, pend,
          syms, ok, fired
vars == <<st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic,
          wMac, resQ, rs, cur, ts, model, mode, resd, imp, reg, nci, pend,
          syms, ok, fired>>

\* The abstract producer of LLP 0165, for its guards only.
A == INSTANCE FlightScalarIndependence
       WITH NC <- 1, Fault <- "none", In1 <- 0, In2 <- 0, h <- 0, st1 <- 0, st2 <- 0

\* Task 0 is the root task. Task j is the task of Promise field j.
PT == 1 .. NP
Tasks == {0} \cup PT
Last == NF + NP + 1
PRank(j) == A!Rank(<<"p", j>>)
Created(j) == ts[j] # "none"
Pending == {j \in PT : ts[j] = "pending"}
Range(q) == {q[i] : i \in DOMAIN q}

\* The abstract state that the guards read: the walk flag, the settled
\* fields and the two queues. Row contents are not compared here.
AbsG ==
  [A!Init0 EXCEPT
     !.walked = (rs = "done"),
     !.settled = {j \in PT : ts[j] = "completed"},
     !.impQ = [i \in 1 .. imp |-> A!Row("imp", 0, {}, 0)],
     !.regQ = (IF rs = "done" THEN <<>> ELSE <<A!Row("model", 0, {}, 0)>>)
              \o [i \in 1 .. Len(reg) |-> A!Row("model", reg[i], {}, 0)]]
NoIn == [s \in A!Slots |-> A!NullV]
Guarded(l) == ok' = (ok /\ A!Guard(AbsG, NoIn, l))

TypeOK ==
  /\ st \in {"opening", "open", "closed"}
  /\ dest \in BOOLEAN /\ piped \in BOOLEAN /\ fd \in BOOLEAN
  /\ job \in {"none", "first", "work", "flow"}
  /\ ph \in {"idle", "retry", "walk", "imp", "reg", "end"}
  /\ batch \subseteq Tasks /\ pinged \subseteq Tasks
  /\ firstQ \in BOOLEAN /\ openQ \in BOOLEAN
  /\ wMic \in Nat /\ wMac \in Nat /\ resQ \subseteq PT
  /\ rs \in {"pending", "walking", "done"} /\ cur \in 1 .. Last
  /\ ts \in [PT -> {"none", "pending", "completed"}]
  /\ model \in [PT -> BOOLEAN] /\ mode \in [PT -> {"early", "native"}]
  /\ resd \in [PT -> BOOLEAN]
  /\ imp \in Nat /\ reg \in Seq(Tasks) /\ nci \in Nat /\ pend \in Nat
  /\ syms \in Nat /\ ok \in BOOLEAN /\ fired \in BOOLEAN

\* ---- Conditions at the caller steps (LLP 0171 B2-B5) ----

\* @ref LLP 0171#b2
InitialBoundary ==
  rs = "pending" =>
    /\ nci = 1 /\ pend = 1 /\ imp = 0 /\ reg = <<>> /\ syms = 0 /\ cur = 1
    /\ \A j \in PT : ts[j] = "none"
    /\ pinged \cup batch = {0}

\* @ref LLP 0171#b3
RootStep ==
  /\ ph = "walk" =>
       /\ job = "first" /\ batch = {} /\ rs = "walking" /\ reg = <<>>
       /\ \A j \in PT : ts[j] # "completed" /\ (Created(j) <=> PRank(j) < cur)
       /\ cur = 1 => nci = 1 /\ pend = 1 /\ imp = 0
  /\ job = "first" => batch \subseteq {0}

\* @ref LLP 0171#b4
FlushStep ==
  /\ ph \in {"imp", "reg", "end"} /\ rs # "done" => imp = 0 /\ reg = <<>>
  /\ 0 \in Range(reg) => reg[1] = 0

\* @ref LLP 0171#b5
RetryStep ==
  /\ ph = "retry" /\ 0 \in batch => job = "first" /\ rs = "pending"
  /\ \A j \in PT :
       ph = "retry" /\ j \in batch =>
         job = "work" /\ rs = "done" /\ ts[j] = "pending" /\ model[j]

\* @ref LLP 0171#b6
CountStep ==
  /\ pend = (IF rs = "done" THEN 0 ELSE 1) + Cardinality(Pending) + imp + Len(reg)
  /\ nci = 1 + Cardinality({j \in PT : Created(j)}) + syms
  /\ st = "closed" => pend = 0 /\ ~dest

\* Every caller step and every written row meets its LLP 0165 guard.
\* @ref LLP 0171#b7
GuardsHold == ok

\* The inductive invariant of LLP 0171 B8. B9 bounds its universe. Each conjunct reads global
\* fields and at most one Promise task.
Loc(j) ==
  /\ Created(j) <=> (rs = "done" \/ (rs = "walking" /\ PRank(j) < cur))
  /\ model[j] => Created(j)
  /\ mode[j] = "early" => resd[j] /\ (Created(j) => model[j])
  /\ mode[j] = "native" /\ model[j] => resd[j]
  /\ j \in resQ <=> (mode[j] = "native" /\ resd[j] /\ ts[j] = "pending" /\ ~model[j])
  /\ j \in pinged => ts[j] = "pending" /\ model[j] /\ j \notin batch
  /\ j \in batch => ts[j] = "pending" /\ model[j]
  /\ ts[j] = "pending" /\ model[j] => j \in pinged \cup batch
  /\ ts[j] = "completed" => model[j]
  /\ j \in Range(reg) => ts[j] = "completed"
Glob ==
  /\ job = "none" <=> ph = "idle"
  /\ ph \in {"retry", "walk"} => job \in {"first", "work"}
  /\ job = "flow" => ph \in {"imp", "reg", "end"}
  /\ ph = "idle" => ~fd
  /\ job = "flow" /\ ph = "imp" => fd
  /\ rs = "walking" <=> ph = "walk"
  /\ rs = "pending" => firstQ \/ (job = "first" /\ ph = "retry")
  /\ rs = "pending" => wMic = 0 /\ wMac = 0
  /\ firstQ => rs = "pending" /\ job # "first" /\ pinged = {0} /\ batch = {}
  /\ job = "first" /\ ph = "retry" /\ rs = "pending" => 0 \in batch
  /\ job = "work" => rs = "done"
  /\ batch # {} => ph = "retry"
  /\ rs # "pending" => 0 \notin pinged \cup batch
  /\ rs = "done" => cur = Last
  /\ rs # "done" => \A j \in PT : ts[j] # "completed"
  /\ \A i, k \in DOMAIN reg : i # k => reg[i] # reg[k]
  /\ 0 \in Range(reg) => rs = "done"
  /\ dest => piped
Inv ==
  /\ TypeOK /\ Glob /\ \A j \in PT : Loc(j)
  /\ InitialBoundary /\ RootStep /\ FlushStep /\ RetryStep /\ CountStep /\ ok

\* ---- Initial states ----

\* renderToPipeableStream has returned: the constructor took ID 0 for the
\* root task (:951, :3468, :3504) and pushed it on pingedTasks (:963);
\* startWork queued performFirstPass as a microtask and the OPEN update as
\* a macrotask (:8286-8291). request.ledgers is null (:887), so the
\* time-origin row is a debug row (:7300). Nothing is piped yet.
Start ==
  /\ st = "opening" /\ dest = FALSE /\ piped = FALSE
  /\ job = "none" /\ ph = "idle" /\ fd = FALSE
  /\ batch = {} /\ pinged = {0} /\ firstQ = TRUE /\ openQ = TRUE
  /\ wMic = 0 /\ wMac = 0 /\ resQ = {}
  /\ rs = "pending" /\ cur = 1
  /\ ts = [j \in PT |-> "none"] /\ model = [j \in PT |-> FALSE]
  \* An early Promise has status fulfilled when the walk reaches it. A native
  \* Promise has no status; it may already be resolved.
  /\ mode \in [PT -> {"early", "native"}]
  /\ resd \in {f \in [PT -> BOOLEAN] : \A j \in PT : mode[j] = "early" => f[j]}
  /\ imp = 0 /\ reg = <<>> /\ nci = 1 /\ pend = 1 /\ syms = 0

\* The universe of LLP 0171 B8: every state of bounded counters that meets
\* the invariant. Counter values are fixed by CountStep.
\* The orderings of a finite set S, without RECURSIVE so that the prover
\* loads the module: the onto maps from 1 .. Cardinality(S).
Perms(S) == {q \in [1 .. Cardinality(S) -> S] : Range(q) = S}
Universe ==
  /\ rs \in {"pending", "walking", "done"}
  /\ cur \in CASE rs = "pending" -> {1} [] rs = "done" -> {Last} [] OTHER -> 1 .. Last
  /\ job \in {"none", "first", "work", "flow"}
  /\ ph \in {"idle", "retry", "walk", "imp", "reg", "end"}
  /\ (job = "none" <=> ph = "idle") /\ (rs = "walking" <=> ph = "walk")
  /\ ph \in {"retry", "walk"} => job \in {"first", "work"}
  /\ job = "flow" => ph \in {"imp", "reg", "end"}
  /\ job = "work" => rs = "done"
  /\ fd \in BOOLEAN
  /\ (ph = "idle" => ~fd) /\ (job = "flow" /\ ph = "imp" => fd)
  /\ firstQ \in BOOLEAN
  /\ firstQ => rs = "pending" /\ job # "first"
  /\ rs = "pending" => firstQ \/ (job = "first" /\ ph = "retry")
  /\ wMic \in 0 .. 1 /\ wMac \in 0 .. 1
  /\ rs = "pending" => wMic = 0 /\ wMac = 0
  /\ ts \in {f \in [PT -> {"none", "pending", "completed"}] :
               \A j \in PT : /\ (f[j] # "none") <=> (rs = "done" \/ (rs = "walking" /\ PRank(j) < cur))
                             /\ rs # "done" => f[j] # "completed"}
  /\ mode \in [PT -> {"early", "native"}]
  /\ resd \in {f \in [PT -> BOOLEAN] : \A j \in PT : mode[j] = "early" => f[j]}
  /\ model \in {f \in [PT -> BOOLEAN] :
                  \A j \in PT : /\ f[j] => ts[j] # "none"
                                /\ mode[j] = "early" /\ ts[j] # "none" => f[j]
                                /\ mode[j] = "native" /\ f[j] => resd[j]
                                /\ ts[j] = "completed" => f[j]}
  /\ resQ = {j \in PT : mode[j] = "native" /\ resd[j] /\ ts[j] = "pending" /\ ~model[j]}
  \* Each pinged Promise task is in pingedTasks or in the snapshot.
  /\ LET live == {j \in PT : ts[j] = "pending" /\ model[j]}
         root == CASE firstQ -> {<<{0}, {}>>}
                   [] rs = "pending" -> {<<{}, {0}>>}
                   [] OTHER -> {<<{}, {}>>}
     IN \E r \in root, p \in SUBSET live :
          /\ pinged = r[1] \cup p
          /\ batch = r[2] \cup (live \ p)
  /\ reg \in UNION {Perms(S) : S \in SUBSET ({j \in PT : ts[j] = "completed"}
                                           \cup (IF rs = "done" THEN {0} ELSE {}))}
  /\ st \in {"opening", "open", "closed"} /\ piped \in BOOLEAN /\ dest \in BOOLEAN
  /\ imp \in 0 .. 2 /\ syms \in 0 .. 1
  /\ pend = (IF rs = "done" THEN 0 ELSE 1) + Cardinality(Pending) + imp + Len(reg)
  /\ nci = 1 + Cardinality({j \in PT : Created(j)}) + syms
  /\ openQ \in BOOLEAN
  /\ Inv

Init == /\ fired = FALSE /\ ok = TRUE
        /\ IF Univ THEN Universe ELSE Start

\* ---- pingTask (:3433) ----
\* Push the task. If the array was empty, schedule performWork: a microtask
\* while the request is OPENING (:3446), otherwise setImmediate (:32).
Ping(t) ==
  /\ pinged' = pinged \cup {t}
  /\ IF pinged = {}
     THEN IF st = "opening"
          THEN wMic' = wMic + 1 /\ UNCHANGED wMac
          ELSE wMac' = wMac + 1 /\ UNCHANGED wMic
     ELSE UNCHANGED <<wMic, wMac>>

\* A field visit reserves one symbol ID and queues one import row, or none.
Reserve(r) == /\ imp' = imp + r /\ nci' = nci + r /\ pend' = pend + r
              /\ syms' = syms + r

\* ---- Event loop, between jobs ----
Idle == job = "none"
MicroEmpty == ~firstQ /\ wMic = 0 /\ resQ = {}

\* :7903-7904 performWork takes a snapshot of pingedTasks and resets it.
Snapshot(k) == /\ job' = k /\ ph' = "retry" /\ batch' = pinged /\ pinged' = {}

\* performFirstPass (:8286).
RunFirst ==
  /\ Idle /\ firstQ
  /\ firstQ' = FALSE /\ Snapshot("first")
  /\ UNCHANGED <<st, dest, piped, fd, openQ, wMic, wMac, resQ, rs, cur, ts, model,
                 mode, resd, imp, reg, nci, pend, syms, ok>>
\* A performWork microtask (:3447).
RunWorkMic ==
  /\ Idle /\ wMic > 0
  /\ wMic' = wMic - 1 /\ Snapshot("work")
  /\ UNCHANGED <<st, dest, piped, fd, firstQ, openQ, wMac, resQ, rs, cur, ts, model,
                 mode, resd, imp, reg, nci, pend, syms, ok>>
\* A performWork macrotask (:3449) runs after the microtask queue drains.
RunWorkMac ==
  /\ Idle /\ MicroEmpty /\ wMac > 0
  /\ wMac' = wMac - 1 /\ Snapshot("work")
  /\ UNCHANGED <<st, dest, piped, fd, firstQ, openQ, wMic, resQ, rs, cur, ts, model,
                 mode, resd, imp, reg, nci, pend, syms, ok>>
\* :8287-8291 the OPENING request becomes OPEN.
RunOpen ==
  /\ Idle /\ MicroEmpty /\ openQ
  /\ openQ' = FALSE /\ st' = IF st = "opening" THEN "open" ELSE st
  /\ UNCHANGED <<dest, piped, job, ph, fd, batch, pinged, firstQ, wMic, wMac, resQ,
                 rs, cur, ts, model, mode, resd, imp, reg, nci, pend, syms, ok>>
\* :1822-1850 the two reactions of a native Promise: the status update and
\* the callback that sets task.model and pings the task.
RunRes(j) ==
  /\ Idle /\ j \in resQ
  /\ resQ' = resQ \ {j} /\ model' = [model EXCEPT ![j] = TRUE] /\ Ping(j)
  /\ UNCHANGED <<st, dest, piped, job, ph, fd, batch, firstQ, openQ, rs, cur, ts,
                 mode, resd, imp, reg, nci, pend, syms, ok>>
\* Service: the environment resolves a native Promise. A subscribed Promise
\* queues its reactions.
Resolve(j) ==
  /\ Idle /\ mode[j] = "native" /\ ~resd[j]
  /\ resd' = [resd EXCEPT ![j] = TRUE]
  /\ resQ' = IF Created(j) THEN resQ \cup {j} ELSE resQ
  /\ UNCHANGED <<st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic,
                 wMac, rs, cur, ts, model, mode, imp, reg, nci, pend, syms, ok>>
\* startFlowing (:8357) from pipe (DOMServerNode :210-217) or from a drain
\* (DOMServerNode :79). It flushes at once.
Flow == /\ dest' = TRUE /\ job' = "flow" /\ ph' = "imp" /\ fd' = TRUE
Pipe ==
  /\ Idle /\ ~piped /\ st # "closed"
  /\ piped' = TRUE /\ Flow
  /\ UNCHANGED <<st, batch, pinged, firstQ, openQ, wMic, wMac, resQ, rs, cur, ts,
                 model, mode, resd, imp, reg, nci, pend, syms, ok>>
Drain ==
  /\ Idle /\ piped /\ ~dest /\ st # "closed"
  /\ Flow
  /\ UNCHANGED <<st, piped, batch, pinged, firstQ, openQ, wMic, wMac, resQ, rs, cur,
                 ts, model, mode, resd, imp, reg, nci, pend, syms, ok>>

\* ---- performWork: retry each task of the snapshot (:7905-7907) ----
InRetry == job \in {"first", "work"} /\ ph = "retry"

\* retryTask of the root task. :7733 a task that is not PENDING returns.
\* Otherwise :7763 returns the root object and the key loop starts (:7812,
\* :7685, :3668).
RetryRoot ==
  /\ InRetry /\ 0 \in batch
  /\ batch' = batch \ {0}
  /\ IF rs = "pending" THEN rs' = "walking" /\ ph' = "walk" ELSE UNCHANGED <<rs, ph>>
  /\ UNCHANGED <<st, dest, piped, job, fd, pinged, firstQ, openQ, wMic, wMac, resQ,
                 cur, ts, model, mode, resd, imp, reg, nci, pend, syms, ok>>

\* One iteration of the root key loop, as the LLP 0169 walk step.
\* A scalar field may reserve a symbol ID (:5350). A Promise field creates
\* its task (:5029, :3454, :3468, :3504). With status fulfilled
\* (:1705-1711) the task model is the value and the task is pinged. A
\* native Promise is instrumented and subscribed (:1822-1850); if it is
\* already resolved, its reactions are queued at once.
WalkField ==
  /\ ph = "walk" /\ cur < Last
  /\ Guarded(<<"walk", 0>>)
  /\ cur' = cur + 1
  /\ LET s == A!Order[cur]
     IN IF s[1] = "f"
        THEN /\ \E r \in 0 .. 1 : Reserve(r)
             /\ UNCHANGED <<pinged, wMic, wMac, resQ, ts, model>>
        ELSE LET j == s[2]
             IN /\ nci' = nci + 1 /\ pend' = pend + 1
                /\ ts' = [ts EXCEPT ![j] = "pending"]
                /\ IF mode[j] = "early"
                   THEN /\ model' = [model EXCEPT ![j] = TRUE] /\ Ping(j)
                        /\ UNCHANGED resQ
                   ELSE /\ resQ' = IF resd[j] THEN resQ \cup {j} ELSE resQ
                        /\ UNCHANGED <<model, pinged, wMic, wMac>>
                /\ UNCHANGED <<imp, syms>>
  /\ UNCHANGED <<st, dest, piped, job, ph, fd, batch, firstQ, openQ, rs, mode, resd, reg>>
\* The end of the key loop: :7687-7688 emitModelChunk pushes the root row
\* and :7821 completes the root task.
WalkEnd ==
  /\ ph = "walk" /\ cur = Last
  /\ Guarded(<<"walk", 0>>)
  /\ reg' = Append(reg, 0) /\ rs' = "done" /\ ph' = "retry"
  /\ UNCHANGED <<st, dest, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, cur, ts, model, mode, resd, imp, nci, pend, syms>>

\* retryTask of Promise task j, as the LLP 0169 settle step. :7733 a task
\* that is not PENDING returns. Otherwise :7763 visits task.model, which
\* may reserve a symbol ID, :7817-7818 push its row at the task ID and
\* :7821 completes the task.
RetryPromise(j) ==
  /\ InRetry /\ j \in batch
  /\ batch' = batch \ {j}
  /\ IF ts[j] = "pending"
     THEN /\ Guarded(<<"settle", j>>)
          /\ \E r \in 0 .. 1 : Reserve(r)
          /\ reg' = Append(reg, j) /\ ts' = [ts EXCEPT ![j] = "completed"]
     ELSE UNCHANGED <<imp, nci, pend, syms, reg, ts, ok>>
  /\ UNCHANGED <<st, dest, piped, job, ph, fd, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, cur, model, mode, resd>>

\* :7909 completeWork does nothing while request.ledgers is null. :7910
\* flushCompletedChunks takes request.destination (:8044).
EndRetry ==
  /\ InRetry /\ batch = {}
  /\ ph' = "imp" /\ fd' = dest
  /\ UNCHANGED <<st, dest, piped, job, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, cur, ts, model, mode, resd, imp, reg, nci, pend, syms, ok>>

\* ---- flushCompletedChunks (:8001) ----
\* :8050-8060 write one import row. On backpressure request.destination
\* becomes null and the loop breaks, but the local destination stays.
FlushImp ==
  /\ ph = "imp" /\ fd /\ imp > 0
  /\ Guarded(<<"imp", 0>>)
  /\ imp' = imp - 1 /\ pend' = pend - 1
  /\ \E keep \in BOOLEAN :
       IF keep THEN UNCHANGED <<dest, ph>> ELSE dest' = FALSE /\ ph' = "reg"
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac, resQ,
                 rs, cur, ts, model, mode, resd, reg, nci, syms>>
ImpDone ==
  /\ ph = "imp" /\ (imp = 0 \/ ~fd)
  /\ ph' = "reg"
  /\ UNCHANGED <<st, dest, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, cur, ts, model, mode, resd, imp, reg, nci, pend, syms, ok>>
\* Hints and ledger rows are empty. :8148-8186 write one regular row.
FlushReg ==
  /\ ph = "reg" /\ fd /\ reg # <<>>
  /\ Guarded(<<"reg", 0>>)
  /\ reg' = Tail(reg) /\ pend' = pend - 1
  /\ \E keep \in BOOLEAN :
       IF keep THEN UNCHANGED <<dest, ph>> ELSE dest' = FALSE /\ ph' = "end"
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac, resQ,
                 rs, cur, ts, model, mode, resd, imp, nci, syms>>
RegDone ==
  /\ ph = "reg" /\ (reg = <<>> \/ ~fd)
  /\ ph' = "end"
  /\ UNCHANGED <<st, dest, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, cur, ts, model, mode, resd, imp, reg, nci, pend, syms, ok>>
\* :8211-8262 with no pending chunks and a destination, close it.
FlushEnd ==
  /\ ph = "end"
  /\ IF pend = 0 /\ dest
     THEN st' = "closed" /\ dest' = FALSE
     ELSE UNCHANGED <<st, dest>>
  /\ job' = "none" /\ ph' = "idle" /\ fd' = FALSE
  /\ UNCHANGED <<piped, batch, pinged, firstQ, openQ, wMic, wMac, resQ, rs, cur, ts,
                 model, mode, resd, imp, reg, nci, pend, syms, ok>>

\* Nothing is left to run.
Finished ==
  /\ Idle /\ st = "closed" /\ ~firstQ /\ ~openQ /\ wMic = 0 /\ wMac = 0 /\ resQ = {}
  /\ UNCHANGED vars

Loop == RunFirst \/ RunWorkMic \/ RunWorkMac \/ RunOpen \/ \E j \in PT : RunRes(j)
Service == Pipe \/ Drain \/ \E j \in PT : Resolve(j)
Job ==
  \/ RetryRoot \/ WalkField \/ WalkEnd \/ \E j \in PT : RetryPromise(j)
  \/ EndRetry \/ FlushImp \/ ImpDone \/ FlushReg \/ RegDone \/ FlushEnd
Step == Loop \/ Service \/ Job

\* In the universe check each start state takes one step.
Next ==
  \/ /\ ~fired /\ fired' = Univ
     /\ Step
  \/ Finished

Spec == Init /\ [][Next]_vars
\* The event loop runs every queued callback and every job finishes. The
\* service premise: each native Promise resolves, the stream is piped and
\* each drain arrives.
Fair == /\ WF_vars(Job /\ UNCHANGED fired) /\ WF_vars(Loop /\ UNCHANGED fired)
        /\ WF_vars(Service /\ UNCHANGED fired)
FairSpec == Spec /\ Fair

\* @ref LLP 0171#b8
Inductive == Inv

\* @ref LLP 0171#b10
EventualClose == <>(st = "closed")
=============================================================================
