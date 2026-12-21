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
CallerProgress ==
  /\ pos \in 0..2
  /\ (ENABLED Advance) = (pos < 2)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)
  /\ remaining = 0

\* @ref LLP 0317#b3
CallerResults ==
  /\ profile = (IF pos = 0 THEN "none" ELSE IF pos = 1 THEN "empty" ELSE "missing")
  /\ Dependencies /\ ComponentDecision
====
