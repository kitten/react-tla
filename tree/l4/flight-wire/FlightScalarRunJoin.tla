----------------------- MODULE FlightScalarRunJoin -----------------------
\* LLP 0173: one run-level join of the audited scalar steps at React
\* f732f2ad70f3, for the fixed profiles F (NF = 1, NP = 1, exactly one
\* registry symbol slot) and G (the same shape, both slots registry
\* symbols). Neither is a justified bound. The request schedule is the LLP 0171 text, the
\* caller statements are the LLP 0169 text (with the LLP 0168 branch), and
\* the client statements are the LLP 0172 text (with the LLP 0170 wake),
\* each used through INSTANCE. The join adds only the transport (a FIFO
\* of whole rows), the demand (consumer reads) and the commit points of
\* the producer and client steps. The contracts are in LLP 0173 B2-B3.
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANT Pool  \* contents: registry symbol keys and text values

VARIABLES
  \* LLP 0169 caller and LLP 0168 branch
  lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
  pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0,
  \* LLP 0171 schedule fields that the caller does not hold
  st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic, wMac,
  resQ, rs, model, mode, resd,
  \* LLP 0172 client and LLP 0170 wake
  dlab, dpc, fe, cs, crow, cval, obj, refs, fn, hval, hdeps, iq, rq, drid,
  own, prow, cap, pi, pv, hcur, after, da0,
  rpc, rsst, ri, wl, okind, oext, wfill, wost, woval, wrelAt, wrelOK, wnrel,
  \* join: commit snapshots, the wire and the demand
  ck, ckc, chead, wire, craw, dem0, demP,
  \* join ghosts: the skipped imports of the current flush, the imports
  \* that a regular row of that flush reads, and the delivered row texts
  skip, early, seen

callerV == <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
             pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
schedV == <<st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic, wMac,
            resQ, rs, model, mode, resd>>
dstate == <<fe, cs, crow, cval, obj, refs, fn, hval, hdeps>>
dlocals == <<drid, own, prow, cap, pi, pv, hcur, after, da0>>
dwake == <<rpc, rsst, ri, wl, okind, oext, wfill, wost, woval, wrelAt, wrelOK, wnrel>>
clientV == <<dlab, dpc, dstate, iq, rq, dlocals, dwake>>
joinV == <<ck, ckc, chead, wire, craw, dem0, demP>>
ghostV == <<skip, early, seen>>
vars == <<callerV, schedV, clientV, joinV, ghostV>>

\* ---- The live texts ----
\* The abstract response of LLP 0165, for its operators.
A == INSTANCE FlightScalarIndependence
       WITH NF <- 1, NP <- 1, NC <- 1, Fault <- "none",
            In1 <- 0, In2 <- 0, h <- 0, st1 <- 0, st2 <- 0
\* The LLP 0169 caller with the LLP 0168 branch, on the live fields.
C == INSTANCE FlightScalarCallerCompose WITH NF <- 1, NP <- 1
\* The LLP 0172 client with the LLP 0170 wake, on the live fields.
D == INSTANCE FlightScalarDecodeCompose
       WITH lab <- dlab, cpc <- dpc, rid <- drid, a0 <- da0

F == C!F
P == C!P
Undef == C!Undef

\* ---- Commit points (LLP 0173 B3) ----
\* A caller step and a client step each take effect when they return.
\* While one runs, the projections read its start snapshot.
Snap == [rcur |-> rcur, rtoks |-> rtoks, rid |-> rid, rdone |-> rdone, ptask |-> ptask,
         done |-> done, reg |-> reg, ws |-> ws, nci |-> nci, pend |-> pend, imp |-> imp]
K(x, f) == IF cpc = "idle" THEN x ELSE ck[f]
SnapC == [cs |-> cs, crow |-> crow, cval |-> cval, obj |-> obj, refs |-> refs, hval |-> hval]
KC(x, f) == IF dpc = "idle" THEN x ELSE ckc[f]

