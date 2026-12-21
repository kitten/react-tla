---------------------- MODULE FlightSurplusRecordClientProof ----------------------
\* Transfer only the safety of the pinned live ref product at positive width.
\* Deleting jobs or fields shifts entry IDs and can change pressure cuts;
\* no violation-preserving finite reduction is used. RetP = 0, text
\* writers and profiles outside RecordClientHyp are not covered.
EXTENDS FlightSurplusRecordJoinProof

CP == INSTANCE FlightSurplusClientLaws WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "ref", RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness

RecordClientHyp ==
  /\ ~RetText /\ RetP \in Nat \ {0} /\ Calls \in Nat /\ Want = 0
  /\ NReg = QNReg /\ RPair = QRPair /\ NRoot = 2

LEMMA NonReadFrame == JobNext => Read \/ dec' = dec
BY DEF JobNext, Next, StartRender, Call, RootRow, Push, Pipe, Begin,
  HintEntry, HintDone, RegEntry, RegDone, End, Drain

LEMMA ReadFrame == ASSUME Read, TR!TOK(sub, NSub)
  PROVE /\ NSub' = NSub /\ rd' # rd
        /\ (dec' = dec \/ \E k \in Nat : dec' = Append(dec, k))
<1>1 wire' = wire /\ sub' = sub BY DEF Read, FlushVars
<1>2 NSub' = NSub BY <1>1 DEF NSub
<1>3 rd \in 0 .. Len(wire) /\ rd < Len(wire) /\ wire \in Seq(TR!Chunk)
  BY DEF Read, TR!TOK, TR!ReadOK
<1>4 wire[rd + 1][2] \in Nat BY <1>3 DEF TR!Chunk
<1>5 rd' # rd BY <1>3 DEF Read
<1>6 dec' = dec \/ \E k \in Nat : dec' = Append(dec, k)
  BY <1>4 DEF Read
<1> QED BY <1>2, <1>5, <1>6

LEMMA RowsLen == ASSUME NEW ids0 \in Seq(Nat) PROVE Len(CRows(ids0)) = Len(ids0)
<1>1 CRows(ids0) \in [1 .. Len(ids0) -> {CRow(k) : k \in Nat}] BY DEF CRows
<1> QED BY <1>1

LEMMA SameDispatch == RC!DispatchStep = CP!DispatchStep
BY DEF RC!DispatchStep, CP!DispatchStep, RC!Dispatch, CP!Dispatch, RC!qvars, CP!qvars,
  RC!Fill, CP!Fill, RC!After, CP!After, RC!Pending, CP!Pending, RC!NoRow, CP!NoRow,
  RC!InitCell, CP!InitCell, RC!RdOf, CP!RdOf, RC!NewObjs, CP!NewObjs,
  RC!WObj, CP!WObj, RC!Parse, CP!Parse

