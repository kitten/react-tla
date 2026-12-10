---- MODULE WireAlign ----
EXTENDS FlightScalarRunWake, SequenceTheorems, TLAPS

\* The wire of one live H run against its row queues (LLP 0173 B9). A flush
\* write appends one wire entry and one queued row; BeginRow takes the wire
\* head and E3745 takes the queue head. So the import entries of the wire
\* are the import queue, entry by entry with the same key, and the regular
\* entries are the regular queue, once the row taken by BeginRow is set
\* aside until E3745 (SelI, SelR). Al is derived for every run of Spec.

WI == INSTANCE WireProj WITH Kp <- LAMBDA e : e.tag = "imp",
                             Mt <- LAMBDA e, r : e.json[1][2][2] = r.key
WG == INSTANCE WireProj WITH Kp <- LAMBDA e : e.tag = "reg",
                             Mt <- LAMBDA e, r : TRUE

Sq(q) == q \in Seq({q[j] : j \in DOMAIN q})
SelI == IF dpc = "start" /\ dlab = "imp" THEN Tail(iq) ELSE iq
SelR == IF dpc = "start" /\ dlab = "reg" THEN Tail(rq) ELSE rq

Al ==
  /\ Sq(wire) /\ Sq(iq) /\ Sq(rq)
  /\ dpc = "start" /\ dlab = "imp" => iq # <<>>
  /\ dpc = "start" /\ dlab = "reg" => rq # <<>>
  /\ WI!WR(wire, SelI) /\ WG!WR(wire, SelR)
  /\ after \in {"none", "D1040", "T370"}

\* Steps that move no wire entry and no queued row outside E3745.
QOther == Sched \/ BeginWalk \/ CallerStep \/ EndWalk \/ ClientStep \/ BeginRead
          \/ EndClient \/ UNCHANGED vars

LEMMA SqIs == ASSUME NEW q PROVE (Sq(q) <=> WI!IsSeq(q)) /\ (Sq(q) <=> WG!IsSeq(q))
BY DEF Sq, WI!IsSeq, WG!IsSeq

\* The client statements: only E3745 takes a queue head, none enters the
\* row entry, and P1237 returns to D1040 or T370.
AfterS == {"none", "D1040", "T370"}
\* The P2695 clause of RootAccount!IDP: its CASE has no OTHER arm.
CaseP == dpc = "P2695" => cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}
CQ ==
  /\ wire' = wire /\ dpc' # "start" /\ dlab' = dlab /\ after' \in AfterS
  /\ iq' = IF dpc = "start" /\ dlab = "imp" THEN Tail(iq) ELSE iq
  /\ rq' = IF dpc = "start" /\ dlab = "reg" THEN Tail(rq) ELSE rq

LEMMA ClientQ ==
  ASSUME ClientStep, after \in AfterS, CaseP
  PROVE  CQ
<1>0. wire' = wire /\ dpc \notin {"idle", "ret"} BY DEF ClientStep, joinV
<1>1. E3745 => CQ BY <1>0 DEF E3745, CQ, AfterS
<1>2. D!WakeStep => CQ BY <1>0 DEF D!WakeStep, D!locals, CQ, AfterS
<1>3. WakeRet => CQ BY <1>0 DEF WakeRet, dlocals, CQ, AfterS
<1>4. D!D1019 => CQ BY <1>0 DEF D!D1019, D!client, D!locals, CQ, AfterS
<1>5. D!D1028 => CQ BY <1>0 DEF D!D1028, D!locals, CQ, AfterS
<1>6. D!D1040 => CQ BY <1>0 DEF D!D1040, D!locals, CQ, AfterS
<1>7. D!T325 => CQ BY <1>0 DEF D!T325, D!locals, CQ, AfterS
<1>8. D!T370 => CQ BY <1>0 DEF D!T370, D!locals, CQ, AfterS
<1>9. P1344 => CQ BY <1>0 DEF P1344, CQ, AfterS
<1>10. D!P6542 => CQ BY <1>0 DEF D!P6542, D!locals, CQ, AfterS
<1>11. D!P2672 => CQ BY <1>0 DEF D!P2672, D!locals, CQ, AfterS
<1>12. D!P2695 => CQ BY <1>0 DEF D!P2695, D!locals, CQ, AfterS, CaseP
<1>13. D!P2821 => CQ BY <1>0 DEF D!P2821, D!locals, CQ, AfterS
<1>14. P2357 => CQ BY <1>0 DEF P2357, CQ, AfterS
<1>15. P1237 => CQ BY <1>0 DEF P1237, dlocals, CQ, AfterS
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12,
            <1>13, <1>14, <1>15 DEF ClientStep