\* The committed producer and client, for the mappings only.
CK == INSTANCE FlightScalarCallerCompose
        WITH NF <- 1, NP <- 1, rcur <- K(rcur, "rcur"), rtoks <- K(rtoks, "rtoks"), rid <- K(rid, "rid"),
             rdone <- K(rdone, "rdone"), ptask <- K(ptask, "ptask"), done <- K(done, "done"),
             reg <- K(reg, "reg"), ws <- K(ws, "ws"), nci <- K(nci, "nci"),
             pend <- K(pend, "pend"), imp <- K(imp, "imp")
DK == INSTANCE FlightScalarDecodeCompose
        WITH lab <- dlab, cpc <- dpc, rid <- drid, a0 <- da0,
             cs <- KC(cs, "cs"), crow <- KC(crow, "crow"), cval <- KC(cval, "cval"),
             obj <- KC(obj, "obj"), refs <- KC(refs, "refs"), hval <- KC(hval, "hval")

\* The LLP 0171 schedule. Its counters, queues, cursor and task states are
\* read from the committed caller fields.
SI == Len(K(imp, "imp"))
SR == LET q == K(reg, "reg") IN [i \in 1 .. Len(q) |-> IF q[i].obj THEN 0 ELSE 1]
SS == Cardinality(DOMAIN K(ws, "ws"))
ST == [j \in 1 .. 1 |-> IF K(ptask, "ptask")[P] = Undef THEN "none"
                        ELSE IF K(done, "done")[P] THEN "completed" ELSE "pending"]
S == INSTANCE FlightScalarSchedule
       WITH NF <- 1, NP <- 1, Univ <- FALSE, imp <- SI, reg <- SR, nci <- K(nci, "nci"),
            pend <- K(pend, "pend"), syms <- SS, cur <- K(rcur, "rcur"), ts <- ST,
            ok <- TRUE, fired <- FALSE

\* ---- Transport (LLP 0173 B2) ----
\* The client chunk IDs. LLP 0172 fixes the Promise at ID 1 and symbols at
\* 2 and 3. The transposition of the producer Promise ID with 1 is the
\* hand renaming of LLP 0172 B4 item 1 (premise J2).
Rho(i) == LET p == ptask[P]
          IN IF p \in {Undef, 1} THEN i ELSE CASE i = p -> 1 [] i = 1 -> p [] OTHER -> i
RenTok(t) == IF t.t \in {"ref", "prom"} THEN [t EXCEPT !.id = Rho(@)] ELSE t
RenRow(r) == [r EXCEPT !.id = Rho(@), !.toks = {<<e[1], RenTok(e[2])>> : e \in @}]
RenQ(q) == [i \in 1 .. Len(q) |-> RenRow(q[i])]
ImpRow(r) == A!Row("imp", r.id, {}, r.ref[2])

\* The JSON text that the producer writes, as the client module reads it:
\* '$' + hex, '$@' + hex, a string, null, and '$S' + key (LLP 0168 B1,
\* LLP 0169 B1 and C4). The root row keys are the slots in order (C1).
TokIn(S0, s) == (CHOOSE e \in S0 : e[1] = s)[2]
JTok(t) == CASE t[1] = "$" -> <<"$", Rho(t[2])>>
             [] t[1] = "$@" -> <<"$@", Rho(t[2])>>
             [] t[1] = "v" /\ t[2] = "text" -> <<"s", t[3]>>
             [] OTHER -> <<"null", 0>>
RegJ(r) == IF r.obj THEN [k \in 1 .. 2 |-> <<A!Order[k], JTok(TokIn(r.toks, A!Order[k]))>>]
           ELSE <<<<"", JTok(TokIn(r.toks, ""))>>>>
ImpJ(r) == <<<<"", r.ref>>>>

