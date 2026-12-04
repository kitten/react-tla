---- MODULE ReconcilerCaller ----
EXTENDS Integers, Sequences
CONSTANTS Examples, MaxRequests
VARIABLES requests, visible, attached, phase, callbacks, painted

P == INSTANCE ReconcilerContract
Input == [context |-> 17, children |->
  [i \in 1..5 |-> <<i, "caller-kind">>]]
Frame == [id |-> 1, applied |-> {1},
  children |-> [i \in 1..5 |-> <<Input.children[i], i>>],
  context |-> 17, contextReads |-> <<17,17>>, storeReads |-> <<23,23>>]

Next ==
  \/ (requests = <<>> /\ P!Request(Input))
  \/ (Len(requests) = 1 /\ visible.id = 0 /\ P!Publication(Frame, <<>>))
  \/ (phase = "layout" /\ P!Layout(<<>>, TRUE))
  \/ (phase = "passive" /\ P!Passive(<<>>))
  \/ (phase = "settled" /\ P!Paint)
  \/ (painted = 1 /\ UNCHANGED <<requests, visible, attached, phase, callbacks, painted>>)

Init == P!Init

\* @ref LLP 0060#b1
CallerEnabled ==
  (painted = 0 => ENABLED Next) /\
  (painted = 1 => visible = Frame /\ attached = 1..5)
====