\* The exact input branch of the live ref product. The post-state prefix
\* bounds the new row by the same submitted word (Read preserves NSub);
\* the dispatch can only be a Read, so the lift supplies Idle.
THEOREM RecordDispatchInput == ASSUME RecordClientHyp, TextInv, TextInv', TR!TOK(sub, NSub),
         RecordLift(JobNext), Len(dec') = Len(dec) + 1
  PROVE CP!Input
<1>0 /\ JobNext /\ RC!DispatchStep /\ (rd' # rd => RC!Idle) BY DEF RecordLift
<1>1 dec' # dec BY DEF TR!TOK, TR!ReadOK
<1>2 Read BY <1>0, <1>1, NonReadFrame
<1>3 /\ NSub' = NSub /\ rd' # rd /\ \E k \in Nat : dec' = Append(dec, k)
  BY <1>1, <1>2, ReadFrame
<1>4 dec \in Seq(Nat) /\ dec' \in Seq(Nat)
  BY <1>3 DEF TR!TOK, TR!ReadOK
<1> DEFINE s == SubSeq(CRowF, 1, NSub)
           d == CRows(dec)
           e == CRows(dec')
           r == s[Len(d) + 1]
<1>5 /\ d \in Seq(J!RowT) /\ e \in Seq(J!RowT)
     /\ Len(e) <= Len(s) /\ e = SubSeq(s, 1, Len(e))
     /\ s \in Seq(J!RowT) /\ d = SubSeq(s, 1, Len(d))
  BY <1>3 DEF TextInv, J!InvOf
<1>6 Len(d) < Len(s) /\ Len(e) = Len(d) + 1 /\ e = Append(d, r)
  BY <1>4, <1>5, RowsLen, J!SubSeqNext
<1>7 r \in CP!RowT /\ J!WordNextOn(d, r)
  BY <1>6, J!DispatchNext DEF TextInv, J!RowT, CP!RowT
<1>8 CP!WordNext(r)
  <2>1 CP!SRows = J!ItemsOf(d) BY DEF CP!SRows, J!ItemsOf, CP!IsItemRow, J!IsItemRow
  <2>2 CP!WRefsOKIn(d, r) = J!WRefsOKIn(d, r)
    BY DEF RecordClientHyp, CP!WRefsOKIn, J!WRefsOKIn
  <2> QED BY <1>7, <2>1, <2>2 DEF RecordClientHyp, CP!WordNext, J!WordNextOn,
    CP!HasK, J!HasK
<1>9 CP!Idle /\ CP!DispatchStep
  BY <1>0, <1>3, SameDispatch DEF RC!Idle, CP!Idle
<1> QED BY <1>6, <1>7, <1>8, <1>9 DEF CP!Input

THEOREM RecordClientStep == ASSUME RecordClientHyp, TextInv, TextInv', TR!TOK(sub, NSub),
                                 [RecordNext]_zvars
  PROVE [CP!CNext]_CP!cvars
<1>1 CASE UNCHANGED zvars
  <2>1 dec' = dec /\ UNCHANGED qvars BY <1>1 DEF zvars, dvars, vars
  <2> QED BY <2>1 DEF CP!cvars, CP!qvars, qvars, CRows
<1>2 CASE RC!ClientNext /\ UNCHANGED dvars
  <2>1 dec' = dec BY <1>2 DEF dvars, vars
  <2>2 CP!ClientNext
    BY <1>2 DEF RC!ClientNext, CP!ClientNext, RC!QCall, CP!QCall,
      RC!ProgramRuns, CP!ProgramRuns, RC!Finished, CP!Finished, RC!Site, CP!Site,
      RC!Pending, CP!Pending, RC!NoRow, CP!NoRow, RC!QThen, CP!QThen,
      RC!QLoop, CP!QLoop, RC!UndefRow, CP!UndefRow, RC!QEndWake, CP!QEndWake,
      RC!Fill, CP!Fill, RC!InitCell, CP!InitCell, RC!RdOf, CP!RdOf, RC!WObj, CP!WObj,
      RC!NewObjs, CP!NewObjs, RC!Parse, CP!Parse
  <2> QED BY <2>1, <2>2 DEF CP!CNext
<1>3 CASE RecordLift(JobNext)
  <2>1 Len(dec') = Len(dec) + 1 \/ dec' = dec
    <3>1 dec \in Seq(Nat) BY DEF TR!TOK, TR!ReadOK
    <3>2 Read \/ dec' = dec BY <1>3, NonReadFrame DEF RecordLift
    <3>3 Read => (dec' = dec \/ \E k \in Nat : dec' = Append(dec, k)) BY ReadFrame
    <3> QED BY <3>1, <3>2, <3>3
  <2>2 CASE Len(dec') = Len(dec) + 1
    BY <1>3, <2>2, RecordDispatchInput DEF CP!CNext
  <2>3 CASE dec' = dec
    <3>1 CRows(dec)' = CRows(dec) BY <2>3 DEF CRows
    <3>2 RC!DispatchStep BY <1>3 DEF RecordLift
    <3>3 Len(CRows(dec)) \in Nat BY DEF TextInv, J!InvOf
    <3>4 Len(CRows(dec)') # Len(CRows(dec)) + 1 BY <3>1, <3>3
    <3>5 UNCHANGED qvars BY <3>2, <3>4 DEF RC!DispatchStep, RC!qvars, qvars
    <3> QED BY <2>3, <3>5 DEF CP!cvars, CP!qvars, qvars, CRows
  <2> QED BY <2>1, <2>2, <2>3
<1> QED BY <1>1, <1>2, <1>3 DEF RecordNext

THEOREM RecordClientSpec == ASSUME RecordClientHyp PROVE RecordSpec => CP!CSpec
<1>1 RecordInit => CP!CInit BY DEF RecordInit, DInit, Init, CP!CInit, RC!QInit, CP!QInit, CRows
<1>2 RecordSpec => []TextInv BY RecordJoined, PTL DEF RecordClientHyp
<1>3 RecordSpec => []TR!TOK(sub, NSub) BY RecordCore, LiveBinding
<1>4 TextInv /\ TextInv' /\ TR!TOK(sub, NSub) /\ [RecordNext]_zvars => [CP!CNext]_CP!cvars
  BY RecordClientStep
<1> QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF RecordSpec, CP!CSpec

MappedLaws ==
  /\ RC!SN!CursorLaw /\ RC!SN!SharpCursor /\ RC!SN!SurplusSplit /\ RC!SN!OutcomeLaw
  /\ RC!SN!OnlyTerminalReadsWriter /\ RC!SN!DistinctSites /\ RC!SN!WriterObject
  /\ RC!SN!WriteOnce
  /\ RC!SN!WakeReady /\ RC!SN!CloseMicrostep

LEMMA SameImage == RC!SN!Spec <=> CP!SN!Spec
  BY DEF RC!SN!vars, CP!SN!vars, RC!SN!None, CP!SN!None, RC!SN!Term, CP!SN!Term, RC!SN!Undef, CP!SN!Undef,
         RC!SN!Item, CP!SN!Item, RC!SN!UChunk, CP!SN!UChunk, RC!SN!Min, CP!SN!Min, RC!SN!Max, CP!SN!Max,
         RC!SN!Expected, CP!SN!Expected, RC!SN!Reads, CP!SN!Reads, RC!SN!IsText, CP!SN!IsText,
         RC!SN!ReadsU, CP!SN!ReadsU, RC!SN!MakesObj, CP!SN!MakesObj, RC!SN!NewObjs, CP!SN!NewObjs,
         RC!SN!InitU, CP!SN!InitU, RC!SN!Inited, CP!SN!Inited, RC!SN!Fill, CP!SN!Fill, RC!SN!After, CP!SN!After,
         RC!SN!Init, CP!SN!Init, RC!SN!ProgramRuns, CP!SN!ProgramRuns, RC!SN!Finished, CP!SN!Finished,
         RC!SN!Site, CP!SN!Site, RC!SN!Row, CP!SN!Row, RC!SN!URow, CP!SN!URow, RC!SN!Close, CP!SN!Close,
         RC!SN!Loop, CP!SN!Loop, RC!SN!EndWake, CP!SN!EndWake, RC!SN!Call, CP!SN!Call, RC!SN!Then, CP!SN!Then,
         RC!SN!Next, CP!SN!Next, RC!SN!Spec, CP!SN!Spec,
         RC!SBuf, CP!SBuf, RC!SRows, CP!SRows, RC!SUSt, CP!SUSt,
         RC!Pay, CP!Pay, RC!Rd, CP!Rd, RC!IsItemRow, CP!IsItemRow

LEMMA SameLaws == MappedLaws = CP!SNP!ProvedLaws
BY DEF MappedLaws, CP!SNP!ProvedLaws,
  RC!SN!CursorLaw, CP!SNP!CursorLaw, RC!SN!SharpCursor, CP!SNP!SharpCursor,
  RC!SN!SurplusSplit, CP!SNP!SurplusSplit, RC!SN!OutcomeLaw, CP!SNP!OutcomeLaw,
  RC!SN!OnlyTerminalReadsWriter, CP!SNP!OnlyTerminalReadsWriter,
  RC!SN!DistinctSites, CP!SNP!DistinctSites, RC!SN!WriterObject, CP!SNP!WriterObject,
  RC!SN!WriteOnce, CP!SNP!WriteOnce, RC!SN!WakeReady, CP!SNP!WakeReady,
  RC!SN!CloseMicrostep, CP!SNP!CloseMicrostep,
  RC!SN!Min, CP!SNP!Min, RC!SN!Max, CP!SNP!Max, RC!SN!None, CP!SNP!None,
  RC!SN!Expected, CP!SNP!Expected, RC!SN!Item, CP!SNP!Item, RC!SN!Out, CP!SNP!Out,
  RC!SN!Term, CP!SNP!Term, RC!SN!Undef, CP!SNP!Undef, RC!SN!UChunk, CP!SNP!UChunk,
  RC!SBuf, CP!SBuf, RC!SRows, CP!SRows, RC!SUSt, CP!SUSt,
  RC!Pay, CP!Pay, RC!Rd, CP!Rd, RC!IsItemRow, CP!IsItemRow

THEOREM RecordClientLaws == ASSUME RecordClientHyp PROVE RecordSpec => RC!SN!Spec /\ []MappedLaws
<1>1 CP!ClientConsts BY JobCount DEF CP!ClientConsts, RecordClientHyp, RecItems
<1>2 RecordSpec => CP!CSpec BY RecordClientSpec
<1>3 CP!CSpec => CP!SN!Spec /\ []CP!SNP!ProvedLaws BY <1>1, CP!ClientRefines, CP!ClientLaws
<1>4 RecordSpec => RC!SN!Spec BY <1>2, <1>3, SameImage
<1>5 CP!SNP!ProvedLaws => MappedLaws BY SameLaws
<1>6 RecordSpec => []MappedLaws BY <1>2, <1>3, <1>5, PTL
<1> QED BY <1>4, <1>6
=============================================================================
