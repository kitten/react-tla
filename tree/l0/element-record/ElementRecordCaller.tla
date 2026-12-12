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
CallerProgress == pos < 2 => ENABLED Advance

\* @ref LLP 0326#b4
CallerFields ==
  /\ (pos = 1 => result.key = "spread")
  /\ (pos = 2 => result.ref = "null" /\ result.child = "original")
====
