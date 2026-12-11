----------------------- MODULE FlightMixedCollectionRow -----------------------
EXTENDS Naturals, Sequences, FiniteSets, MixedCollectionGraphs

CONSTANT Fault

VARIABLES graph, published, receipts, eof, asked, ready, seen
vars == <<graph, published, receipts, eof, asked, ready, seen>>

Rows == 1..Len(graph.need)
received == Len(receipts)
Writers == {graph.a, graph.b}
Public == {1, graph.alias} \cup Writers \cup graph.keys

Init ==
  /\ graph \in MixedCollectionGraphs
  /\ published = 0
  /\ receipts = <<>>
  /\ eof = FALSE
  /\ asked = {}
  /\ ready = {}
  /\ seen = {}

Publish ==
  /\ published < Len(graph.need)
  /\ published' = published + 1
  /\ UNCHANGED <<graph, receipts, eof, asked, ready, seen>>

Receive ==
  /\ received < Len(graph.need)
  /\ received < published
  /\ LET row == IF Fault = "fifo" /\ received + 1 < published
                THEN received + 2 ELSE received + 1
     IN /\ receipts' = Append(receipts, row)
        /\ ready' = IF row \in graph.eager THEN ready \cup {row} ELSE ready
  /\ UNCHANGED <<graph, published, eof, asked, seen>>

End ==
  /\ received = Len(graph.need) /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<graph, published, receipts, asked, ready, seen>>

Access(r) == IF r \in graph.keys THEN graph.discover ELSE 1

Demand(r) ==
  /\ r \notin asked
  /\ r = 1 \/ Access(r) \in seen \/ Fault = "discovery"
  /\ asked' = asked \cup {r}
  /\ UNCHANGED <<graph, published, receipts, eof, ready, seen>>

Needs(r) ==
  IF Fault = "settlement" /\ r = graph.setList THEN graph.need[r] \cup graph.keys
  ELSE graph.need[r]

Initialize(r) ==
  /\ r \notin ready
  /\ (Needs(r) \subseteq ready \/ Fault = "early")
  /\ ready' = ready \cup {r}
  /\ UNCHANGED <<graph, published, receipts, eof, asked, seen>>

Grant(r) ==
  /\ r \in (asked \intersect ready) \ seen
  /\ seen' = seen \cup {r}
  /\ UNCHANGED <<graph, published, receipts, eof, asked, ready>>

Transport == Publish \/ Receive \/ End
Service == (\E r \in 1..received : Initialize(r)) \/ (\E r \in Public : Grant(r))
Ask == \E r \in Public : Demand(r)
Next == Transport \/ Service \/ Ask

Spec == Init /\ [][Next]_vars /\ WF_vars(Transport) /\ WF_vars(Service)
  /\ (Fault # "demand" => WF_vars(Ask))

(* @ref LLP 0247#b1 @invariant INV-MIXEDCOLLECTIONFIFO *)
Publication ==
  /\ received <= published
  /\ \A position \in 1..received : receipts[position] = position
  /\ eof => received = Len(graph.need)

(* @ref LLP 0247#b2 @invariant INV-MIXEDCOLLECTIONREADY *)
Readiness ==
  /\ ready \subseteq 1..received
  /\ (graph.eager \intersect (1..received)) \subseteq ready
  /\ \A r \in ready : Needs(r) \subseteq ready
  /\ seen \subseteq asked \intersect ready

RECURSIVE Closure(_)
Closure(r) == {r} \cup UNION {Closure(s) : s \in Needs(r)}

(* @ref LLP 0247#b3 @invariant INV-MIXEDCOLLECTIONROLES *)
Roles ==
  /\ \A r \in Rows : Needs(r) \subseteq 1..(r - 1)
  /\ \A r \in asked \ {1} : Access(r) \in seen
  /\ \A r \in Public \ graph.keys : Closure(r) \intersect graph.keys = {}
  /\ Closure(graph.first) \intersect Writers = {graph.first}
  /\ \A r \in Writers : graph.first <= r /\ r < graph.alias
  /\ \A r \in graph.keys : graph.alias < r
  /\ \A r \in graph.keys : Closure(r) = {r}

SetDestination == IF Fault = "outline" THEN graph.setList ELSE graph.setWriter

(* @ref LLP 0247#b4 @invariant INV-MIXEDCOLLECTIONALIAS *)
Alias ==
  /\ SetDestination = IF graph.first = graph.a THEN graph.mapList ELSE graph.b
  /\ graph.setList < SetDestination
  /\ SetDestination \in Closure(graph.a) \intersect Closure(graph.b)
  /\ Writers \cup {SetDestination} \subseteq Closure(graph.alias)
  /\ graph.alias \in seen => Writers \cup {SetDestination} \subseteq ready

Done == eof /\ seen = Public
(* @ref LLP 0247#b5 @invariant INV-MIXEDCOLLECTIONPROGRESS *)
CanFinish == Done \/ ENABLED Next
(* @ref LLP 0247#b5 *)
Finishes == <>Done
=============================================================================
