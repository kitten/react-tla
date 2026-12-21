---- MODULE TraceReconciler ----
EXTENDS Reconciler, ReconcilerObservation
VARIABLE cursor
TraceInit == Init /\ cursor = 1

Check(s) ==
  /\ window = "idle"
  /\ Visible = s.frame /\ attached = s.attached
  /\ UNCHANGED vars

Step(s) ==
  CASE s.op = "offer" -> Offer(s.input)
    [] s.op = "notify" -> Notify(s.version)
    [] s.op = "ready" -> Readiness(s.flag)
    [] s.op = "start" -> Start
    [] s.op = "read" -> Read
    [] s.op = "yield" -> Yield
    [] s.op = "resume" -> Resume
    [] s.op = "discard" -> Discard
    [] s.op = "seal" -> Seal
    [] s.op = "publish" -> Publish /\ Visible' = s.frame /\ attached' = s.attached /\ events' = s.log
    [] s.op = "layout" -> Layout /\ attached' = s.attached /\ events' = events \o s.log
    [] s.op = "passive" -> Passive /\ events' = events \o s.log
    [] s.op = "view" -> Check(s)

TraceNext ==
  /\ cursor <= Len(Steps) /\ Step(Steps[cursor])
  /\ cursor' = cursor + 1

\* @ref LLP 0060#b11
NeverAccepted == cursor <= Len(Steps)
====
