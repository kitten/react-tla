---------------------- MODULE FlightSurplusRecordJoinProof ----------------------
\* The ref product's projection, reusing the record demand and layout slice.
EXTENDS FlightSurplusTextJoinProof

RC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "ref", RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness

RecordInit == DInit /\ RC!QInit
\* A producer, transport or decoder step of FlightRecordReturnDemand, with
\* its own client unchanged. A Read waits until no client step runs, and
\* the client dispatches the row that it appends.
RecordLift(Act) == Act /\ UNCHANGED cvars /\ (rd' # rd => RC!Idle) /\ RC!DispatchStep
RecordNext == RecordLift(JobNext) \/ (RC!ClientNext /\ UNCHANGED dvars)
RecordSpec == RecordInit /\ [][RecordNext]_zvars

\* Project initialization, steps and stutters of the pinned ref product.
THEOREM RecordCore == RecordSpec => Spec
<1>1 RecordInit => Init BY DEF RecordInit, DInit
<1>2 RecordNext => [Next]_vars BY DEF RecordNext, RecordLift, JobNext, dvars
<1>3 [RecordNext]_zvars => [Next]_vars BY <1>2 DEF zvars, dvars
<1> QED BY <1>1, <1>3, PTL DEF RecordSpec, Spec

\* Bind the count-indexed word to the actual submitted IDs.
THEOREM RecordSubmitted == ASSUME IdsInOrder, Done \in Nat, NSub \in 0 .. Done
  PROVE SubSeq(CRowF, 1, NSub) = CRows(RIds(wire \o sub))
<1>1 NSub \in Nat /\ Done \in Nat
  OBVIOUS
<1>2 SubSeq(CRowF, 1, NSub) = [k \in 1 .. NSub |-> ER!EntryRow(k)]
  BY <1>1, J!PrefixOf DEF CRowF
<1>3 [k \in 1 .. NSub |-> CRow(k)] = [k \in 1 .. NSub |-> ER!EntryRow(k)]
  BY DEF CRow, CRowF
<1> QED BY <1>2, <1>3 DEF CRows, IdsInOrder

\* Unlike TextJoined, this uses the ref writer and admits every positive
\* natural return width. RecordSpec pins the ref client with definitions.
\* The live record assumptions imply these hypotheses; Want = 0 is not
\* needed by this projection. TextInv here uses the ref row/layout map,
\* not the text client's CSpec or the text client-laws theorem.
THEOREM RecordJoined == ASSUME ~RetText, RetP \in Nat \ {0}, Calls \in Nat,
                              NReg = QNReg /\ RPair = QRPair, NRoot = 2
  PROVE RecordSpec => [](TextInv /\ SubSeq(CRowF, 1, NSub) = CRows(RIds(wire \o sub)))
BY RecordCore, CoreJoined, LiveSubmittedIds, RecordSubmitted, PTL

\* The scalar demand model, including Consume, needs no surplus client
\* product. Only its projection onto the producer/transport core is used.
THEOREM DemandCore == DSpec => Spec
<1>1 [DNext]_dvars => [Next]_vars BY DemandStep DEF dvars
<1> QED BY DemandInit, <1>1, PTL DEF DSpec, Spec

THEOREM AuthoredPrefix == ASSUME Done \in Nat, reg \in 0 .. Done, NSub \in 0 .. reg
  PROVE SubSeq(Authored, 1, NSub) = SubSeq(CRowF, 1, NSub)
<1>1 Authored = [k \in 1 .. reg |-> ER!EntryRow(k)] BY J!PrefixOf DEF Authored, CRowF
<1>2 SubSeq(Authored, 1, NSub) = [k \in 1 .. NSub |-> ER!EntryRow(k)] BY <1>1, J!PrefixOf
<1>3 NSub \in 0 .. Done OBVIOUS
<1> QED BY <1>2, <1>3, J!PrefixOf DEF CRowF

THEOREM ScalarRows == ASSUME ~RetText, RetP = 0, RetStart \in Nat, RetStart >= 3
  PROVE /\ J!SN!MakesObj /\ J!SN!Reads(J!SN!Term) = {J!SN!UChunk}
        /\ CRow(Writer) = ER!Row(U, "W", {}, RObj, 1)
        /\ CRow(Done) = ER!Row(ER!Stream, "C", {U}, RObj, 1)
<1>1 RetIdSet = {} /\ ER!CRefs = {U} BY DEF RetIdSet, ER!RetIdSet, ER!CRefs
<1>2 ER!Writer = ER!RetStart /\ ER!Done = ER!Writer + 1
  BY DEF ER!Writer, ER!Done, RetStart
<1>3 /\ Writer \in 3 .. Done /\ Done \in 4 .. Done
     /\ ~ER!IsRetDef(Writer) /\ ~ER!IsRetDef(Done)
  BY <1>2 DEF Writer, Done, RetStart, ER!IsRetDef
<1>4 CRow(Writer) = ER!EntryRow(Writer) /\ CRow(Done) = ER!EntryRow(Done)
  BY DEF CRow, CRowF
<1>5 CRow(Writer) = ER!Row(U, "W", {}, RObj, 1)
  BY <1>1, <1>2, <1>3, <1>4 DEF RObj, ER!RObj, Writer, ER!EntryRow, RetIdSet
<1>6 CRow(Done) = ER!Row(ER!Stream, "C", {U}, RObj, 1)
  BY <1>1, <1>2, <1>3, <1>4 DEF RObj, ER!RObj, Done, ER!EntryRow
<1>7 J!SN!MakesObj /\ J!SN!Reads(J!SN!Term) = {J!SN!UChunk}
  BY DEF J!SN!MakesObj, J!SN!Reads, J!SN!Term, J!SN!UChunk
<1> QED BY <1>5, <1>6, <1>7

\* The authored word is the registered prefix of the live entry table.
\* Submission takes a prefix of it, and decoding takes a prefix of that.
\* TextInv uses the ref row/layout map without return-definition reads.
THEOREM ScalarJoined == ASSUME ~RetText, RetP = 0, Calls \in Nat,
                              NReg = QNReg /\ RPair = QRPair, NRoot = 2
  PROVE J!WriterConsts /\ (DSpec => [](/\ TextInv
                    /\ J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>)
                    /\ SubSeq(Authored, 1, NSub) = CRows(RIds(wire \o sub))))
<1>0 RetP \in Nat /\ (RetText => RetP # 0)
  OBVIOUS
<1>a J!WriterConsts /\ (Spec => [](/\ TextInv /\ Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg
                     /\ J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>)))
  BY <1>0, ProducerJoined
<1>1 DSpec => [](/\ TextInv /\ Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg
                  /\ J!InvOf(Authored, J!ItAt(reg), J!WdAt(reg), J!DnAt(reg), <<>>))
  BY DemandCore, <1>a, PTL
<1>2 DSpec => []IdsInOrder BY DemandCore, LiveSubmittedIds, PTL
<1>3 IdsInOrder /\ Done \in Nat /\ reg \in 0 .. Done /\ NSub \in 0 .. reg =>
       SubSeq(Authored, 1, NSub) = CRows(RIds(wire \o sub))
  BY RecordSubmitted, AuthoredPrefix
<1>4 J!WriterConsts BY <1>a
<1> QED BY <1>1, <1>2, <1>3, <1>4, PTL
=============================================================================
