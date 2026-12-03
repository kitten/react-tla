---- MODULE TraceRootSchedule ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* ReactFiberRootScheduler.js:304, 412, 483.
\* Schedule fixtures. A fresh root starts each one. Gesture and a
\* sync-plus-transition pair are included.
EXTENDS RootSchedule
VARIABLES cursor, ok

S(op, root, lane, outcome, kind) ==
  [op |-> op, root |-> root, lane |-> lane, outcome |-> outcome, kind |-> kind]

Steps == <<
  S("update", "r1", "sync", "same", "sync"),
  S("microtask", "r1", "none", "same", "sync"),
  S("expect", "r1", "none", "same", "sync"),
  S("reset", "r1", "none", "same", "sync"),
  S("update", "r1", "concurrent", "same", "concurrent"),
  S("microtask", "r1", "none", "same", "concurrent"),
  S("expect", "r1", "none", "same", "concurrent"),
  S("reset", "r1", "none", "same", "concurrent"),
  S("update", "r1", "sync", "same", "both"),
  S("update", "r2", "concurrent", "same", "both"),
  S("microtask", "r1", "none", "same", "both"),
  S("expect", "r1", "none", "same", "both"),
  S("reset", "r1", "none", "same", "both"),
  S("update", "r1", "concurrent", "same", "continued"),
  S("microtask", "r1", "none", "same", "continued"),
  S("begin", "r1", "none", "same", "continued"),
  S("finish", "r1", "concurrent", "same", "continued"),
  S("expect", "r1", "none", "same", "continued"),
  S("begin", "r1", "none", "fresh", "rescheduled"),
  S("finish", "r1", "concurrent", "fresh", "rescheduled"),
  S("expect", "r1", "none", "fresh", "rescheduled"),
  S("reset", "r1", "none", "same", "gesture-task"),
  S("update", "r1", "gesture", "same", "gesture-task"),
  S("microtask", "r1", "none", "same", "gesture-task"),
  S("expect", "r1", "none", "same", "gesture-task"),
  S("reset", "r1", "none", "same", "gesture-discrete"),
  S("update", "r1", "gesture", "same", "gesture-discrete"),
  S("microtask", "r1", "none", "same", "gesture-discrete"),
  S("update", "r2", "sync", "same", "gesture-discrete"),
  S("microtask", "r2", "none", "same", "gesture-discrete"),
  S("expect", "r1", "none", "same", "gesture-discrete"),
  S("reset", "r1", "none", "same", "paired"),
  S("update", "r1", "sync", "same", "paired"),
  S("update", "r1", "concurrent", "same", "paired"),
  S("microtask", "r1", "none", "same", "paired"),
  S("expect", "r1", "none", "same", "paired"),
  S("reset", "r1", "none", "same", "gesture-followup"),
  S("update", "r1", "gesture", "same", "gesture-followup"),
  S("update", "r2", "sync", "same", "gesture-followup"),
  S("microtask", "r2", "none", "same", "gesture-followup"),
  S("expect", "r1", "none", "same", "gesture-followup"),
  S("reset", "r1", "none", "same", "claimed-ordinary"),
  S("update", "r1", "ordinary", "same", "claimed-ordinary"),
  S("update", "r1", "concurrent", "same", "claimed-ordinary"),
  S("microtask", "r1", "none", "same", "claimed-ordinary"),
  S("expect", "r1", "none", "same", "claimed-ordinary"),
  S("reset", "r1", "none", "same", "ordinary-followup"),
  S("update", "r1", "gesture", "same", "ordinary-followup"),
  S("update", "r2", "ordinary", "same", "ordinary-followup"),
  S("microtask", "r2", "none", "same", "ordinary-followup"),
  S("expect", "r1", "none", "same", "ordinary-followup"),
  S("reset", "r1", "none", "same", "unclaimed-ordinary"),
  S("update", "r1", "ordinary", "same", "unclaimed-ordinary"),
  S("microtask", "r1", "none", "same", "unclaimed-ordinary"),
  S("expect", "r1", "none", "same", "unclaimed-ordinary"),
  S("reset", "r1", "none", "same", "sync-ordinary"),
  S("update", "r1", "ordinary", "same", "sync-ordinary"),
  S("update", "r1", "sync", "same", "sync-ordinary"),
  S("microtask", "r1", "none", "same", "sync-ordinary"),
  S("expect", "r1", "none", "same", "sync-ordinary"),
  S("reset", "r1", "none", "same", "ordinary-blocks-gesture"),
  S("update", "r1", "gesture", "same", "ordinary-blocks-gesture"),
  S("microtask", "r1", "none", "same", "ordinary-blocks-gesture"),
  S("update", "r1", "ordinary", "same", "ordinary-blocks-gesture"),
  S("update", "r2", "sync", "same", "ordinary-blocks-gesture"),
  S("microtask", "r1", "none", "same", "ordinary-blocks-gesture"),
  S("expect", "r1", "none", "same", "ordinary-blocks-gesture"),
  S("reset", "r1", "none", "same", "gesture-suspends-transition"),
  S("update", "r1", "gesture", "same", "gesture-suspends-transition"),
  S("update", "r1", "sync", "same", "gesture-suspends-transition"),
  S("update", "r1", "concurrent", "same", "gesture-suspends-transition"),
  S("microtask", "r1", "none", "same", "gesture-suspends-transition"),
  S("expect", "r1", "none", "same", "gesture-suspends-transition"),
  S("reset", "r1", "none", "same", "gesture-rerender"),
  S("update", "r1", "gesture", "same", "gesture-rerender"),
  S("update", "r2", "sync", "same", "gesture-rerender"),
  S("microtask", "r1", "none", "same", "gesture-rerender"),
  S("expect", "r1", "none", "same", "gesture-followup"),
  S("update", "r1", "sync", "same", "gesture-rerender"),
  S("microtask", "r1", "none", "same", "gesture-rerender"),
  S("expect", "r1", "none", "same", "gesture-rerender"),
  S("reset", "r1", "none", "same", "detached-across-drains"),
  S("update", "r1", "ordinary", "same", "detached-across-drains"),
  S("update", "r1", "concurrent", "same", "detached-across-drains"),
  S("microtask", "r1", "none", "same", "detached-across-drains"),
  S("expect", "r1", "none", "same", "detached-before-gesture"),
  S("update", "r1", "gesture", "same", "detached-across-drains"),
  S("update", "r1", "sync", "same", "detached-across-drains"),
  S("microtask", "r1", "none", "same", "detached-across-drains"),
  S("expect", "r1", "none", "same", "detached-before"),
  S("reset", "r1", "none", "same", "idle-detached-turn"),
  S("update", "r1", "gesture", "same", "idle-detached-turn"),
  S("update", "r1", "ordinary", "same", "idle-detached-turn"),
  S("microtask", "r1", "none", "same", "idle-detached-turn"),
  S("expect", "r1", "none", "same", "detached-before-transition"),
  S("idle-detached-turn", "r1", "none", "same", "idle-detached-turn"),
  S("expect", "r1", "none", "same", "detached-consumed"),
  S("reset", "r1", "none", "same", "preserved-by-slice"),
  S("update", "r1", "ordinary", "same", "preserved-by-slice"),
  S("update", "r1", "concurrent", "same", "preserved-by-slice"),
  S("microtask", "r1", "none", "same", "preserved-by-slice"),
  S("update", "r1", "ordinary", "same", "preserved-by-slice"),
  S("microtask", "r1", "none", "same", "preserved-by-slice"),
  S("tracked-slice", "r1", "none", "same", "preserved-by-slice"),
  S("expect", "r1", "none", "same", "detached-before-gesture"),
  S("reset", "r1", "none", "same", "preserved-by-finish"),
  S("update", "r1", "ordinary", "same", "preserved-by-finish"),
  S("update", "r1", "concurrent", "same", "preserved-by-finish"),
  S("microtask", "r1", "none", "same", "preserved-by-finish"),
  S("begin", "r1", "none", "same", "preserved-by-finish"),
  S("finish", "r1", "none", "idle", "preserved-by-finish"),
  S("expect", "r1", "none", "same", "detached-after-tracked-finish"),
  S("reset", "r1", "none", "same", "count-two"),
  S("update", "r1", "gesture", "same", "count-two"),
  S("update", "r1", "ordinary", "same", "count-two"),
  S("microtask", "r1", "none", "same", "count-two"),
  S("update", "r1", "gesture", "same", "count-two"),
  S("update", "r1", "ordinary", "same", "count-two"),
  S("microtask", "r1", "none", "same", "count-two"),
  S("expect", "r1", "none", "same", "count-two"),
  S("reset", "r1", "none", "same", "detached-callback"),
  S("update", "r1", "gesture", "same", "detached-callback"),
  S("update", "r1", "ordinary", "same", "detached-callback"),
  S("update", "r1", "concurrent", "same", "detached-callback"),
  S("microtask", "r1", "none", "same", "detached-callback"),
  S("expect", "r1", "none", "same", "detached-before"),
  S("gesture-callback", "r1", "none", "same", "detached-callback"),
  S("expect", "r1", "none", "same", "detached-after"),
  S("reset", "r1", "none", "same", "tracked-callback"),
  S("update", "r1", "gesture", "same", "tracked-callback"),
  S("microtask", "r1", "none", "same", "tracked-callback"),
  S("expect", "r1", "none", "same", "gesture-task"),
  S("gesture-callback", "r1", "none", "same", "tracked-callback"),
  S("expect", "r1", "none", "same", "tracked-after")
