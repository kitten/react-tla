---- MODULE HostSchedule ----
\* Both host channels replay against the same public contract. Observations
\* distinguish root callback nodes from the scheduler mock's queued host callback.
EXTENDS Integers, Sequences, ScheduleObservation
VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, steps, cursor, ok, mockPending

C == INSTANCE RootScheduleContract WITH
  Roots <- {"r1", "r2"}, MaxSteps <- 0, ExperimentalCutoff <- Cutoff

HostVars == <<C!vars, steps, cursor, ok, mockPending>>
HostInit == C!Init /\ order = <<"r1", "r2">> /\ steps = 0 /\ cursor = 0 /\ ok = TRUE /\ mockPending = FALSE

Pending == schedule["r1"].scheduled \/ schedule["r2"].scheduled

LaneMaskMatches(step) ==
  /\ schedule'["r1"].ordinary = step.ordinary1
  /\ schedule'["r2"].ordinary = step.ordinary2
  /\ (schedule'["r1"].lane \in {"concurrent", "both"}) = step.transition1
  /\ (schedule'["r2"].lane \in {"concurrent", "both"}) = step.transition2
  /\ C!HasSync(schedule'["r1"]) = step.sync1
  /\ C!HasSync(schedule'["r2"]) = step.sync2
  /\ schedule'["r1"].gesture = step.gesture1
  /\ schedule'["r2"].gesture = step.gesture2

\* A walk can queue the host callback before rendering a gesture and then
\* cancel the task during cleanup. Canceling a task leaves that callback queued.
TransientGestureTask ==
  \E root \in {"r1", "r2"} :
    C!RendersGesture(schedule[root], gestureWalk') /\
    (~C!HasSync(schedule[root]) \/ gestureWalk' = 2)

Apply(step) ==
  /\ mockPending' = IF step.op \in {"microtask", "yield", "flush"} THEN step.pending ELSE mockPending
  /\ UNCHANGED steps
  /\ CASE step.op = "update" ->
            C!Update(step.root, step.lane, step.claimsTransition) /\ ok' = ok
       [] step.op = "microtask" ->
            LET emptyDrain == ~step.inspectGesture /\ microtasks = 0 /\
                              (continued \/ (step.eagerBailout /\ ~Pending))
            IN /\ IF emptyDrain THEN UNCHANGED C!vars ELSE C!RunMicrotask
               /\ ok' =
                    /\ ok
                    /\ step.rendered1 = (~emptyDrain /\ schedule["r1"].scheduled /\ schedule'["r1"].flushed)
                    /\ step.rendered2 = (~emptyDrain /\ schedule["r2"].scheduled /\ schedule'["r2"].flushed)
                    /\ step.inspectTasks =>
                         /\ (schedule'["r1"].node # 0) = step.task1
                         /\ (schedule'["r2"].node # 0) = step.task2
                    /\ IF step.inspectGesture
                       THEN /\ gestureWalk' = step.gestureWalk
                            /\ LaneMaskMatches(step)
                            /\ (Pending' \/ mockPending \/ TransientGestureTask) = step.pending
                       ELSE IF step.inspectTasks
                            THEN /\ LaneMaskMatches(step)
                                 \* Canceling a root task does not dequeue the host callback.
                                 /\ (Pending' \/ mockPending) = step.pending
                            ELSE Pending' = step.pending
       [] step.op = "flush" ->
            LET detached == C!DetachedGestureTask(step.root)
                gestureTask == detached \/ C!TrackedGestureTask(step.root)
            IN /\ IF gestureTask THEN C!RunGestureCallback(step.root)
                  ELSE IF C!IdleDetachedTask(step.root) THEN C!ConsumeIdleDetachedTask(step.root)
                  ELSE UNCHANGED C!vars
               /\ ok' =
                    /\ ok /\ ~step.pending /\ ~step.task1 /\ ~step.task2 /\ LaneMaskMatches(step)
                    /\ IF gestureTask
                       THEN /\ ~Pending'
                            /\ step.gestureStarted /\ step.sawGesture /\ step.schedulerGesture /\ ~step.drainSaw
                            /\ step.rendered1 = (detached /\ step.root = "r1")
                            /\ step.rendered2 = (detached /\ step.root = "r2")
                       ELSE /\ ~Pending /\ ~step.saw /\ ~step.gestureStarted /\ ~step.schedulerGesture
       [] step.op = "yield" ->
            IF schedule["r1"].node # 0
            THEN IF schedule["r1"].flushed
                 \* The generated fixture writes the same value in both lanes.
                 \* The transition can finish without another rendered value.
                 THEN C!YieldCallback("r1", FALSE) /\ ok' = (ok /\ ~step.pending /\ ~step.saw)
                 ELSE C!YieldCallback("r1", TRUE)
                      /\ ok' = (ok /\ step.pending /\ step.saw /\ step.resumed = continued)
            ELSE /\ cursor > 0 /\ microtasks = 0 /\ callback = "none" /\ UNCHANGED C!vars
                 /\ ok' = (ok /\ ~step.pending /\ ~step.saw)
       [] step.op = "begin" -> C!BeginCallback(step.root) /\ ok' = ok
       [] step.op = "finish" -> C!FinishCallback(step.root, step.outcome) /\ ok' = (ok /\ step.saw)
       [] step.op = "expect" ->
            /\ ok' = (ok /\ continued /\ continuedRoot = step.root /\ step.saw)
            /\ UNCHANGED C!vars

HostNext ==
  IF cursor = Len(Steps) THEN UNCHANGED HostVars
  ELSE /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"update", "microtask", "yield", "flush", "begin", "finish", "expect"}
    /\ Steps[i].root \in {"r1", "r2"}
    /\ Steps[i].lane \in {"sync", "concurrent", "gesture", "ordinary", "none"}
NeverAccepted == cursor < Len(Steps) \/ ~ok
====
