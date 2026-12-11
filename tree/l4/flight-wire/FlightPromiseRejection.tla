---- MODULE FlightPromiseRejection ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT Fault
VARIABLES mode, prepared, word, count, fragment, grants, calls, closed
vars == <<mode, prepared, word, count, fragment, grants, calls, closed>>

Slots == {"a", "b"}
Owners == [a |-> "task-a", b |-> "task-b"]
Messages == [a |-> "fixture-error", b |-> "sibling-error"]
Digests == [a |-> "fixture-digest", b |-> "sibling-digest"]
Projection(s) ==
  [name |-> "Error",
   message |-> IF mode = "development" THEN Messages[s] ELSE "redacted",
   digest |-> Digests[s]]
Terminal(s) == [slot |-> s, owner |-> Owners[s], reason |-> Projection(s)]
Registrations == Slots \X {1, 2}
Published == {word[i].slot : i \in 1..Len(word)}
Received == {word[i].slot : i \in 1..count}

Init ==
  /\ mode \in {"development", "production"}
  /\ prepared = {}
  /\ word = <<>>
  /\ count = 0
  /\ fragment = FALSE
  /\ grants = {}
  /\ calls = [r \in Registrations |-> [state |-> "unissued"]]
  /\ closed = FALSE

Prepare(s) ==
  /\ s \notin prepared
  /\ prepared' = prepared \cup {s}
  /\ UNCHANGED <<mode, word, count, fragment, grants, calls, closed>>

Publish(s) ==
  /\ s \in prepared \ Published
  /\ word' = Append(word, IF Fault = "foreign owner"
                         THEN [Terminal(s) EXCEPT !.owner = "root"]
                         ELSE Terminal(s))
  /\ UNCHANGED <<mode, prepared, count, fragment, grants, calls, closed>>

ReceivePrefix ==
  /\ count < Len(word)
  /\ ~fragment
  /\ fragment' = TRUE
  /\ UNCHANGED <<mode, prepared, word, count, grants, calls, closed>>

Dispatch ==
  /\ fragment
  /\ count' = count + 1
  /\ fragment' = FALSE
  /\ UNCHANGED <<mode, prepared, word, grants, calls, closed>>

Grant(s) ==
  /\ s \notin grants
  /\ s \in Received \/ (Fault = "grant prefix" /\ fragment /\ word[count + 1].slot = s)
  /\ grants' = grants \cup {s}
  /\ UNCHANGED <<mode, prepared, word, count, fragment, calls, closed>>

Subscribe(r) ==
  /\ calls[r].state = "unissued"
  /\ calls' = [calls EXCEPT ![r] = [state |-> "pending"]]
  /\ UNCHANGED <<mode, prepared, word, count, fragment, grants, closed>>

Serve(r) ==
  /\ calls[r].state = "pending"
  /\ r[1] \in grants
  /\ LET i == CHOOSE i \in 1..count : word[i].slot = r[1]
         terminal == IF Fault = "wrong reason"
                     THEN [word[i] EXCEPT !.reason.digest = "wrong-digest"]
                     ELSE word[i]
     IN calls' = [calls EXCEPT ![r] = [state |-> "answered", terminal |-> terminal]]
  /\ UNCHANGED <<mode, prepared, word, count, fragment, grants, closed>>

Close ==
  /\ ~closed
  /\ Received = Slots
  /\ closed' = TRUE
  /\ grants' = IF Fault = "close grants" THEN Slots ELSE grants
  /\ UNCHANGED <<mode, prepared, word, count, fragment, calls>>

Next ==
  \/ \E s \in Slots : Prepare(s) \/ Publish(s) \/ Grant(s)
  \/ \E r \in Registrations : Subscribe(r) \/ Serve(r)
  \/ ReceivePrefix \/ Dispatch \/ Close

Spec ==
  /\ Init /\ [][Next]_vars
  /\ \A s \in Slots : Fault # "ungranted" => WF_vars(Grant(s))
  /\ \A r \in Registrations : Fault # "unserved" => WF_vars(Serve(r))

\* @ref LLP 0264#b6 @invariant INV-PROMISEREJECTIONOWNERS
OwnersAndAccounting ==
  /\ Published \subseteq prepared
  /\ Cardinality(Published) = Len(word)
  /\ \A i \in 1..Len(word) : word[i] = Terminal(word[i].slot)

\* @ref LLP 0264#b7 @invariant INV-PROMISEREJECTIONRECEIPT
ReceiptAndGrant ==
  /\ count \in 0..Len(word)
  /\ fragment => count < Len(word)
  /\ grants \subseteq Received
  /\ closed => Received = Slots /\ ~fragment

\* @ref LLP 0264#b7 @invariant INV-PROMISEREJECTIONANSWERS
ProjectedAnswers ==
  \A r \in Registrations : calls[r].state = "answered" =>
    /\ r[1] \in grants
    /\ calls[r].terminal = Terminal(r[1])

\* @ref LLP 0264#b7
CloseIsSilent == [][(~closed /\ closed') => UNCHANGED <<grants, calls>>]_vars

\* @ref LLP 0264#b8
ReceivedService ==
  \A r \in Registrations :
    (r[1] \in Received /\ calls[r].state = "pending") ~> (calls[r].state = "answered")

\* @ref LLP 0264#b8
PostCloseService ==
  \A r \in Registrations :
    (closed /\ calls[r].state = "pending") ~> (calls[r].state = "answered")
====
