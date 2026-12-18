----------------------- MODULE FlightScalarRunWake -----------------------
\* LLP 0173 B9 and B11: one run-level join at React f732f2ad70f3 for the
\* family H: a root object with NF registry symbol fields, equal or
\* distinct, and no Promise (NP = 0). The schedule is the LLP 0171 text,
\* the root walk is the LLP 0169 text with the LLP 0168 branch, and the
\* client uses the LLP 0172 statements with the LLP 0170 wake, each
\* through INSTANCE. Five client statements read the shape of the root
\* row; this module states them for NF fields (LLP 0173 B9). The flush
\* writes follow the Node capacity latch. LLP 0173 B11 reduces a
\* violation of WaitCovered, WakeExact, ReleaseExact or RunAgrees at any
\* NF to one at NF = 4 with three keys (a hand cutoff argument).
EXTENDS Integers, Sequences, FiniteSets, TLC

CONSTANTS Pool, \* registry symbol keys
          NF    \* root fields
\* LLP 0172 has the chunk IDs 0 .. 3, so at most three symbol IDs.
ASSUME NF \in Nat \ {0} /\ Cardinality(Pool) <= 3

VARIABLES
  \* LLP 0169 caller and LLP 0168 branch
  lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
  pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0,
  \* LLP 0171 schedule fields that the caller does not hold
  st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic, wMac,
  resQ, rs, model, mode, resd,
  \* Node destinationHasCapacity (ReactServerStreamConfigNode.js:54)
  ncap,
  \* LLP 0172 client and LLP 0170 wake
  dlab, dpc, fe, cs, crow, cval, obj, refs, fn, hval, hdeps, iq, rq, drid,
  own, prow, cap, pi, pv, hcur, after, da0,
  rpc, rsst, ri, wl, okind, oext, wfill, wost, woval, wrelAt, wrelOK, wnrel,
  \* join: commit snapshots, the wire and the demand
  ck, ckc, chead, wire, craw, dem0,
  \* ghosts: skipped and early imports, delivered row texts, the write
  \* results of the current flush, the start of the current flush, and
  \* the imports that a drain flush wrote, and whether the root was blocked
  \* with the consumer's listener when the last drain started
  skip, early, seen, wres, flowBy, drainW, held

callerV == <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
             pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
schedV == <<st, dest, piped, job, ph, fd, batch, pinged, firstQ, openQ, wMic, wMac,
            resQ, rs, model, mode, resd, ncap>>
dstate == <<fe, cs, crow, cval, obj, refs, fn, hval, hdeps>>
dlocals == <<drid, own, prow, cap, pi, pv, hcur, after, da0>>
dwake == <<rpc, rsst, ri, wl, okind, oext, wfill, wost, woval, wrelAt, wrelOK, wnrel>>
clientV == <<dlab, dpc, dstate, iq, rq, dlocals, dwake>>
joinV == <<ck, ckc, chead, wire, craw, dem0>>
ghostV == <<skip, early, seen, wres, flowBy, drainW, held>>
vars == <<callerV, schedV, clientV, joinV, ghostV>>

\* ---- The live texts ----
A == INSTANCE FlightScalarIndependence
       WITH NF <- NF, NP <- 0, NC <- 1, Fault <- "none",
            In1 <- 0, In2 <- 0, h <- 0, st1 <- 0, st2 <- 0
C == INSTANCE FlightScalarCallerCompose WITH NF <- NF, NP <- 0
\* The LLP 0172 statements that do not read the root shape, and the LLP
\* 0170 wake through D!R.
D == INSTANCE FlightScalarDecodeCompose
       WITH lab <- dlab, cpc <- dpc, rid <- drid, a0 <- da0

Undef == C!Undef
Root == D!Root
SymH == D!Ids \ {Root}   \* the symbol IDs of the fields
NoneV == [k \in 1 .. NF |-> D!None]