\* Other steps keep the wire and the set-aside queues.
LEMMA QKeep ==
  ASSUME Al, CaseP, QOther
  PROVE  wire' = wire /\ SelI' = SelI /\ SelR' = SelR /\ Al'
<1>1. CASE Sched \/ BeginWalk \/ CallerStep \/ EndWalk \/ UNCHANGED vars
  <2>1. UNCHANGED <<wire, iq, rq, dpc, dlab, after>>
    BY <1>1 DEF Sched, BeginWalk, Begin, CallerStep, EndWalk, vars, clientV, joinV, dlocals
  <2>. QED BY <2>1 DEF Al, SelI, SelR
<1>2. CASE ClientStep
  <2>1. /\ wire' = wire /\ dpc' # "start" /\ dlab' = dlab /\ after' \in AfterS
        /\ iq' = IF dpc = "start" /\ dlab = "imp" THEN Tail(iq) ELSE iq
        /\ rq' = IF dpc = "start" /\ dlab = "reg" THEN Tail(rq) ELSE rq
    BY <1>2, ClientQ DEF Al, AfterS, CQ
  <2>2. SelI' = SelI /\ SelR' = SelR BY <2>1 DEF SelI, SelR
  <2>3. Sq(iq') /\ Sq(rq')
    <3>1. CASE dpc = "start" /\ dlab = "imp"
      BY <3>1, <2>1, SqIs, WI!SeqFacts DEF Al
    <3>2. CASE dpc = "start" /\ dlab = "reg"
      BY <3>2, <2>1, SqIs, WI!SeqFacts DEF Al
    <3>. QED BY <3>1, <3>2, <2>1 DEF Al
  <2>. QED BY <2>1, <2>2, <2>3 DEF Al, AfterS
<1>3. CASE BeginRead \/ EndClient
  <2>1. /\ UNCHANGED <<wire, iq, rq>> /\ dpc \in {"idle", "ret"} /\ after' \in {"none", after}
        /\ dlab' \notin {"imp", "reg"} \/ dpc' # "start"
    BY <1>3 DEF BeginRead, EndClient, joinV, ResetLocals
  <2>. QED BY <2>1 DEF Al, SelI, SelR
<1>. QED BY <1>1, <1>2, <1>3 DEF QOther

LEMMA ImpJKey == ASSUME NEW r PROVE ImpJ(r)[1][2][2] = ImpRow(r).key
BY DEF ImpJ, ImpRow, A!Row

LEMMA FlushImpQ ==
  ASSUME FlushImp
  PROVE  /\ wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
         /\ iq' = Append(iq, ImpRow(Head(imp))) /\ rq' = rq
         /\ imp' = Tail(imp) /\ reg' = reg /\ imp # <<>>
         /\ UNCHANGED <<dpc, dlab, drid, after>>
         /\ ncap' = FALSE => skip' = {Tail(imp)[k].id : k \in DOMAIN Tail(imp)}
BY DEF FlushImp, Write, clientV, dlocals

LEMMA FlushRegQ ==
  ASSUME FlushReg
  PROVE  /\ wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
         /\ rq' = Append(rq, C!AbsRow(Head(reg))) /\ iq' = iq
         /\ reg' = Tail(reg) /\ imp' = imp /\ reg # <<>>
         /\ UNCHANGED <<dpc, dlab, drid, after>>
BY DEF FlushReg, Write, clientV, dlocals

LEMMA BeginRowQ ==
  ASSUME BeginRow
  PROVE  /\ dpc = "idle" /\ wire # <<>> /\ wire' = Tail(wire)
         /\ dpc' = "start" /\ dlab' = Head(wire).tag
         /\ drid' = (IF Head(wire).tag = "imp" THEN Head(iq) ELSE Head(rq)).id
         /\ UNCHANGED <<iq, rq, imp, reg, after>>
BY DEF BeginRow, callerV

---- \* The set-aside queues

RegRow == C!AbsRow(Head(reg))

LEMMA SelSq ==
  ASSUME Al
  PROVE  Sq(SelI) /\ Sq(SelR)
