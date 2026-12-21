----------------------- MODULE FlightSurplusTextJoinProof -----------------------
\* LLP 0176 B9: apply the live join to the projected text composition.
EXTENDS FlightSurplusTextProjectionProof

JP == INSTANCE FlightYieldJobsProof
\* The join uses InvOf on explicit arguments, not the producer state variables.
J == INSTANCE FlightSurplusLiveJoinProof WITH
       M <- NItems, Recs <- RecItems, Ret <- IF RetText THEN "text" ELSE "ref",
       RefHasDefs <- (RetP # 0),
       K <- Calls, WitnessKind <- CWitness, PW <- P,
       DefId <- DefId, Units <- LAMBDA k : Len(Chunks(k)),
       WR <- RetIdSet, CR <- ER!CRefs, drows <- CRows(dec),
       pw <- CRowF, pit <- 0, pwd <- FALSE, pdone <- FALSE

\* The layout/transport argument is independent of the surplus client.
\* RetText selects the row kind; only the text layout requires positive RetP.
Authored == SubSeq(CRowF, 1, reg)

\* The proposed producer state uses the live entry table and client feed.
TextInv == J!InvOf(SubSeq(CRowF, 1, NSub), J!ItAt(NSub),
                  J!WdAt(NSub), J!DnAt(NSub), CRows(dec))

THEOREM ProducerJoined == ASSUME RetP \in Nat, RetText => RetP # 0, Calls \in Nat,
                           NReg = QNReg /\ RPair = QRPair, NRoot = 2
  PROVE J!WriterConsts /\ (Spec => [](/\ TextInv /\ Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg
                     /\ J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>)))
<1>1 JP!JobLaws
  BY JobCount, JobRecs, JobOnce, JP!YieldJobs DEF JP!JobsHyp
<1>2 J!LiveRowConsts
  <2>1 J!ClientConsts BY <1>1 DEF JP!JobLaws, JP!RecItems, J!ClientConsts, RecItems, IsRec, JP!IsRec
  <2>2 \A a \in RecItems : P(a) \in Nat /\ P(a) >= 1 BY <1>1 DEF JP!JobLaws, JP!RecItems, RecItems, JP!P, P, JP!IsRec, IsRec
  <2>3 U \in Nat
    <3>1 JP!PBeforeF = PBeforeF BY DEF JP!PBeforeF, PBeforeF, JP!P, P, JP!IsRec, IsRec
    <3> QED BY <3>1, <1>1 DEF JP!JobLaws, JP!U, U, JP!PTotal, PTotal, JP!PBefore, PBefore
  <2>4 \A k \in Nat : DefId(k) = J!ER!DefId(k)
    BY DEF DefId, DefIds, Done, ER!DefId, J!ER!DefId, ER!IsItemDef, J!ER!IsItemDef,
      ER!IsItemEntry, J!ER!IsItemEntry, ER!IsOwner, J!ER!IsOwner,
      ER!ItemOf, J!ER!ItemOf, ER!ELast, J!ER!ELast, ER!RetStart, J!ER!RetStart,
      ER!EStart, J!ER!EStart, ER!Lay!ItemOf, J!ER!Lay!ItemOf,
      ER!Lay!EStart, J!ER!Lay!EStart, ER!Lay!ELast, J!ER!Lay!ELast,
      ER!Lay!EStartF, J!ER!Lay!EStartF, ER!Lay!Body, J!ER!Lay!Body,
      ER!ItemWidth, J!ER!ItemWidth, RecItems, ER!Done, ER!Writer, ER!Cardinality, J!ER!Cardinality
  <2>5 RetIdSet = J!RetIdSet /\ ER!CRefs = J!CRefs
    BY DEF RetIdSet, ER!RetIdSet, J!RetIdSet, ER!CRefs, J!CRefs
  <2> QED BY <2>1, <2>2, <2>3, <2>4, <2>5, LiveUnits DEF J!LiveRowConsts
