---- MODULE TraceStarvation ----
EXTENDS Integers, Sequences, StarvationObservation
VARIABLES offered, committed, cursor
P == INSTANCE StarvationContract
Init == P!Init /\ cursor = 1
Next ==
  /\ cursor \in DOMAIN Steps
  /\ LET row == Steps[cursor]
     IN /\ IF row.kind # ""
           THEN P!Offer(row.kind)
           ELSE IF row.gained # {} THEN P!Publish(row.gained)
                ELSE UNCHANGED <<offered, committed>>
        /\ committed' = row.visible
  /\ cursor' = cursor + 1

\* @ref LLP 0046#b7
NeverAccepted == cursor <= Len(Steps)
====
