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

\* Receipt of a slot advances assigned. A writer can arrive at any cut.
\* Inputs, caller reservations and service each have their own step.
OneStep ==
  /\ received \subseteq received' /\ Cardinality(received' \ received) <= 1
  /\ committed \subseteq committed' /\ Cardinality(committed' \ committed) <= 1
  /\ issued' \in issued..(issued + 1)
  /\ (ended => ended')
  /\ (received' # received => UNCHANGED <<issued, committed, results, observed, ended>>)
  /\ (issued' # issued => UNCHANGED <<committed, results, observed, ended>>)
  /\ (committed' # committed => UNCHANGED <<results, observed>>)
  /\ (results' # results => UNCHANGED observed)
  /\ Cardinality({i \in Calls : results'[i] # results[i]}) <= 1
  /\ \A i \in Settled: results'[i] = results[i]
  /\ (observed' # observed => observed' = Append(observed, results[Len(observed) + 1]))

\* @ref LLP 0110#b1 @invariant INV-ITERATORSERVICEOWNERS
Ownership ==
  /\ (Init =>
        /\ received = {} /\ committed = {} /\ issued = 0 /\ assigned = 0
        /\ observed = <<>> /\ ~ended
        /\ results = [i \in Calls |-> <<FALSE, 0>>])
  /\ Calls = 1..(Items + 1 + Extras)
  /\ Slots = 1..(Items + 1)
  /\ Sites = 1..(Items + 1 + Writers)
  /\ Empty = <<FALSE, 0>>
  /\ assigned \in 0..Return
  /\ issued \in 0..Cardinality(Calls)
  /\ received \cap Slots = 1..assigned
  /\ received \subseteq Sites
  /\ (ended => received = Sites)
  /\ ~ENABLED (Next /\ ~OneStep)
  /\ (ENABLED (Next /\ ended' # ended)) = (~ended /\ received = Sites)
  /\ (ENABLED (Next /\ issued' # issued)) = (issued < Items + 1 + Extras)
  /\ \A i \in Sites \ received:
       (ENABLED (Next /\ i \in received')) = (i > Items + 1 \/ i = assigned + 1)

\* Check the concrete profiles independently of Needs, Ready and Answer.
Certified(i) ==
  /\ i \in received
  /\ IF Writers = 0 THEN TRUE
     ELSE IF i = Items + 1 THEN Items + 2 \in committed
     ELSE IF i = 1 THEN {Items + 2, Items + 1 + Writers} \subseteq committed
     ELSE IF i > Items + 1 /\ i < Items + 1 + Writers THEN i + 1 \in committed
     ELSE TRUE

Expected(i) ==
  CASE i <= Items -> <<FALSE, i>>
    [] i = Items + 1 -> <<TRUE, Items + 1>>
    [] OTHER -> <<TRUE, 0>>

Eligible(i) ==
  i <= issued /\ (IF i <= Items + 1 THEN i \in committed ELSE Items + 1 \in received)

\* @ref LLP 0110#b2 @invariant INV-ITERATORSERVICEGRANTS
Grants ==
  /\ committed \subseteq received
  /\ \A i \in committed : Certified(i)
  /\ \A i \in received \ committed:
       (ENABLED (Next /\ i \in committed')) = Certified(i)

\* @ref LLP 0110#b3 @invariant INV-ITERATORSERVICERESULTS
Settlements ==
  \A i \in Calls:
    IF results[i] = <<FALSE, 0>>
    THEN (ENABLED (Next /\ results'[i] # results[i])) = Eligible(i)
    ELSE Eligible(i) /\ results[i] = Expected(i)

\* @ref LLP 0110#b4 @invariant INV-ITERATORSERVICEPREFIX
ObservedPrefix ==
  /\ Len(observed) <= Return
  /\ \A i \in 1..Len(observed): results[i] = Expected(i) /\ observed[i] = Expected(i)
  /\ (ENABLED (Next /\ observed' # observed)) =
       (Len(observed) <= Items /\ results[Len(observed) + 1] # <<FALSE, 0>>)

\* @ref LLP 0110#b5
EndIsSilent ==
  [][(~ended /\ ended') => UNCHANGED
     <<received, committed, assigned, issued, results, observed>>]_vars

\* @ref LLP 0110#b6
OwedService ==
  /\ \A i \in Calls : (received = Sites /\ i <= issued) ~> (i \in Settled)
  /\ (received = Sites /\ issued >= Return) ~> (Len(observed) = Return)
=============================================================================