\* ---- Refinement mapping to LLP 0165 ----
\* A row is undelivered while it is queued at the producer, on the wire, or
\* taken by a client step that has not returned.
Taken(l) == dpc \notin {"idle", "start"} /\ dlab = l
WireImp == RenQ((IF Taken("imp") THEN <<chead>> ELSE <<>>) \o iq)
WireReg == RenQ((IF Taken("reg") THEN <<chead>> ELSE <<>>) \o rq)
AbsJ ==
  LET p == CK!AbsC
  IN [p EXCEPT !.impQ = WireImp \o @, !.regQ = WireReg \o @,
       !.imps = {<<Rho(i), DK!KeyOf(i)>> : i \in {j \in D!SymIds : DK!Installed(j)}},
       !.dec = [s \in A!Slots |-> IF s = F THEN DK!DecF ELSE DK!DecP],
       !.waits = {<<w[1], Rho(w[2])>> : w \in DK!Waits}]

\* The LLP 0165 response with the input of the run, both copies mapped.
AR == INSTANCE FlightScalarIndependence
        WITH NF <- 1, NP <- 1, NC <- 1, Fault <- "none",
             In1 <- in, In2 <- in, h <- 0, st1 <- AbsJ, st2 <- AbsJ

\* ---- The profiles ----
\* F: exactly one symbol slot, the other inline. G: both slots hold
\* registry symbols, with equal or distinct keys.
SymSlots(f) == {s \in A!Slots : f[s].k = "sym"}
AllInputs == {[s \in A!Slots |-> IF s = F THEN x ELSE y] : x, y \in C!AVals}
InputsF == {f \in AllInputs : Cardinality(SymSlots(f)) = 1}
InputsG == {f \in AllInputs : SymSlots(f) = A!Slots}
Inputs == InputsF \cup InputsG

Init ==
  /\ in \in Inputs
  \* The request after its constructor: the LLP 0169 create step has
  \* returned (B3 create), and the root task holds ID 0.
  /\ lab = "create" /\ cpc = "idle" /\ rcur = 1 /\ rtoks = {} /\ rid = 0 /\ rdone = FALSE
  /\ ptask = [s \in A!PSlots |-> Undef] /\ done = [s \in A!PSlots |-> FALSE] /\ reg = <<>>
  /\ tid = 0 /\ tok = Undef
  /\ pc = "idle" /\ ws = C!NoMap /\ nci = 1 /\ pend = 1 /\ imp = <<>>
  /\ v = Undef /\ eid = Undef /\ sid = Undef /\ name = Undef /\ ret = Undef
  /\ a0 = A!Init0 /\ p0 = 1
  /\ ck = Snap
  /\ S!Start
  \* An empty client: no chunk, no row.
  /\ dlab = "none" /\ dpc = "idle" /\ fe \in BOOLEAN
  /\ cs = [i \in D!Ids |-> "none"] /\ crow = [i \in D!Ids |-> <<>>]
  /\ cval = [i \in D!Ids |-> D!None] /\ obj = D!ObjNone /\ refs = [i \in D!Ids |-> <<>>]
  /\ fn = [i \in D!Ids |-> FALSE] /\ hval = [i \in D!Ids |-> "obj"] /\ hdeps = [i \in D!Ids |-> 0]
  /\ iq = <<>> /\ rq = <<>>
  /\ drid = 0 /\ own = 0 /\ prow = <<>> /\ cap = FALSE /\ pi = 1 /\ pv = <<D!None, D!None>>
  /\ hcur = FALSE /\ after = "none" /\ da0 = 0
  /\ rpc = "idle" /\ rsst = "none" /\ ri = 0 /\ wl = <<>>
  /\ okind = [h \in D!Ids |-> "obj"] /\ oext = [h \in D!Ids |-> 0]
  /\ wfill = <<>> /\ wost = [h \in D!Ids |-> "blocked"] /\ woval = [h \in D!Ids |-> "null"]
  /\ wrelAt = [h \in D!Ids |-> 0] /\ wrelOK = [h \in D!Ids |-> TRUE] /\ wnrel = [h \in D!Ids |-> 0]
  /\ ckc = SnapC /\ chead = A!Row("none", 0, {}, 0) /\ wire = <<>> /\ craw = <<>>
  /\ dem0 = FALSE /\ demP = FALSE
  /\ skip = {} /\ early = {} /\ seen = [i \in D!Ids |-> <<>>]