<1>3 NReg = ER!Done BY LiveDone
<1>4 ER!Done = J!ER!Done
  BY DEF ER!Done, J!ER!Done, ER!Writer, J!ER!Writer, ER!RetStart, J!ER!RetStart,
    ER!EStart, J!ER!EStart, ER!Lay!EStart, J!ER!Lay!EStart,
    ER!Lay!EStartF, J!ER!Lay!EStartF, ER!Lay!Body, J!ER!Lay!Body,
    ER!ItemWidth, J!ER!ItemWidth, RecItems
<1>5 J!BP!RegHyp
  <2>1 J!Done \in Nat /\ J!Done >= 3 BY <1>2, J!LiveConsts, J!Shape
  <2>2 J!ER!Done = J!Done BY J!SameDone
  <2> QED BY <1>3, <1>4, <2>1, <2>2 DEF J!BP!RegHyp
<1>6 J!LB!Spec <=> Spec
  BY DEF J!LB!Spec, Spec, J!LB!Init, Init, J!LB!Next, Next, J!LB!vars, vars,
    J!LB!StartRender, StartRender, J!LB!Call, Call, J!LB!RootRow, RootRow,
    J!LB!Push, Push, J!LB!Pipe, Pipe, J!LB!Begin, Begin,
    J!LB!HintEntry, HintEntry, J!LB!HintDone, HintDone,
    J!LB!RegEntry, RegEntry, J!LB!RegDone, RegDone, J!LB!End, End,
    J!LB!Drain, Drain, J!LB!Read, Read, J!LB!QueueRow, QueueRow,
    J!LB!Entry, Entry, J!LB!Run, Run, J!LB!After, After, J!LB!Rets, Rets,
    J!LB!Width, Width, J!LB!Idle, Idle, J!LB!FlushVars, FlushVars,
    J!LB!Live, Live, J!LB!Key, Key, J!LB!Chunks, Chunks, J!LB!Bytes, Bytes,
    J!LB!Direct, Direct, J!LB!HB, HB, J!LB!PB, PB, J!LB!RB, RB,
    J!LB!Len100, Len100, J!LB!Lead, Lead
<1>7 Spec => J!BP!Spec BY <1>6, J!SameSpec
<1>8 J!BP!Spec => [](J!InvOf(SubSeq(J!LW, 1, J!LB!NSub), J!ItAt(J!LB!NSub),
                              J!WdAt(J!LB!NSub), J!DnAt(J!LB!NSub), J!DRows))
  BY <1>2, <1>3, <1>4, <1>5, J!LiveJoined
<1>9 \A k : J!ER!EntryRow(k) = ER!EntryRow(k)
  BY DEF J!ER!EntryRow, ER!EntryRow, J!ER!Row, ER!Row, J!ER!Stream, ER!Stream,
    J!ER!RObj, ER!RObj, J!ER!IsRetDef, ER!IsRetDef, J!ER!RetId, ER!RetId,
    J!ER!Writer, ER!Writer, J!ER!RetIdSet, ER!RetIdSet, J!ER!Done, ER!Done, J!ER!CRefs, ER!CRefs,
    J!ER!DefId, ER!DefId, J!ER!IsItemDef, ER!IsItemDef, J!ER!IsItemEntry, ER!IsItemEntry,
    J!ER!IsOwner, ER!IsOwner, J!ER!ItemOf, ER!ItemOf, J!ER!ELast, ER!ELast,
    J!ER!RetStart, ER!RetStart, J!ER!EStart, ER!EStart,
    J!ER!Lay!ItemOf, ER!Lay!ItemOf, J!ER!Lay!EStart, ER!Lay!EStart, J!ER!Lay!ELast, ER!Lay!ELast,
    J!ER!Lay!EStartF, ER!Lay!EStartF, J!ER!Lay!Body, ER!Lay!Body,
    J!ER!ItemWidth, ER!ItemWidth, RecItems, J!ER!Cardinality, ER!Cardinality
