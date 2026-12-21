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
CallerProgress ==
  /\ pos \in 0..8
  /\ (ENABLED Advance) = (pos < 8)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)

\* @ref LLP 0318#b4
CallerResults ==
  /\ remaining = 0 /\ InstalledAtPublication /\ WrapperPublication
  /\ attempt = (IF pos = 0 THEN 0 ELSE IF pos < 5 THEN 1 ELSE 2)
  /\ proposed = (IF pos \in 1..3 THEN 2 ELSE IF pos \in {5, 6} THEN 3 ELSE 0)
  /\ renderCall = (pos = 2) /\ installed = (IF pos < 7 THEN 1 ELSE 3)
  /\ wrapper = (IF pos < 7 THEN 0 ELSE 2)
  /\ seen = (IF pos < 2 THEN 0 ELSE IF pos = 8 THEN 3 ELSE 1)
  /\ result = (IF pos < 3 THEN 0 ELSE IF pos = 8 THEN 3 ELSE 1)
  /\ window = (IF pos < 6 THEN "idle" ELSE IF pos = 6 THEN "mutation" ELSE "layout")
  /\ (pos = 2 => result = 0)
  /\ (pos = 3 => result = 1)
  /\ (pos = 8 => result = 3 /\ wrapper = 2)
====