\* ---- Producer: the LLP 0171 actions that move no row content ----
Sched ==
  /\ cpc = "idle"
  /\ UNCHANGED <<callerV, clientV, joinV, early, seen>>
  /\ \/ S!RunFirst \/ S!RunWorkMic \/ S!RunWorkMac \/ S!RunOpen \/ S!RunRes(1)
     \/ S!Resolve(1) \/ S!Pipe \/ S!Drain \/ S!RetryRoot \/ S!EndRetry
     \/ S!ImpDone \/ S!RegDone \/ S!FlushEnd
  \* Ghost: skip is empty outside a flush and at its start (:8044).
  /\ skip' = IF ph' # ph /\ ph' \in {"imp", "idle"} THEN {} ELSE skip

\* ---- Producer: the LLP 0169 caller steps in place of WalkField, ----
\* ---- WalkEnd and RetryPromise ----
Begin(l, start) ==
  /\ lab' = l /\ cpc' = start /\ ck' = Snap /\ a0' = C!AbsC /\ p0' = pend
  /\ UNCHANGED <<in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, pend, imp, v, eid, sid, name, ret>>
  /\ UNCHANGED <<clientV, ckc, chead, wire, craw, dem0, demP, ghostV>>
\* :7763 the root task enters the key loop; one key per caller step.
BeginWalk == /\ cpc = "idle" /\ ph = "walk" /\ Begin("walk", "R3668") /\ UNCHANGED schedV
\* :7907 retryTask of the Promise task in the snapshot.
BeginSettle == /\ cpc = "idle" /\ ph = "retry" /\ job \in {"first", "work"} /\ 1 \in batch
               /\ Begin("settle", "T7733") /\ UNCHANGED schedV
\* The frame comes first: the fairness check reads this action as a
\* predicate of other steps, and LLP 0168 compares ret' with a tuple.
CallerStep ==
  /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
  /\ cpc \notin {"idle", "ret"}
  /\ \/ C!C3468 \/ C!C3504 \/ C!R3668 \/ C!T3468 \/ C!T3504 \/ C!T5031 \/ C!R3686
     \/ C!E7687 \/ C!E7821 \/ C!T7733 \/ C!T7763 \/ C!T7817 \/ C!T7821
     \/ C!SymStep \/ C!SymRet
\* The walk step returns. A Promise field: the early branch sets task.model
\* and pings (:1707-1711); the default branch subscribes (:1822-1850) and a
\* resolved Promise queues its reactions. The end: the root task completes.
EndWalk ==
  /\ cpc = "ret" /\ lab = "walk"
  /\ cpc' = "idle"
  /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
  /\ CASE ck.rcur > 2 ->
          /\ rs' = "done" /\ ph' = "retry"
          /\ UNCHANGED <<model, pinged, wMic, wMac, resQ>>
       [] A!Order[ck.rcur][1] = "p" ->
          /\ IF mode[1] = "early"
             THEN model' = [model EXCEPT ![1] = TRUE] /\ S!Ping(1) /\ UNCHANGED resQ
             ELSE /\ resQ' = IF resd[1] THEN resQ \cup {1} ELSE resQ
                  /\ UNCHANGED <<model, pinged, wMic, wMac>>
          /\ UNCHANGED <<rs, ph>>
       [] OTHER -> UNCHANGED <<model, pinged, wMic, wMac, resQ, rs, ph>>
  /\ UNCHANGED <<st, dest, piped, job, fd, batch, firstQ, openQ, mode, resd>>
  /\ UNCHANGED <<clientV, joinV, ghostV>>
