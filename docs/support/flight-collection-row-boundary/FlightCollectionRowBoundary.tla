--------------------- MODULE FlightCollectionRowBoundary ---------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT RegisterBare
VARIABLES bareFirst, sent, received, eof, ready, demanded, seen
vars == <<bareFirst, sent, received, eof, ready, demanded, seen>>

Public == {0, 1, 2}
Split == bareFirst /\ ~RegisterBare
Word == IF ~bareFirst THEN <<0, 3, 2, 1>>
        ELSE IF Split THEN <<0, 3, 1, 4, 2>> ELSE <<0, 3, 1, 2>>
Prefix(n) == {Word[i] : i \in 1..n}
Rows == Prefix(Len(Word))
Input(r) == CASE r = 0 \/ r = 3 \/ r = 4 -> {}
                 [] r = 1 -> IF bareFirst THEN {3} ELSE {2}
                 [] r = 2 -> IF ~bareFirst THEN {3} ELSE IF Split THEN {4} ELSE {1}
(* The model stores constructor identity as the initialized destination,
   not the private outline. Constructor inputs have the same iteration list. *)
Home(r) == IF Split THEN r ELSE IF bareFirst THEN 1 ELSE 2

Init == /\ bareFirst \in BOOLEAN
        /\ sent = 0 /\ received = 0 /\ eof = FALSE
        /\ ready = {} /\ demanded = {} /\ seen = {}
Publish == /\ sent < Len(Word) /\ sent' = sent + 1
           /\ UNCHANGED <<bareFirst, received, eof, ready, demanded, seen>>
Receive == /\ received < sent /\ received' = received + 1
           /\ UNCHANGED <<bareFirst, sent, eof, ready, demanded, seen>>
Close == /\ received = Len(Word) /\ ~eof /\ eof' = TRUE
         /\ UNCHANGED <<bareFirst, sent, received, ready, demanded, seen>>
Demand(r) == /\ r \in Public \ demanded /\ (r = 0 \/ 0 \in seen)
             /\ demanded' = demanded \cup {r}
             /\ UNCHANGED <<bareFirst, sent, received, eof, ready, seen>>
Initialize(r) == /\ r \in Prefix(received) \ ready /\ Input(r) \subseteq ready
                 /\ ready' = ready \cup {r}
                 /\ UNCHANGED <<bareFirst, sent, received, eof, demanded, seen>>
Observe(r) == /\ r \in (ready \intersect demanded) \ seen
              /\ seen' = seen \cup {r}
              /\ UNCHANGED <<bareFirst, sent, received, eof, ready, demanded>>
Next == Publish \/ Receive \/ Close \/ (\E r \in Rows : Initialize(r))
        \/ (\E r \in Public : Demand(r) \/ Observe(r))
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Publication ==
  /\ Cardinality(Rows) = Len(Word)
  /\ \A i \in 1..sent : Input(Word[i]) \subseteq Prefix(i - 1)
  /\ seen \subseteq ready \intersect demanded
  /\ ready \subseteq Prefix(received)
  /\ eof => received = Len(Word)
Completes == <>(eof /\ seen = Public)
Identity == (eof /\ seen = Public) => Home(1) = Home(2)
=============================================================================
