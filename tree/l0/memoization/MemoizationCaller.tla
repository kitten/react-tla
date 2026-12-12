---- MODULE MemoizationCaller ----
EXTENDS Memoization
VARIABLE pos
CallerInit == Init /\ pos = 0
Advance ==
  /\ pos < 2
  /\ Probe(IF pos = 0 THEN "empty" ELSE "missing")
  /\ UNCHANGED remaining /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0317#b3
CallerProgress == pos < 2 => ENABLED Advance

\* @ref LLP 0317#b3
CallerResults == pos > 0 => reuse = (pos = 1) /\ bailout = (pos = 1)
====