\* ---- Commit points (LLP 0173 B3) ----
Snap == [rcur |-> rcur, rtoks |-> rtoks, rid |-> rid, rdone |-> rdone, ptask |-> ptask,
         done |-> done, reg |-> reg, ws |-> ws, nci |-> nci, pend |-> pend, imp |-> imp]
K(x, f) == IF cpc = "idle" THEN x ELSE ck[f]
SnapC == [cs |-> cs, crow |-> crow, cval |-> cval, obj |-> obj, refs |-> refs, hval |-> hval]
KC(x, f) == IF dpc = "idle" THEN x ELSE ckc[f]

CK == INSTANCE FlightScalarCallerCompose
        WITH NF <- NF, NP <- 0, rcur <- K(rcur, "rcur"), rtoks <- K(rtoks, "rtoks"),
             rid <- K(rid, "rid"), rdone <- K(rdone, "rdone"), ptask <- K(ptask, "ptask"),
             done <- K(done, "done"), reg <- K(reg, "reg"), ws <- K(ws, "ws"),
             nci <- K(nci, "nci"), pend <- K(pend, "pend"), imp <- K(imp, "imp")

\* The LLP 0171 schedule with no Promise task. Its counters, queues and
\* cursor are read from the committed caller fields.
SI == Len(K(imp, "imp"))
SR == LET q == K(reg, "reg") IN [i \in 1 .. Len(q) |-> IF q[i].obj THEN 0 ELSE 1]
SS == Cardinality(DOMAIN K(ws, "ws"))
S == INSTANCE FlightScalarSchedule
       WITH NF <- NF, NP <- 0, Univ <- FALSE, imp <- SI, reg <- SR, nci <- K(nci, "nci"),
            pend <- K(pend, "pend"), syms <- SS, cur <- K(rcur, "rcur"),
            ts <- [j \in {} |-> "none"], ok <- TRUE, fired <- FALSE

\* ---- Transport (LLP 0173 B2) ----
\* No Promise, so the producer IDs are the client IDs (no J2 renaming).
ImpRow(r) == A!Row("imp", r.id, {}, r.ref[2])
TokIn(S0, s) == (CHOOSE e \in S0 : e[1] = s)[2]
JTok(t) == CASE t[1] = "$" -> <<"$", t[2]>>
             [] t[1] = "v" /\ t[2] = "text" -> <<"s", t[3]>>
             [] OTHER -> <<"null", 0>>
\* The producer text of the root row: keys in slot order (C1).
RegJ(r) == [k \in 1 .. NF |-> <<A!Order[k], JTok(TokIn(r.toks, A!Order[k]))>>]
ImpJ(r) == <<<<"", r.ref>>>>
\* The client text of an abstract row, as LLP 0172 EncRow for NF fields.
EncRowH(r) == [k \in 1 .. NF |-> <<A!Order[k], D!Enc(D!TokAt(r, A!Order[k]))>>]
RowH == IF dlab = "imp" THEN D!SymRowJ(Head(iq).key) ELSE EncRowH(Head(rq))

\* ---- Refinement mapping to LLP 0165 ----
Taken(l) == dpc \notin {"idle", "start"} /\ dlab = l
WireImp == (IF Taken("imp") THEN <<chead>> ELSE <<>>) \o iq
WireReg == (IF Taken("reg") THEN <<chead>> ELSE <<>>) \o rq
Kcs == KC(cs, "cs")
Kcrow == KC(crow, "crow")
Kcval == KC(cval, "cval")
Kobj == KC(obj, "obj")
Krefs == KC(refs, "refs")
Range(q) == {q[j] : j \in DOMAIN q}
Installed(i) == i \in SymH /\ Kcs[i] \in {"resolved", "init"}
KeyOf(i) == IF Kcs[i] = "resolved" THEN Kcrow[i][1][2][2] ELSE Kcval[i].c
JtOf(i, key) == (CHOOSE e \in Range(Kcrow[i]) : e[1] = key)[2]
DecOf(x) == IF x.k \in {"text", "sym", "null"} THEN A!Dec(x.k, x.c, A!NoA) ELSE A!Unread
VDec(t) == CASE t[1] = "s" -> A!Dec("text", t[2], A!NoA)
             [] t[1] = "null" -> A!Dec("null", 0, A!NoA)
             [] t[1] = "$" -> IF Installed(t[2]) THEN A!Dec("sym", KeyOf(t[2]), A!NoA)
                              ELSE A!Dec("null", 0, A!NoA)
             [] OTHER -> A!Unread
