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
  IF admitted' > admitted
  THEN /\ admitted < MaxInputs /\ admitted' = admitted + 1
       /\ lastInput'.id = admitted'
       /\ lastInput'.target \in Targets /\ lastInput'.kind \in Kinds /\ lastInput'.unique \in BOOLEAN
       /\ UNCHANGED <<batch, delivered>>
  ELSE /\ UNCHANGED <<admitted, lastInput>>
       /\ IF batch = <<>>
          THEN /\ Len(queue) > 0 /\ batch' = queue /\ queue' = <<>> /\ UNCHANGED delivered
          ELSE /\ batch' = Tail(batch) /\ delivered' = Append(delivered, Head(batch).id)
               /\ UNCHANGED queue
]_vars

\* @ref LLP 0305#b4
QueueAvailability ==
  /\ (Init => admitted = 0)
  /\ admitted \in 0..MaxInputs
  /\ (admitted = 0 =>
       /\ queue = <<>> /\ batch = <<>> /\ delivered = <<>>
       /\ lastInput = [id |-> 0, target |-> "", kind |-> "", unique |-> FALSE])
  /\ (admitted < MaxInputs =>
       \A e \in [target : Targets, kind : Kinds, unique : BOOLEAN] :
         LET expected == [id |-> admitted + 1, target |-> e.target, kind |-> e.kind, unique |-> e.unique]
         IN /\ ENABLED (Next /\ lastInput' = expected)
            /\ ~ENABLED (Accept(e) /\ lastInput' # expected))
  /\ (batch = <<>> /\ Len(queue) > 0 =>
       ENABLED (Next /\ admitted' = admitted /\ Len(batch') > 0))
  /\ (Len(batch) > 0 =>
       ENABLED (Next /\ admitted' = admitted /\ Len(batch') < Len(batch)))
====
