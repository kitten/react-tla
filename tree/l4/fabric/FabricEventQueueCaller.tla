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
CallerIndependent ==
  /\ (CallerInit => position = 0 /\ Init)
  /\ position \in 0..7
  /\ (ENABLED Advance) = (position < 7)
  /\ ~ENABLED (Advance /\ position' # 1 + position)

\* @ref LLP 0305#b4
CallerDelivery ==
  /\ LET item(i) == [id |-> i, target |-> IF i = 2 THEN "b" ELSE "a",
                     kind |-> IF i = 2 THEN "up" ELSE "move", unique |-> TRUE]
     IN /\ admitted = (IF position < 3 THEN position ELSE IF position < 6 THEN 3 ELSE 4)
        /\ (admitted > 0 => lastInput = item(admitted))
        /\ queue = CASE position = 1 -> <<item(1)>>
                     [] position = 2 -> <<item(1), item(2)>>
                     [] position = 3 -> <<item(3), item(2)>>
                     [] position \in {6, 7} -> <<item(4)>>
                     [] OTHER -> <<>>
        /\ batch = CASE position = 4 -> <<item(3), item(2)>>
                     [] position \in {5, 6} -> <<item(2)>>
                     [] OTHER -> <<>>
  /\ (position < 5 => delivered = <<>>)
  /\ (position = 6 => delivered = <<3>>)
  /\ (position = 5 => delivered = <<3>>)
  /\ (position = 7 => delivered = <<3, 2>> /\ Len(queue) = 1 /\ queue[1].id = 4)
====
