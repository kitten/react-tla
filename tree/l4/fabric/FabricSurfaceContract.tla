---- MODULE FabricSurfaceContract ----
EXTENDS Sequences, Naturals, FiniteSets
CONSTANT Tags

(* A surface snapshot lists logical host identities in root-child order.
   Clients supply Tags and may use the relations without an explorer bound. *)
Snapshot(children) ==
  /\ \A i \in 1..Len(children) : children[i] \in Tags
  /\ \A i, j \in 1..Len(children) : i # j => children[i] # children[j]

Replace(revisions, children, next) ==
  /\ Snapshot(children)
  /\ next = Append(revisions, children)

Newest(base, pending, offered) ==
  IF offered < base \/ offered < pending THEN pending ELSE offered

MountOrder(history) ==
  /\ \A i \in 1..Len(history) : history[i] \in Nat
  /\ \A i, j \in 1..Len(history) : i < j => history[i] < history[j]
====