<1>1. CASE dpc = "start" /\ dlab = "imp" BY <1>1, SqIs, WI!SeqFacts DEF Al, SelI, SelR
<1>2. CASE dpc = "start" /\ dlab = "reg" BY <1>2, SqIs, WI!SeqFacts DEF Al, SelI, SelR
<1>. QED BY <1>1, <1>2 DEF Al, SelI, SelR

LEMMA SelFlushImp ==
  ASSUME Al, FlushImp
  PROVE  /\ SelI' = Append(SelI, ImpRow(Head(imp))) /\ SelR' = SelR
         /\ wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
<1>1. /\ wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
      /\ iq' = Append(iq, ImpRow(Head(imp))) /\ rq' = rq /\ UNCHANGED <<dpc, dlab>>
  BY FlushImpQ
<1>2. CASE dpc = "start" /\ dlab = "imp"
  BY <1>1, <1>2, SqIs, WI!TailApp DEF Al, SelI, SelR
<1>. QED BY <1>1, <1>2 DEF SelI, SelR

LEMMA SelFlushReg ==
  ASSUME Al, FlushReg
  PROVE  /\ SelR' = Append(SelR, RegRow) /\ SelI' = SelI /\ RegRow.id = Head(reg).id
         /\ wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
<1>1. /\ wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
      /\ rq' = Append(rq, RegRow) /\ iq' = iq /\ UNCHANGED <<dpc, dlab>>
  BY FlushRegQ DEF RegRow
<1>2. RegRow.id = Head(reg).id BY DEF RegRow, C!AbsRow, C!A!Row
<1>3. CASE dpc = "start" /\ dlab = "reg"
  <2>1. WG!IsSeq(rq) /\ rq # <<>> BY <1>3, SqIs DEF Al
  <2>2. Tail(Append(rq, RegRow)) = Append(Tail(rq), RegRow) BY <2>1, WG!TailApp
  <2>. QED BY <1>1, <1>2, <1>3, <2>2 DEF SelI, SelR
<1>. QED BY <1>1, <1>2, <1>3 DEF SelI, SelR

---- \* The alignment

THEOREM AlInit == Init => Al
<1>. SUFFICES ASSUME Init PROVE Al OBVIOUS
<1>1. wire = <<>> /\ iq = <<>> /\ rq = <<>> /\ dpc = "idle" /\ after = "none" BY DEF Init
<1>2. Sq(<<>>) BY WI!EmptyIsSeq, SqIs
<1>. QED BY <1>1, <1>2, WI!WREmpty, WG!WREmpty DEF Al, SelI, SelR

LEMMA AlFlushImp ==
  ASSUME Al, FlushImp
  PROVE  Al'
<1>. DEFINE x == ImpRow(Head(imp))  w == [tag |-> "imp", json |-> ImpJ(Head(imp))]
<1>1. /\ wire' = Append(wire, w) /\ iq' = Append(iq, x) /\ rq' = rq
      /\ UNCHANGED <<dpc, dlab>>
  BY FlushImpQ
<1>2. WI!IsSeq(wire) /\ WI!IsSeq(iq) /\ WG!IsSeq(rq) /\ WG!IsSeq(wire) BY SqIs DEF Al
<1>3. w.tag = "imp" /\ w.json[1][2][2] = x.key BY ImpJKey
<1>4. Sq(wire') /\ Sq(iq') /\ iq' # <<>> BY <1>1, <1>2, WI!AppSeq, WI!SeqFacts, SqIs
<1>5. WI!WR(wire', SelI')
  <2>1. CASE dpc = "start" /\ dlab = "imp"
    <3>1. iq # <<>> /\ WI!IsSeq(Tail(iq)) /\ WI!WR(wire, Tail(iq))
      BY <2>1, <1>2, WI!SeqFacts DEF Al, SelI
    <3>2. SelI' = Append(Tail(iq), x) BY <2>1, <1>1, <1>2, <3>1, WI!TailApp DEF SelI
    <3>. QED BY <3>1, <3>2, <1>1, <1>2, <1>3, WI!WRAppK
  <2>2. CASE ~(dpc = "start" /\ dlab = "imp")
    <3>1. SelI' = Append(iq, x) /\ WI!WR(wire, iq) BY <2>2, <1>1 DEF Al, SelI
    <3>. QED BY <3>1, <1>1, <1>2, <1>3, WI!WRAppK
  <2>. QED BY <2>1, <2>2
