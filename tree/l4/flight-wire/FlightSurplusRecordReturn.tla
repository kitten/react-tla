------------------------- MODULE FlightSurplusRecordReturn ------------------------
\* LLP 0155 B11: the producer, transport and decoder steps of
\* FlightRecordReturnDemand (LLP 0153: a record return through the writer
\* row U with return definitions) composed with the client of
\* FlightSurplusClient and a program of at most Calls next() calls, as
\* FlightSurplusReturn. The text return of LLP 0154 is FlightSurplusTextReturn.
\* B18 also checks the inline (RetP = 0) record writer at one finite profile.
EXTENDS FlightSurplusRecordRelation

ASSUME ~RetText

\* The witness that ExcludeWitness excludes; each witness mutant names one.
CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "ref", RefHasDefs <- (RetP > 0), K <- Calls,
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
   return writer with definitions and K = Calls: the return definition
   rows are stutters and the writer row is the URow step.
   @ref LLP 0155#b11 *)
SurplusRefines == SC!SN!Spec

(* The relation of the induction of LLP 0155 B12: the transport and read
   point clauses of LLP 0153 B13 and the client clauses.
   @ref LLP 0155#b12 *)
SurplusRelation == ZRel

(* @ref LLP 0155#b11 *)
DispatchReady == ~qbad

(* @ref LLP 0155#b11 *)
MappedLaws ==
  /\ SC!SN!CursorLaw /\ SC!SN!SharpCursor /\ SC!SN!SurplusSplit /\ SC!SN!OutcomeLaw
  /\ SC!SN!OnlyTerminalReadsWriter /\ SC!SN!DistinctSites /\ SC!SN!WriterObject
  /\ SC!SN!WriteOnce
  /\ SC!SN!WakeReady /\ SC!SN!CloseMicrostep

(* The record writer makes the object of chunk U when the terminal cell
   initializes it. The writer kind is a constant of the client, matched to
   the family by LLP 0153 B4, not read from the rows.
   @ref LLP 0155#b11 *)
WriterObjectMade == qwst = "init" => qwobj # 0

(* @ref LLP 0155#b11 *)
ExcludeWitness == SC!SN!ExcludeWitness
=============================================================================
