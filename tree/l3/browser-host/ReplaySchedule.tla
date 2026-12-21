---- MODULE ReplaySchedule ----
EXTENDS Naturals, Sequences

\* enableHydrationChangeEvent selects in-commit service on pin bd1b10d8245d
\* (TRUE) and a normal-priority task on React 19.3.1 (FALSE).
CONSTANT Eager
VARIABLES clear, probed, phase, slot, committed, notified, scheduled, tick, events
vars == <<clear, probed, phase, slot, committed, notified, scheduled, tick, events>>

Init ==
  /\ clear \in BOOLEAN /\ probed \in (IF Eager THEN BOOLEAN ELSE {FALSE})
  /\ phase = "start" /\ slot = 0 /\ committed = FALSE /\ notified = FALSE
  /\ scheduled = FALSE /\ tick = FALSE /\ events = <<>>

Queue ==
  /\ phase = "start" /\ phase' = "first" /\ slot' = 1
  /\ UNCHANGED <<committed, notified, scheduled, tick, events>>
Replace ==
  /\ phase = "first" /\ phase' = "blocked" /\ slot' = IF clear THEN 0 ELSE 2
  /\ events' = Append(events, "blocked")
  /\ UNCHANGED <<committed, notified, scheduled, tick>>
Layout ==
  /\ phase = "blocked" /\ phase' = "layout" /\ committed' = TRUE
  /\ events' = Append(events, "layout")
  /\ UNCHANGED <<slot, notified, scheduled, tick>>
Click ==
  /\ phase = "layout" /\ committed /\ phase' = "click"
  /\ events' = Append(events, "native3")
  /\ UNCHANGED <<slot, committed, notified, scheduled, tick>>
Notify ==
  /\ phase = "click" /\ phase' = "notify" /\ notified' = TRUE
  /\ scheduled' = (slot # 0)
  /\ events' = IF probed THEN Append(events, IF slot = 2 THEN "notify2" ELSE "notify0") ELSE events
  /\ UNCHANGED <<slot, committed, tick>>
Service ==
  /\ scheduled /\ (Eager \/ tick) /\ phase' = "service"
  /\ scheduled' = FALSE
  /\ events' = IF probed THEN Append(events, "flush") ELSE events
  /\ UNCHANGED <<slot, committed, notified, tick>>
Replay ==
  /\ phase = "service" /\ slot # 0 /\ phase' = "replay" /\ slot' = 0
  /\ events' = Append(events, IF slot = 1 THEN "clone1" ELSE "clone2")
  /\ UNCHANGED <<committed, notified, scheduled, tick>>
Microtask ==
  /\ ~tick /\ notified /\ (~Eager \/ slot = 0) /\ tick' = TRUE
  /\ phase' = "microtask" /\ events' = Append(events, "microtask")
  /\ UNCHANGED <<slot, committed, notified, scheduled>>
Finish ==
  /\ phase \in {"microtask", "replay"} /\ tick /\ slot = 0 /\ phase' = "done"
  /\ UNCHANGED <<slot, committed, notified, scheduled, tick, events>>

Next ==
  /\ UNCHANGED <<clear, probed>>
  /\ (Queue \/ Replace \/ Layout \/ Click \/ Notify \/ Service \/ Replay \/ Microtask \/ Finish)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0417#b2
ReplayRefinement ==
  LET delivered == \E i \in 1..Len(events) : events[i] = "clone2"
  IN /\ (notified => committed)
     /\ (phase = "click" => committed /\ ~notified /\ events = <<"blocked", "layout", "native3">>)
     /\ (scheduled => notified /\ slot = 2)
     /\ (delivered => ~clear /\ notified /\ slot = 0 /\ ~scheduled)
     /\ (phase = "done" => delivered = ~clear)
     /\ \A i \in 1..Len(events) : events[i] # "clone1"

\* @ref LLP 0417#b2
ServiceOrder ==
  LET prefix == <<"blocked", "layout", "native3">>
      notice == IF probed THEN (IF clear THEN <<"notify0">> ELSE <<"notify2", "flush">>) ELSE <<>>
      suffix == IF clear THEN <<"microtask">>
                ELSE IF Eager THEN <<"clone2", "microtask">> ELSE <<"microtask", "clone2">>
      following == CASE phase = "start" -> "first"
                     [] phase = "first" -> "blocked"
                     [] phase = "blocked" -> "layout"
                     [] phase = "layout" -> "click"
                     [] phase = "click" -> "notify"
                     [] phase = "notify" -> IF Eager /\ ~clear THEN "service" ELSE "microtask"
                     [] phase = "microtask" -> IF Eager \/ clear THEN "done" ELSE "service"
                     [] phase = "service" -> "replay"
                     [] phase = "replay" -> IF Eager THEN "microtask" ELSE "done"
                     [] OTHER -> "done"
  IN IF phase = "done" THEN events = prefix \o notice \o suffix
     ELSE ENABLED (Next /\ phase' = following)
====
