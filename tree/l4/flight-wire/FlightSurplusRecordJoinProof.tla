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
\* natural return width. Width zero is outside the B6 ref word hypotheses.
\* The live record assumptions imply these hypotheses; Want = 0 is not
\* needed by this projection. TextInv here uses the ref row/layout map,
\* not the text client's CSpec or the text client-laws theorem.
THEOREM RecordJoined == ASSUME ~RetText, RetP \in Nat \ {0}, Calls \in Nat,
                              NReg = QNReg /\ RPair = QRPair, NRoot = 2
  PROVE RecordSpec => [](TextInv /\ SubSeq(CRowF, 1, NSub) = CRows(RIds(wire \o sub)))
BY RecordCore, CoreJoined, LiveSubmittedIds, RecordSubmitted, PTL
=============================================================================
