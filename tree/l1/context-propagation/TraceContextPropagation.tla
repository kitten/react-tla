---- MODULE TraceContextPropagation ----
EXTENDS ContextPropagation, ContextPropagationObservation
VARIABLE cursor

TraceInit == Init /\ cursor = 1
Step(s) ==
  CASE s.op = "arrange" -> Arrange(s.topology)
    [] s.op = "mount" -> Mount
    [] s.op = "offer" -> Offer(s.provider, s.version, s.lane)
    [] s.op = "capture" -> Capture({s.lane})
    [] s.op = "abort" -> Abort
    [] s.op = "admit" -> Admit
    [] s.op = "publish" -> Publish /\ Visible'.providers = s.providers /\ Visible'.readings = s.readings
    [] s.op = "layout" -> Layout
    [] s.op = "view" -> UNCHANGED vars /\ Visible.providers = s.providers /\ Visible.readings = s.readings

TraceNext ==
  /\ cursor <= Len(Steps) /\ Step(Steps[cursor])
  /\ cursor' = cursor + 1

\* @ref LLP 0045#b6
NeverAccepted == cursor <= Len(Steps)
====