VWaits(s, t) == IF t[1] = "$" /\ ~Installed(t[2]) THEN {<<s, t[2]>>} ELSE {}
DecS(s) == CASE Kcs[Root] = "resolved" -> VDec(JtOf(Root, s))
             [] Kcs[Root] \in {"blocked", "init"} -> DecOf(Kobj[s])
             [] OTHER -> A!Unread
WaitsH == (UNION {{<<r.s, i>> : r \in Range(Krefs[i])} : i \in SymH})
          \cup (IF Kcs[Root] = "resolved" THEN UNION {VWaits(s, JtOf(Root, s)) : s \in A!Slots}
                ELSE {})
AbsJ ==
  LET p == CK!AbsC
  IN [p EXCEPT !.impQ = WireImp \o @, !.regQ = WireReg \o @,
       !.imps = {<<i, KeyOf(i)>> : i \in {j \in SymH : Installed(j)}},
       !.dec = [s \in A!Slots |-> DecS(s)],
       !.waits = WaitsH]

AR == INSTANCE FlightScalarIndependence
        WITH NF <- NF, NP <- 0, NC <- 1, Fault <- "none",
             In1 <- in, In2 <- in, h <- 0, st1 <- AbsJ, st2 <- AbsJ

\* ---- Family H: every field holds a registry symbol, equal or distinct ----
InputsH == [A!Slots -> C!SymVals]
ObjNone == [s \in A!Slots |-> D!None]

Init ==
  /\ in \in InputsH
  /\ lab = "create" /\ cpc = "idle" /\ rcur = 1 /\ rtoks = {} /\ rid = 0 /\ rdone = FALSE
  /\ ptask = [s \in A!PSlots |-> Undef] /\ done = [s \in A!PSlots |-> FALSE] /\ reg = <<>>
  /\ tid = 0 /\ tok = Undef
  /\ pc = "idle" /\ ws = C!NoMap /\ nci = 1 /\ pend = 1 /\ imp = <<>>
  /\ v = Undef /\ eid = Undef /\ sid = Undef /\ name = Undef /\ ret = Undef
  /\ a0 = A!Init0 /\ p0 = 1
  /\ ck = Snap
  /\ S!Start
  /\ ncap = TRUE
  \* The field keys are distinct and not '' (C1), so fe is FALSE.
  /\ dlab = "none" /\ dpc = "idle" /\ fe = FALSE
  /\ cs = [i \in D!Ids |-> "none"] /\ crow = [i \in D!Ids |-> <<>>]
  /\ cval = [i \in D!Ids |-> D!None] /\ obj = ObjNone /\ refs = [i \in D!Ids |-> <<>>]
  /\ fn = [i \in D!Ids |-> FALSE] /\ hval = [i \in D!Ids |-> "obj"] /\ hdeps = [i \in D!Ids |-> 0]
  /\ iq = <<>> /\ rq = <<>>
  /\ drid = 0 /\ own = 0 /\ prow = <<>> /\ cap = FALSE /\ pi = 1 /\ pv = NoneV
  /\ hcur = FALSE /\ after = "none" /\ da0 = 0
  /\ rpc = "idle" /\ rsst = "none" /\ ri = 0 /\ wl = <<>>
  /\ okind = [h \in D!Ids |-> "obj"] /\ oext = [h \in D!Ids |-> 0]
  /\ wfill = <<>> /\ wost = [h \in D!Ids |-> "blocked"] /\ woval = [h \in D!Ids |-> "null"]
  /\ wrelAt = [h \in D!Ids |-> 0] /\ wrelOK = [h \in D!Ids |-> TRUE] /\ wnrel = [h \in D!Ids |-> 0]
  /\ ckc = SnapC /\ chead = A!Row("none", 0, {}, 0) /\ wire = <<>> /\ craw = <<>>
  /\ dem0 = FALSE
  /\ skip = {} /\ early = {} /\ seen = [i \in D!Ids |-> <<>>]
  /\ wres = <<>> /\ flowBy = "none" /\ drainW = {} /\ held = FALSE

