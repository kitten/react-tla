---- MODULE HostSchedule ----
\* Observed schedule steps. A microtask's pending bit and rendered roots come from the host.
EXTENDS RootSchedule, ScheduleObservation
VARIABLES cursor, ok

HostVars == <<steps, microtasks, mint, lane1, lane2, node1, node2, count1, count2,
              scheduled1, scheduled2, flushed1, flushed2, gestureRendered1, gestureRendered2,
              callback, seen, continued, continuedRoot, cursor, ok>>
HostInit == Init /\ cursor = 0 /\ ok = TRUE

Pending == scheduled1 \/ scheduled2

Apply(step) ==
  CASE step.op = "update" ->
         update(step.root, step.lane) /\ ok' = ok
    [] step.op = "microtask" ->
         /\ runMicrotask
         /\ IF step.gestureRendered
            THEN /\ ok' = ok /\ step.pending /\ ~Pending'
                 /\ (gestureRendered1' \/ gestureRendered2')
                 /\ (step.rendered1 => flushed1')
                 /\ (step.rendered2 => flushed2')
            ELSE /\ ok' = ok /\ Pending' = step.pending
                 /\ (step.rendered1 => flushed1')
                 /\ (step.rendered2 => flushed2')
    [] step.op = "begin" -> beginCallback(step.root) /\ ok' = ok
    [] step.op = "finish" -> finishCallback(step.root, step.outcome) /\ ok' = (ok /\ step.saw)
    [] step.op = "expect" ->
         /\ ok' = (ok /\ continued /\ continuedRoot = step.root /\ step.saw)
         /\ UNCHANGED <<steps, microtasks, mint, lane1, lane2, node1, node2, count1, count2,
                       scheduled1, scheduled2, flushed1, flushed2, gestureRendered1, gestureRendered2,
                       callback, seen, continued, continuedRoot>>

HostNext ==
  IF cursor = Len(Steps) THEN UNCHANGED HostVars
  ELSE /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"update", "microtask", "begin", "finish", "expect"}
    /\ Steps[i].root \in {"r1", "r2"}
    /\ Steps[i].lane \in {"sync", "concurrent", "gesture", "none"}
NeverAccepted == cursor < Len(Steps) \/ ~ok
====
