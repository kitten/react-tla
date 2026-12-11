---- MODULE FlightTransportEnvelope ----
EXTENDS Naturals, Sequences

CONSTANT Fault

VARIABLES terminal, received, ended, granted, applied, streamEffect,
          failureCut, streamDemand, ordinaryDemand, consumed, items,
          streamAnswer, ordinaryAnswer

vars == <<terminal, received, ended, granted, applied, streamEffect,
          failureCut, streamDemand, ordinaryDemand, consumed, items,
          streamAnswer, ordinaryAnswer>>

Units == <<"first", "second">>
FIFO == <<"ordinary">> \o Units \o <<terminal>>
Full == Len(FIFO)
CertifiedTerminals == {"done", "producer error"}
Failures == {"producer error", "interruption"}
Prefix(n) == SubSeq(Units, 1, n)

Init ==
  /\ terminal \in CertifiedTerminals
  /\ received = 0
  /\ ended = "open"
  /\ granted = FALSE
  /\ applied = 0
  /\ streamEffect = "none"
  /\ failureCut = 0
  /\ streamDemand = FALSE
  /\ ordinaryDemand = FALSE
  /\ consumed = 0
  /\ items = <<>>
  /\ streamAnswer = "none"
  /\ ordinaryAnswer = "none"

Receive ==
  /\ ended = "open"
  /\ received < Full
  /\ received' = received + 1
  /\ UNCHANGED <<terminal, ended, granted, applied, streamEffect,
                  failureCut, streamDemand, ordinaryDemand, consumed,
                  items, streamAnswer, ordinaryAnswer>>

End ==
  /\ ended = "open"
  /\ ended' = IF received = Full THEN "complete" ELSE "interrupted"
  /\ UNCHANGED <<terminal, received, granted, applied, streamEffect,
                  failureCut, streamDemand, ordinaryDemand, consumed,
                  items, streamAnswer, ordinaryAnswer>>

Grant ==
  /\ received >= 1
  /\ ~granted
  /\ granted' = TRUE
  /\ UNCHANGED <<terminal, received, ended, applied, streamEffect,
                  failureCut, streamDemand, ordinaryDemand, consumed,
                  items, streamAnswer, ordinaryAnswer>>

ApplyUnit ==
  /\ streamEffect = "none"
  /\ applied < Len(Units)
  /\ received >= applied + 2
  /\ applied' = applied + 1
  /\ UNCHANGED <<terminal, received, ended, granted, streamEffect,
                  failureCut, streamDemand, ordinaryDemand, consumed,
                  items, streamAnswer, ordinaryAnswer>>

ApplyTerminal ==
  /\ streamEffect = "none"
  /\ received = Full \/ ended = "interrupted"
  /\ received = Full => applied = Len(Units)
  /\ streamEffect' = IF received = Full THEN terminal ELSE "interruption"
  /\ failureCut' = IF streamEffect' \in Failures THEN consumed ELSE failureCut
  /\ UNCHANGED <<terminal, received, ended, granted, applied,
                  streamDemand, ordinaryDemand, consumed, items,
                  streamAnswer, ordinaryAnswer>>

DemandStream ==
  /\ ~streamDemand
  /\ streamAnswer = "none"
  /\ streamDemand' = TRUE
  /\ UNCHANGED <<terminal, received, ended, granted, applied, streamEffect,
                  failureCut, ordinaryDemand, consumed, items,
                  streamAnswer, ordinaryAnswer>>

DemandOrdinary ==
  /\ ~ordinaryDemand
  /\ ordinaryAnswer = "none"
  /\ ordinaryDemand' = TRUE
  /\ UNCHANGED <<terminal, received, ended, granted, applied, streamEffect,
                  failureCut, streamDemand, consumed, items,
                  streamAnswer, ordinaryAnswer>>

