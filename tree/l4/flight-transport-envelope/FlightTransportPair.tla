---- MODULE FlightTransportPair ----
EXTENDS FlightTransportEnvelope

VARIABLES program, left

pairVars == <<vars, program, left>>

\* One ordinary request and either a fixed serial read count or a loop
\* through the first terminal. Both fit within the envelope read bound.
MaxReads == Len(Units) + 1
ThroughTerminal == 0
ReadLimit == IF program = ThroughTerminal THEN MaxReads ELSE program
ServicedCount == Len(items) + IF streamAnswer = "none" THEN 0 ELSE 1

Snapshot ==
  [ receipt |-> received, transport |-> ended, consumedCut |-> consumed,
    units |-> items, answer |-> streamAnswer, ordinary |-> ordinaryAnswer ]

AtCut == ended # "open"

PairInit == Init /\ program \in ThroughTerminal..MaxReads /\ left = Snapshot

Run ==
  /\ \/ DemandStream /\ ServicedCount < ReadLimit
     \/ Receive \/ End \/ Grant \/ ApplyUnit \/ ApplyTerminal
     \/ DemandOrdinary \/ ServeStream \/ ServeOrdinary
  /\ UNCHANGED <<program, left>>

SaveAndRestart ==
  /\ left.transport = "open"
  /\ AtCut
  /\ left' = Snapshot
  /\ received' = 0
  /\ ended' = "open"
  /\ granted' = FALSE
  /\ applied' = 0
  /\ streamEffect' = "none"
  /\ failureCut' = 0
  /\ streamDemand' = FALSE
  /\ ordinaryDemand' = FALSE
  /\ consumed' = 0
  /\ items' = <<>>
  /\ streamAnswer' = "none"
  /\ ordinaryAnswer' = "none"
  /\ UNCHANGED <<program, terminal>>

Pair == PairInit /\ [][Run \/ SaveAndRestart]_pairVars

StreamResults(cut) ==
  cut.units \o (IF cut.answer = "none" THEN <<>> ELSE <<cut.answer>>)

Complete(cut) ==
  /\ cut.ordinary # "none"
  /\ IF program = ThroughTerminal THEN cut.answer # "none"
     ELSE Len(StreamResults(cut)) = program

Verdict(a, b) ==
  IF Complete(a) /\ Complete(b)
  THEN IF a.ordinary = b.ordinary /\ StreamResults(a) = StreamResults(b)
       THEN "equal" ELSE "different"
  ELSE "unpaid"

\* Check the projection and classification against the unprojected fields.
PaidCalls(cut) == Len(cut.units) + IF cut.answer = "none" THEN 0 ELSE 1

OwesService(cut) ==
  \/ cut.ordinary = "none"
  \/ IF program = ThroughTerminal THEN cut.answer = "none"
     ELSE PaidCalls(cut) < program

\* @ref LLP 0262#b4
ProgramCertificate ==
  /\ ServicedCount <= ReadLimit
  /\ streamDemand => ServicedCount < ReadLimit
  /\ Complete(Snapshot) = ~OwesService(Snapshot)
  /\ left.transport # "open" =>
       /\ PaidCalls(left) <= ReadLimit
       /\ Complete(left) = ~OwesService(left)

\* @ref LLP 0262#b4
ComparisonCertificate ==
  left.transport # "open" /\ AtCut =>
    LET right == Snapshot
        verdict == Verdict(left, right)
    IN /\ (verdict = "unpaid") = (OwesService(left) \/ OwesService(right))
       /\ (verdict = "equal") =
            /\ ~OwesService(left) /\ ~OwesService(right)
            /\ left.units = items /\ left.answer = streamAnswer
            /\ left.ordinary = ordinaryAnswer

SameInterruptedPayload ==
  /\ terminal = "done"
  /\ left.transport # "open" /\ AtCut
  /\ left.receipt = Full - 1 /\ received = Full - 1
  /\ left.transport = "interrupted" /\ ended = "interrupted"
  /\ left.ordinary = "ordinary" /\ ordinaryAnswer = "ordinary"

NoUnpaidUnequalCuts ==
  ~(SameInterruptedPayload /\ program = 3
    /\ left.answer = "interruption" /\ streamAnswer = "interruption"
    /\ left.consumedCut = 0 /\ consumed = 2
    /\ ~Complete(left) /\ Complete(Snapshot)
    /\ Verdict(left, Snapshot) = "unpaid")

NoCompletedDisagreement ==
  ~(SameInterruptedPayload /\ program = 1
    /\ StreamResults(left) = <<"first">>
    /\ StreamResults(Snapshot) = <<"interruption">>
    /\ Verdict(left, Snapshot) = "different")

NoCompletedShortProgram ==
  ~(SameInterruptedPayload /\ program = 1
    /\ StreamResults(left) = <<"first">> /\ StreamResults(Snapshot) = <<"first">>
    /\ Verdict(left, Snapshot) = "equal")

NoCompletedDrain ==
  ~(left.transport # "open" /\ AtCut /\ terminal = "done" /\ program = 3
    /\ left.transport = "complete" /\ ended = "complete"
    /\ StreamResults(left) = Units \o <<"done">>
    /\ Verdict(left, Snapshot) = "equal")
NoCompletedUnequalCuts ==
  ~(SameInterruptedPayload /\ program = ThroughTerminal
    /\ left.answer = "interruption" /\ streamAnswer = "interruption"
    /\ left.consumedCut = 0 /\ consumed = 2
    /\ Verdict(left, Snapshot) = "different")

NoPendingPair ==
  ~(left.transport # "open" /\ AtCut /\ program = ThroughTerminal
    /\ Complete(left) /\ streamDemand /\ ordinaryDemand
    /\ ~Complete(Snapshot) /\ Verdict(left, Snapshot) = "unpaid")
====
