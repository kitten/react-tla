---- MODULE FlightR088 ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT Swap
VARIABLES published, piped, written, cursor, root, demanded, values, visible, closed
vars == <<published, piped, written, cursor, root, demanded, values, visible, closed>>

Ids == 0..2
Slots == 1..2
Absent == ""
Authored == <<"left", "$right">>
Row(id) ==
  [id |-> id,
   bytes |-> <<46, 9, 12>>[id + 1],
   payload |-> CASE id = 0 -> [label |-> "$$🍐", refs |-> IF Swap THEN <<2, 1>> ELSE <<1, 2>>]
                 [] id = 1 -> "left"
                 [] id = 2 -> "$$right"]

Prefix(n) ==
  CASE n = 0 -> 0
    [] n = 1 -> published[1].bytes
    [] n = 2 -> published[1].bytes + published[2].bytes
    [] n = 3 -> published[1].bytes + published[2].bytes + published[3].bytes

Received(id) ==
  \E j \in 1..written: published[j].id = id /\ Prefix(j) <= cursor
Payload(id) == LET j == CHOOSE k \in DOMAIN published: published[k].id = id
               IN published[j].payload
Unescape(s) == CASE s = "$$🍐" -> "$🍐"
                 [] s = "$$right" -> "$right"
                 [] OTHER -> s

Init ==
  /\ published = <<>>
  /\ piped = FALSE
  /\ written = 0
  /\ cursor = 0
  /\ root = [label |-> Absent, handles |-> <<>>]
  /\ demanded = {}
  /\ values = <<Absent, Absent>>
  /\ visible = <<Absent, Absent>>
  /\ closed = FALSE

Publish(id) ==
  /\ id \in Ids
  /\ IF id = 0 THEN published = <<>> ELSE published # <<>>
  /\ \A j \in DOMAIN published: published[j].id # id
  /\ published' = Append(published, Row(id))
  /\ UNCHANGED <<piped, written, cursor, root, demanded, values, visible, closed>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<published, written, cursor, root, demanded, values, visible, closed>>

Write ==
  /\ piped /\ written < Len(published)
  /\ written' = written + 1
  /\ UNCHANGED <<published, piped, cursor, root, demanded, values, visible, closed>>

Receive(n) ==
  /\ n \in (cursor + 1)..Prefix(written)
  /\ cursor' = n
  /\ UNCHANGED <<published, piped, written, root, demanded, values, visible, closed>>

ReadRoot ==
  /\ Received(0) /\ root.handles = <<>>
  /\ LET r == Payload(0) IN
       root' = [label |-> Unescape(r.label), handles |-> r.refs]
  /\ UNCHANGED <<published, piped, written, cursor, demanded, values, visible, closed>>

Demand(i) ==
  /\ root.handles # <<>> /\ i \notin demanded
  /\ demanded' = demanded \cup {i}
  /\ UNCHANGED <<published, piped, written, cursor, root, values, visible, closed>>

Fulfill(i) ==
  /\ i \in demanded /\ values[i] = Absent
  /\ LET id == root.handles[i] IN
       /\ Received(id)
       /\ values' = [values EXCEPT ![i] = Unescape(Payload(id))]
  /\ UNCHANGED <<published, piped, written, cursor, root, demanded, visible, closed>>

Commit(i) ==
  /\ values[i] # Absent /\ visible[i] = Absent
  /\ visible' = [visible EXCEPT ![i] = values[i]]
  /\ UNCHANGED <<published, piped, written, cursor, root, demanded, values, closed>>

End ==
  /\ ~closed /\ written = 3 /\ cursor = Prefix(3)
  /\ closed' = TRUE
  /\ UNCHANGED <<published, piped, written, cursor, root, demanded, values, visible>>

Done == closed /\ \A i \in Slots: visible[i] # Absent
Park == Done /\ UNCHANGED vars
Progress ==
  \/ \E id \in Ids: Publish(id)
  \/ Pipe \/ Write \/ \E n \in 1..67: Receive(n)
  \/ ReadRoot \/ End
  \/ \E i \in Slots: Demand(i) \/ Fulfill(i) \/ Commit(i)
Next == Progress \/ Park
Spec == Init /\ [][Next]_vars /\ WF_vars(Progress)

\* @ref LLP 0112#b14 @invariant INV-REPLAYOWNERS
Owners ==
  /\ \A j \in DOMAIN published:
       /\ published[j].id \in Ids
       /\ (j = 1) <=> (published[j].id = 0)
       /\ \A k \in 1..(j - 1): published[k].id # published[j].id
  /\ cursor <= Prefix(written) /\ written <= Len(published)
  /\ closed => (written = 3 /\ cursor = 67)

\* @ref LLP 0112#b14 @invariant INV-REPLAYROLES
Roles ==
  /\ root.handles # <<>> =>
       /\ Received(0)
       /\ root = [label |-> "$🍐", handles |-> <<1, 2>>]
  /\ \A i \in Slots: values[i] # Absent =>
       /\ Received(i) /\ i \in demanded /\ values[i] = Authored[i]

Tree == <<"main", <<"h1", root.label>>, <<"span", visible[1]>>, <<"span", visible[2]>>>>

\* @ref LLP 0112#b14 @invariant INV-REPLAYPRIMARY
Primary ==
  /\ \A i \in Slots: visible[i] # Absent => visible[i] = values[i]
  /\ Done => Tree = <<"main", <<"h1", "$🍐">>, <<"span", "left">>, <<"span", "$right">>>>

\* @ref LLP 0112#b14
Service == <>Done
====
