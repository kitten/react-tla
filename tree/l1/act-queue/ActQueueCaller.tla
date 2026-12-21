---- MODULE ActQueueCaller ----
EXTENDS ActQueue
VARIABLE pos
CallerInit == Init /\ pos = 0
Word ==
  CASE pos = 0 -> Enter
    [] pos = 1 -> Enqueue /\ UNCHANGED left
    [] pos = 2 -> Enter
    [] pos = 3 -> Enqueue /\ UNCHANGED left
    [] pos = 4 -> Exit(FALSE)
    [] pos = 5 -> Exit(TRUE)
    [] pos = 6 -> Resolve
    [] pos = 7 -> FlushOne
    [] pos = 8 -> Enqueue /\ UNCHANGED left
    [] pos = 9 -> FlushOne
    [] pos = 10 -> FlushOne
    [] pos = 11 -> Finish
Advance == /\ pos < 12 /\ Word /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0320#b3
CallerProgress ==
  /\ pos \in 0..12
  /\ (ENABLED Advance) = (pos < 12)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)

\* @ref LLP 0320#b3
CallerQueue ==
  /\ left = 0 /\ FlushOutsideScope /\ FIFOWork
  /\ depth = CASE pos \in {1, 2, 5, 6} -> 1
               [] pos \in {3, 4} -> 2
               [] OTHER -> 0
  /\ waiting = (pos = 6) /\ draining = (pos \in 7..11)
  /\ issued = SubSeq(<<1, 2, 3>>, 1, IF pos < 2 THEN 0 ELSE IF pos < 4 THEN 1 ELSE IF pos < 9 THEN 2 ELSE 3)
  /\ Len(published) = CASE pos < 8 -> 0
                        [] pos < 10 -> 1
                        [] pos = 10 -> 2
                        [] OTHER -> 3
  /\ (pos <= 7 => published = <<>>)
  /\ (pos = 6 => waiting /\ depth = 1)
  /\ (pos = 12 => published = <<1, 2, 3>> /\ ~draining)
====
