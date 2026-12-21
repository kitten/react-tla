---- MODULE ClassReconcilerCaller ----
EXTENDS ClassReconciler
VARIABLE position
CallerInit == ComposeInit /\ position = 0
Advance ==
  /\ position < 12
  /\ CASE position = 0 -> OfferClass("append", "x", 0, "defer", TRUE)
       [] position = 1 -> OfferClass("merge", "y", 1, "sync", TRUE)
       [] position \in {2, 4} -> PrepareClass({"sync"})
       [] position = 3 -> DiscardClass
       [] position = 8 -> PrepareClass({"sync", "defer"})
       [] position \in {5, 9} -> SealClass
       [] position \in {6, 10} -> MutateClass
       [] OTHER -> FinishClass
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_<<classVars, position>>

\* @ref LLP 0314#b5
CallerProgress ==
  /\ position \in 0..12
  /\ (ENABLED Advance) = (position < 12)
  /\ ~ENABLED (Advance /\ position' # 1 + position)

\* @ref LLP 0314#b5
CallerFrames ==
  /\ Len(requests) = (IF position < 2 THEN position ELSE 2)
  /\ (position > 0 => requests[1] = Queue!Entry(
       [id |-> 1, kind |-> "append", key |-> "x", arg |-> 0, callback |-> TRUE], <<>>, {"defer"}))
  /\ (position > 1 => requests[2] = Queue!Entry(
       [id |-> 2, kind |-> "merge", key |-> "y", arg |-> 1, callback |-> TRUE], <<>>, {"sync"}))
  /\ candidate.ready = (position \in {3, 5, 6, 9, 10})
  /\ (candidate.ready => candidate.classes = (IF position < 7 THEN {"sync"} ELSE {"sync", "defer"}))
  /\ acknowledged = (IF position < 7 THEN {} ELSE IF position < 11 THEN {2} ELSE {1, 2})
  /\ delivered = (IF position <= 7 THEN <<>> ELSE IF position < 12 THEN <<2>> ELSE <<2, 1>>)
  /\ CandidateMatches /\ CallbackPlan /\ CallbackDelivery /\ PublicationMatches
  /\ AcknowledgedFrame /\ RepreparedFrame /\ WholeFrame /\ ClassLayout
  /\ window = CASE position \in {6, 10} -> "mutation"
                [] position \in {7, 11} -> "layout"
                [] OTHER -> "idle"
  /\ (position = 8 => visible.applied = {2} /\ delivered = <<2>> /\ screen.values = ToHost([x |-> 0, y |-> 1]))
  /\ (position = 12 => visible.applied = {1, 2} /\ delivered = <<2, 1>> /\ screen.values = ToHost([x |-> Props, y |-> 1]))
====
