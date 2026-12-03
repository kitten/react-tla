---- MODULE TraceUpdates ----
EXTENDS ConcurrentUpdates, UpdateObservation
VARIABLE position
TraceInit == Init /\ position = 1

TraceStep(s) ==
  CASE s.op = "dispatch" -> Dispatch(s.lane)
    [] s.op = "transfer" -> Transfer
    [] s.op = "offer" -> Reoffer(s.lane)
    [] s.op = "prepare" -> Prepare(s.lane, {s.extra[i] : i \in DOMAIN s.extra}, 3)
    [] s.op = "begin" -> Begin
    [] s.op = "read" -> Begin /\ begun' = Hook /\ candidate' = s.value
    [] s.op = "yield-on" -> Walk /\ yieldFlag'
    [] s.op = "pause" -> Walk /\ phase' = "paused"
    [] s.op = "resume" -> Walk /\ phase = "paused" /\ phase' = "open"
    [] s.op = "discard" -> Discard
    [] s.op = "finish" -> Finish
    [] s.op = "commit" -> Commit /\ screen' = s.value
    [] s.op = "observe" -> screen = s.value /\ UNCHANGED vars

TraceNext ==
  /\ position <= Len(Steps)
  /\ TraceStep(Steps[position])
  /\ position' = position + 1

\* @ref LLP 0041#b7 @source DERIVED
NeverAccepted == position <= Len(Steps)
====
