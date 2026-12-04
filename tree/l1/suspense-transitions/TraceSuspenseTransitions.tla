---- MODULE TraceSuspenseTransitions ----
EXTENDS SuspenseTransitions, SuspenseTransitionObservation
VARIABLE cursor

TraceInit == Init /\ cursor = 1
TraceStep(s) ==
  CASE s.op = "mount" -> Mount(s.id)
    [] s.op = "start" -> Start(s.kind, s.value, s.id, s.blockers)
    [] s.op = "settle" -> Settle(s.token)
    [] s.op = "blocked" -> PrimaryBlocked /\ Blocked
    [] s.op = "preview" -> Preview(s.base)
    [] s.op = "admit" -> Admit
    [] s.op = "publish" -> Publish /\ Visible' = s.frame
    [] s.op = "layout" -> Layout
    [] s.op = "view" -> Visible = s.frame /\ UNCHANGED vars

TraceNext ==
  /\ cursor <= Len(Steps)
  /\ TraceStep(Steps[cursor])
  /\ cursor' = cursor + 1

\* @ref LLP 0044#b6
NeverAccepted == cursor <= Len(Steps)
====