<1>10 J!LW = CRowF /\ J!DRows = CRows(dec)
  <2>1 J!LW = CRowF BY <1>4, <1>9 DEF J!LW, CRowF, Done
  <2>2 \A k : CRow(k) = ER!EntryRow(k) BY DEF CRow, CRowF
  <2> QED BY <2>1, <2>2, <1>9 DEF J!DRows, CRows
<1>11 J!LB!NSub = NSub BY DEF J!LB!NSub, NSub, J!LB!RIds, RIds
<1>12 J!InvOf(SubSeq(J!LW, 1, J!LB!NSub), J!ItAt(J!LB!NSub),
               J!WdAt(J!LB!NSub), J!DnAt(J!LB!NSub), J!DRows) => TextInv
  BY <1>10, <1>11 DEF TextInv
<1>13 Spec => []J!BP!QInv BY <1>5, <1>7, J!BP!BoundAlways
<1>14 J!BP!QInv /\ TR!TOK(sub, NSub) => Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg
  <2> SUFFICES ASSUME J!BP!QInv, TR!TOK(sub, NSub) PROVE Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg OBVIOUS
  <2>1 J!LB!TR!TOK(sub, NSub)
    BY DEF J!LB!TR!TOK, TR!TOK, J!LB!TR!Framed, TR!Framed, J!LB!TR!Whole, TR!Whole,
      J!LB!TR!Last, TR!Last, J!LB!TR!Bound, TR!Bound, J!LB!TR!ReadOK, TR!ReadOK,
      J!LB!TR!Chunk, TR!Chunk, J!LB!TR!Tags, TR!Tags, J!LB!TR!RegAt, TR!RegAt
  <2>2 J!BP!TR!TOK(sub, NSub) BY <2>1, J!SameLiveTOK, J!SameTOK
  <2>3 NSub <= reg /\ reg <= NReg BY <1>5, <2>2, J!BP!SubmittedBound
  <2>4 NSub \in Nat /\ reg \in Nat BY DEF TR!TOK, J!BP!QInv
  <2>5 Done = J!Done BY <1>4, J!SameDone DEF Done
  <2>6 J!Done \in Nat BY <1>2, J!LiveConsts, J!Shape
  <2> QED BY <2>3, <2>4, <2>5, <2>6 DEF QNReg
<1>15 Spec => []TR!TOK(sub, NSub) BY LiveBinding
<1>16 Done = J!ER!Done BY <1>4 DEF Done
<1>17 Done \in Nat /\ reg \in 0 .. Done =>
           J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>)
  BY <1>2, <1>10, <1>16, J!LiveWord DEF Authored, J!LW
<1>18 J!WriterConsts BY <1>2, J!LiveWord
<1> QED BY <1>18, <1>7, <1>8, <1>12, <1>13, <1>14, <1>15, <1>17, PTL
THEOREM CoreJoined == ASSUME RetP \in Nat \ {0}, Calls \in Nat,
                           NReg = QNReg /\ RPair = QRPair, NRoot = 2
  PROVE Spec => [](TextInv /\ Done \in Nat /\ NSub \in 0 .. Done)
<1>0 RetP \in Nat /\ (RetText => RetP # 0)
  OBVIOUS
<1>1 J!WriterConsts /\ (Spec => [](/\ TextInv /\ Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg
                     /\ J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>)))
  BY <1>0, ProducerJoined
<1>2 Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg => NSub \in 0 .. Done
  OBVIOUS
<1> QED BY <1>1, <1>2, PTL
THEOREM TextJoined == ASSUME RetText /\ RetP = 1, Calls \in Nat,
                            NReg = QNReg /\ RPair = QRPair,
                            NRoot = 2
  PROVE CSpec => []TextInv
BY CoreJoined, TextCore
=============================================================================
