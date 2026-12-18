---- MODULE JointLanePolicy ----
EXTENDS Naturals

\* Ordinary non-idle selection for one sync lane and two transition update
\* lanes. Aliases let the callers keep their own queue class names.
Rank(lane, first, second) ==
  CASE lane = "sync" -> 2
    [] lane = first -> 256
    [] lane = second -> 512

Leader(lanes, first, second) ==
  {lane \in lanes : \A other \in lanes : Rank(lane, first, second) <= Rank(other, first, second)}

NextSelection(pending, suspended, pinged, warm, wip, pendingCommit, first, second) ==
  LET fresh == pending \ suspended
      retry == pending \cap pinged
      prewarm == pending \ warm
      candidate == Leader(
        IF fresh # {} THEN fresh
        ELSE IF retry # {} THEN retry
        ELSE IF pendingCommit THEN {} ELSE prewarm, first, second)
      retain == wip # {} /\ wip \cap suspended = {} /\
        \A lane \in Leader(wip, first, second), next \in candidate :
          Rank(lane, first, second) <= Rank(next, first, second)
  IN IF candidate # {} /\ retain THEN wip ELSE candidate

Pick(pending, wip, first, second) ==
  NextSelection(pending, {}, {}, {}, wip, FALSE, first, second)

\* One optional two-transition entanglement, already intersected with
\* the live root lanes by the caller. The result is the render set.
Expand(selection, entangled) ==
  IF selection \cap entangled # {} THEN selection \cup entangled ELSE selection
====