>>

StepCount == Len(Steps)
Ops == {"update", "microtask", "begin", "finish", "reset", "expect", "gesture-callback", "idle-detached-turn", "tracked-slice"}

TraceInit == Init /\ cursor = 0 /\ ok = TRUE

Expect(kind) ==
  /\ ok' = (ok /\ (
       CASE kind = "sync" ->
              microtasks = 0 /\ ~scheduled1 /\ flushed1 /\ count1 = 0 /\ node1 = 0 /\ ~flushed2
         [] kind = "concurrent" ->
              microtasks = 0 /\ scheduled1 /\ ~flushed1 /\ count1 = 1 /\ node1 # 0 /\
              lane1 = "concurrent" /\ count2 = 0
         [] kind = "both" ->
              microtasks = 0 /\ flushed1 /\ ~scheduled1 /\ count1 = 0 /\ node1 = 0 /\
              ~flushed2 /\ scheduled2 /\ lane2 = "concurrent" /\ count2 = 1 /\ node2 # 0
         [] kind = "continued" ->
              continued /\ continuedRoot = "r1" /\ node1 = seen /\ seen # 0 /\ callback = "none"
         [] kind = "rescheduled" ->
              ~continued /\ node1 # seen /\ count1 = 1 /\ callback = "none"
         [] kind = "gesture-task" ->
              microtasks = 0 /\ scheduled1 /\ ~flushed1 /\ lane1 = "none" /\ gesture1 /\
              count1 = 1 /\ node1 # 0 /\ ~gestureRendered1 /\ ~scheduled2
         [] kind = "gesture-discrete" ->
              microtasks = 0 /\ gestureRendered1 /\ ~scheduled1 /\ gestureWalk = 1 /\
              node1 = 0 /\ count1 = 0 /\ gesture1 /\
              flushed2 /\ ~scheduled2 /\ lane2 = "none" /\ node2 = 0 /\ count2 = 0
         [] kind = "gesture-followup" ->
              gestureWalk = 2 /\ gestureRendered1 /\ ~scheduled1 /\ flushed2
         [] kind = "paired" ->
              microtasks = 0 /\ flushed1 /\ scheduled1 /\ lane1 = "concurrent" /\
              count1 = 1 /\ node1 # 0 /\ ~flushed2 /\ ~scheduled2
         [] kind = "claimed-ordinary" ->
              flushed1 /\ ~ordinaryPending1 /\ lane1 = "concurrent" /\ count1 = 1 /\ node1 # 0
         [] kind = "ordinary-followup" ->
              gestureWalk = 2 /\ gestureRendered1 /\ ~scheduled1 /\ flushed2 /\ ~ordinaryPending2 /\ ~scheduled2
         [] kind = "unclaimed-ordinary" ->
              ~flushed1 /\ ordinaryPending1 /\ node1 # 0 /\ count1 = 1
         [] kind = "sync-ordinary" ->
              flushed1 /\ ~ordinaryPending1 /\ ~scheduled1 /\ node1 = 0 /\ count1 = 0
         [] kind = "ordinary-blocks-gesture" ->
              gesture1 /\ ordinaryPending1 /\ ~gestureRendered1 /\ gestureWalk = 0 /\ node1 # 0 /\ flushed2
         [] kind = "gesture-suspends-transition" ->
              flushed1 /\ gestureWalk = 2 /\ gestureRendered1 /\ gesture1 /\
              lane1 = "concurrent" /\ ~scheduled1 /\ node1 = 0 /\ count1 = 0
         [] kind = "gesture-rerender" ->
              flushed1 /\ gestureWalk = 1 /\ gestureRendered1 /\ gesture1 /\ ~scheduled1 /\ node1 = 0
         [] kind = "detached-before-gesture" ->
              detached1 > 0 /\ ~gesture1 /\ lane1 = "concurrent" /\ node1 # 0
         [] kind = "detached-after-tracked-finish" ->
              detached1 = 1 /\ ~gesture1 /\ lane1 = "none" /\ node1 = 0
         [] kind = "count-two" ->
              detached1 = 2 /\ gesture1 /\ gestureRendered1 /\ lane1 = "none" /\ node1 = 0
         [] kind = "detached-before-transition" ->
              detached1 > 0 /\ gesture1 /\ gestureRendered1 /\ lane1 = "none" /\ node1 = 0
         [] kind = "detached-consumed" ->
              detached1 = 0 /\ gesture1 /\ gestureRendered1 /\ lane1 = "none" /\ node1 = 0
         [] kind = "detached-before" ->
              gesture1 /\ gestureRendered1 /\ detached1 > 0 /\ lane1 = "concurrent" /\ node1 = 0
         [] kind = "detached-after" ->
              gesture1 /\ gestureRendered1 /\ detached1 = 0 /\ lane1 = "none" /\ node1 = 0 /\ flushed1
         [] kind = "tracked-after" ->
              gesture1 /\ gestureRendered1 /\ detached1 = 0 /\ lane1 = "none" /\ node1 = 0 /\ ~flushed1
         [] OTHER -> FALSE))
  /\ UNCHANGED vars

