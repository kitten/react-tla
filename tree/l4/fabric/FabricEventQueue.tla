---- MODULE FabricEventQueue ----
\* React Native EventQueue.cpp at react-native.sha.
EXTENDS FabricQueueContract, Naturals
CONSTANTS Targets, Kinds, MaxInputs
VARIABLES queue, batch, admitted, delivered, lastInput
vars == <<queue, batch, admitted, delivered, lastInput>>
Input == [target : Targets, kind : Kinds, unique : BOOLEAN]
Init ==
  /\ queue = <<>>
  /\ batch = <<>>
  /\ admitted = 0
  /\ delivered = <<>>
  /\ lastInput = [id |-> 0, target |-> "", kind |-> "", unique |-> FALSE]

AcceptInput(input) ==
  /\ admitted' = admitted + 1
  /\ lastInput' = [id |-> admitted', target |-> input.target,
                   kind |-> input.kind, unique |-> input.unique]
  /\ queue' = Enqueued(queue, lastInput')
  /\ UNCHANGED <<batch, delivered>>

Accept(input) == admitted < MaxInputs /\ AcceptInput(input)

Take ==
  /\ batch = <<>>
  /\ Len(queue) > 0
  /\ batch' = queue
  /\ queue' = <<>>
  /\ UNCHANGED <<admitted, delivered, lastInput>>

Deliver ==
  /\ Len(batch) > 0
  /\ delivered' = Append(delivered, Head(batch).id)
  /\ batch' = Tail(batch)
  /\ UNCHANGED <<queue, admitted, lastInput>>

Next == (\E input \in Input : Accept(input)) \/ Take \/ Deliver
Spec == Init /\ [][Next]_vars

Replaceable(q, i, event) ==
  /\ q[i].target = event.target
  /\ q[i].kind = event.kind
  /\ q[i].unique /\ event.unique
  /\ \A j \in DOMAIN q : i < j => q[j].target # event.target

\* @ref LLP 0305#b3
CoalesceAtNewestTarget == [][(admitted' > admitted) =>
  LET candidates == {i \in DOMAIN queue : Replaceable(queue, i, lastInput')}
  IN IF candidates = {}
     THEN queue' = Append(queue, lastInput')
     ELSE \A i \in candidates : queue' = [queue EXCEPT ![i] = lastInput']
]_vars

\* @ref LLP 0305#b4
DrainDetachedBatch == [][
  /\ (admitted' > admitted => UNCHANGED <<batch, delivered>>)
  /\ (Len(batch') > Len(batch) => batch' = queue /\ queue' = <<>>)
  /\ (Len(batch') < Len(batch) => batch' = Tail(batch) /\ delivered' = Append(delivered, Head(batch).id))
]_vars

====
