------------------- MODULE FlightAddressableCollectionRow -------------------
EXTENDS Naturals, Sequences, FiniteSets, AddressableGraphs

CONSTANT Fault

VARIABLES graph, published, received, eof, asked, ready, seen
vars == <<graph, published, received, eof, asked, ready, seen>>

Rows == 1..Len(graph.need)
Public == {graph.root} \cup graph.results

Init ==
  /\ graph \in AddressableGraphs
  /\ published = 0
  /\ received = 0
  /\ eof = FALSE
  /\ asked = {}
  /\ ready = {}
  /\ seen = {}

Publish ==
  /\ published < Len(graph.need)
  /\ published' = published + 1
  /\ UNCHANGED <<graph, received, eof, asked, ready, seen>>

Receive ==
  /\ received < Len(graph.need)
  /\ (received < published \/ Fault = "publication")
  /\ received' = received + 1
  /\ ready' = IF received' \in graph.binary THEN ready \cup {received'} ELSE ready
  /\ UNCHANGED <<graph, published, eof, asked, seen>>

End ==
  /\ received = Len(graph.need) /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<graph, published, received, asked, ready, seen>>

Demand(r) ==
  /\ r \notin asked
  /\ r = graph.root \/ graph.root \in seen
  /\ asked' = asked \cup {r}
  /\ UNCHANGED <<graph, published, received, eof, ready, seen>>

(* Complete retained rows can initialize in any dependency-ready order.
   This admits eager initialization and initialization through another demand. *)
Initialize(r) ==
  /\ r \notin ready
  /\ (graph.need[r] \subseteq ready \/ Fault = "readiness")
  /\ ready' = ready \cup {r}
  /\ UNCHANGED <<graph, published, received, eof, asked, seen>>

Grant(r) ==
  /\ r \in (asked \intersect ready) \ seen
  /\ seen' = seen \cup {r}
  /\ UNCHANGED <<graph, published, received, eof, asked, ready>>

Transport == Publish \/ Receive \/ End

Service ==
  \/ (\E r \in 1..received : Initialize(r))
  \/ (\E r \in Public : Grant(r))

Ask == \E r \in Public : Demand(r)
Next == Transport \/ Service \/ Ask

Spec == Init /\ [][Next]_vars /\ WF_vars(Transport) /\ WF_vars(Ask)
  /\ (Fault # "service" => WF_vars(Service))

(* @ref LLP 0243#b1 @invariant INV-COLLECTIONPUBLICATION *)
Publication ==
  /\ received <= published
  /\ eof => received = Len(graph.need)

(* @ref LLP 0243#b2 @invariant INV-COLLECTIONREADINESS *)
Readiness ==
  /\ ready \subseteq 1..received
  /\ (graph.binary \intersect (1..received)) \subseteq ready
  /\ \A r \in Rows : graph.need[r] \subseteq 1..(r - 1)
  /\ \A r \in ready : graph.need[r] \subseteq ready
  /\ seen \subseteq asked \intersect ready

RECURSIVE Closure(_)
Closure(r) == {r} \cup UNION {Closure(s) : s \in graph.need[r]}

(* @ref LLP 0243#b3 @invariant INV-COLLECTIONROLES *)
DemandRoles ==
  /\ Closure(graph.root) \intersect graph.results = {}
  /\ \A r \in graph.siblings : Closure(r) \intersect graph.results = {r}
  /\ graph.siblings \subseteq Closure(graph.alias)

Done == eof /\ seen = Public
(* @ref LLP 0243#b4 @invariant INV-COLLECTIONPROGRESS *)
CanFinish == Done \/ ENABLED Next
(* @ref LLP 0243#b4 *)
Finishes == <>Done
=============================================================================
