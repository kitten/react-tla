---- MODULE ChildrenTraversalCaller ----
EXTENDS ChildrenTraversal
VARIABLE pos
CallerInit == Init /\ pos = 0
Advance ==
  /\ pos < 2
  /\ Probe(IF pos = 0 THEN "nested" ELSE "wrapped")
  /\ UNCHANGED remaining /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0315#b4
CallerProgress ==
  /\ pos \in 0..2
  /\ (ENABLED Advance) = (pos < 2)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)
  /\ remaining = 0

\* @ref LLP 0315#b4
CallerResults ==
  /\ selected = (IF pos = 0 THEN "none" ELSE IF pos = 1 THEN "nested" ELSE "wrapped")
  /\ OrderedVisits /\ FilteredWithPaths /\ SingleElement
====
