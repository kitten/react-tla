------------------------ MODULE FlightLongFieldsTransport ------------------------
EXTENDS FlightRecordReturnDemand
ASSUME ~RetText /\ NItems = 1 /\ Recs = {}
ASSUME RetP \in {1, 2} /\ Want = 0

\* Want = 0 disables Consume. Distribute JobNext for per-action coverage.
CheckStartRender == Lift(StartRender /\ ~InJob)
CheckCall == Lift(Call /\ ~InJob)
CheckRootRow == Lift(RootRow /\ ~InJob)
CheckPush == Lift(Push)
CheckPipe == Lift(Pipe /\ ~InJob)
CheckBegin == Lift(Begin /\ ~InJob)
CheckHintEntry == Lift(HintEntry /\ ~InJob)
CheckHintDone == Lift(HintDone /\ ~InJob)
CheckRegEntry == Lift(RegEntry /\ ~InJob)
CheckRegDone == Lift(RegDone /\ ~InJob)
CheckEnd == Lift(End /\ ~InJob)
CheckDrain == Lift(Drain /\ ~InJob)
CheckRead == Lift(Read)
TransportNext ==
  \/ CheckStartRender
  \/ CheckCall
  \/ CheckRootRow
  \/ CheckPush
  \/ CheckPipe
  \/ CheckBegin
  \/ CheckHintEntry
  \/ CheckHintDone
  \/ CheckRegEntry
  \/ CheckRegDone
  \/ CheckEnd
  \/ CheckDrain
  \/ CheckRead
TransportSafety == DInit /\ [][TransportNext]_dvars
TransportFair == TransportSafety /\ Service

\* @ref LLP 0149#b11 @invariant INV-LONGDEFINITIONCHAIN
DefinitionChain ==
  /\ QD!QIdsMonotone /\ QD!QReturnRefs /\ QD!QDebit
  /\ U = 2 /\ Writer = 4 + RetP /\ Done = 5 + RetP
  /\ CRow(3).k = "V" /\ CRow(3).id = 1
  /\ CRow(Writer).id = 2 /\ CRow(Done).id = 1
  /\ \A j \in 1 .. RetP : CRow(3 + j).id = 2 + j /\ CRow(3 + j).k = "T"

\* @ref LLP 0149#b11 @invariant INV-LONGREADYCHAIN
ReadyChain == QMWriterReady /\ QMDefsReady /\ QMDoneCell

\* @ref LLP 0149#b12
TransportDone == <>(closed /\ rd = Len(wire) /\ disp = Cert /\ dec = [i \in 1 .. Done |-> i])
==================================================================================
