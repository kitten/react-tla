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

\* @ref LLP 0310#b3
CallerAvailable ==
  position < 4 => ENABLED (Advance /\ position' = position + 1 /\
    CASE position = 0 -> slot'.id = 1 /\ slot'.waiting /\ inputs' = <<Result(1, "mouseover", "queue")>>
      [] position = 1 -> host' = Commit /\ slot'.waiting
      [] position = 2 -> Notified(host', Boundary) /\ ~slot'.waiting /\ slot'.id = 1
      [] OTHER -> log' = <<Result(1, "mouseover", "replay")>> /\ slot' = Empty)
====
