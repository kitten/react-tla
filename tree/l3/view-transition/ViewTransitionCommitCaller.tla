---- MODULE ViewTransitionCommitCaller ----
EXTENDS ViewTransitionCommit
VARIABLES pos, added
CallerInit == Init /\ pos = 0 /\ added = <<>>
RecordType(t) == added' = Append(added, t) /\ Add(t)
Word ==
  CASE pos = 0 -> Setup("transition", "next") /\ UNCHANGED remaining
    [] pos \in {1, 2} -> RecordType("forward")
    [] pos = 3 -> RecordType("selected")
    [] pos = 4 -> Seal
    [] pos = 5 -> Mutate
    [] pos = 6 -> Finish
    [] pos = 7 -> GestureNoWork(FALSE)
    [] pos = 8 -> GestureNoWork(TRUE)
Advance ==
  /\ pos < 9 /\ Word /\ pos' = pos + 1
  /\ IF pos \in 1..3 THEN TRUE ELSE UNCHANGED added
CallerSpec == CallerInit /\ [][Advance]_<<vars,pos,added>>

\* @ref LLP 0323#b5
CallerProgress ==
  /\ pos \in 0..9
  /\ (ENABLED Advance) = (pos < 9)
  /\ ~ENABLED (Advance /\ pos' # 1 + pos)

\* @ref LLP 0323#b5
CallerOutcome ==
  /\ added = SubSeq(<<"forward", "forward", "selected">>, 1,
                    IF pos = 0 THEN 0 ELSE IF pos < 4 THEN pos - 1 ELSE 3)
  /\ screen.id = (IF pos < 6 THEN 0 ELSE 1)
  /\ (pos \in {7, 8} => ~ENABLED (Advance /\
       ~UNCHANGED <<remaining, kind, destination, types, collected, capture, callback, cycleVars, added>>))
  /\ remaining = 0
  /\ kind = (IF pos \in 1..6 THEN "transition" ELSE "none")
  /\ destination = (IF pos = 0 THEN "" ELSE "next")
  /\ types = (IF pos < 2 THEN <<>> ELSE IF pos < 4 THEN <<"forward">> ELSE <<"forward", "selected">>)
  /\ collected = types
  /\ window = (IF pos = 5 THEN "mutation" ELSE IF pos = 6 THEN "layout" ELSE "idle")
  /\ Current = (IF pos < 6 THEN "" ELSE "next")
  /\ capture = (IF pos < 6 THEN Blank ELSE [before |-> "", after |-> "next", types |-> types])
  /\ callback = (IF pos < 7 THEN "none" ELSE "enter")
  /\ gesture = (IF pos < 8 THEN "none" ELSE IF pos = 8 THEN "reject" ELSE "noop")
  /\ (pos = 7 => callback = "enter" /\ capture.types = <<"forward", "selected">>)
  /\ (pos = 8 => gesture = "reject" /\ Current = "next")
  /\ (pos = 9 => gesture = "noop" /\ Current = "next")
====
