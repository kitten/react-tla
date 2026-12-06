------------------------ MODULE FlightIteratorService ------------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Items, Extras, Writers, Fault
Return == Items + 1
Slots == 1..Return
Calls == 1..(Return + Extras)
WriterSites == (Return + 1)..(Return + Writers)
Sites == Slots \cup WriterSites
Top == Return + Writers

\* A later-numbered writer is a lower dependency in the finite DAG.
\* The first item and return can share a writer; slot 2 is independent.
Needs(i) ==
  IF Writers = 0 THEN {}
  ELSE IF i = Return THEN {Return + 1}
  ELSE IF i = 1 THEN {Top, Return + 1}
  ELSE IF i \in WriterSites /\ i < Top THEN {i + 1}
  ELSE {}

VARIABLES received, committed, assigned, issued, results, observed, ended
vars == <<received, committed, assigned, issued, results, observed, ended>>
Empty == <<FALSE, 0>>
Done == <<TRUE, 0>>
\* Site tokens stand for the independent, stable value certificate.
Answer(i) == IF i \in Slots THEN <<i = Return, i>> ELSE Done
Ready(i) == IF i \in Slots THEN i \in committed ELSE assigned = Return
Settled == {i \in Calls : results[i] # Empty}

Init ==
  /\ received = {}
  /\ committed = {}
  /\ assigned = 0
  /\ issued = 0
  /\ results = [i \in Calls |-> Empty]
  /\ observed = <<>>
  /\ ended = FALSE

Receive(i) ==
  /\ i \notin received
  /\ IF i \in Slots THEN
       /\ i = assigned + 1
       /\ assigned' = i
     ELSE UNCHANGED assigned
  /\ received' = received \cup {i}
  /\ UNCHANGED <<committed, issued, results, observed, ended>>

Commit(i) ==
  /\ i \in received \ committed
  /\ Needs(i) \subseteq committed \/ (Fault = "receipt grant" /\ i = Return)
  /\ committed' = committed \cup {i}
  /\ UNCHANGED <<received, assigned, issued, results, observed, ended>>

Call ==
  /\ issued < Cardinality(Calls)
  /\ issued' = issued + 1
  /\ UNCHANGED <<received, committed, assigned, results, observed, ended>>

Settle(i) ==
  /\ i <= issued /\ i \notin Settled /\ Ready(i)
  /\ results' = [results EXCEPT ![i] =
       IF Fault = "extra steals return" /\ i > Return THEN Answer(Return)
       ELSE IF Fault = "fixed return" /\ i \in Slots THEN <<i = 4, i>>
       ELSE Answer(i)]
  /\ UNCHANGED <<received, committed, assigned, issued, observed, ended>>

Observe ==
  /\ Len(observed) < Return
  /\ LET i == Len(observed) + 1 IN
       IF i \in Settled THEN observed' = Append(observed, results[i])
       ELSE /\ Fault = "skip hole"
            /\ \E j \in Settled \cap Slots : j > i /\
                 observed' = Append(observed, results[j])
  /\ UNCHANGED <<received, committed, assigned, issued, results, ended>>

End ==
  /\ ~ended /\ received = Sites
  /\ ended' = TRUE
  /\ IF Fault = "end grants" THEN committed' = Sites ELSE UNCHANGED committed
  /\ UNCHANGED <<received, assigned, issued, results, observed>>

Service ==
  \/ \E i \in Sites : Commit(i)
  \/ \E i \in Calls : Settle(i)
  \/ Observe

Next == (\E i \in Sites : Receive(i)) \/ Call \/ Service \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Service)

\* @ref LLP 0110#b1 @invariant INV-ITERATORSERVICEOWNERS
Ownership ==
  /\ assigned \in 0..Return
  /\ issued \in 0..Cardinality(Calls)
  /\ received \cap Slots = 1..assigned

\* @ref LLP 0110#b2 @invariant INV-ITERATORSERVICEGRANTS
Grants ==
  /\ committed \subseteq received
  /\ \A i \in committed : Needs(i) \subseteq committed

\* @ref LLP 0110#b3 @invariant INV-ITERATORSERVICERESULTS
Settlements ==
  \A i \in Settled : i <= issued /\ Ready(i) /\ results[i] = Answer(i)

\* @ref LLP 0110#b4 @invariant INV-ITERATORSERVICEPREFIX
ObservedPrefix ==
  /\ Len(observed) <= Return
  /\ \A i \in 1..Len(observed) : i \in Settled /\ observed[i] = Answer(i)

\* @ref LLP 0110#b5
EndIsSilent ==
  [][(~ended /\ ended') => UNCHANGED
     <<received, committed, assigned, issued, results, observed>>]_vars

\* @ref LLP 0110#b6
OwedService ==
  /\ \A i \in Calls : (received = Sites /\ i <= issued) ~> (i \in Settled)
  /\ (received = Sites /\ issued >= Return) ~> (Len(observed) = Return)
=============================================================================
