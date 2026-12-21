---- MODULE FlightWireReservation ----
EXTENDS Naturals
CONSTANTS IDs, RetryBudget
VARIABLE s

None == [row |-> 0, key |-> "none"]
Fruit(id) == [row |-> id, key |-> "fruit"]
Root(id) == [row |-> id, key |-> ""]
Init == \E r, d \in IDs :
  /\ r # d
  /\ s = [reserved |-> r, definition |-> d, parentRef |-> r,
          budget |-> RetryBudget, ready |-> FALSE, address |-> None,
          forwarding |-> None, installed |-> FALSE, observed |-> None,
          later |-> None]

Register ==
  /\ s.address = None
  /\ s' = [s EXCEPT !.address = Fruit(s.definition)]
Ping ==
  /\ s.address # None /\ ~s.ready /\ s.forwarding = None
  /\ s' = [s EXCEPT !.ready = TRUE]
SuspendAgain ==
  /\ s.ready /\ s.budget > 0
  /\ s' = [s EXCEPT !.ready = FALSE, !.budget = @ - 1]
Retry ==
  /\ s.ready /\ s.budget = 0
  /\ s' = [s EXCEPT !.ready = FALSE, !.forwarding = s.address]
InstallDefinition ==
  /\ s.address # None /\ ~s.installed
  /\ s' = [s EXCEPT !.installed = TRUE]
ResolveParent ==
  /\ s.observed = None /\ s.parentRef = s.reserved
  /\ s.forwarding # None
  /\ (s.forwarding.row = s.definition => s.installed)
  /\ s' = [s EXCEPT !.observed = s.forwarding]
VisitLater ==
  /\ s.forwarding # None /\ s.later = None
  /\ s' = [s EXCEPT !.later = s.address]

Next == Register \/ Ping \/ SuspendAgain \/ Retry
        \/ InstallDefinition \/ ResolveParent \/ VisitLater
Spec == Init /\ [][Next]_s

\* @ref LLP 0093#b13
StableReservation ==
  /\ s.reserved \in IDs /\ s.definition \in IDs /\ s.reserved # s.definition
  /\ s.parentRef = s.reserved
  /\ ~ENABLED (Next /\ (s'.reserved # s.reserved \/ s'.definition # s.definition
                         \/ s'.address \notin {None, Fruit(s.definition)}))
  /\ s.address \in {None, Fruit(s.definition)}
  /\ s.forwarding \in {None, Fruit(s.definition)}
  /\ s.later \in {None, Fruit(s.definition)}

\* @ref LLP 0093#b13
OriginalReference ==
  /\ s.observed # None => s.installed /\ s.observed = s.forwarding /\ s.forwarding = s.address
  /\ ~ENABLED (Next /\ s'.observed # None /\ s'.observed # Fruit(s.definition))

\* Independent obligations. Installation may interleave with any retry.
RetryChoices ==
  CASE s.address = None -> {[s EXCEPT !.address = [row |-> s.definition, key |-> "fruit"]]}
    [] s.forwarding # None -> {}
    [] ~s.ready -> {[s EXCEPT !.ready = TRUE]}
    [] s.budget = 0 -> {[s EXCEPT !.forwarding = Fruit(s.definition), !.ready = FALSE]}
    [] OTHER -> {[s EXCEPT !.budget = s.budget - 1, !.ready = FALSE]}
Choices ==
  RetryChoices
  \cup (IF s.address # None /\ ~s.installed THEN {[s EXCEPT !.installed = TRUE]} ELSE {})
  \cup (IF s.forwarding # None /\ s.installed /\ s.observed = None
        THEN {[s EXCEPT !.observed = Fruit(s.definition)]} ELSE {})
  \cup (IF s.forwarding # None /\ s.later = None
        THEN {[s EXCEPT !.later = Fruit(s.definition)]} ELSE {})

\* @ref LLP 0093#b13
ReservationProgress ==
  /\ s.budget \in 0..RetryBudget
  /\ s.address = None => s.budget = RetryBudget /\ ~s.ready /\ ~s.installed
  /\ s.forwarding # None => s.forwarding = s.address /\ s.budget = 0 /\ ~s.ready
  /\ (s.observed = None \/ s.later = None) => Choices # {}
  /\ \A t \in Choices : ENABLED (Next /\ s' = t)
  /\ ~ENABLED (Next /\ s' \notin Choices)
====
