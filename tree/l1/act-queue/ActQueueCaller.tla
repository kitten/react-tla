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
CallerProgress == pos < 12 => ENABLED Advance

\* @ref LLP 0320#b3
CallerQueue ==
  /\ (pos <= 7 => published = <<>>)
  /\ (pos = 6 => waiting /\ depth = 1)
  /\ (pos = 12 => published = <<1, 2, 3>> /\ ~draining)
====