\* ---- Producer: the LLP 0171 actions that move no row content ----
\* A flush starts when ph enters "imp": beginWriting (:56) sets the
\* capacity latch.
FlushStart == ph' = "imp" /\ ph # "imp"
Sched ==
  /\ cpc = "idle"
  /\ UNCHANGED <<callerV, clientV, joinV, early, seen, drainW>>
  /\ \/ S!RunFirst \/ S!RunWorkMic \/ S!RunWorkMac \/ S!RunOpen \/ S!Pipe \/ S!Drain
     \/ S!RetryRoot \/ S!EndRetry \/ S!ImpDone \/ S!RegDone \/ S!FlushEnd
  /\ ncap' = IF FlushStart THEN TRUE ELSE ncap
  /\ skip' = IF ph' # ph /\ ph' \in {"imp", "idle"} THEN {} ELSE skip
  /\ wres' = IF FlushStart THEN <<>> ELSE wres
  \* Ghost: pipe and drain call startFlowing; a job end calls the flush.
  /\ flowBy' = CASE job' = "flow" /\ job # "flow" -> IF piped THEN "drain" ELSE "pipe"
                 [] FlushStart -> "job"
                 [] OTHER -> flowBy
  /\ held' = IF job' = "flow" /\ job # "flow" /\ piped
             THEN dpc = "idle" /\ cs[Root] = "blocked" /\ fn[Root] ELSE held

\* ---- Producer: the LLP 0169 root walk in place of WalkField and WalkEnd ----
Begin(l, start) ==
  /\ lab' = l /\ cpc' = start /\ ck' = Snap /\ a0' = C!AbsC /\ p0' = pend
  /\ UNCHANGED <<in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, pend, imp, v, eid, sid, name, ret>>
  /\ UNCHANGED <<clientV, ckc, chead, wire, craw, dem0, ghostV>>
BeginWalk == /\ cpc = "idle" /\ ph = "walk" /\ Begin("walk", "R3668") /\ UNCHANGED schedV
CallerStep ==
  /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
  /\ cpc \notin {"idle", "ret"}
  /\ \/ C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymStep \/ C!SymRet
\* The walk step returns. After the last key the root task completes.
EndWalk ==
  /\ cpc = "ret" /\ lab = "walk"
  /\ cpc' = "idle"
  /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
  /\ IF ck.rcur > NF THEN rs' = "done" /\ ph' = "retry" ELSE UNCHANGED <<rs, ph>>
  /\ UNCHANGED <<st, dest, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, model, mode, resd, ncap>>
  /\ UNCHANGED <<clientV, joinV, ghostV>>

\* ---- Transport: one flush write puts one whole row on the wire ----
\* Node capacity (:203-208, :195-200): writeChunkAndReturn returns the
\* latch, and the latch stays false until the next beginWriting. So after
\* one write reports backpressure, every later write of the flush does.
Reads(r) == {e[2][2] : e \in {x \in r.toks : x[2][1] = "$"}}
Write(tag, r, ar, j) ==
  /\ wire' = Append(wire, [tag |-> tag, json |-> j])
  /\ IF tag = "imp" THEN iq' = Append(iq, ar) /\ UNCHANGED rq
                    ELSE rq' = Append(rq, ar) /\ UNCHANGED iq
  /\ pend' = pend - 1
