---- MODULE WireCutOwe ----
EXTENDS WireCut

\* The K4 cut lemmas while Sm owes an import (see WireCut): Sm leaves that
\* state only by writing the import, it cannot write it while the Bg wire
\* gains no kept entry, and a Bg regular write then breaks the relation.

USE Inst

---- \* While Sm owes

THEOREM SOwesKeep ==
  ASSUME Ty, SOwes, Sm!Next \/ UNCHANGED Sm!vars, ~Sm!FlushImp
  PROVE  SOwes'
<1>0. Len(simp) # 0 /\ Sm!SI = Len(simp) BY QEnds DEF Ty, SOwes, Sm!SI, Sm!K
<1>1. CASE Sm!Sched
  <2>1. UNCHANGED <<scpc, simp>> BY <1>1 DEF Sm!Sched, Sm!callerV
  <2>2. ~Sm!S!Idle /\ ~Sm!S!InRetry BY DEF SOwes, Sm!S!Idle, Sm!S!InRetry
  <2>3. ~Sm!S!ImpDone BY <1>0 DEF SOwes, Sm!S!ImpDone
  <2>4. ~Sm!S!RegDone /\ ~Sm!S!FlushEnd BY DEF SOwes, Sm!S!RegDone, Sm!S!FlushEnd
  <2>5. ~(Sm!S!RunFirst \/ Sm!S!RunWorkMic \/ Sm!S!RunWorkMac \/ Sm!S!RunOpen
          \/ Sm!S!Pipe \/ Sm!S!Drain \/ Sm!S!RetryRoot \/ Sm!S!EndRetry)
    BY <2>2 DEF Sm!S!RunFirst, Sm!S!RunWorkMic, Sm!S!RunWorkMac, Sm!S!RunOpen, Sm!S!Pipe,
                Sm!S!Drain, Sm!S!RetryRoot, Sm!S!EndRetry
  <2>. QED BY <1>1, <2>1, <2>3, <2>4, <2>5 DEF Sm!Sched
<1>2. CASE Sm!BeginWalk \/ Sm!CallerStep \/ Sm!EndWalk \/ Sm!FlushReg
  BY <1>2 DEF SOwes, Sm!BeginWalk, Sm!CallerStep, Sm!EndWalk, Sm!FlushReg
<1>3. CASE Sm!Client \/ Sm!BeginRead \/ Sm!Finished \/ UNCHANGED Sm!vars
  <2>1. UNCHANGED <<scpc, sph, sfd, sjob, simp>>
    BY <1>3 DEF Sm!Client, Sm!BeginRow, Sm!ClientStep, Sm!EndClient, Sm!BeginRead,
                Sm!Finished, Sm!vars, Sm!callerV, Sm!schedV
  <2>. QED BY <2>1 DEF SOwes
<1>. QED BY <1>1, <1>2, <1>3 DEF Sm!Next, Sm!Producer

\* Sm writes an import while the Bg wire gains no kept entry.
THEOREM SmAloneBreaks ==
  ASSUME Ty, WRel, Sm!FlushImp,
         \/ bwire' = bwire
         \/ \E e : ~KeptW(e) /\ bwire' = Append(bwire, e)
         \/ B!BeginRow
  PROVE  ~WRel'
<1>. SUFFICES ASSUME WRel' PROVE FALSE OBVIOUS
<1>0. Sq(bwire) /\ Sq(swire) BY TySel
<1>. DEFINE y == [tag |-> "imp", json |-> Sm!ImpJ(Head(simp))]
<1>1. swire' = Append(swire, y) BY Sm!FlushImpQ
<1>2. Sq(swire') /\ Len(swire') = Len(swire) + 1 /\ Len(swire) \in Nat BY <1>0, <1>1, QEnds, SqIs, WW!AppSeq
<1>3. WW!WR(bwire, swire) /\ WW!WR(bwire', swire') BY DEF WRel
<1>4. CASE bwire' = bwire BY <1>0, <1>2, <1>3, <1>4, WWLen
<1>5. CASE \E e : ~KeptW(e) /\ bwire' = Append(bwire, e)
  <2>1. PICK e : ~KeptW(e) /\ bwire' = Append(bwire, e) BY <1>5
  <2>2. WW!WR(bwire', swire) /\ Sq(bwire') BY <1>0, <1>3, <2>1, SqIs, WW!WRAppD, WW!AppSeq DEF KeptW
  <2>. QED BY <1>0, <1>2, <1>3, <2>2, WWLen
