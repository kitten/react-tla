---- MODULE FiberLanesBoundary ----
EXTENDS Integers, Sequences
CONSTANT Hook
VARIABLES rootPending, fiberLanes, childLanes, wipLanes, wipChildren, cleared
vars == <<rootPending, fiberLanes, childLanes, wipLanes, wipChildren, cleared>>
Nodes == 1..Hook
Ancestors == 1..(Hook - 1)
Own(lanes) == [n \in Nodes |-> IF n = Hook THEN lanes ELSE {}]
Below(lanes) == [n \in Nodes |-> IF n \in Ancestors THEN lanes ELSE {}]

Init ==
  /\ rootPending = {} /\ fiberLanes = Own({}) /\ childLanes = Below({})
  /\ wipLanes = Own({}) /\ wipChildren = Below({}) /\ cleared = FALSE

Stage(lane) ==
  /\ rootPending' = rootPending \cup {lane}
  /\ fiberLanes' = Own(fiberLanes[Hook] \cup {lane})
  /\ wipLanes' = Own(wipLanes[Hook] \cup {lane})
  /\ UNCHANGED <<childLanes, wipChildren, cleared>>

Propagate(lanes) ==
  /\ childLanes' = Below(childLanes[1] \cup lanes)
  /\ wipChildren' = Below(wipChildren[1] \cup lanes)
  /\ wipLanes' = Own(wipLanes[Hook] \cup lanes)
  /\ UNCHANGED <<rootPending, fiberLanes, cleared>>

Read(included) == childLanes[1] \cap included # {}

Clear ==
  /\ wipLanes' = Own({}) /\ cleared' = TRUE
  /\ UNCHANGED <<rootPending, fiberLanes, childLanes, wipChildren>>

\* Bottom-up bubble and discard both restore sufficient lane coverage.
Restore ==
  /\ wipLanes' = fiberLanes /\ wipChildren' = childLanes /\ cleared' = FALSE
  /\ UNCHANGED <<rootPending, fiberLanes, childLanes>>

\* 'remaining' is supplied from the committed update receipts, not from
\* clearing a WIP bit. In particular a late update on a selected lane stays.
Commit(remaining, propagated) ==
  /\ rootPending' = remaining
  /\ fiberLanes' = Own(remaining) /\ childLanes' = Below(propagated)
  /\ wipLanes' = fiberLanes' /\ wipChildren' = childLanes' /\ cleared' = FALSE
====
