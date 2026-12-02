---- MODULE GeneratedScheduleInput ----
EXTENDS RootSchedule, GeneratedWords

VARIABLES word, cursor

\* The generator starts after mounting and draining the bootstrap
\* microtask. A flush denotes execution of work, not an idle host drain.
InputInit ==
  /\ Init
  /\ word \in Words
  /\ cursor = 0

InputStep(symbol) ==
  CASE symbol = "schedule" -> update("r1", "sync")
    [] symbol = "transition" -> update("r1", "concurrent")
    [] symbol = "flush" -> runMicrotask
    [] symbol = "continue" ->
       IF node1 # 0 THEN beginCallback("r1")
       ELSE /\ steps > 0 /\ microtasks = 0 /\ callback = "none"
            /\ UNCHANGED vars

InputNext ==
  /\ cursor < Len(word)
  /\ UNCHANGED word
  /\ InputStep(word[cursor + 1])
  /\ cursor' = cursor + 1

NoInvalidWordCompletes == cursor = 0 \/ cursor < Len(word)
====
