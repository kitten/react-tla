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
  /\ s.parentRef = s.reserved
  /\ s.address \in {None, Fruit(s.definition)}
  /\ s.forwarding \in {None, Fruit(s.definition)}
  /\ s.later \in {None, Fruit(s.definition)}

\* @ref LLP 0093#b13
OriginalReference ==
  s.observed # None => s.installed /\ s.observed = Fruit(s.definition)

\* @ref LLP 0093#b13
ReservationProgress ==
  (s.observed = None \/ s.later = None) => ENABLED Next
====
