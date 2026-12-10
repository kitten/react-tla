-------------------------- MODULE FlightSurplusYield --------------------------
\* LLP 0155 B11: the producer, transport and decoder steps of
\* FlightPublicationBlocks (LLP 0151) composed with the client of
\* FlightSurplusClient and a program of at most Want next() calls, with
\* Want > NItems + 1 allowed. The client dispatches each row that a Read
\* appends to dec, in the same step, and only when no client step runs.
\* The row word comes from the producer steps; neither side assumes it.
\* SC!SN maps the client to FlightSurplusNext. A pass covers only the
\* finite profiles.
EXTENDS FlightPublicationBlocks

CONSTANT Want \* bound on the next() calls of the program
ASSUME Want \in Nat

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

(* Under the mapping SC!SN, every behaviour of the composition is a
   behaviour of FlightSurplusNext with M = NItems, its record items, no
   return writer and K = Want: each item row and C that the producer
   pushes, the flushes submit and the decoder accepts is one Row or Close
   step, every other producer, transport and decoder step is a stutter,
   and each program and loop step is the step of the same name.
   @ref LLP 0155#b11 *)
SurplusRefines == SC!SN!Spec

(* The client dispatched only rows of the word, each definition once and
   before the parse that reads it.
   @ref LLP 0155#b11 *)
DispatchReady == ~qbad

(* The laws of FlightSurplusNext, on the mapped state.
   @ref LLP 0155#b11 *)
MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep

(* Each witness of FlightSurplusNext is reachable from the producer steps.
   @ref LLP 0155#b11 *)
ExcludeWitness == SC!SN!ExcludeWitness
=============================================================================
