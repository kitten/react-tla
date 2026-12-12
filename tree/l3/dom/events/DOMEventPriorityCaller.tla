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

\* @ref LLP 0309#b3
CallerCanAdvance == position < 4 => ENABLED Advance
====
