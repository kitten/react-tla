---- MODULE ChildrenMappingCaller ----
EXTENDS ChildrenMapping
VARIABLE pos
CallerInit == Init /\ pos = 0
Advance ==
  /\ pos < 2
  /\ Probe(IF pos = 0 THEN "changed" ELSE "group")
  /\ UNCHANGED remaining /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0325#b2
CallerProgress ==
  /\ pos \in 0..2
  /\ (ENABLED Advance) = (pos < 2)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)
  /\ remaining = 0

\* @ref LLP 0325#b2
CallerPaths ==
  /\ chosen = (IF pos = 0 THEN "none" ELSE IF pos = 1 THEN "changed" ELSE "group")
  /\ ReplacementPaths
====
