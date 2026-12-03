---- MODULE HostSchedule ----
\* Both host channels replay against the same public contract. Observations
\* distinguish root callback nodes from the scheduler mock's queued host callback.
EXTENDS Integers, Sequences, FiniteSets, ScheduleObservation
VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip,
          steps, cursor, ok, mockPending,
          q, hid, cb, cbp, blk, rl, lat, phase, wmode, wev, dev, wbefore

C == INSTANCE RootScheduleContract WITH
  Roots <- {"r1", "r2"}, MaxSteps <- 0, ExperimentalCutoff <- Cutoff

\* The host's Scheduler queue: one ticket per queued callback, in creation
\* order, including cancelled callbacks that the mock has not popped yet.
\* cb and cbp name the ticket and priority of each root's callback node.
\* blk records continuous ordinary work, which the contract merges with
\* default work. rl is React's root schedule list in order. lat holds, per
\* root, the lanes of the updates that React dropped and that no commit has
\* reached yet. phase runs one Scheduler window as contract steps.
Window == <<q, hid, cb, cbp, blk, rl, lat, phase, wmode, wev, dev, wbefore>>
HostVars == <<C!vars, steps, cursor, ok, mockPending, Window>>
Roots2 == {"r1", "r2"}
Dropped == {"sync", "default", "blocking"}
NoneDropped == [k \in Dropped |-> FALSE]
HostInit ==
  /\ C!Init /\ order = <<"r1", "r2">> /\ steps = 0 /\ cursor = 0 /\ ok = TRUE /\ mockPending = FALSE
  /\ q = <<>> /\ hid = 1 /\ cb = [r \in Roots2 |-> 0] /\ cbp = [r \in Roots2 |-> "none"]
  /\ blk = [r \in Roots2 |-> FALSE] /\ rl = <<>> /\ lat = [r \in Roots2 |-> NoneDropped]
  /\ phase = "idle" /\ wmode = "full"
  /\ wev = <<>> /\ dev = <<>> /\ wbefore = 0

Pending == schedule["r1"].scheduled \/ schedule["r2"].scheduled
AnyDetached == schedule["r1"].detached > 0 \/ schedule["r2"].detached > 0