Results == IF ncap THEN BOOLEAN ELSE {FALSE}
FlushImp ==
  /\ cpc = "idle" /\ ph = "imp" /\ fd /\ imp # <<>>
  /\ imp' = Tail(imp) /\ Write("imp", Head(imp), ImpRow(Head(imp)), ImpJ(Head(imp)))
  /\ \E keep \in Results :
       /\ IF keep THEN UNCHANGED <<dest, ph>> ELSE dest' = FALSE /\ ph' = "reg"
       /\ ncap' = keep
       /\ wres' = Append(wres, <<"imp", keep>>)
       /\ skip' = IF keep THEN skip ELSE {Tail(imp)[k].id : k \in DOMAIN Tail(imp)}
  /\ drainW' = IF flowBy = "drain" THEN drainW \cup {Head(imp).id} ELSE drainW
  /\ UNCHANGED <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                 pc, ws, nci, v, eid, sid, name, ret, a0, p0>>
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, model, mode, resd>>
  /\ UNCHANGED <<dlab, dpc, dstate, dlocals, dwake, ck, ckc, chead, craw, dem0,
                 early, seen, flowBy, held>>
FlushReg ==
  /\ cpc = "idle" /\ ph = "reg" /\ fd /\ reg # <<>>
  /\ reg' = Tail(reg) /\ Write("reg", Head(reg), C!AbsRow(Head(reg)), RegJ(Head(reg)))
  /\ \E keep \in Results :
       /\ IF keep THEN UNCHANGED <<dest, ph>> ELSE dest' = FALSE /\ ph' = "end"
       /\ ncap' = keep
       /\ wres' = Append(wres, <<"reg", keep>>)
  /\ early' = early \cup (Reads(Head(reg)) \cap skip)
  /\ UNCHANGED <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, imp, tid, tok,
                 pc, ws, nci, v, eid, sid, name, ret, a0, p0>>
  /\ UNCHANGED <<st, piped, job, fd, batch, pinged, firstQ, openQ, wMic, wMac,
                 resQ, rs, model, mode, resd>>
  /\ UNCHANGED <<dlab, dpc, dstate, dlocals, dwake, ck, ckc, chead, craw, dem0,
                 skip, seen, flowBy, drainW, held>>

\* ---- Client: the five LLP 0172 statements that read the root shape ----
\* :3745 the row entry, as D!E3745 with the NF-field row text.
E3745 ==
  /\ dpc = "start" /\ dlab \in {"imp", "reg"}
  /\ iq' = IF dlab = "imp" THEN Tail(iq) ELSE iq
  /\ rq' = IF dlab = "reg" THEN Tail(rq) ELSE rq
  /\ IF cs[drid] = "none"
     THEN /\ cs' = [cs EXCEPT ![drid] = "resolved"] /\ crow' = [crow EXCEPT ![drid] = RowH]
          /\ dpc' = "ret"
          /\ UNCHANGED <<prow, dwake>>
     ELSE IF dlab = "imp"
     THEN /\ dpc' = "wake" /\ prow' = RowH
          /\ rpc' = "L1019" /\ rsst' = cs[drid] /\ ri' = 0 /\ wl' = refs[drid]
          /\ okind' = [h \in D!Ids |-> IF hval[h] = "null" THEN "root" ELSE "obj"]
          /\ oext' = [h \in D!Ids |-> hdeps[h] - D!R!Cnt(refs[drid], h)]
          /\ wfill' = [j \in DOMAIN refs[drid] |-> D!R!Null]
          /\ wost' = [h \in D!Ids |-> "blocked"] /\ woval' = [h \in D!Ids |-> D!R!Null]
          /\ wrelAt' = [h \in D!Ids |-> 0] /\ wrelOK' = [h \in D!Ids |-> TRUE]
          /\ wnrel' = [h \in D!Ids |-> 0]
          /\ UNCHANGED <<cs, crow>>
     ELSE /\ dpc' = "D1019" /\ prow' = RowH
          /\ UNCHANGED <<cs, crow, dwake>>
  /\ UNCHANGED <<dlab, fe, cval, obj, refs, fn, hval, hdeps, drid, own, cap, pi, pv,
                 hcur, after, da0>>
