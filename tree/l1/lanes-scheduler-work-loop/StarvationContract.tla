---- MODULE StarvationContract ----
EXTENDS Integers, Sequences
VARIABLES offered, committed

Init == offered = <<>> /\ committed = {}
Offer(kind) == offered' = Append(offered, kind) /\ UNCHANGED committed
Publish(ids) ==
  /\ ids # {} /\ ids \subseteq DOMAIN offered \ committed
  /\ committed' = committed \cup ids /\ UNCHANGED offered

\* Caller-supplied kinds and finite publication batches have no explorer budget.
Waiting(kind) == \E i \in DOMAIN offered \ committed : offered[i] = kind
Progress(kind) == Waiting(kind) ~> ~Waiting(kind)
Behavior(step) == Init /\ [][step]_<<offered, committed>>
====