LaneMaskMatches(step) ==
  /\ schedule'["r1"].ordinary = step.ordinary1
  /\ schedule'["r2"].ordinary = step.ordinary2
  /\ (schedule'["r1"].lane \in {"concurrent", "both"}) = step.transition1
  /\ (schedule'["r2"].lane \in {"concurrent", "both"}) = step.transition2
  /\ C!HasSync(schedule'["r1"]) = step.sync1
  /\ C!HasSync(schedule'["r2"]) = step.sync2
  /\ schedule'["r1"].gesture = step.gesture1
  /\ schedule'["r2"].gesture = step.gesture2

LegacyApply(step) ==
  /\ CASE step.op = "update" ->
            C!Update(step.root, step.lane, step.claimsTransition) /\ ok' = ok
       [] step.op = "microtask" ->
            LET emptyDrain == microtasks = 0 /\
                              (continued \/ (step.eagerBailout /\ ~Pending))
            IN /\ IF emptyDrain THEN UNCHANGED C!vars ELSE C!RunMicrotask
               /\ ok' =
                    /\ ok
                    /\ step.rendered1 = (~emptyDrain /\ schedule["r1"].scheduled /\ schedule'["r1"].flushed)
                    /\ step.rendered2 = (~emptyDrain /\ schedule["r2"].scheduled /\ schedule'["r2"].flushed)
                    /\ step.inspectTasks =>
                         /\ (schedule'["r1"].node # 0) = step.task1
                         /\ (schedule'["r2"].node # 0) = step.task2
                    /\ IF step.inspectTasks
                       THEN /\ LaneMaskMatches(step)
                            \* Canceling a root task does not dequeue the host callback.
                            /\ (Pending' \/ AnyDetached' \/ mockPending) = step.pending
                       ELSE Pending' = step.pending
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

\* ---- Scheduler windows on the gesture host ----
\* The host keeps what the contract leaves free: the order of the root
\* schedule list and the Scheduler queue. cbp is the lane class at which
\* React scheduled each root's task (root.callbackPriority).
PrioOf(cls) == IF cls = "continuous" THEN 1 ELSE 2
Transition(x) == x.lane \in {"concurrent", "both"}
\* The class of the lanes a walk selects. The contract merges continuous
\* and default work; blk separates them. A transition render in progress
\* stays selected ahead of default work (ReactFiberLane.js:344-347).
Class(s, w, r, b) ==
  LET c == C!LaneClass(s[r])
  IN IF c # "ordinary" THEN c
     ELSE IF b[r] THEN "continuous"
     ELSE IF w = r /\ Transition(s[r]) THEN "transition"
     ELSE "default"
Ticket(id, r, kind, prio, live) == [id |-> id, root |-> r, kind |-> kind, prio |-> prio, live |-> live]
Kill(xs, id) == [i \in DOMAIN xs |-> IF xs[i].id = id THEN [xs[i] EXCEPT !.live = FALSE] ELSE xs[i]]
Unlink(xs, id) == [i \in DOMAIN xs |-> IF xs[i].id = id THEN [xs[i] EXCEPT !.kind = "detached"] ELSE xs[i]]
Without(xs, id) == SelectSeq(xs, LAMBDA t : t.id # id)
Starts(es) == Cardinality({i \in DOMAIN es : es[i] = "gesture"})
Listed(xs, r) == \E i \in DOMAIN xs : xs[i] = r

\* The contract's callback count and node agree with the host's queue,
\* and the root list holds the scheduled roots.
QueueAgrees(s, xs, ids, list) ==
  \A r \in Roots2 :
    /\ Cardinality({i \in DOMAIN xs : xs[i].root = r /\ xs[i].kind = "detached" /\ xs[i].live}) = s[r].detached
    /\ (s[r].node # 0) = (ids[r] # 0)
    /\ s[r].scheduled => Listed(list, r)

\* scheduleTaskForRootDuringMicrotask (ReactFiberRootScheduler.js:354):
\* no lanes or a suspended commit cancels the task; sync lanes cancel it
\* and record the sync priority; the same class keeps it; another class
\* cancels it and schedules a new, younger task.
Sched(st, r, cls) ==
  IF cls \in {"none", "sync"}
  THEN [st EXCEPT !.q = Kill(@, st.cb[r]), !.cb[r] = 0, !.cbp[r] = cls]
  ELSE IF st.cbp[r] = cls THEN st
  ELSE [st EXCEPT !.q = Append(Kill(@, st.cb[r]), Ticket(st.hid, r, "tracked", PrioOf(cls), TRUE)),
                  !.hid = @ + 1, !.cb[r] = st.hid, !.cbp[r] = cls]

\* A commit clears the root's callback node without cancelling the task
\* (ReactFiberWorkLoop.js:3775).
Unlinked(st, r) == [st EXCEPT !.q = Unlink(@, st.cb[r]), !.cb[r] = 0, !.cbp[r] = "none"]

\* One walk visits the roots in list order (ReactFiberRootScheduler.js:260).
WalkList(st, cls) ==
  LET s1 == IF Len(rl) >= 1 THEN Sched(st, rl[1], cls[rl[1]]) ELSE st
  IN IF Len(rl) >= 2 THEN Sched(s1, rl[2], cls[rl[2]]) ELSE s1
FlushList(st, flushes) ==
  LET s1 == IF Len(rl) >= 1 /\ flushes[rl[1]] THEN Unlinked(st, rl[1]) ELSE st
  IN IF Len(rl) >= 2 /\ flushes[rl[2]] THEN Unlinked(s1, rl[2]) ELSE s1

\* A commit on a root re-queues the lanes of that root's dropped updates.
\* The host gives them to the contract as the commit's requeue input.
Req(r) ==
  LET ordinary == lat[r]["default"] \/ lat[r]["blocking"]
  IN IF lat[r]["sync"] THEN (IF ordinary THEN "both" ELSE "sync") ELSE IF ordinary THEN "ordinary" ELSE "none"
Flushing(r) == schedule[r].scheduled /\ C!Flushes(schedule[r])
\* A flush in a walk includes the sync lane, so only ordinary work is re-queued there.
DrainRequeue ==
  [r \in Roots2 |-> IF Flushing(r) /\ (lat[r]["default"] \/ lat[r]["blocking"]) THEN "ordinary" ELSE "none"]
\* The gesture rendered in the step.
Rendered(r) == schedule'[r].rendered /\ ~schedule[r].rendered

\* The contract folds one drain into RunMicrotask. The host unfolds the
\* queue effects of its walks from the contract's states before and
\* after. Walk 1 schedules by the lanes pending at the event. Its flush
\* commits sync work, and claimed ordinary work, which unlinks the task
\* walk 1 scheduled. Walk 2 schedules what remains. A gesture that
\* renders after the flush has its task from walk 2, and walk 3 cancels
\* it because the commit is suspended.
\* A flush takes all the ordinary work of its root. Ordinary work that
\* is pending after it was re-queued, with the priority of the dropped update.
WalkQueue ==
  LET blk1 == [r \in Roots2 |->
        schedule'[r].ordinary /\ IF Flushing(r) THEN lat[r]["blocking"] ELSE blk[r]]
      first == [r \in Roots2 |-> IF schedule[r].scheduled THEN Class(schedule, wip, r, blk) ELSE "none"]
      flushes == [r \in Roots2 |-> Flushing(r)]
      last == [r \in Roots2 |-> IF schedule'[r].scheduled THEN Class(schedule', wip', r, blk1) ELSE "none"]
      second == [r \in Roots2 |->
        IF gestureWalk' = 2 /\ Rendered(r) THEN "gesture" ELSE last[r]]
      st0 == [q |-> q, hid |-> hid, cb |-> cb, cbp |-> cbp]
      st3 == WalkList(WalkList(FlushList(WalkList(st0, first), flushes), second), last)
  IN /\ q' = st3.q /\ hid' = st3.hid /\ cb' = st3.cb /\ cbp' = st3.cbp
     /\ blk' = blk1
     /\ rl' = SelectSeq(rl, LAMBDA r : schedule'[r].scheduled)
     /\ lat' = [r \in Roots2 |-> IF Flushing(r) THEN NoneDropped ELSE lat[r]]

\* The flush loop visits the roots in list order and repeats while a root
\* did work (ReactFiberRootScheduler.js:181-217). A root first flushes its
\* sync work, or its claimed ordinary work, and renders its gesture in a
\* later pass. A claimed walk renders gestures only after the flush. If
\* passive effects are pending, the first root to work only flushes them
\* and does its own work one pass later (ReactFiberRootScheduler.js:578-585).
\* That changes the order only when the first root of the list works.
\* A re-queued lane that the walk flushes renders its root again.
WalkWork(r) ==
  LET again == DrainRequeue[r] # "none" /\ ~schedule'[r].ordinary
  IN (IF schedule[r].scheduled /\ schedule'[r].flushed THEN <<r>> ELSE <<>>) \o
     (IF again THEN <<r>> ELSE <<>>) \o
     (IF Rendered(r) /\ gestureWalk' = 1 THEN <<"gesture">> ELSE <<>>)
WalkPart(r, pass, defers) ==
  LET work == WalkWork(r)
      at == IF defers THEN pass - 1 ELSE pass
  IN IF at >= 1 /\ at <= Len(work) THEN <<work[at]>> ELSE <<>>
WalkPass(pass) ==
  LET first == Len(rl) >= 1 /\ WalkWork(rl[1]) # <<>>
  IN (IF Len(rl) >= 1 THEN WalkPart(rl[1], pass, passive /\ first) ELSE <<>>) \o
     (IF Len(rl) >= 2 THEN WalkPart(rl[2], pass, FALSE) ELSE <<>>)
WalkEvents ==
  WalkPass(1) \o WalkPass(2) \o WalkPass(3) \o
  (IF gestureWalk' = 2 THEN <<"gesture">> ELSE <<>>)

LanesMatch(s, step) ==
  /\ s["r1"].ordinary = step.ordinary1
  /\ s["r2"].ordinary = step.ordinary2
  /\ Transition(s["r1"]) = step.transition1
  /\ Transition(s["r2"]) = step.transition2
  /\ C!HasSync(s["r1"]) = step.sync1
  /\ C!HasSync(s["r2"]) = step.sync2
  /\ s["r1"].gesture = step.gesture1
  /\ s["r2"].gesture = step.gesture2

Earliest(xs) ==
  CHOOSE i \in DOMAIN xs : \A j \in DOMAIN xs : xs[i].prio < xs[j].prio \/ (xs[i].prio = xs[j].prio /\ i <= j)

\* One turn of the earliest callback. The mock pops a cancelled callback
\* without running it. The host derives the contract's same parameter
\* from the update order: the root's last non-gesture update is not a
\* transition, so a higher-priority render already committed its value.
\* A callback that finds no lane exits without scheduling. Otherwise a
\* commit unlinks the root's task and queues the passive-effects
\* callback, and the end of the callback schedules the root again
\* (ReactFiberRootScheduler.js:483-575) and puts it on the root list.
\* The callback continues only if the root still has the task it had
\* when the callback started.
Turn(step) ==
  LET i == Earliest(q)
      t == q[i]
      r == t.root
      cut == wmode = "one"
      same == IF r = "r1" THEN step.bail1 ELSE step.bail2
      plain == C!TurnResult(r, t.kind, cut, blk[r], same, "none")
      commits == plain.committed
      req == IF commits THEN Req(r) ELSE "none"
      res == C!TurnResult(r, t.kind, cut, blk[r], same, req)
      silent == t.kind = "passive" \/ res.idle
      \* Ordinary work that the commit left pending keeps its priority.
      \* Re-queued work has the priority of the dropped update.
      blk1 == [x \in Roots2 |->
        res.schedule[x].ordinary /\
        ((blk[x] /\ plain.schedule[x].ordinary) \/ (x = r /\ commits /\ lat[x]["blocking"]))]
      \* The sync pass after the commit visits the roots in list order, and
      \* the first root to work only flushes pending passive effects. So a
      \* gesture on the other root can render before the re-queued lane.
      o == CHOOSE x \in Roots2 : x # r
      early == Listed(rl, o) /\ (~Listed(rl, r) \/ rl[1] = o)
      swap == res.againAt # 0 /\ ~passive /\ res.schedule[o].rendered /\ ~schedule[o].rendered /\
              early # res.queued
      events == IF swap
                THEN [k \in DOMAIN res.events |->
                       IF k = res.againAt THEN res.events[k + 1]
                       ELSE IF k = res.againAt + 1 THEN res.events[res.againAt] ELSE res.events[k]]
                ELSE res.events
      st0 == [q |-> q, hid |-> hid, cb |-> cb, cbp |-> cbp]
      st1 == IF res.committed THEN Unlinked(st0, r) ELSE st0
      st2 == IF res.queued
             THEN [st1 EXCEPT !.q = Append(@, Ticket(st1.hid, r, "passive", 2, TRUE)), !.hid = @ + 1]
             ELSE st1
      st3 == IF silent THEN st0 ELSE Sched(st2, r, Class(res.schedule, res.wip, r, blk1))
      continues == ~silent /\ st3.cb[r] # 0 /\ st3.cb[r] = cb[r]
  IN IF ~t.live
     THEN /\ q' = Without(q, t.id) /\ UNCHANGED <<C!vars, hid, cb, cbp, blk, rl, lat, wev, ok>>
          /\ phase' = IF Len(q) = 1 THEN "close" ELSE "run"
     ELSE /\ C!RunTurn(r, t.kind, cut, blk[r], same, req)
          \* The Scheduler pops a finished task only while it is still
          \* first in the queue. If the callback scheduled an earlier task,
          \* the finished one stays until a run reaches it.
          /\ q' = IF continues THEN st3.q
                  ELSE IF Earliest(st3.q) = i THEN Without(st3.q, t.id) ELSE Kill(st3.q, t.id)
          /\ hid' = st3.hid /\ cb' = st3.cb /\ cbp' = st3.cbp
          /\ blk' = blk1
          /\ rl' = IF silent \/ Listed(rl, r) THEN rl ELSE Append(rl, r)
          /\ lat' = IF commits THEN [lat EXCEPT ![r] = NoneDropped] ELSE lat
          /\ wev' = wev \o events
          \* The contract and the queue agree on whether the callback continues.
          /\ ok' = (ok /\ continues = res.continues)
          /\ phase' = IF Len(q') = 0 \/ (wmode = "one" /\ Len(wev') # 0) \/ (wmode = "paint" /\ res.committed)
                      THEN "close" ELSE "run"

OrderedApply(step) ==
  CASE phase = "idle" /\ step.op = "update" ->
         /\ C!Update(step.root, step.lane, step.claimsTransition) /\ ok' = ok
         /\ blk' = [blk EXCEPT ![step.root] = @ \/ step.selection = "blocking"]
         \* An update appends its root to the root list (ReactFiberRootScheduler.js:123).
         /\ rl' = IF Listed(rl, step.root) THEN rl ELSE Append(rl, step.root)
         \* A kept update on the same lane makes an earlier dropped one harmless.
         /\ lat' = IF step.selection \in Dropped THEN [lat EXCEPT ![step.root][step.selection] = FALSE] ELSE lat
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<q, hid, cb, cbp, phase, wmode, wev, dev, wbefore>>
    [] phase = "idle" /\ step.op = "drop" ->
         \* React drops an update only on a root with no pending work.
         /\ ok' = (ok /\ step.selection \in Dropped /\ C!LaneClass(schedule[step.root]) = "none" /\
                   ~schedule[step.root].gesture)
         /\ lat' = [lat EXCEPT ![step.root][step.selection] = TRUE]
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<C!vars, q, hid, cb, cbp, blk, rl, phase, wmode, wev, dev, wbefore>>
    [] phase = "idle" /\ step.op = "microtask" /\ step.empty ->
         \* React dropped every update of the event, so no walk ran.
         /\ microtasks = 0 /\ UNCHANGED <<C!vars, Window>>
         /\ ok' =
              /\ ok
              /\ ~step.rendered1 /\ ~step.rendered2 /\ step.gestureWalk = 0
              /\ (schedule["r1"].node # 0) = step.task1 /\ (schedule["r2"].node # 0) = step.task2
              /\ LanesMatch(schedule, step)
              /\ (Len(q) # 0) = step.pending
         /\ cursor' = cursor + 1
    [] phase = "idle" /\ step.op = "microtask" /\ ~step.empty ->
         /\ C!RunMicrotaskWith(DrainRequeue) /\ WalkQueue
         /\ ok' =
              /\ ok
              /\ step.rendered1 = (schedule["r1"].scheduled /\ schedule'["r1"].flushed)
              /\ step.rendered2 = (schedule["r2"].scheduled /\ schedule'["r2"].flushed)
              /\ step.events = WalkEvents
              /\ (schedule'["r1"].node # 0) = step.task1 /\ (schedule'["r2"].node # 0) = step.task2
              /\ gestureWalk' = step.gestureWalk
              /\ LaneMaskMatches(step)
              /\ (Len(q') # 0) = step.pending
              /\ QueueAgrees(schedule', q', cb', rl')
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<phase, wmode, wev, dev, wbefore>>
    [] phase = "idle" /\ step.op \in {"flush", "slice"} ->
         /\ C!OpenWindow
         /\ phase' = IF Len(q) = 0 THEN "close" ELSE "run"
         /\ wmode' = IF step.op = "flush" THEN "full" ELSE IF step.untilPaint THEN "paint" ELSE "one"
         /\ wev' = <<>> /\ dev' = <<>> /\ wbefore' = cb[step.root]
         /\ UNCHANGED <<ok, cursor, q, hid, cb, cbp, blk, rl, lat>>
    [] phase = "run" -> Turn(step) /\ UNCHANGED <<cursor, wmode, dev, wbefore>>
    [] phase = "close" ->
         /\ C!CloseWindow /\ phase' = "drain"
         /\ UNCHANGED <<ok, cursor, q, hid, cb, cbp, blk, rl, lat, wmode, wev, dev, wbefore>>
    [] phase = "drain" ->
         /\ IF microtasks # 0
            THEN C!RunMicrotaskWith(DrainRequeue) /\ WalkQueue /\ dev' = WalkEvents
            ELSE UNCHANGED <<C!vars, q, hid, cb, cbp, blk, rl, lat, dev>>
         /\ phase' = "check"
         /\ UNCHANGED <<ok, cursor, wmode, wev, wbefore>>
    [] phase = "check" ->
         LET events == wev \o dev
             r == step.root
         IN /\ ok' =
                 /\ ok
                 /\ step.events = events
                 /\ step.drainSaw = (dev # <<>>)
                 /\ step.schedulerStarts = Starts(wev)
                 /\ step.gestureStarts = Starts(events)
                 /\ step.saw = (events # <<>>)
                 /\ LanesMatch(schedule, step)
                 /\ (schedule["r1"].node # 0) = step.task1
                 /\ (schedule["r2"].node # 0) = step.task2
                 /\ (Len(q) # 0) = step.pending
                 /\ QueueAgrees(schedule, q, cb, rl)
                 /\ (step.op = "slice" => step.sameTask = (wbefore # 0 /\ cb[r] = wbefore))
            /\ phase' = "idle" /\ cursor' = cursor + 1
            /\ UNCHANGED <<C!vars, q, hid, cb, cbp, blk, rl, lat, wmode, wev, dev, wbefore>>

Apply(step) ==
  /\ UNCHANGED steps
  /\ IF step.ordered
     THEN /\ OrderedApply(step) /\ UNCHANGED mockPending
     ELSE /\ mockPending' = IF step.op \in {"microtask", "yield", "flush", "slice"} THEN step.pending ELSE mockPending
          /\ LegacyApply(step) /\ cursor' = cursor + 1
          /\ UNCHANGED Window

HostNext ==
  IF cursor = Len(Steps) THEN UNCHANGED HostVars
  ELSE Apply(Steps[cursor + 1])

WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"update", "drop", "microtask", "yield", "flush", "slice", "begin", "finish", "expect"}
    /\ Steps[i].root \in {"r1", "r2"}
    /\ Steps[i].lane \in {"sync", "concurrent", "gesture", "ordinary", "none"}
NeverAccepted == cursor < Len(Steps) \/ ~ok
====
