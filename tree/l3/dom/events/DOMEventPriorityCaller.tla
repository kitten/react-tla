---- MODULE DOMEventPriorityCaller ----
EXTENDS DOMEventPriority
VARIABLE position
CallerVars == <<vars, position>>
CallerInit == Init /\ position = 0
Advance ==
  /\ position < 4
  /\ CASE position = 0 -> Admit("mousemove", "none") /\ UNCHANGED remaining
       [] position = 1 -> Admit("click", "none") /\ UNCHANGED remaining
       [] position = 2 -> Checkpoint
       [] position = 3 -> Flush("task", "continuous")
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_CallerVars

ExpectedStep ==
  /\ position' = position + 1
  /\ CASE position \in {0, 1} ->
           LET key == IF position = 0 THEN "mousemove" ELSE "click"
               lane == IF position = 0 THEN "continuous" ELSE Sync
           IN /\ pending' = pending \cup {lane}
              /\ observations' = Append(observations, [kind |-> key, ambient |-> "none", class |-> lane])
              /\ UNCHANGED <<history, selected, remaining>>
       [] position = 2 -> Served("checkpoint", Sync)
       [] OTHER -> Served("task", "continuous")

\* @ref LLP 0309#b3
CallerCanAdvance ==
  /\ (ENABLED Advance) = (position < 4)
  /\ ~ENABLED (Advance /\ ~ExpectedStep)
====
