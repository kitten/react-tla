---- MODULE ViewTransitionCommitCaller ----
EXTENDS ViewTransitionCommit
VARIABLE pos
CallerInit == Init /\ pos = 0
Word ==
  CASE pos = 0 -> Setup("transition", "next") /\ UNCHANGED remaining
    [] pos \in {1, 2} -> Add("forward")
    [] pos = 3 -> Add("selected")
    [] pos = 4 -> Seal
    [] pos = 5 -> Mutate
    [] pos = 6 -> Finish
    [] pos = 7 -> GestureNoWork(FALSE)
    [] pos = 8 -> GestureNoWork(TRUE)
Advance == /\ pos < 9 /\ Word /\ pos' = pos + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos>>

\* @ref LLP 0323#b5
CallerProgress == pos < 9 => ENABLED Advance

\* @ref LLP 0323#b5
CallerOutcome ==
  /\ (pos = 7 => callback = "enter" /\ capture.types = <<"forward", "selected">>)
  /\ (pos = 8 => gesture = "reject" /\ Current = "next")
  /\ (pos = 9 => gesture = "noop" /\ Current = "next")
====
