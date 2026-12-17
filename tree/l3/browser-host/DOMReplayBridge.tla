---- MODULE DOMReplayBridge ----
EXTENDS ReplaySchedule
VARIABLES host, inputs, queue, log
Abstract == INSTANCE DOMHydrationEvents WITH Kinds <- {"click", "mouseover", "mouseout"},
  Budget <- 3, host <- host, inputs <- inputs, slot <- queue, log <- log

BridgeInit == Init /\ Abstract!Init

Project ==
  CASE phase = "start" -> Abstract!Receive("mouseover", FALSE)
    [] phase = "first" -> Abstract!Receive(IF clear THEN "mouseout" ELSE "mouseover", FALSE)
    [] phase = "blocked" -> Abstract!Hydrate
    [] phase = "layout" -> Abstract!Receive("click", FALSE)
    [] phase = "click" -> Abstract!Notify
    [] phase = "service" -> Abstract!Replay
    [] OTHER -> UNCHANGED <<host, inputs, queue, log>>

Advance == Next /\ Project
BridgeSpec == BridgeInit /\ [][Advance]_<<vars, host, inputs, queue, log>>

\* @ref LLP 0417#b2
RefinesHandoff ==
  /\ (phase # "done" => ENABLED Advance)
  /\ committed = ("boundary" \in host.committed)
  /\ notified = ("boundary" \in host.closed)
  /\ queue.id = slot /\ queue.waiting = (slot > 0 /\ ~notified)
  /\ Abstract!LatestMouse /\ Abstract!ReplayAfterNotice /\ Abstract!BlockedDiscrete
  /\ (phase = "done" =>
        log = (IF clear THEN <<Abstract!Result(3, "click", "native")>>
               ELSE <<Abstract!Result(3, "click", "native"), Abstract!Result(2, "mouseover", "replay")>>))
====