<1>6. WG!WR(wire', SelR')
  <2>1. SelR' = SelR /\ WG!WR(wire, SelR) BY <1>1 DEF Al, SelR
  <2>2. WG!IsSeq(SelR)
    <3>1. CASE dpc = "start" /\ dlab = "reg" BY <3>1, <1>2, WG!SeqFacts DEF Al, SelR
    <3>. QED BY <3>1, <1>2 DEF SelR
  <2>. QED BY <2>1, <2>2, <1>1, <1>2, <1>3, WG!WRAppD
<1>. QED BY <1>1, <1>4, <1>5, <1>6, FlushImpQ DEF Al

LEMMA AlFlushReg ==
  ASSUME Al, FlushReg
  PROVE  Al'
<1>. DEFINE x == C!AbsRow(Head(reg))  w == [tag |-> "reg", json |-> RegJ(Head(reg))]
<1>1. /\ wire' = Append(wire, w) /\ rq' = Append(rq, x) /\ iq' = iq
      /\ UNCHANGED <<dpc, dlab>>
  BY FlushRegQ
<1>2. WI!IsSeq(wire) /\ WI!IsSeq(iq) /\ WG!IsSeq(rq) /\ WG!IsSeq(wire) BY SqIs DEF Al
<1>3. w.tag = "reg" OBVIOUS
<1>4. Sq(wire') /\ Sq(rq') /\ rq' # <<>> BY <1>1, <1>2, WG!AppSeq, WG!SeqFacts, SqIs
<1>5. WG!WR(wire', SelR')
  <2>1. CASE dpc = "start" /\ dlab = "reg"
    <3>1. rq # <<>> /\ WG!IsSeq(Tail(rq)) /\ WG!WR(wire, Tail(rq))
      BY <2>1, <1>2, WG!SeqFacts DEF Al, SelR
    <3>2. SelR' = Append(Tail(rq), x) BY <2>1, <1>1, <1>2, <3>1, WG!TailApp DEF SelR
    <3>. QED BY <3>1, <3>2, <1>1, <1>2, <1>3, WG!WRAppK
  <2>2. CASE ~(dpc = "start" /\ dlab = "reg")
    <3>1. SelR' = Append(rq, x) /\ WG!WR(wire, rq) BY <2>2, <1>1 DEF Al, SelR
    <3>. QED BY <3>1, <1>1, <1>2, <1>3, WG!WRAppK
  <2>. QED BY <2>1, <2>2
<1>6. WI!WR(wire', SelI')
  <2>1. SelI' = SelI /\ WI!WR(wire, SelI) BY <1>1 DEF Al, SelI
  <2>2. WI!IsSeq(SelI)
    <3>1. CASE dpc = "start" /\ dlab = "imp" BY <3>1, <1>2, WI!SeqFacts DEF Al, SelI
    <3>. QED BY <3>1, <1>2 DEF SelI
  <2>. QED BY <2>1, <2>2, <1>1, <1>2, <1>3, WI!WRAppD
<1>. QED BY <1>1, <1>4, <1>5, <1>6, FlushRegQ DEF Al

LEMMA AlBeginRow ==
  ASSUME Al, BeginRow
  PROVE  Al'
<1>1. /\ dpc = "idle" /\ wire # <<>> /\ wire' = Tail(wire)
      /\ dpc' = "start" /\ dlab' = Head(wire).tag /\ UNCHANGED <<iq, rq>>
  BY BeginRowQ
