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
CallerProgress == position < 12 => ENABLED Advance

\* @ref LLP 0314#b5
CallerFrames ==
  /\ (position = 8 => visible.applied = {2} /\ delivered = <<2>> /\ screen.values = ToHost([x |-> 0, y |-> 1]))
  /\ (position = 12 => visible.applied = {1, 2} /\ delivered = <<2, 1>> /\ screen.values = ToHost([x |-> Props, y |-> 1]))
====
