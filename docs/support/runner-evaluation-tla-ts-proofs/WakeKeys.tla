---- MODULE WakeKeys ----

\* WireMatch derives this interface from paired live import snapshots.
MatchedWakeKeys(keys, brow, srow, bhead, shead) ==
  /\ brow[1][2][2] = bhead.key /\ srow[1][2][2] = shead.key
  /\ bhead.key \in keys /\ shead.key = bhead.key

====
