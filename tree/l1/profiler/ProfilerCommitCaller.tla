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
CallerProgress ==
  /\ pos \in 0..8
  /\ (ENABLED Advance) = (pos < 8)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)

\* @ref LLP 0321#b3
CallerPhases ==
  /\ left = 0 /\ CallbackOrder /\ PhaseAndTiming
  /\ enabled = (pos > 0)
  /\ cost = (IF pos = 0 THEN 0 ELSE IF pos <= 4 THEN 1 ELSE 5)
  /\ start = (IF pos <= 4 THEN 0 ELSE 1)
  /\ window = <<"idle", "mutation", "layout", "passive">>[1 + (pos % 4)]
  /\ screen.id = (IF pos < 2 THEN 0 ELSE IF pos < 6 THEN 1 ELSE 2)
  /\ (pos > 0 => IF window = "mutation" THEN ticket.values = <<cost>> ELSE screen.values = <<cost>>)
  /\ (pos = 4 => log[1][2] = "mount")
  /\ (pos = 8 => log[1][2] = "update")
====
