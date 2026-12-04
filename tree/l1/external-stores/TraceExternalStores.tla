---- MODULE TraceExternalStores ----
EXTENDS ExternalStores, StoreObservation
VARIABLE cursor
TraceInit == Init /\ cursor = 1
TraceStep(step) ==
  CASE step.op = "dispatch" -> Dispatch(step.lane)
    [] step.op = "start" -> Start(step.lane)
    [] step.op = "read" -> Read(step.value)
    [] step.op = "write" -> Write(step.value)
    [] step.op = "accept" -> Accept
    [] step.op = "retry" -> ~PendingSync /\ Blocking(step.value)
    [] step.op = "sync" -> PendingSync /\ Blocking(step.value)
    [] step.op = "publish" -> Publish /\ screen'.values = step.values
    [] step.op = "layout" -> Layout
    [] step.op = "subscribe" -> Subscribe

TraceNext ==
  /\ cursor <= Len(Steps)
  /\ TraceStep(Steps[cursor])
  /\ cursor' = cursor + 1

\* @ref LLP 0043#b6
NeverAccepted == cursor <= Len(Steps)
====
