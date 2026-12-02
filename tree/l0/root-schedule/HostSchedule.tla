---- MODULE HostSchedule ----
\* Observed schedule steps. A microtask's pending bit and rendered roots come from the host.
EXTENDS RootSchedule, ScheduleObservation
VARIABLES cursor, ok

HostVars == <<vars, cursor, ok>>
HostInit == Init /\ cursor = 0 /\ ok = TRUE

Pending == scheduled1 \/ scheduled2

Apply(step) ==
  CASE step.op = "update" ->
         update(step.root, step.lane, step.claimsTransition) /\ ok' = ok
    [] step.op = "microtask" ->
         LET emptyDrain == ~step.inspectGesture /\ microtasks = 0 /\
                           (continued \/ (step.eagerBailout /\ ~Pending))
         IN /\ IF emptyDrain THEN UNCHANGED vars ELSE runMicrotask
            /\ ok' =
                 /\ ok
                 /\ step.rendered1 = (~emptyDrain /\ scheduled1 /\ flushed1')
                 /\ step.rendered2 = (~emptyDrain /\ scheduled2 /\ flushed2')
                 /\ IF step.inspectGesture
                     THEN /\ gestureWalk' = step.gestureWalk
                          /\ (node1' # 0) = step.task1 /\ (node2' # 0) = step.task2
                          \* The exercised gesture drains leave the mock host callback
                          \* pending even if React has cancelled every root task.
                          /\ step.pending
                     ELSE Pending' = step.pending
    [] step.op = "yield" ->
         IF node1 # 0
         THEN IF flushed1
              \* The generated fixture writes the same value in both lanes.
              \* The transition can finish without another rendered value.
              THEN yieldCallback("r1", FALSE) /\ ok' = (ok /\ ~step.pending /\ ~step.saw)
              ELSE yieldCallback("r1", TRUE)
                   /\ ok' = (ok /\ step.pending /\ step.saw /\ step.resumed = continued)
         ELSE /\ steps > 0 /\ microtasks = 0 /\ callback = "none" /\ UNCHANGED vars
              /\ ok' = (ok /\ ~step.pending /\ ~step.saw)
    [] step.op = "begin" -> beginCallback(step.root) /\ ok' = ok
    [] step.op = "finish" -> finishCallback(step.root, step.outcome) /\ ok' = (ok /\ step.saw)
    [] step.op = "expect" ->
         /\ ok' = (ok /\ continued /\ continuedRoot = step.root /\ step.saw)
         /\ UNCHANGED vars

HostNext ==
  IF cursor = Len(Steps) THEN UNCHANGED HostVars
  ELSE /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"update", "microtask", "yield", "begin", "finish", "expect"}
    /\ Steps[i].root \in {"r1", "r2"}
    /\ Steps[i].lane \in {"sync", "concurrent", "gesture", "ordinary", "none"}
NeverAccepted == cursor < Len(Steps) \/ ~ok
====
