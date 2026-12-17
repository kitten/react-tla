---- MODULE FlightTransportConcrete ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
EXTENDS FlightTransportPair

CONSTANT Focus
VARIABLES first, second
concreteVars == <<pairVars, first, second>>

\* The same captured FIFO ends in C or E. Both cuts omit exactly its
\* terminal. "late" lets EOF error the queued units before the first read.
Schedules == {"early", "late", "full"}
ConcreteInit ==
  /\ PairInit
  /\ first \in Schedules
  /\ second \in Schedules
  /\ Focus = "all" \/ (first = "late" /\ second = "early")

Schedule == IF left.transport = "open" THEN first ELSE second
PaidOrSettled == ServicedCount = ReadLimit \/ streamAnswer # "none"
Finished == AtCut /\ streamEffect # "none" /\ PaidOrSettled
ReadOne == IF streamDemand THEN ServeStream ELSE DemandStream
ReadBeforeEnd == Schedule # "late"

\* Restrict Run to a single serialization of the observed actions. Receive
\* and apply both units, then vary which side of EOF services the reads.
Scheduled ==
  CASE received < Full - 1 -> Receive
    [] ~granted -> Grant
    [] ordinaryAnswer = "none" -> IF ordinaryDemand THEN ServeOrdinary ELSE DemandOrdinary
    [] applied < Len(Units) -> ApplyUnit
    [] ReadBeforeEnd /\ consumed < Len(Units) /\ ~PaidOrSettled -> ReadOne
    [] Schedule = "full" /\ received < Full -> Receive
    [] ~AtCut -> End
    [] streamEffect = "none" -> ApplyTerminal
    [] OTHER -> ReadOne

ScheduledStep ==
  /\ UNCHANGED <<first, second>>
  /\ IF Finished THEN SaveAndRestart
     ELSE Scheduled /\ UNCHANGED <<program, left>> /\ Run

Compared == left.transport # "open" /\ Finished
Result == Verdict(left, Snapshot)

\* The final trace entry must match both completed observations. Before
\* ServeStream, the effect may already be visible with its answer still owed.
ObservePair == Compared /\ UNCHANGED concreteVars
ConcreteNext == ScheduledStep \/ ObservePair
Spec == ConcreteInit /\ [][ConcreteNext]_concreteVars

\* Receipt and the read limit determine the expected caller observations
\* independently of the transition path. An error clears the unread queue.
Expected(s) ==
  LET n == IF s = "late" THEN 0 ELSE IF ReadLimit = 1 THEN 1 ELSE 2
  IN [receipt |-> IF s = "full" THEN Full ELSE Full - 1,
      transport |-> IF s = "full" THEN "complete" ELSE "interrupted",
      consumedCut |-> n, units |-> Prefix(n), ordinary |-> "ordinary",
      answer |-> IF n = ReadLimit THEN "none"
                 ELSE IF s = "full" THEN terminal ELSE "interruption"]

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
Refinement ==
  /\ ProgramCertificate /\ ComparisonCertificate
  /\ ReceiptAndEffects /\ OrdinaryCertificate /\ StreamCertificate
  /\ (left.transport # "open" => left = Expected(first))
  /\ (Finished => Snapshot = Expected(Schedule))

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
UnpaidThree ==
  Compared /\ program = 3 => (Result = "unpaid") = ("late" \in {first, second})

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
LoopSplit ==
  Compared /\ program = 0 => (Result = "equal") = (first = second)

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
AnswerSplit ==
  Compared /\ program = 1 /\ {first, second} = {"late", "early"} =>
    Result = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
PrefixSplit ==
  Compared /\ program = 0 /\ {first, second} = {"late", "early"} =>
    left.answer = streamAnswer /\ left.units # items /\ Result = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
TerminalSplit ==
  Compared /\ program \in {0, 3} /\ {first, second} = {"early", "full"} =>
    left.units = items /\ left.answer # streamAnswer /\ Result = "different"

\* @ref LLP 0262#b5 @invariant INV-CONCRETE
ShortAgrees ==
  Compared /\ program \in {1, 2} /\ "late" \notin {first, second} => Result = "equal"
====
