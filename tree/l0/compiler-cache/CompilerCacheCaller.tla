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
CallerProgress ==
  /\ pos \in 0..7
  /\ (ENABLED Advance) = (pos < 7)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)

\* @ref LLP 0322#b4
CallerCache ==
  /\ left = 0 /\ ~sharing /\ Len(current) = 2
  /\ phase = (IF pos \in {1, 2, 4, 5, 6} THEN "started" ELSE "idle")
  /\ mounted = (pos = 7) /\ atStart = EmptyCache(2)
  /\ reported = <<0, 0>> /\ RowsByCallPosition /\ PairedWrites
  /\ slot = (IF pos \in {2, 3, 5} THEN 1 ELSE IF pos >= 6 THEN 2 ELSE 0)
  /\ (pos < 7 => current = EmptyCache(2))
  /\ draft = CASE pos \in {2, 3} -> <<<<1, 10>>, <<0, 0>>>>
               [] pos = 5 -> <<<<2, 20>>, <<0, 0>>>>
               [] pos >= 6 -> <<<<2, 20>>, <<3, 30>>>>
               [] OTHER -> EmptyCache(2)
  /\ (pos = 5 => reported = <<0, 0>>)
  /\ (pos = 7 => current = <<<<2, 20>>, <<3, 30>>>>)
====