ServeStream ==
  /\ streamDemand
  /\ streamEffect # "none" \/ consumed < applied
  /\ streamDemand' = FALSE
  /\ IF streamEffect \notin Failures /\ consumed < applied
        THEN /\ consumed' = consumed + 1
             /\ items' = Append(items, IF Fault = "wrong item"
                                          THEN Units[2] ELSE Units[consumed'])
             /\ UNCHANGED streamAnswer
        ELSE /\ streamAnswer' = IF Fault = "payload is done"
                                    /\ streamEffect = "interruption"
                                    /\ received = Full - 1
                                    /\ consumed = Len(Units)
                                 THEN "done" ELSE streamEffect
             /\ UNCHANGED <<consumed, items>>
  /\ UNCHANGED <<terminal, received, ended, granted, applied, streamEffect,
                  failureCut, ordinaryDemand, ordinaryAnswer>>

ServeOrdinary ==
  /\ ordinaryDemand
  /\ granted \/ (received = 0 /\ streamEffect = "interruption")
              \/ (Fault = "skip grant" /\ received >= 1)
  /\ ordinaryAnswer' = IF received >= 1 THEN "ordinary" ELSE "interruption"
  /\ ordinaryDemand' = FALSE
  /\ UNCHANGED <<terminal, received, ended, granted, applied, streamEffect,
                  failureCut, streamDemand, consumed, items, streamAnswer>>

Next ==
  \/ Receive \/ End \/ Grant \/ ApplyUnit \/ ApplyTerminal
  \/ DemandStream \/ DemandOrdinary \/ ServeStream \/ ServeOrdinary

Envelope == Init /\ [][Next]_vars

\* Caller and local progress are explicit premises. Transport can remain open.
Serviced ==
  /\ Envelope
  /\ WF_vars(DemandStream)
  /\ WF_vars(DemandOrdinary)
  /\ WF_vars(Grant)
  /\ WF_vars(ApplyUnit)
  /\ WF_vars(ApplyTerminal)
  /\ WF_vars(ServeOrdinary)
  /\ IF Fault = "unfair stream service" THEN TRUE ELSE WF_vars(ServeStream)

\* @ref LLP 0262#b1 @invariant INV-TRANSPORT-CUT
ReceiptAndEffects ==
  /\ received \in 0..Full
  /\ ended = "complete" => received = Full
  /\ ended = "interrupted" => received < Full
  /\ granted => received >= 1
  /\ applied \in 0..Len(Units)
  /\ applied > 0 => applied + 1 <= received
  /\ streamEffect \in ({"none", "interruption"} \cup CertifiedTerminals)
  /\ streamEffect = "interruption" => ended = "interrupted"
  /\ streamEffect \in CertifiedTerminals =>
       /\ received = Full
       /\ applied = Len(Units)
       /\ streamEffect = terminal

\* @ref LLP 0262#b1
EndFreezesReceipt == [][ended # "open" => UNCHANGED received]_vars

\* @ref LLP 0262#b2 @invariant INV-TRANSPORT-STREAM
StreamCertificate ==
  /\ consumed \in 0..applied
  /\ items = Prefix(consumed)
  /\ streamEffect \in Failures => consumed = failureCut
  /\ CASE streamAnswer = "none" -> TRUE
       [] streamAnswer = "done" ->
            /\ streamEffect = terminal
            /\ terminal = "done"
            /\ consumed = Len(Units)
       [] streamAnswer = "producer error" -> streamEffect = "producer error"
       [] streamAnswer = "interruption" -> ended = "interrupted"
                                           /\ streamEffect = "interruption"
       [] OTHER -> FALSE

\* @ref LLP 0262#b2 @invariant INV-TRANSPORT-ORDINARY
OrdinaryCertificate ==
  CASE ordinaryAnswer = "none" -> TRUE
    [] ordinaryAnswer = "ordinary" -> received >= 1 /\ granted
    [] ordinaryAnswer = "interruption" -> received = 0 /\ ended = "interrupted"
                                          /\ streamEffect = "interruption"
    [] OTHER -> FALSE

\* @ref LLP 0262#b2
ObservationsPersist ==
  [][/\ items = SubSeq(items', 1, Len(items))
     /\ streamAnswer # "none" => UNCHANGED streamAnswer
     /\ ordinaryAnswer # "none" => UNCHANGED ordinaryAnswer]_vars

\* @ref LLP 0262#b3
PostEndStreamService == (ended # "open") ~> (streamAnswer # "none")

\* @ref LLP 0262#b3
PostEndOrdinaryService == (ended # "open") ~> (ordinaryAnswer # "none")

\* Expected violations are reachability queries at one fixed receipt cut.
NoFullPayloadEmpty ==
  ~(terminal = "done" /\ received = Full - 1 /\ streamAnswer = "interruption" /\ items = <<>>
    /\ ordinaryAnswer = "ordinary")
NoFullPayloadOne ==
  ~(terminal = "done" /\ received = Full - 1 /\ streamAnswer = "interruption" /\ items = Prefix(1)
    /\ ordinaryAnswer = "ordinary")
NoFullPayloadTwo ==
  ~(terminal = "done" /\ received = Full - 1 /\ streamAnswer = "interruption" /\ items = Units
    /\ ordinaryAnswer = "ordinary")
NoPendingAtInterruption ==
  ~(received = Full - 1 /\ ended = "interrupted" /\ streamEffect = "none"
    /\ streamDemand /\ ordinaryDemand /\ ~granted)
NoCertifiedDrain ==
  ~(ended = "complete" /\ streamAnswer = "done" /\ items = Units
    /\ ordinaryAnswer = "ordinary")
NoCertifiedError ==
  ~(ended = "complete" /\ streamAnswer = "producer error"
    /\ ordinaryAnswer = "ordinary")
NoAbsentOrdinary ==
  ~(received = 0 /\ ordinaryAnswer = "interruption" /\ streamAnswer = "interruption")
====