\* :1344 beginChunkInitialization, as D!P1344 with NF parsed fields.
P1344 ==
  /\ dpc = "P1344"
  /\ cs' = [cs EXCEPT ![own] = "blocked"] /\ crow' = [crow EXCEPT ![own] = <<>>]
  /\ hcur' = FALSE /\ pi' = 1 /\ pv' = NoneV
  /\ dpc' = "P6542"
  /\ UNCHANGED <<dlab, fe, cval, obj, refs, fn, hval, hdeps, iq, rq, drid, own, prow, cap,
                 after, da0, dwake>>
\* :2357-2396 waitForReference, as D!P2357. The reference also records
\* its parent key (:2378), which is the slot of field pi.
P2357 ==
  /\ dpc = "P2357"
  /\ LET i == prow[pi][2][2]
     IN /\ refs' = [refs EXCEPT ![i] = Append(@, [h |-> own, e |-> fe, s |-> prow[pi][1]])]
        /\ hdeps' = [hdeps EXCEPT ![own] = IF hcur THEN @ + 1 ELSE 1]
        /\ hval' = [hval EXCEPT ![own] = IF hcur THEN @ ELSE "null"]
  /\ hcur' = TRUE
  /\ pv' = [pv EXCEPT ![pi] = D!NullV] /\ pi' = pi + 1
  /\ dpc' = "P6542"
  /\ UNCHANGED <<dlab, fe, cs, crow, cval, obj, fn, iq, rq, drid, own, prow, cap, after,
                 da0, dwake>>
\* :1232 completeChunkInitialization of the root chunk, as D!P1237. The
\* only model row is the root row, so own is Root.
P1237 ==
  /\ dpc = "P1237"
  /\ LET blocked == hcur /\ hdeps[own] > 0
     IN /\ hval' = IF hcur THEN [hval EXCEPT ![own] = "obj"] ELSE hval
        /\ obj' = [s \in A!Slots |-> pv[A!Rank(s)]]
        /\ cs' = IF blocked THEN cs ELSE [cs EXCEPT ![own] = "init"]
        /\ cval' = IF blocked THEN cval ELSE [cval EXCEPT ![own] = D!ObjV]
  /\ dpc' = after
  /\ UNCHANGED <<dlab, fe, crow, refs, fn, hdeps, iq, rq, dlocals, dwake>>
\* The wake has returned, as D!WakeRet. Each filled reference sets the
\* field of its key (:2221). WakeRel is top-level so that the prover can
\* expand ENABLED of Client under a substituted instance.
WakeRel(h) == h = Root /\ wost[h] = "init"
WakeRet ==
  /\ dpc = "wake" /\ rpc = "done"
  /\ LET c == prow[1][2][2]
     IN /\ cs' = [j \in D!Ids |-> IF j = drid THEN (IF rsst = "init" THEN "init" ELSE "resolved")
                                  ELSE IF WakeRel(j) THEN "init" ELSE cs[j]]
        /\ crow' = [crow EXCEPT ![drid] = IF rsst = "init" THEN <<>> ELSE prow]
        /\ cval' = [j \in D!Ids |-> IF j = drid /\ rsst = "init" THEN D!SymV(c)
                                    ELSE IF WakeRel(j) THEN D!OvalV(woval[j], c) ELSE cval[j]]
        /\ obj' = [s \in A!Slots |->
                     IF \E j \in DOMAIN wl : wl[j].h = Root /\ wl[j].s = s /\ wfill[j] = D!R!Sym
                     THEN D!SymV(c) ELSE obj[s]]
        /\ refs' = [refs EXCEPT ![drid] = <<>>]
        /\ fn' = [j \in D!Ids |-> IF WakeRel(j) THEN FALSE ELSE fn[j]]
        /\ hval' = [j \in D!Ids |-> IF WakeRel(j) THEN "obj" ELSE hval[j]]
  /\ dpc' = "ret"
  /\ UNCHANGED <<dlab, fe, hdeps, iq, rq, dlocals, dwake>>

