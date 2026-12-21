-------------------- MODULE FlightSurplusYieldClientProof --------------------
\* Safety slice of FlightSurplusYield over the audited publication blocks.
EXTENDS FlightSurplusNoWriterBlocksProof

CONSTANT Want \* bound on the next() calls of the program

VARIABLES qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
          qroot, qbad, qwobj
qvars == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
           qroot, qbad, qwobj>>
cvars == <<vars, qvars>>

RecItems == {i \in 1 .. NItems : IsRec(i)}
\* The witness that ExcludeWitness excludes; each witness mutant names one.
CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "none", RefHasDefs <- TRUE, K <- Want,
        WitnessKind <- CWitness

CInit == Init /\ SC!QInit
\* A producer, transport or decoder step. A Read is input: it waits until no
\* client step runs, and the client dispatches the row that it appends.
Lift(Act) == Act /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep
CNext == Lift(BlocksNext) \/ (SC!ClientNext /\ UNCHANGED vars)
CSpec == CInit /\ [][CNext]_cvars

CP == INSTANCE FlightSurplusClientLaws WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "none", RefHasDefs <- TRUE, K <- Want,
        WitnessKind <- CWitness

\* Transport typing is distinct from the two row-prefix facts.
THEOREM PublicationProjection == CSpec => BlocksSpec
<1>1 CInit => Init BY DEF CInit
<1>2 [CNext]_cvars => [BlocksNext]_vars BY DEF CNext, Lift, cvars
<1> QED BY <1>1, <1>2, PTL DEF CSpec, BlocksSpec

THEOREM TransportAlways == CSpec => []TR!TOK(sub, NSub)
BY PublicationProjection, Projects, LiveBinding, PTL

LEMMA NonReadFrame == BlocksNext => Read \/ dec' = dec
BY DEF BlocksNext, Next, StartRender, Call, RootRow, Push, Pipe, Begin,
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
<1>1 CRows(ids0) \in [1 .. Len(ids0) -> {NW!CRow(k) : k \in Nat}] BY DEF CRows, NW!CRows
<1> QED BY <1>1

LEMMA SameDispatch == SC!DispatchStep = CP!DispatchStep
BY DEF SC!DispatchStep, CP!DispatchStep, SC!Dispatch, CP!Dispatch, SC!qvars, CP!qvars,
  SC!Fill, CP!Fill, SC!After, CP!After, SC!Pending, CP!Pending, SC!NoRow, CP!NoRow,
  SC!InitCell, CP!InitCell, SC!RdOf, CP!RdOf, SC!NewObjs, CP!NewObjs,
  SC!WObj, CP!WObj, SC!Parse, CP!Parse