<1>2. WI!IsSeq(wire) /\ WI!IsSeq(iq) /\ WG!IsSeq(rq) /\ WG!IsSeq(wire) BY SqIs DEF Al
<1>3. SelI = iq /\ SelR = rq /\ WI!WR(wire, iq) /\ WG!WR(wire, rq) BY <1>1 DEF Al, SelI, SelR
<1>4. Sq(wire') BY <1>1, <1>2, WI!SeqFacts, SqIs
<1>5. CASE Head(wire).tag = "imp"
  <2>1. iq # <<>> /\ WI!WR(Tail(wire), Tail(iq)) BY <1>5, <1>2, <1>3, <1>1, WI!WRHeadK
  <2>2. WG!WR(Tail(wire), rq) BY <1>5, <1>2, <1>3, <1>1, WG!WRHeadD
  <2>3. SelI' = Tail(iq) /\ SelR' = rq BY <1>1, <1>5 DEF SelI, SelR
  <2>. QED BY <2>1, <2>2, <2>3, <1>1, <1>4, <1>5, BeginRowQ DEF Al
<1>6. CASE Head(wire).tag = "reg"
  <2>1. rq # <<>> /\ WG!WR(Tail(wire), Tail(rq)) BY <1>6, <1>2, <1>3, <1>1, WG!WRHeadK
  <2>2. WI!WR(Tail(wire), iq) BY <1>6, <1>2, <1>3, <1>1, WI!WRHeadD
  <2>3. SelI' = iq /\ SelR' = Tail(rq) BY <1>1, <1>6 DEF SelI, SelR
  <2>. QED BY <2>1, <2>2, <2>3, <1>1, <1>4, <1>6, BeginRowQ DEF Al
<1>7. CASE Head(wire).tag \notin {"imp", "reg"}
  <2>1. WI!WR(Tail(wire), iq) BY <1>7, <1>2, <1>3, <1>1, WI!WRHeadD
  <2>2. WG!WR(Tail(wire), rq) BY <1>7, <1>2, <1>3, <1>1, WG!WRHeadD
  <2>3. SelI' = iq /\ SelR' = rq BY <1>1, <1>7 DEF SelI, SelR
  <2>. QED BY <2>1, <2>2, <2>3, <1>1, <1>4, <1>7, BeginRowQ DEF Al
<1>. QED BY <1>5, <1>6, <1>7

THEOREM AlStep == Al /\ CaseP /\ [Next]_vars => Al'
<1>. SUFFICES ASSUME Al, CaseP, [Next]_vars PROVE Al' OBVIOUS
<1>1. CASE FlushImp BY <1>1, AlFlushImp
<1>2. CASE FlushReg BY <1>2, AlFlushReg
<1>3. CASE BeginRow BY <1>3, AlBeginRow
<1>4. CASE Finished BY <1>4, QKeep DEF Finished, QOther
<1>5. CASE ~FlushImp /\ ~FlushReg /\ ~BeginRow /\ ~Finished
  <2>1. QOther BY <1>5 DEF Next, Producer, Client, QOther
  <2>. QED BY <2>1, QKeep
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5

THEOREM AlSpec == Spec /\ []CaseP => []Al
BY AlInit, AlStep, PTL DEF Spec

---- \* Retained import row

ImportActive == dlab = "imp" /\ dpc \in {"start", "wake"}
ImportSnapshot ==
  IF dpc = "start" THEN Sq(iq) /\ iq # <<>> /\ chead = Head(iq)
  ELSE prow[1][2][2] = chead.key

LEMMA BeginImportSnapshot ==
  ASSUME BeginRow, Head(wire).tag = "imp", Sq(iq), iq # <<>>
  PROVE ImportActive' /\ ImportSnapshot' /\ chead' = Head(iq)
BY DEF BeginRow, ImportActive, ImportSnapshot

\* This frame stops when the import returns. Producers may append rows
\* while it is active, but cannot replace the selected head or snapshot.
THEOREM ImportSnapshotKeep ==
  ASSUME ImportActive, ImportActive', ImportSnapshot, [Next]_vars
  PROVE ImportSnapshot' /\ chead' = chead
<1>1. CASE FlushImp
  <2>1. UNCHANGED <<dpc, prow, chead>> /\ iq' = Append(iq, ImpRow(Head(imp)))
    BY <1>1 DEF FlushImp, dlocals, Write
  <2>2. CASE dpc = "start"
    <3>1. WI!IsSeq(iq) /\ iq # <<>> /\ chead = Head(iq)
      BY <2>2, SqIs DEF ImportSnapshot
    <3>2. Len(iq) \in Nat /\ Len(iq) >= 1 /\ Head(iq) = iq[1] BY <3>1, WI!SeqFacts
    <3>3. WI!IsSeq(iq') /\ Len(iq') = Len(iq) + 1 /\ iq'[1] = iq[1]
      BY <2>1, <3>1, <3>2, WI!AppSeq DEF WI!Idx
    <3>a. Len(iq') > 0 BY <3>2, <3>3
    <3>b. Len(<<>>) = 0 BY EmptySeq
    <3>c. iq' # <<>> BY <3>a, <3>b
    <3>4. Head(iq') = iq'[1] BY <3>c, <3>3, WI!SeqFacts
    <3>. QED BY <2>1, <2>2, <3>1, <3>2, <3>3, <3>c, <3>4, SqIs DEF ImportSnapshot
  <2>3. CASE dpc # "start" BY <2>1, <2>3 DEF ImportSnapshot
  <2>. QED BY <2>2, <2>3
<1>2. CASE Sched \/ BeginWalk \/ CallerStep \/ EndWalk \/ FlushReg \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<dpc, iq, prow, chead>>
    BY <1>2 DEF Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushReg, Finished,
                vars, clientV, joinV, dlocals, Write
  <2>. QED BY <2>1 DEF ImportSnapshot
<1>3. CASE ClientStep
  <2>1. chead' = chead BY <1>3 DEF ClientStep, joinV
  <2>2. E3745 \/ D!WakeStep
    BY <1>3 DEF ClientStep, ImportActive, WakeRet, D!D1019, D!D1028, D!D1040,
                D!T325, D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>3. E3745 => dpc = "start" /\ dpc' = "wake" /\ prow' = D!SymRowJ(Head(iq).key)
    BY <1>3 DEF E3745, ImportActive, RowH
  <2>4. D!WakeStep => dpc = "wake" /\ dpc' = "wake" /\ prow' = prow
    BY DEF D!WakeStep, D!locals
  <2>. QED BY <2>1, <2>2, <2>3, <2>4 DEF ImportSnapshot, D!SymRowJ, D!SDef
<1>4. CASE BeginRow \/ BeginRead \/ EndClient
  BY <1>4 DEF BeginRow, BeginRead, EndClient, ImportActive
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Next, Producer, Client

\* Slot identity survives client statements, including return. EndClient,
\* not E3745 or return, releases the slot.
RowActive == dpc # "idle" /\ dlab \in {"imp", "reg"}

THEOREM ClientKeepsSlot ==
  ASSUME ClientStep, CaseP, after \in AfterS
  PROVE /\ RowActive' = RowActive
        /\ UNCHANGED <<dlab, drid>>
<1>1. dpc \notin {"idle", "ret"} BY DEF ClientStep
<1>2. dlab' = dlab BY ClientQ DEF CQ
<1>3. E3745 \/ WakeRet \/ P1344 \/ P2357 \/ P1237 => dpc' # "idle"
  BY DEF E3745, WakeRet, P1344, P2357, P1237, AfterS
<1>4. D!WakeStep \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370 => dpc' # "idle"
  BY <1>1 DEF D!WakeStep, D!locals, D!D1019, D!client, D!D1028, D!D1040, D!T325, D!T370
<1>5. D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821 => dpc' # "idle"
  BY DEF D!P6542, D!P2672, D!P2695, D!P2821, CaseP
<1>6. dpc' # "idle" BY <1>3, <1>4, <1>5 DEF ClientStep
<1>7. UNCHANGED drid
  <2>1. E3745 \/ WakeRet \/ P1344 \/ P2357 \/ P1237 => drid' = drid
    BY DEF E3745, WakeRet, P1344, P2357, P1237, dlocals
  <2>2. D!WakeStep \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370 => drid' = drid
    BY DEF D!WakeStep, D!D1019, D!D1028, D!D1040, D!T325, D!T370, D!locals
  <2>3. D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821 => drid' = drid
    BY DEF D!P6542, D!P2672, D!P2695, D!P2821, D!locals, CaseP
  <2>. QED BY <2>1, <2>2, <2>3 DEF ClientStep
<1>. QED BY <1>1, <1>2, <1>6, <1>7 DEF RowActive

\* Includes actual writes (not just scheduler frames).
THEOREM ProducerKeepsSlot ==
  ASSUME Producer \/ Finished \/ UNCHANGED vars
  PROVE UNCHANGED <<RowActive, dlab, drid>>
BY DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk,
       FlushImp, FlushReg, Write, Finished, vars, clientV, dlocals, RowActive

\* A side that does not take a row can only keep or drop its active slot.
NonEntry == Producer \/ ClientStep \/ BeginRead \/ EndClient \/ UNCHANGED vars

THEOREM NonEntrySlot ==
  ASSUME NonEntry, CaseP, after \in AfterS
  PROVE /\ RowActive' => RowActive /\ UNCHANGED <<dlab, drid>>
        /\ RowActive => (RowActive' <=> ~EndClient)
<1>1. CASE Producer \/ UNCHANGED vars
  BY <1>1, ProducerKeepsSlot DEF EndClient, RowActive
<1>2. CASE ClientStep
  BY <1>2, ClientKeepsSlot DEF ClientStep, EndClient
<1>3. CASE BeginRead \/ EndClient
  BY <1>3 DEF BeginRead, EndClient, RowActive
<1>. QED BY <1>1, <1>2, <1>3 DEF NonEntry

====
