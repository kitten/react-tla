---- MODULE ExternalStoresContract ----
EXTENDS Integers, Sequences
CONSTANT Snapshots
VARIABLE published
Init == published = [id |-> 0, values |-> <<>>]

Coherent(values) == \A i,j \in DOMAIN values : values[i] = values[j]
Publish(batch) ==
  /\ batch.id = published.id + 1
  /\ batch.values # <<>>
  /\ Coherent(batch.values)
  /\ published' = batch

Behavior(step) == Init /\ [][step]_published
====
