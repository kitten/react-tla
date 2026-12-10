------------------------- MODULE FlightSurplusReturn -------------------------
\* LLP 0155 B11: the producer, transport and decoder steps of
\* FlightReturnDemand (LLP 0152: a scalar return through the writer row U)
\* composed with the client of FlightSurplusClient and a program of at most
\* Calls next() calls, with Calls > NItems + 1 allowed. The bounded client
\* and consumer of FlightReturnDemand stay at their initial state (Want =
\* 0); the client of FlightSurplusClient replaces them. As in
\* FlightSurplusYield, a Read waits until no client step runs and its row
\* is dispatched in the same step. A pass covers only the finite profiles.
EXTENDS FlightReturnDemand

CONSTANT Calls \* bound on the next() calls of the program
ASSUME Calls \in Nat /\ Want = 0

VARIABLES qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
          qroot, qbad, qwobj
qvars == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
           qroot, qbad, qwobj>>
zvars == <<dvars, qvars>>

RecItems == {i \in 1 .. NItems : IsRec(i)}
\* The witness that ExcludeWitness excludes; each witness mutant names one.
CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "plain", RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness

CInit == DInit /\ SC!QInit
\* A producer, transport or decoder step of FlightReturnDemand, with its own
\* client unchanged. A Read waits until no client step runs, and the client
\* dispatches the row that it appends.
CLift(Act) == Act /\ UNCHANGED cvars /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep
CNext == CLift(JobNext) \/ (SC!ClientNext /\ UNCHANGED dvars)
CSpec == CInit /\ [][CNext]_zvars

(* Under the mapping SC!SN, every behaviour of the composition is a
   behaviour of FlightSurplusNext with M = NItems, its record items, the
   plain return writer and K = Calls: the writer row is the URow step.
   @ref LLP 0155#b11 *)
SurplusRefines == SC!SN!Spec

(* @ref LLP 0155#b11 *)
DispatchReady == ~qbad

(* @ref LLP 0155#b11 *)
MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep

(* @ref LLP 0155#b11 *)
ExcludeWitness == SC!SN!ExcludeWitness
=============================================================================