<1>6. CASE B!BeginRow
  <2>1. bwire # <<>> /\ bwire' = Tail(bwire) BY <1>6, B!BeginRowQ
  <2>2. Sq(bwire') BY <1>0, <2>1, SqIs, WW!SeqFacts
  <2>3. CASE KeptW(Head(bwire))
    <3>1. WW!WR(bwire', Tail(swire)) /\ swire # <<>> BY <1>0, <1>3, <2>1, <2>3, SqIs, WW!WRHeadK DEF KeptW
    <3>2. Sq(Tail(swire)) /\ Len(Tail(swire)) = Len(swire) - 1 BY <1>0, <3>1, SqIs, WW!SeqFacts
    <3>. QED BY <1>2, <1>3, <2>2, <3>1, <3>2, WWLen
  <2>4. CASE ~KeptW(Head(bwire))
    <3>1. WW!WR(bwire', swire) BY <1>0, <1>3, <2>1, <2>4, SqIs, WW!WRHeadD DEF KeptW
    <3>. QED BY <1>0, <1>2, <1>3, <2>2, <3>1, WWLen
  <2>. QED BY <2>3, <2>4
<1>. QED BY <1>4, <1>5, <1>6

\* Bg writes a regular row while Sm owes an import: no Sm step and no
\* stutter keeps the relation.
THEOREM K4MustCut ==
  ASSUME Ty, WRel, SOwes, B!FlushReg, Sm!Next \/ UNCHANGED Sm!vars
  PROVE  ~WRel'
<1>. SUFFICES ASSUME WRel' PROVE FALSE OBVIOUS
<1>0. Sq(bwire) /\ Sq(swire) BY TySel
<1>. DEFINE x == [tag |-> "reg", json |-> B!RegJ(Head(breg))]
<1>1. bwire' = Append(bwire, x) /\ KeptW(x) BY B!FlushRegQ DEF KeptW
<1>2. WW!WR(bwire, swire) /\ WW!WR(Append(bwire, x), swire') BY <1>1 DEF WRel
<1>3. ASSUME Sq(swire') PROVE Len(swire') = Len(swire) + 1
  <2>1. /\ WWC!IsSeq(bwire) /\ WWC!IsSeq(swire) /\ WWC!IsSeq(swire')
        /\ WWC!WR(bwire, swire) /\ WWC!WR(Append(bwire, x), swire')
    BY <1>0, <1>2, <1>3, WWBridge
  <2>2. x.tag = "reg" OBVIOUS
  <2>. QED BY <2>1, <2>2, WWC!WRAppCount
<1>4. Len(swire) \in Nat BY <1>0, SqIs, WW!SeqFacts
<1>5. CASE Sm!FlushImp
  <2>. DEFINE y == [tag |-> "imp", json |-> Sm!ImpJ(Head(simp))]
  <2>1. swire' = Append(swire, y) BY <1>5, Sm!FlushImpQ
  <2>2. /\ WWC!IsSeq(bwire) /\ WWC!IsSeq(swire)
        /\ WWC!WR(Append(bwire, x), Append(swire, y))
    BY <1>0, <1>2, <2>1, WWBridge
  <2>3. y.tag = x.tag BY <2>2, WWC!WRAppLast
  <2>. QED BY <2>3
<1>6. CASE Sm!FlushReg BY <1>6 DEF SOwes, Sm!FlushReg
<1>7. CASE Sm!BeginRow
  <2>1. swire # <<>> /\ swire' = Tail(swire) BY <1>7, Sm!BeginRowQ
  <2>2. Sq(swire') /\ Len(swire') = Len(swire) - 1 BY <1>0, <2>1, SqIs, WW!SeqFacts
  <2>. QED BY <1>3, <1>4, <2>2
<1>8. CASE swire' = swire BY <1>0, <1>3, <1>4, <1>8
<1>. QED BY <1>5, <1>6, <1>7, <1>8, SmWire

====
