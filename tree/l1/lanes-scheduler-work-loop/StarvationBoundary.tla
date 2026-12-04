---- MODULE StarvationBoundary ----
EXTENDS Integers
CONSTANTS Window, Expiring, Classes
VARIABLES deadline, expired, batch
vars == <<deadline, expired, batch>>
Empty == [lane |-> "", cut |-> 0]
Init == deadline = [l \in Classes |-> -1] /\ expired = {} /\ batch = Empty

Scan(lanes, time) ==
  /\ deadline' = [l \in Classes |->
        IF l \notin lanes \cap Expiring THEN -1
        ELSE IF deadline[l] = -1 THEN time + Window ELSE deadline[l]]
  /\ expired' = (expired \cap lanes) \cup {l \in lanes : deadline[l] # -1 /\ deadline[l] <= time}

Capture(lane, cut) == batch = Empty /\ batch' = [lane |-> lane, cut |-> cut]
Release == batch' = Empty
TimeSlice(lane, sync) == lane # sync /\ lane \notin expired
====
