---- MODULE FabricEventQueueCaller ----
EXTENDS FabricEventQueue
VARIABLE position
CallerVars == <<vars, position>>
CallerInit == Init /\ position = 0
Event(target, kind) == [target |-> target, kind |-> kind, unique |-> TRUE]
Advance ==
  /\ position < 7
  /\ CASE position \in {0, 2, 5} -> AcceptInput(Event("a", "move"))
       [] position = 1 -> AcceptInput(Event("b", "up"))
       [] position = 3 -> Take
       [] OTHER -> Deliver
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_CallerVars

\* @ref LLP 0305#b4
CallerIndependent == position < 7 => ENABLED Advance

\* @ref LLP 0305#b4
CallerDelivery ==
  /\ (position = 5 => delivered = <<3>>)
  /\ (position = 7 => delivered = <<3, 2>> /\ Len(queue) = 1 /\ queue[1].id = 4)
====
