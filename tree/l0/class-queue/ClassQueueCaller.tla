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
CallerProgress ==
  /\ position \in 0..10
  /\ (ENABLED Advance) = (position < 10)
  /\ ~ENABLED (Advance /\ position' # 1 + position)

\* @ref LLP 0311#b5
CallerObservesRebase ==
  /\ Len(requests) = (IF position < 2 THEN position ELSE 2)
  /\ (position > 0 => requests[1] = Queue!Entry(
       [id |-> 1, kind |-> "append", key |-> "x", arg |-> 0, callback |-> TRUE], <<>>, {"defer"}))
  /\ (position > 1 => requests[2] = Queue!Entry(
       [id |-> 2, kind |-> "merge", key |-> "y", arg |-> 1, callback |-> TRUE], <<>>, {"sync"}))
  /\ candidate.ready = (position \in {3, 5, 8})
  /\ (candidate.ready => candidate.classes = (IF position < 6 THEN {"sync"} ELSE {"sync", "defer"}))
  /\ acknowledged = (IF position < 6 THEN {} ELSE IF position < 9 THEN {2} ELSE {1, 2})
  /\ delivered = (IF position <= 6 THEN <<>> ELSE IF position < 10 THEN <<2>> ELSE <<2, 1>>)
  /\ CandidateMatches /\ CallbackPlan /\ CallbackDelivery /\ PublicationMatches
  /\ (position = 6 => layout = <<2>>)
  /\ (position = 9 => layout = <<1>>)
  /\ (position \notin {6, 9} => layout = <<>>)
  /\ (position = 7 => value["x"] = 0 /\ value["y"] = 1 /\ delivered = <<2>>)
  /\ (position = 10 => value["x"] = Props /\ value["y"] = 1 /\ delivered = <<2, 1>>)
====