\* ---- Client: the head of the wire, or a consumer read ----
ResetLocals ==
  /\ own' = 0 /\ prow' = <<>> /\ cap' = FALSE /\ pi' = 1 /\ pv' = NoneV
  /\ hcur' = FALSE /\ after' = "none" /\ da0' = 0
  /\ rpc' = "idle" /\ rsst' = "none" /\ ri' = 0 /\ wl' = <<>>
  /\ okind' = [h \in D!Ids |-> "obj"] /\ oext' = [h \in D!Ids |-> 0]
  /\ wfill' = <<>> /\ wost' = [h \in D!Ids |-> "blocked"] /\ woval' = [h \in D!Ids |-> "null"]
  /\ wrelAt' = [h \in D!Ids |-> 0] /\ wrelOK' = [h \in D!Ids |-> TRUE] /\ wnrel' = [h \in D!Ids |-> 0]
BeginRow ==
  /\ dpc = "idle" /\ wire # <<>>
  /\ dlab' = Head(wire).tag /\ craw' = Head(wire).json /\ wire' = Tail(wire)
  /\ chead' = IF Head(wire).tag = "imp" THEN Head(iq) ELSE Head(rq)
  /\ drid' = chead'.id
  /\ dpc' = "start" /\ ckc' = SnapC
  /\ seen' = IF Head(wire).tag = "reg" THEN [seen EXCEPT ![drid'] = craw'] ELSE seen
  /\ UNCHANGED <<callerV, schedV, dstate, iq, rq, own, prow, cap, pi, pv, hcur, after, da0,
                 dwake, ck, dem0, skip, early, wres, flowBy, drainW, held>>
\* Demand (premise J3): getRoot and then on the root.
BeginRead ==
  /\ dpc = "idle" /\ ~dem0
  /\ dlab' = "read0" /\ drid' = Root /\ dem0' = TRUE
  /\ dpc' = "start" /\ ckc' = SnapC
  /\ UNCHANGED <<callerV, schedV, dstate, iq, rq, own, prow, cap, pi, pv, hcur, after, da0,
                 dwake, ck, chead, wire, craw, ghostV>>
ClientStep ==
  /\ dpc \notin {"idle", "ret"}
  /\ \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
     \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
     \/ P2357 \/ P1237
  /\ UNCHANGED <<callerV, schedV, joinV, ghostV>>
EndClient ==
  /\ dpc = "ret" /\ dpc' = "idle" /\ dlab' = "none" /\ drid' = 0
  /\ ResetLocals
  /\ UNCHANGED <<callerV, schedV, dstate, iq, rq, joinV, ghostV>>

Quiet == /\ cpc = "idle" /\ dpc = "idle" /\ wire = <<>> /\ dem0
         /\ job = "none" /\ st = "closed" /\ ~firstQ /\ ~openQ /\ wMic = 0 /\ wMac = 0
         /\ resQ = {}
Finished == Quiet /\ UNCHANGED vars

Producer == Sched \/ BeginWalk \/ CallerStep \/ EndWalk \/ FlushImp \/ FlushReg
Client == BeginRow \/ ClientStep \/ EndClient
Next == Producer \/ Client \/ BeginRead \/ Finished

Spec == Init /\ [][Next]_vars
fv == <<lab, in, cpc, rcur, rtoks, rid, rdone, ptask, done, reg, tid,
        pc, ws, nci, pend, imp, eid, sid, a0, p0, schedV, clientV, joinV>>
Fair == /\ WF_fv(Producer) /\ WF_fv(Client) /\ WF_fv(BeginRead)
FairSpec == Spec /\ Fair

\* ---- Properties ----
\* @ref LLP 0173#b9
JoinRefines == /\ AbsJ = A!Init0
               /\ [][AR!Next]_<<in, AbsJ>>

