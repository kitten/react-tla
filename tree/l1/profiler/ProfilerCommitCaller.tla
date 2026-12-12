---- MODULE ProfilerCommitCaller ----
EXTENDS ProfilerCommit
VARIABLE pos
CallerInit == Init /\ pos = 0
Advance ==
  /\ pos < 8
  /\ CASE pos \in {0, 4} -> Prepare(TRUE, pos + 1) /\ UNCHANGED left
       [] pos \in {1, 5} -> Mutation
       [] pos \in {2, 6} -> Layout
       [] OTHER -> Passive
  /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0321#b3
CallerProgress == pos < 8 => ENABLED Advance

\* @ref LLP 0321#b3
CallerPhases ==
  /\ (pos = 4 => log[1][2] = "mount")
  /\ (pos = 8 => log[1][2] = "update")
====
