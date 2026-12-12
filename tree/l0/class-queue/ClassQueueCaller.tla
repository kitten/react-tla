---- MODULE ClassQueueCaller ----
EXTENDS ClassQueue
VARIABLE position

CallerInit == Init /\ position = 0
Advance ==
  /\ position < 10
  /\ CASE position = 0 -> Submit("append", "x", 0, "defer", TRUE)
       [] position = 1 -> Submit("merge", "y", 1, "sync", TRUE)
       [] position = 2 -> Prepare({"sync"})
       [] position = 3 -> Discard
       [] position = 4 -> Prepare({"sync"})
       [] position = 5 -> Publish
       [] position = 6 -> Layout
       [] position = 7 -> Prepare({"sync", "defer"})
       [] position = 8 -> Publish
       [] position = 9 -> Layout
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars, position>>

\* @ref LLP 0311#b5
CallerProgress == position < 10 => ENABLED Advance

\* @ref LLP 0311#b5
CallerObservesRebase ==
  /\ (position = 7 => value["x"] = 0 /\ value["y"] = 1 /\ delivered = <<2>>)
  /\ (position = 10 => value["x"] = Props /\ value["y"] = 1 /\ delivered = <<2, 1>>)
====
