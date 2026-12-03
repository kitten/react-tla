---- MODULE EffectListBoundary ----
EXTENDS Integers

VARIABLES ready, active
vars == <<ready, active>>
Empty == [id |-> 0, values |-> <<>>]
Batch(id, values) == [id |-> id, values |-> values]
Init == ready = Empty /\ active = Empty

\* Render owns the completed offer. Commit owns the claimed batch.
Offer(id, values) ==
  /\ ready' = Batch(id, values)
  /\ UNCHANGED active
Invalidate ==
  /\ ready' = Empty
  /\ UNCHANGED active
Claim ==
  /\ ready # Empty /\ active = Empty
  /\ ready' = Empty /\ active' = ready
Release ==
  /\ ready' = ready /\ active' = Empty
====
