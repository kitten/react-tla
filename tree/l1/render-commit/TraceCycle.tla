---- MODULE TraceCycle ----
EXTENDS RenderCommit, CycleObservation

VARIABLE position
TraceInit == Init /\ position = 1

TraceStep(s) ==
  CASE s.op = "place" -> Place
    [] s.op = "prepare" -> Prepare(s.class, s.size, s.values)
    [] s.op = "walk" -> Walk /\ phase' = s.phase /\ begun' = s.size /\ yieldFlag' = s.flag
    [] s.op = "finish" -> Finish
    [] s.op = "claim" -> Claim /\ screen.values = s.values
    [] s.op = "mutate" -> Mutate(s.flag) /\ screen'.values = s.values /\ events' = s.log
    [] s.op = "layout" -> Layout /\ NewEvents = s.log
    [] s.op = "flush" -> Flush /\ NewEvents = s.log
    [] s.op = "paint" -> Paint /\ owed = 1
    [] s.op = "observe" -> screen.values = s.values /\ UNCHANGED vars

TraceNext ==
  /\ position <= Len(Steps)
  /\ TraceStep(Steps[position])
  /\ position' = position + 1

\* @ref LLP 0040#b6 @source DERIVED
NeverAccepted == position <= Len(Steps)
====
