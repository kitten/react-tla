---- MODULE DOMHydrationEventsCaller ----
EXTENDS DOMHydrationEvents
VARIABLE position
CallerInit == Init /\ position = 0
Advance ==
  /\ position < 4
  /\ CASE position = 0 -> Receive("mouseover", FALSE)
       [] position = 1 -> Hydrate
       [] position = 2 -> Notify
       [] position = 3 -> Replay
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_<<vars, position>>

ExpectedStep ==
  /\ position' = position + 1
  /\ CASE position = 0 ->
            /\ inputs' = <<Result(1, "mouseover", "queue")>>
            /\ slot' = [id |-> 1, waiting |-> TRUE]
            /\ UNCHANGED <<host, log>>
       [] position = 1 -> host' = Commit /\ UNCHANGED <<inputs, slot, log>>
       [] position = 2 ->
            /\ Hydration!Step(Tree, host, Notice, host')
            /\ slot' = [id |-> 1, waiting |-> FALSE]
            /\ UNCHANGED <<inputs, log>>
       [] OTHER ->
            /\ log' = <<Result(1, "mouseover", "replay")>> /\ slot' = Empty
            /\ UNCHANGED <<inputs, host>>

\* @ref LLP 0310#b3
CallerAvailable ==
  /\ (CallerInit => position = 0 /\ host = Hydration!Initial(Tree) /\ host.committed = {}
                    /\ host.closed = {} /\ inputs = <<>> /\ slot = Empty /\ log = <<>>)
  /\ (ENABLED Advance) = (position < 4)
  /\ ~ENABLED (Advance /\ ~ExpectedStep)
====