Reset ==
  /\ steps' = 0 /\ microtasks' = 0 /\ mint' = 1
  /\ eventClaimed' = FALSE /\ gestureWalk' = 0 /\ gesture1' = FALSE /\ gesture2' = FALSE
  /\ ordinaryPending1' = FALSE /\ ordinaryPending2' = FALSE
  /\ detached1' = 0 /\ detached2' = 0
  /\ lane1' = "none" /\ lane2' = "none"
  /\ node1' = 0 /\ node2' = 0
  /\ count1' = 0 /\ count2' = 0
  /\ scheduled1' = FALSE /\ scheduled2' = FALSE
  /\ flushed1' = FALSE /\ flushed2' = FALSE
  /\ gestureRendered1' = FALSE /\ gestureRendered2' = FALSE
  /\ callback' = "none" /\ seen' = 0
  /\ continued' = FALSE /\ continuedRoot' = "r1"
  /\ ok' = TRUE

Apply(step) ==
  CASE step.op = "update" -> update(step.root, step.lane, step.lane \in {"gesture", "concurrent"}) /\ ok' = ok
    [] step.op = "microtask" -> runMicrotask /\ ok' = ok
    [] step.op = "gesture-callback" ->
         IF ENABLED runGestureCallback(step.root)
         THEN runGestureCallback(step.root) /\ ok' = ok
         ELSE UNCHANGED vars /\ ok' = FALSE
    [] step.op = "tracked-slice" -> runTrackedSlice(step.root, FALSE) /\ ok' = ok
    [] step.op = "idle-detached-turn" ->
         IF ENABLED consumeIdleDetachedTask(step.root)
         THEN consumeIdleDetachedTask(step.root) /\ ok' = ok
         ELSE UNCHANGED vars /\ ok' = FALSE
    [] step.op = "begin" -> beginCallback(step.root) /\ ok' = ok
    [] step.op = "finish" -> finishCallback(step.root, step.outcome) /\ ok' = ok
    [] step.op = "reset" -> Reset
    [] step.op = "expect" -> Expect(step.kind)

TraceNext ==
  IF cursor = StepCount
  THEN UNCHANGED <<vars, cursor, ok>>
  ELSE /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

\* @ref LLP 0013#b6 @source DERIVED
WellTyped == ok => \A i \in DOMAIN Steps : Steps[i].op \in Ops

\* @ref LLP 0013#b6 @source DERIVED
ScheduleTraceAccepted == ok
====
