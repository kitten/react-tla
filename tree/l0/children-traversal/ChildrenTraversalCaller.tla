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
CallerProgress == pos < 2 => ENABLED Advance

\* @ref LLP 0315#b4
CallerResults == (pos = 1 => Len(visits) = 4 /\ Len(output) = 3)
                 /\ (pos = 2 => ~only /\ Len(output) = 1)
====