EndSettle ==
  /\ cpc = "ret" /\ lab = "settle"
  /\ cpc' = "idle" /\ batch' = batch \ {1}
  /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
  /\ UNCHANGED <<st, dest, piped, job, ph, fd, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, model, mode, resd>>
  /\ UNCHANGED <<clientV, joinV, ghostV>>

\* ---- Transport: one flush write puts one whole row on the wire ----
\* :8050-8060 an import row, :8148-8186 a regular row, each with
\* pendingChunks-- and a write that can report backpressure.
\* Ghost: an import write that reports backpressure skips the imports left
\* in its queue for this flush. A regular row of the same flush that reads
\* a skipped import by '$' + hex puts that producer ID in early.
Reads(r) == {e[2][2] : e \in {x \in r.toks : x[2][1] = "$"}}
Write(tag, r, ar, j) ==
  /\ wire' = Append(wire, [tag |-> tag, json |-> j])
  /\ IF tag = "imp" THEN iq' = Append(iq, RenRow(ar)) /\ UNCHANGED rq
                    ELSE rq' = Append(rq, RenRow(ar)) /\ UNCHANGED iq
  /\ pend' = pend - 1
FlushImp ==
  /\ cpc = "idle" /\ ph = "imp" /\ fd /\ imp # <<>>
  /\ imp' = Tail(imp) /\ Write("imp", Head(imp), ImpRow(Head(imp)), ImpJ(Head(imp)))
  /\ \E keep \in BOOLEAN :
       /\ IF keep THEN UNCHANGED <<dest, ph>> ELSE dest' = FALSE /\ ph' = "reg"
       /\ skip' = IF keep THEN skip ELSE {Tail(imp)[k].id : k \in DOMAIN Tail(imp)}
  /\ UNCHANGED <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, v, eid, sid, name, ret, a0, p0>>
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, model, mode, resd>>
  /\ UNCHANGED <<dlab, dpc, dstate, dlocals, dwake, ck, ckc, chead, craw, dem0, demP, early, seen>>
FlushReg ==
  /\ cpc = "idle" /\ ph = "reg" /\ fd /\ reg # <<>>
  /\ reg' = Tail(reg) /\ Write("reg", Head(reg), C!AbsRow(Head(reg)), RegJ(Head(reg)))
  /\ \E keep \in BOOLEAN :
       /\ IF keep THEN UNCHANGED <<dest, ph>> ELSE dest' = FALSE /\ ph' = "end"
  /\ early' = early \cup (Reads(Head(reg)) \cap skip)
  /\ UNCHANGED <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, imp, tid, tok,
                 pc, ws, nci, v, eid, sid, name, ret, a0, p0>>
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, model, mode, resd>>
  /\ UNCHANGED <<dlab, dpc, dstate, dlocals, dwake, ck, ckc, chead, craw, dem0, demP, skip, seen>>

\* ---- Client: the head of the wire, or a consumer read ----
ResetLocals ==
  /\ own' = 0 /\ prow' = <<>> /\ cap' = FALSE /\ pi' = 1 /\ pv' = <<D!None, D!None>>
  /\ hcur' = FALSE /\ after' = "none" /\ da0' = 0
  /\ rpc' = "idle" /\ rsst' = "none" /\ ri' = 0 /\ wl' = <<>>
  /\ okind' = [h \in D!Ids |-> "obj"] /\ oext' = [h \in D!Ids |-> 0]
  /\ wfill' = <<>> /\ wost' = [h \in D!Ids |-> "blocked"] /\ woval' = [h \in D!Ids |-> "null"]
  /\ wrelAt' = [h \in D!Ids |-> 0] /\ wrelOK' = [h \in D!Ids |-> TRUE] /\ wnrel' = [h \in D!Ids |-> 0]