\* @ref LLP 0173#b9
SchedRefines == [][S!Next]_S!vars

\* @ref LLP 0173#b9
StepPremises ==
  /\ C!CallerRefines
  /\ D!WakeAdmitted
  /\ S!Inv
  /\ A!WellFormedSt(AbsJ)

\* @ref LLP 0173#b9
WireAgrees == dpc = "start" /\ dlab \in {"imp", "reg"} => RowH = craw

\* @ref LLP 0173#b9 @ref LLP 0173#b11
RunAgrees ==
  /\ A!Done(AbsJ) => AbsJ.dec = A!Expect(in)
  /\ Quiet =>
       /\ A!Done(AbsJ) /\ cs[Root] = "init"
       /\ \A s \in A!Slots : DecOf(obj[s]) = A!Expect(in)[s]

\* @ref LLP 0173#b9
EventuallyServed == <>Quiet

\* The Node latch: within one flush no write reports capacity after a
\* write that reported backpressure, so at most one regular row follows an
\* import that reported backpressure.
\* @ref LLP 0173#b9
NodeCapacity ==
  \A i, j \in DOMAIN wres :
    i < j /\ ~wres[i][2] => ~wres[j][2] /\ (wres[i][1] = "imp" => wres[j][1] = "reg" /\ j = i + 1)

\* @ref LLP 0173#b9 @ref LLP 0173#b11
WaitCovered == \A w \in AbsJ.waits : \E k \in DOMAIN AbsJ.impQ : AbsJ.impQ[k].id = w[2]

WakeStart == dpc = "wake" /\ rpc = "L1019"
WakeOwners == {wl[k].h : k \in DOMAIN wl}
ReadSlots(j, i) == {j[k][1] : k \in {x \in DOMAIN j : j[x][2] = <<"$", i>>}}
\* At the start of a wake, the list holds one reference for each field of
\* the blocked root whose delivered text reads the symbol, and no other.
\* The mapped waits for the symbol are those fields and the fields of an
\* unparsed root row that read it.
\* @ref LLP 0173#b9 @ref LLP 0173#b11
WakeExact ==
  WakeStart =>
    /\ WakeOwners = {h \in {Root} : cs[h] = "blocked" /\ ReadSlots(seen[h], drid) # {}}
    /\ Cardinality({wl[k].s : k \in DOMAIN wl}) = Len(wl)
    /\ {wl[k].s : k \in DOMAIN wl} = IF cs[Root] = "blocked" THEN ReadSlots(seen[Root], drid) ELSE {}
    /\ {w[1] : w \in {x \in AbsJ.waits : x[2] = drid}}
         = {wl[k].s : k \in DOMAIN wl}
           \cup (IF cs[Root] = "resolved" THEN ReadSlots(crow[Root], drid) ELSE {})

\* Value release: once the committed root chunk is initialized, which is
\* when the consumer's listener is called, every field holds its authored
\* value. So the root is not released before its last awaited symbol.
\* @ref LLP 0173#b11
ReleaseExact == Kcs[Root] = "init" => \A s \in A!Slots : DecOf(Kobj[s]) = A!Expect(in)[s]

\* The witness, at the end of the wake and before it returns: an import
\* write reported backpressure with this import still queued, the first
\* regular row of that flush (the root row) read it, the root chunk was
\* blocked with the consumer's listener when the drain started, the drain
\* flush wrote the import, and its wake released the root with every
\* listed field filled.
WitnessSeen ==
  /\ dpc = "wake" /\ rpc = "done"
  /\ drid \in early /\ drid \in drainW /\ held
  /\ cs[Root] = "blocked" /\ fn[Root] /\ Root \in WakeOwners
  /\ oext[Root] = 0 /\ wost[Root] = "init" /\ wrelOK[Root]
WakeProbe == FALSE
\* Positive reachability control: the probe mutant sets WakeProbe to TRUE
\* and expects a violation.
\* @ref LLP 0173#b9
WakeWitness == WakeProbe => ~WitnessSeen
=============================================================================
