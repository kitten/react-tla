-------------------------- MODULE FlightSurplusTextReturn --------------------------
\* LLP 0155 B12: the producer, transport and decoder steps of
\* FlightRecordReturnDemand with RetText (LLP 0154: a long text return
\* through the text pair at U + 1, the writer row U and C) composed with the
\* client of FlightSurplusClient and a program of at most Calls next()
\* calls, as FlightSurplusRecordReturn. The client has the text writer kind:
\* the terminal parse reads chunk U and the text chunk, and makes no object
\* for the return value. A pass covers only the finite profiles.
EXTENDS FlightSurplusRecordRelation

ASSUME RetText /\ RetP = 1

\* The writer kind of the client; a fault mutant names another.
WriterKind == "text"
\* The witness that ExcludeWitness excludes; each witness mutant names one.
CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- WriterKind, RefHasDefs <- TRUE, K <- Calls,
        WitnessKind <- CWitness

CInit == DInit /\ SC!QInit
\* A producer, transport or decoder step of FlightRecordReturnDemand, with
\* its own client unchanged. A Read waits until no client step runs, and
\* the client dispatches the row that it appends.
CLift(Act) == Act /\ UNCHANGED cvars /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep
CNext == CLift(JobNext) \/ (SC!ClientNext /\ UNCHANGED dvars)
CSpec == CInit /\ [][CNext]_zvars

(* Under the mapping SC!SN, every behaviour of the composition is a
   behaviour of FlightSurplusNext with M = NItems, its record items, the
   text writer and K = Calls: the text pair is a stutter and the writer
   row is the URow step.
   @ref LLP 0155#b12 *)
SurplusRefines == SC!SN!Spec

(* The relation of the induction of LLP 0155 B12: the transport and read
   point clauses of LLP 0153 B13 and the client clauses.
   @ref LLP 0155#b12 *)
SurplusRelation == ZRel

(* @ref LLP 0155#b12 *)
DispatchReady == ~qbad

(* @ref LLP 0155#b12 *)
MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep

(* Only the terminal cell reads the text chunk, and when it does the text
   pair and the writer row are dispatched, chunk U is initialized and no
   object was made for the return value. The text chunk is never read
   before C is dispatched.
   @ref LLP 0155#b12 *)
TextTerminalOnly ==
  /\ qwobj = 0
  /\ \A i \in 1 .. Len(qbuf) :
       qbuf[i].rd \cap RetIdSet # {} =>
         /\ i = NItems + 1 /\ qbuf[i].row.k = "C" /\ qlatch
         /\ RetIdSet \subseteq qdefs /\ qwrefs = RetIdSet /\ qwst = "init"

(* @ref LLP 0155#b12 *)
ExcludeWitness == SC!SN!ExcludeWitness
=============================================================================
