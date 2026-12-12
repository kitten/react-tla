---- MODULE EffectEventCaller ----
EXTENDS EffectEvent
VARIABLE pos
CallerInit == Init /\ pos = 0
Word ==
  CASE pos = 0 -> Prepare(2) /\ UNCHANGED remaining
    [] pos = 1 -> Invoke(TRUE)
    [] pos = 2 -> Invoke(FALSE)
    [] pos = 3 -> Cancel
    [] pos = 4 -> Prepare(3) /\ UNCHANGED remaining
    [] pos = 5 -> Seal
    [] pos = 6 -> Publish
    [] pos = 7 -> Invoke(FALSE)
Advance == /\ pos < 8 /\ Word /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0318#b4
CallerProgress == pos < 8 => ENABLED Advance

\* @ref LLP 0318#b4
CallerResults ==
  /\ (pos = 2 => result = 0)
  /\ (pos = 3 => result = 1)
  /\ (pos = 8 => result = 3 /\ wrapper = 2)
====
