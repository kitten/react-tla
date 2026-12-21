---- MODULE ElementRecordCaller ----
EXTENDS ElementRecord
VARIABLE pos
CallerInit == Init /\ pos = 0
Advance ==
  /\ pos < 2
  /\ Probe(IF pos = 0 THEN "jsxKey" ELSE "cloneNullRef")
  /\ UNCHANGED left /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0326#b4
CallerProgress ==
  /\ pos \in 0..2
  /\ (ENABLED Advance) = (pos < 2)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)
  /\ left = 0

\* @ref LLP 0326#b4
CallerFields ==
  /\ observed = (IF pos = 0 THEN "none" ELSE IF pos = 2 THEN "cloneNullRef" ELSE "jsxKey")
  /\ Construction /\ Cloning /\ Brand
====
