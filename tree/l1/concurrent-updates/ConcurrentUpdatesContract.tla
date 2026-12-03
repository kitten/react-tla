---- MODULE ConcurrentUpdatesContract ----
EXTENDS Integers, Sequences
CONSTANTS Sync, Deferred
VARIABLES submitted, receipts, screen
vars == <<submitted, receipts, screen>>
Init == submitted = <<>> /\ receipts = {} /\ screen = <<>>

Dispatch(lane) ==
  /\ lane \in {Sync} \cup Deferred
  /\ submitted' = Append(submitted, [id |-> Len(submitted) + 1, lane |-> lane])
  /\ UNCHANGED <<receipts, screen>>

Indices(n) == [i \in 1..n |-> i]

Publication(cut, included) ==
  /\ cut \in 1..(Len(submitted) + 1)
  /\ included \subseteq ({Sync} \cup Deferred)
  /\ receipts' = receipts \cup {i \in 1..(cut - 1) : submitted[i].lane \in included}
  /\ screen' = SelectSeq(Indices(Len(submitted)), LAMBDA i: i \in receipts')
  /\ UNCHANGED submitted

Behavior(step) == Init /\ [][step]_vars
====