\* processFullStringRow takes the next whole row (premise T2).
BeginRow ==
  /\ dpc = "idle" /\ wire # <<>>
  /\ dlab' = Head(wire).tag /\ craw' = Head(wire).json /\ wire' = Tail(wire)
  /\ chead' = IF Head(wire).tag = "imp" THEN Head(iq) ELSE Head(rq)
  /\ drid' = chead'.id
  /\ dpc' = "start" /\ ckc' = SnapC
  \* Ghost: the text of each regular row that the client took, by chunk ID.
  /\ seen' = IF Head(wire).tag = "reg" THEN [seen EXCEPT ![drid'] = craw'] ELSE seen
  /\ UNCHANGED <<callerV, schedV, dstate, iq, rq, own, prow, cap, pi, pv, hcur, after, da0,
                 dwake, ck, dem0, demP, skip, early>>
\* Demand (premise J3): getRoot and then on the root, and then on the
\* Promise field once the root value is held.
BeginRead ==
  /\ dpc = "idle"
  /\ \/ /\ ~dem0 /\ dlab' = "read0" /\ drid' = D!Root /\ dem0' = TRUE /\ UNCHANGED demP
     \/ /\ ~demP /\ cs[D!Root] = "init"
        /\ dlab' = "readP" /\ drid' = D!Pid /\ demP' = TRUE /\ UNCHANGED dem0
  /\ dpc' = "start" /\ ckc' = SnapC
  /\ UNCHANGED <<callerV, schedV, dstate, iq, rq, own, prow, cap, pi, pv, hcur, after, da0,
                 dwake, ck, chead, wire, craw, ghostV>>
ClientStep ==
  /\ dpc \notin {"idle", "ret"}
  /\ \/ D!E3745 \/ D!WakeStep \/ D!WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
     \/ D!T325 \/ D!T370 \/ D!P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
     \/ D!P2357 \/ D!P1237
  /\ UNCHANGED <<callerV, schedV, joinV, ghostV>>
EndClient ==
  /\ dpc = "ret" /\ dpc' = "idle" /\ dlab' = "none" /\ drid' = 0
  /\ ResetLocals
  /\ UNCHANGED <<callerV, schedV, dstate, iq, rq, joinV, ghostV>>

\* Everything has run, and the consumer has read both values.
Quiet == /\ cpc = "idle" /\ dpc = "idle" /\ wire = <<>> /\ dem0 /\ demP
         /\ job = "none" /\ st = "closed" /\ ~firstQ /\ ~openQ /\ wMic = 0 /\ wMac = 0
         /\ resQ = {}
Finished == Quiet /\ UNCHANGED vars

Producer == Sched \/ BeginWalk \/ BeginSettle \/ CallerStep \/ EndWalk \/ EndSettle
            \/ FlushImp \/ FlushReg
Client == BeginRow \/ ClientStep \/ EndClient
Next == Producer \/ Client \/ BeginRead \/ Finished

Spec == Init /\ [][Next]_vars
\* Service as in LLP 0171 B10, and a client that reads every row and
\* performs the demand. The subscript leaves out the branch locals whose
\* Undef is an integer and whose value is a tuple or record (ret, tok, v);
\* every step that writes one of them also moves cpc or pc.
fv == <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid,
        pc, ws, nci, pend, imp, eid, sid, a0, p0, schedV, clientV, joinV>>
Fair == /\ WF_fv(Producer) /\ WF_fv(Client) /\ WF_fv(BeginRead)
FairSpec == Spec /\ Fair

\* ---- Properties ----
\* The run maps to a run of the LLP 0165 response: Init0, then one Walk,
\* Settle, DeliverImp or DeliverReg per committed step, and stutters.
\* @ref LLP 0173#b4
JoinRefines == /\ AbsJ = A!Init0
               /\ [][AR!Next]_<<in, AbsJ>>

\* The same run maps to a run of the LLP 0171 schedule.
\* @ref LLP 0173#b4
SchedRefines == [][S!Next]_S!vars

