---- MODULE DOMHydrationEventContract ----

(* The Plan 8 successful boundary completion exposes its closed set.
   The slot is a single mouse replay slot for one target container. *)
Notified(host, boundary) == boundary \in host.closed

Disposition(kind, blocked, syncSucceeds) ==
  IF ~blocked THEN "deliver"
  ELSE CASE kind = "mouseover" -> "queue"
         [] kind = "click" -> IF syncSucceeds THEN "sync" ELSE "stop"
         [] OTHER -> "drop"

====
