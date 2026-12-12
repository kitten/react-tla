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
CallerProgress == pos < 2 => ENABLED Advance

\* @ref LLP 0325#b2
CallerPaths ==
  /\ (pos = 1 => Len(observed) = 1 /\ observed[1].replacement = "new")
  /\ (pos = 2 => Len(observed) = 2 /\ observed[2].source = <<0, "k">>)
====
