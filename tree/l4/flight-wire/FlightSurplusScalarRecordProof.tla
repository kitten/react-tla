---- MODULE FlightSurplusScalarRecordProof ----
EXTENDS FlightSurplusRecordClientProof

SCP == INSTANCE FlightSurplusClientLaws WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "ref", RefHasDefs <- FALSE, K <- Calls,
        WitnessKind <- CWitness

ScalarInit == DInit /\ SCP!QInit
ScalarLift(Act) == Act /\ (rd' # rd => SCP!Idle) /\ SCP!DispatchStep
ScalarNext == ScalarLift(DNext) \/ (SCP!ClientNext /\ UNCHANGED dvars)
ScalarSpec == ScalarInit /\ [][ScalarNext]_zvars

ScalarHyp ==
  /\ ~RetText /\ RetP = 0 /\ Calls \in Nat
  /\ NReg = QNReg /\ RPair = QRPair /\ NRoot = 2

THEOREM ScalarDemand == ScalarSpec => DSpec
<1>1 ScalarInit => DInit BY DEF ScalarInit
<1>2 [ScalarNext]_zvars => [DNext]_dvars BY DEF ScalarNext, ScalarLift, zvars
<1> QED BY <1>1, <1>2, PTL DEF ScalarSpec, DSpec

LEMMA DemandNonRead == DNext => Read \/ dec' = dec
BY NonReadFrame DEF DNext, Lift, vars

\* An actual dispatch, not an assumed client input. The same submission
\* word bounds both decoder prefixes because Read leaves NSub unchanged.
THEOREM ScalarDispatchInput == ASSUME ScalarHyp, TextInv, TextInv', TR!TOK(sub, NSub),
         ScalarLift(DNext), Len(dec') = Len(dec) + 1
  PROVE SCP!Input
<1>0 /\ DNext /\ SCP!DispatchStep /\ (rd' # rd => SCP!Idle) BY DEF ScalarLift
<1>1 dec' # dec BY DEF TR!TOK, TR!ReadOK
<1>2 Read BY <1>0, <1>1, DemandNonRead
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
<1>7 r \in SCP!RowT /\ J!WordNextOn(d, r)
  BY <1>6, J!DispatchNext DEF TextInv, J!RowT, SCP!RowT
<1>8 SCP!WordNext(r)
  <2>1 SCP!SRows = J!ItemsOf(d) BY DEF SCP!SRows, J!ItemsOf, SCP!IsItemRow, J!IsItemRow
  <2>2 SCP!WRefsOKIn(d, r) = J!WRefsOKIn(d, r)
    BY DEF ScalarHyp, SCP!WRefsOKIn, J!WRefsOKIn
  <2> QED BY <1>7, <2>1, <2>2 DEF ScalarHyp, SCP!WordNext, J!WordNextOn,
    SCP!HasK, J!HasK
<1>9 SCP!Idle /\ SCP!DispatchStep
  BY <1>0, <1>3
<1> QED BY <1>6, <1>7, <1>8, <1>9 DEF SCP!Input

THEOREM ScalarClientStep == ASSUME ScalarHyp, TextInv, TextInv', TR!TOK(sub, NSub),
                                  [ScalarNext]_zvars
  PROVE [SCP!CNext]_SCP!cvars
<1>1 CASE UNCHANGED zvars
  <2>1 dec' = dec /\ UNCHANGED qvars BY <1>1 DEF zvars, dvars, vars
  <2> QED BY <2>1 DEF SCP!cvars, SCP!qvars, qvars, CRows
<1>2 CASE SCP!ClientNext /\ UNCHANGED dvars
  BY <1>2 DEF dvars, vars, CRows, SCP!CNext
<1>3 CASE ScalarLift(DNext)
  <2>1 Len(dec') = Len(dec) + 1 \/ dec' = dec
    <3>1 dec \in Seq(Nat) BY DEF TR!TOK, TR!ReadOK
    <3>2 Read \/ dec' = dec BY <1>3, DemandNonRead DEF ScalarLift
    <3>3 Read => (dec' = dec \/ \E k \in Nat : dec' = Append(dec, k)) BY ReadFrame
    <3> QED BY <3>1, <3>2, <3>3
  <2>2 CASE Len(dec') = Len(dec) + 1
    BY <1>3, <2>2, ScalarDispatchInput DEF SCP!CNext
  <2>3 CASE dec' = dec
    <3>1 CRows(dec)' = CRows(dec) BY <2>3 DEF CRows
    <3>2 SCP!DispatchStep BY <1>3 DEF ScalarLift
    <3>3 Len(CRows(dec)) \in Nat BY DEF TextInv, J!InvOf
    <3>4 Len(CRows(dec)') # Len(CRows(dec)) + 1 BY <3>1, <3>3
    <3>5 UNCHANGED qvars BY <3>2, <3>4 DEF SCP!DispatchStep, SCP!qvars, qvars
    <3> QED BY <2>3, <3>5 DEF SCP!cvars, SCP!qvars, qvars, CRows
  <2> QED BY <2>1, <2>2, <2>3
<1> QED BY <1>1, <1>2, <1>3 DEF ScalarNext

THEOREM ScalarClientSpec == ASSUME ScalarHyp PROVE ScalarSpec => SCP!CSpec
<1>1 ScalarInit => SCP!CInit BY DEF ScalarInit, DInit, Init, SCP!CInit, SCP!QInit, CRows
<1>2 ScalarSpec => []TextInv BY ScalarDemand, ScalarJoined, PTL DEF ScalarHyp
<1>3 ScalarSpec => []TR!TOK(sub, NSub) BY ScalarDemand, DemandCore, LiveBinding
<1>4 TextInv /\ TextInv' /\ TR!TOK(sub, NSub) /\ [ScalarNext]_zvars => [SCP!CNext]_SCP!cvars
  BY ScalarClientStep
<1> QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF ScalarSpec, SCP!CSpec

\* The first concrete parse of that row reads just U and allocates
\* a writer object distinct from the result object.
THEOREM ScalarFirstParse == ASSUME ScalarHyp, RetStart \in Nat, RetStart >= 3,
  qwrefs = {}, qwst = "resolved", qobjs \in Nat, SCP!Parse(CRow(Done))
  PROVE /\ SCP!RdOf(CRow(Done)) = {U}
        /\ SCP!NewObjs(CRow(Done)) = 2
        /\ qwst' = "init" /\ qwobj' = qobjs + 2 /\ qwobj' # qobjs + 1
<1>1 CRow(Done) = ER!Row(ER!Stream, "C", {U}, RObj, 1)
  BY ScalarRows DEF ScalarHyp
<1>2 CRow(Done).k = "C" /\ CRow(Done).refs = {U}
  BY <1>1 DEF ER!Row
<1>3 SCP!RdOf(CRow(Done)) = {U} BY <1>2 DEF SCP!RdOf
<1>4 SCP!WObj(CRow(Done)) BY <1>2 DEF SCP!WObj
<1>5 qwst' = "init" /\ qwobj' = qobjs + 2 BY <1>2, <1>4 DEF SCP!Parse
<1> QED BY <1>3, <1>4, <1>5 DEF SCP!NewObjs

\* Both the dispatched row and the abstract terminal read name only U.
\* Making the writer object is independent of the absence of definitions.
THEOREM ScalarClientLaws == ASSUME ScalarHyp, RetStart \in Nat, RetStart >= 3
  PROVE /\ SCP!SN!MakesObj /\ SCP!SN!Reads(SCP!SN!Term) = {SCP!SN!UChunk}
        /\ CRow(Writer) = ER!Row(U, "W", {}, RObj, 1)
        /\ CRow(Done) = ER!Row(ER!Stream, "C", {U}, RObj, 1)
        /\ (ScalarSpec => SCP!SN!Spec /\ []SCP!SNP!ProvedLaws)
<1>1 SCP!ClientConsts BY JobCount DEF SCP!ClientConsts, ScalarHyp, RecItems
<1>2 ScalarSpec => SCP!CSpec BY ScalarClientSpec
<1>3 SCP!CSpec => SCP!SN!Spec /\ []SCP!SNP!ProvedLaws BY <1>1, SCP!ClientRefines, SCP!ClientLaws
<1>4 /\ J!SN!MakesObj /\ J!SN!Reads(J!SN!Term) = {J!SN!UChunk}
     /\ CRow(Writer) = ER!Row(U, "W", {}, RObj, 1)
     /\ CRow(Done) = ER!Row(ER!Stream, "C", {U}, RObj, 1)
  BY ScalarRows DEF ScalarHyp
<1>5 /\ SCP!SN!MakesObj = J!SN!MakesObj
     /\ SCP!SN!Reads(SCP!SN!Term) = J!SN!Reads(J!SN!Term)
     /\ SCP!SN!UChunk = J!SN!UChunk
  BY DEF ScalarHyp, SCP!SN!MakesObj, J!SN!MakesObj, SCP!SN!Reads, J!SN!Reads,
    SCP!SN!Term, J!SN!Term, SCP!SN!UChunk, J!SN!UChunk, SCP!SN!Undef, J!SN!Undef,
    SCP!SN!None, J!SN!None
<1> QED BY <1>2, <1>3, <1>4, <1>5
====
