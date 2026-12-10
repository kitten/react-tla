---- MODULE FlightSurplusScalarRecordReturn ----
\* Scalar record return. Keep the demand actions, including its own client
\* updates, and dispatch the same decoded append to the surplus client.
EXTENDS FlightSurplusRecordRelation

ASSUME ~RetText /\ RetP = 0

CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "ref", RefHasDefs <- FALSE, K <- Calls,
        WitnessKind <- CWitness

ScalarInit == DInit /\ SC!QInit
ScalarLift(Act) == Act /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep
ScalarNext == ScalarLift(DNext) \/ (SC!ClientNext /\ UNCHANGED dvars)
ScalarSpec == ScalarInit /\ [][ScalarNext]_zvars

MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep

SurplusRefines == SC!SN!Spec
DispatchReady == ~qbad
ScalarTerminal ==
  \A i \in 1 .. Len(qbuf) :
    (qbuf[i].row.k = "C" /\ qbuf[i].st = "init") =>
      /\ qbuf[i].rd = {U}
      /\ qwst = "init" /\ qwobj # 0 /\ qwobj # qbuf[i].obj
====