\* Each step of the run meets the premises of the step checks. Caller
\* steps refine their abstract step (LLP 0169 B3) from run states. The
\* client is well formed between steps (LLP 0172 W1-W5), and a wake starts
\* admitted (LLP 0170). The LLP 0171 invariant holds on the projection.
\* @ref LLP 0173#b5
StepPremises ==
  /\ C!CallerRefines
  /\ dpc = "idle" => D!ClientWF
  /\ D!WakeAdmitted
  /\ S!Inv
  /\ A!WellFormedSt(AbsJ)

\* The row that the client parses is the text that the producer wrote.
\* @ref LLP 0173#b2
WireAgrees == dpc = "start" /\ dlab \in {"imp", "reg"} => D!Row = craw

\* A completed run decodes each slot to its value, through the mapping and
\* in the consumer's hands.
\* @ref LLP 0173#b6
RunAgrees ==
  /\ A!Done(AbsJ) => AbsJ.dec = A!Expect(in)
  /\ Quiet =>
       /\ A!Done(AbsJ)
       /\ cs[D!Root] = "init" /\ D!DecOf(obj[F]) = A!Expect(in)[F]
       /\ cs[D!Pid] = "init" /\ D!DecOf(cval[D!Pid]) = A!Expect(in)[P]

\* Under service and demand, the request closes and the consumer holds
\* both values.
\* @ref LLP 0173#b6
EventuallyServed == <>Quiet

\* Observation of profile F: no reference waits for a symbol row.
\* @ref LLP 0173#b7
NoPlaceholder == in \in InputsF => (AbsJ.waits = {} /\ \A i \in D!Ids : refs[i] = <<>>)

\* ---- Profile G: two imports in one flush (LLP 0173 B8) ----
\* Every wait on the client is for a symbol whose import row is queued at
\* the producer, on the wire, or taken by a client step that has not
\* returned.
\* @ref LLP 0173#b8
WaitCovered == \A w \in AbsJ.waits : \E k \in DOMAIN AbsJ.impQ : AbsJ.impQ[k].id = w[2]

\* The client starts the LLP 0170 wake of the symbol chunk drid.
WakeStart == dpc = "wake" /\ rpc = "L1019"
WakeOwners == {wl[k].h : k \in DOMAIN wl}
RowReads(j, i) == \E k \in DOMAIN j : j[k][2] = <<"$", i>>
\* At the start of a wake, the list holds each owner once, and its owners
\* are exactly the blocked chunks whose delivered row reads the symbol.
\* The slots that wait for it in the mapping are those owners and the
\* owners whose row is stored unparsed and reads the symbol.
Unparsed(i) == {h \in {D!Root, D!Pid} : cs[h] = "resolved" /\ RowReads(crow[h], i)}
\* @ref LLP 0173#b8
WakeExact ==
  WakeStart =>
    /\ WakeOwners = {h \in {D!Root, D!Pid} : cs[h] = "blocked" /\ RowReads(seen[h], drid)}
    /\ \A h \in WakeOwners : D!R!Cnt(wl, h) = 1
    /\ {w[1] : w \in {x \in AbsJ.waits : x[2] = Rho(drid)}}
         = {D!OwnSlot(h) : h \in WakeOwners \cup Unparsed(drid)}

\* The witness: an import write reported backpressure with this import
\* still queued, a regular row of the same flush read this import, and
\* its wake finds an owner that is blocked with the consumer's listener.
WakeSeen ==
  /\ WakeStart /\ in \in InputsG
  /\ Rho(drid) \in early
  /\ \E k \in DOMAIN wl : LET h == wl[k].h IN cs[h] = "blocked" /\ fn[h] /\ hdeps[h] > 0
\* Positive reachability control: the witness mutant sets WakeProbe to TRUE
\* and expects a violation, which shows that WakeSeen is reachable.
WakeProbe == FALSE
\* @ref LLP 0173#b8
WakeWitness == WakeProbe => ~WakeSeen
=============================================================================