\* The exact input branch of the live product, at a dispatch.
THEOREM YieldDispatchInput == ASSUME RowSafety, RowSafety', TR!TOK(sub, NSub),
         Lift(BlocksNext), Len(dec') = Len(dec) + 1
  PROVE CP!Input
<1>0 /\ BlocksNext /\ SC!DispatchStep /\ (rd' # rd => SC!Idle) BY DEF Lift
<1>1 dec' # dec BY DEF TR!TOK, TR!ReadOK
<1>2 Read BY <1>0, <1>1, NonReadFrame
<1>3 /\ NSub' = NSub /\ rd' # rd /\ \E k \in Nat : dec' = Append(dec, k)
  BY <1>1, <1>2, ReadFrame
<1>4 dec \in Seq(Nat) /\ dec' \in Seq(Nat)
  BY <1>3 DEF TR!TOK, TR!ReadOK
<1> DEFINE s == YWire
           d == CRows(dec)
           e == CRows(dec')
           r == s[Len(d) + 1]
<1>5 /\ d \in Seq(NW!LR!RowT) /\ e \in Seq(NW!LR!RowT)
     /\ Len(e) <= Len(s) /\ e = SubSeq(s, 1, Len(e))
     /\ s \in Seq(NW!LR!RowT) /\ d = SubSeq(s, 1, Len(d))
  BY <1>3 DEF RowSafety, DecRows, NW!LR!InvOf
<1>6 Len(d) < Len(s) /\ Len(e) = Len(d) + 1 /\ e = Append(d, r)
  BY <1>4, <1>5, RowsLen, NW!LR!SubSeqNext
<1>7 r \in CP!RowT /\ NW!LR!WordNextOn(d, r)
  <2>1 Len(d) \in 0 .. Len(s) - 1 BY <1>5, <1>6
  <2>2 NW!LR!Cert(s) BY DEF RowSafety, NW!LR!InvOf
  <2>3 NW!LR!WordNextOn(d, r) BY <1>5, <2>1, <2>2 DEF NW!LR!Cert
  <2>4 r \in CP!RowT BY <1>5, <2>1 DEF NW!LR!RowT, CP!RowT
  <2> QED BY <2>3, <2>4
<1>8 CP!WordNext(r)
  <2>1 CP!SRows = NW!LR!ItemsOf(d) BY DEF CP!SRows, NW!LR!ItemsOf, CP!IsItemRow, NW!LR!IsItemRow
  <2>2 CP!WRefsOKIn(d, r) = NW!LR!WRefsOKIn(d, r)
    BY DEF CP!WRefsOKIn, NW!LR!WRefsOKIn
  <2>3 RecItems = NW!RecItems BY DEF RecItems, NW!RecItems, IsRec, NW!IsRec
  <2> QED BY <1>7, <2>1, <2>2, <2>3 DEF CP!WordNext, NW!LR!WordNextOn,
    CP!HasK, NW!LR!HasK
<1>9 CP!Idle /\ CP!DispatchStep
  BY <1>0, <1>3, SameDispatch DEF SC!Idle, CP!Idle
<1> QED BY <1>6, <1>7, <1>8, <1>9 DEF CP!Input

THEOREM YieldClientStep == ASSUME RowSafety, RowSafety', TR!TOK(sub, NSub),
                                 [CNext]_cvars
  PROVE [CP!CNext]_CP!cvars
<1>1 CASE UNCHANGED cvars
  <2>1 dec' = dec /\ UNCHANGED qvars BY <1>1 DEF cvars, vars
  <2> QED BY <2>1 DEF CP!cvars, CP!qvars, qvars, CRows
<1>2 CASE SC!ClientNext /\ UNCHANGED vars
  <2>1 dec' = dec BY <1>2 DEF vars
  <2>2 CP!ClientNext
    BY <1>2 DEF SC!ClientNext, CP!ClientNext, SC!QCall, CP!QCall,
      SC!ProgramRuns, CP!ProgramRuns, SC!Finished, CP!Finished, SC!Site, CP!Site,
      SC!Pending, CP!Pending, SC!NoRow, CP!NoRow, SC!QThen, CP!QThen,
      SC!QLoop, CP!QLoop, SC!UndefRow, CP!UndefRow, SC!QEndWake, CP!QEndWake,
      SC!Fill, CP!Fill, SC!InitCell, CP!InitCell, SC!RdOf, CP!RdOf, SC!WObj, CP!WObj,
      SC!NewObjs, CP!NewObjs, SC!Parse, CP!Parse
  <2> QED BY <2>1, <2>2 DEF CP!CNext
<1>3 CASE Lift(BlocksNext)
  <2>1 Len(dec') = Len(dec) + 1 \/ dec' = dec
    <3>1 dec \in Seq(Nat) BY DEF TR!TOK, TR!ReadOK
    <3>2 Read \/ dec' = dec BY <1>3, NonReadFrame DEF Lift
    <3>3 Read => (dec' = dec \/ \E k \in Nat : dec' = Append(dec, k)) BY ReadFrame
    <3> QED BY <3>1, <3>2, <3>3
  <2>2 CASE Len(dec') = Len(dec) + 1
    BY <1>3, <2>2, YieldDispatchInput DEF CP!CNext
  <2>3 CASE dec' = dec
    <3>1 CRows(dec)' = CRows(dec) BY <2>3 DEF CRows
    <3>2 SC!DispatchStep BY <1>3 DEF Lift
    <3>3 Len(CRows(dec)) \in Nat BY DEF RowSafety, DecRows, NW!LR!InvOf
    <3>4 Len(CRows(dec)') # Len(CRows(dec)) + 1 BY <3>1, <3>3
    <3>5 UNCHANGED qvars BY <3>2, <3>4 DEF SC!DispatchStep, SC!qvars, qvars
    <3> QED BY <2>3, <3>5 DEF CP!cvars, CP!qvars, qvars, CRows
  <2> QED BY <2>1, <2>2, <2>3
<1> QED BY <1>1, <1>2, <1>3 DEF CNext

THEOREM YieldClientSpec == ASSUME LayoutHyp PROVE CSpec => CP!CSpec
<1>1 CInit => CP!CInit BY DEF CInit, Init, CP!CInit, SC!QInit, CP!QInit, CRows, NW!CRows
<1>2 CSpec => []RowSafety BY PublicationProjection, LiveRows, PTL
<1>3 CSpec => []TR!TOK(sub, NSub) BY TransportAlways
<1>4 RowSafety /\ RowSafety' /\ TR!TOK(sub, NSub) /\ [CNext]_cvars => [CP!CNext]_CP!cvars
  BY YieldClientStep
<1> QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF CSpec, CP!CSpec

MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep

LEMMA SameImage == SC!SN!Spec <=> CP!SN!Spec
  BY DEF SC!SN!vars, CP!SN!vars, SC!SN!None, CP!SN!None, SC!SN!Term, CP!SN!Term, SC!SN!Undef, CP!SN!Undef,
         SC!SN!Item, CP!SN!Item, SC!SN!UChunk, CP!SN!UChunk, SC!SN!Min, CP!SN!Min, SC!SN!Max, CP!SN!Max,
         SC!SN!Expected, CP!SN!Expected, SC!SN!Reads, CP!SN!Reads, SC!SN!IsText, CP!SN!IsText,
         SC!SN!ReadsU, CP!SN!ReadsU, SC!SN!MakesObj, CP!SN!MakesObj, SC!SN!NewObjs, CP!SN!NewObjs,
         SC!SN!InitU, CP!SN!InitU, SC!SN!Inited, CP!SN!Inited, SC!SN!Fill, CP!SN!Fill, SC!SN!After, CP!SN!After,
         SC!SN!Init, CP!SN!Init, SC!SN!ProgramRuns, CP!SN!ProgramRuns, SC!SN!Finished, CP!SN!Finished,
         SC!SN!Site, CP!SN!Site, SC!SN!Row, CP!SN!Row, SC!SN!URow, CP!SN!URow, SC!SN!Close, CP!SN!Close,
         SC!SN!Loop, CP!SN!Loop, SC!SN!EndWake, CP!SN!EndWake, SC!SN!Call, CP!SN!Call, SC!SN!Then, CP!SN!Then,
         SC!SN!Next, CP!SN!Next, SC!SN!Spec, CP!SN!Spec,
         SC!SBuf, CP!SBuf, SC!SRows, CP!SRows, SC!SUSt, CP!SUSt,
         SC!Pay, CP!Pay, SC!Rd, CP!Rd, SC!IsItemRow, CP!IsItemRow

LEMMA SameLaws == MappedLaws = CP!SNP!ProvedLaws
BY DEF MappedLaws, CP!SNP!ProvedLaws,
  SC!SN!CursorLaw, CP!SNP!CursorLaw, SC!SN!SharpCursor, CP!SNP!SharpCursor,
  SC!SN!SurplusSplit, CP!SNP!SurplusSplit, SC!SN!OutcomeLaw, CP!SNP!OutcomeLaw,
  SC!SN!OnlyTerminalReadsWriter, CP!SNP!OnlyTerminalReadsWriter,
  SC!SN!DistinctSites, CP!SNP!DistinctSites, SC!SN!WriterObject, CP!SNP!WriterObject,
  SC!SN!WriteOnce, CP!SNP!WriteOnce, SC!SN!WakeReady, CP!SNP!WakeReady,
  SC!SN!CloseMicrostep, CP!SNP!CloseMicrostep,
  SC!SN!Min, CP!SNP!Min, SC!SN!Max, CP!SNP!Max, SC!SN!None, CP!SNP!None,
  SC!SN!Expected, CP!SNP!Expected, SC!SN!Item, CP!SNP!Item, SC!SN!Out, CP!SNP!Out,
  SC!SN!Term, CP!SNP!Term, SC!SN!Undef, CP!SNP!Undef, SC!SN!UChunk, CP!SNP!UChunk,
  SC!SBuf, CP!SBuf, SC!SRows, CP!SRows, SC!SUSt, CP!SUSt,
  SC!Pay, CP!Pay, SC!Rd, CP!Rd, SC!IsItemRow, CP!IsItemRow

THEOREM YieldClientLaws == ASSUME LayoutHyp, Want \in Nat PROVE CSpec => SC!SN!Spec /\ []MappedLaws
<1>1 CP!ClientConsts BY JobCount DEF CP!ClientConsts, RecItems
<1>2 CSpec => CP!CSpec BY YieldClientSpec
<1>3 CP!CSpec => CP!SN!Spec /\ []CP!SNP!ProvedLaws BY <1>1, CP!ClientRefines, CP!ClientLaws
<1>4 CSpec => SC!SN!Spec BY <1>2, <1>3, SameImage
<1>5 CP!SNP!ProvedLaws => MappedLaws BY SameLaws
<1>6 CSpec => []MappedLaws BY <1>2, <1>3, <1>5, PTL
<1> QED BY <1>4, <1>6
=============================================================================
