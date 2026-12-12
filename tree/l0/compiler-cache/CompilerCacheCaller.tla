---- MODULE CompilerCacheCaller ----
EXTENDS CompilerCache
VARIABLE pos
CallerInit == InitWith(FALSE, 2) /\ pos = 0
Word ==
  CASE pos \in {0, 3} -> Begin /\ UNCHANGED left
    [] pos = 1 -> Read(1, 1)
    [] pos = 2 -> Discard
    [] pos = 4 -> Read(1, 2)
    [] pos = 5 -> Read(2, 3)
    [] pos = 6 -> Commit
Advance == /\ pos < 7 /\ Word /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0322#b4
CallerProgress == pos < 7 => ENABLED Advance

\* @ref LLP 0322#b4
CallerCache ==
  /\ (pos = 5 => reported = <<0, 0>>)
  /\ (pos = 7 => current = <<<<2, 20>>, <<3, 30>>>>)
====
