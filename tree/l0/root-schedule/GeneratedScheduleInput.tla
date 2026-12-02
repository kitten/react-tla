---- MODULE GeneratedScheduleInput ----
EXTENDS RootSchedule, GeneratedWords

VARIABLES word, cursor

\* The generator starts after mounting and draining the bootstrap
\* microtask. A flush normally drains a pending update. After a
\* yielded slice the host can also drain an empty microtask queue.
InputInit ==
  /\ Init
  /\ word \in Words
  /\ cursor = 0

InputStep(symbol) ==
  CASE symbol = "schedule" -> update("r1", "sync", FALSE)
    [] symbol = "transition" -> update("r1", "concurrent", TRUE)
    [] symbol = "flush" ->
       IF continued /\ microtasks = 0 THEN UNCHANGED vars ELSE runMicrotask
    [] symbol = "continue" ->
       IF node1 # 0 THEN yieldCallback("r1", TRUE)
       ELSE /\ steps > 0 /\ microtasks = 0 /\ callback = "none"
            /\ UNCHANGED vars

InputNext ==
  /\ cursor < Len(word)
  /\ UNCHANGED word
  /\ InputStep(word[cursor + 1])
  /\ cursor' = cursor + 1

NoInvalidWordCompletes == cursor = 0 \/ cursor < Len(word)
====
