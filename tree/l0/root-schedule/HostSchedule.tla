---- MODULE HostSchedule ----
\* Both host channels replay against the same public contract. Observations
\* distinguish root callback nodes from the scheduler mock's queued host callback.
EXTENDS Integers, Sequences, FiniteSets, ScheduleObservation
VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip,
          steps, cursor, ok, mockPending,
          q, hid, cb, cbp, blk, phase, wmode, wev, dev, wbefore

C == INSTANCE RootScheduleContract WITH
  Roots <- {"r1", "r2"}, MaxSteps <- 0, ExperimentalCutoff <- Cutoff

\* The host's Scheduler queue: one ticket per queued callback, in creation
\* order, including cancelled callbacks that the mock has not popped yet.
\* cb and cbp name the ticket and priority of each root's callback node.
\* blk records continuous ordinary work, which the contract merges with
\* default work. phase runs one Scheduler window as contract steps.
Window == <<q, hid, cb, cbp, blk, phase, wmode, wev, dev, wbefore>>
HostVars == <<C!vars, steps, cursor, ok, mockPending, Window>>
Roots2 == {"r1", "r2"}
HostInit ==
  /\ C!Init /\ order = <<"r1", "r2">> /\ steps = 0 /\ cursor = 0 /\ ok = TRUE /\ mockPending = FALSE
  /\ q = <<>> /\ hid = 1 /\ cb = [r \in Roots2 |-> 0] /\ cbp = [r \in Roots2 |-> "none"]
  /\ blk = [r \in Roots2 |-> FALSE] /\ phase = "idle" /\ wmode = "full"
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

\* A walk can queue the host callback before rendering a gesture and then
\* cancel the task during cleanup. Canceling a task leaves that callback queued.
TransientGestureTask ==
  \E root \in {"r1", "r2"} :
    C!RendersGesture(schedule[root], gestureWalk') /\
    (~C!HasSync(schedule[root]) \/ gestureWalk' = 2)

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
Prio(s, r) == IF s[r].ordinary /\ blk[r] THEN 1 ELSE 2
\* React reuses a root's task only for the same highest lane, so cbp holds
\* that lane's class. Continuous and default lanes differ.
Class(s, r, b) == IF s[r].ordinary /\ b THEN "continuous" ELSE C!LaneClass(s[r])
Ticket(id, r, kind, prio, live) == [id |-> id, root |-> r, kind |-> kind, prio |-> prio, live |-> live]
Kill(xs, id) == [i \in DOMAIN xs |-> IF xs[i].id = id THEN [xs[i] EXCEPT !.live = FALSE] ELSE xs[i]]
Unlink(xs, id) == [i \in DOMAIN xs |-> IF xs[i].id = id THEN [xs[i] EXCEPT !.kind = "detached"] ELSE xs[i]]
Without(xs, id) == SelectSeq(xs, LAMBDA t : t.id # id)
Live(xs, id) == \E i \in DOMAIN xs : xs[i].id = id /\ xs[i].live
Starts(es) == Cardinality({i \in DOMAIN es : es[i] = "gesture"})

\* The contract's callback count and node agree with the host's queue.
QueueAgrees(s, xs, ids) ==
  \A r \in Roots2 :
    /\ Cardinality({i \in DOMAIN xs : xs[i].root = r /\ xs[i].kind = "detached" /\ xs[i].live}) = s[r].detached
    /\ (s[r].node # 0) = (ids[r] # 0)

\* One walk, using the contract's before and after state. The claimed walk
\* schedules a task per root; a claimed ordinary commit unlinks it; the
\* follow-up walk schedules a task for the remaining lanes.
WalkRoot(st, r, before, after, prio) ==
  LET b == before[r].node
      a == after[r].node
      det == after[r].detached > before[r].detached
  IN IF det
     THEN IF b # 0 /\ Live(st.q, st.cb[r])
          THEN [st EXCEPT !.q = Unlink(@, st.cb[r]), !.cb[r] = 0, !.cbp[r] = "none"]
          ELSE [st EXCEPT !.q = Append(@, Ticket(st.hid, r, "detached", Prio(before, r), TRUE)),
                          !.hid = @ + 1, !.cb[r] = 0, !.cbp[r] = "none"]
     ELSE IF a # 0 /\ (a # b \/ st.cb[r] = 0 \/ st.cbp[r] # Class(after, r, blk[r]))
     THEN [st EXCEPT !.q = Append(Kill(@, st.cb[r]), Ticket(st.hid, r, "tracked", prio, TRUE)),
                     !.hid = @ + 1, !.cb[r] = st.hid, !.cbp[r] = Class(after, r, blk[r])]
     ELSE IF a = 0
     THEN [st EXCEPT !.q = Kill(@, st.cb[r]), !.cb[r] = 0, !.cbp[r] = "none"]
     ELSE st

FollowUp(st, r, before, after, prio) ==
  IF after[r].detached > before[r].detached /\ after[r].node # 0
  THEN [st EXCEPT !.q = Append(@, Ticket(st.hid, r, "tracked", prio, TRUE)),
                  !.hid = @ + 1, !.cb[r] = st.hid, !.cbp[r] = Class(after, r, blk[r])]
  ELSE st

\* A walk can queue a task before rendering a gesture and cancel it in
\* cleanup. The mock keeps the cancelled callback queued.
Transient(st) ==
  IF TransientGestureTask
  THEN [st EXCEPT !.q = Append(@, Ticket(st.hid, "r1", "tracked", 2, FALSE)), !.hid = @ + 1]
  ELSE st

WalkQueue ==
  LET prio == [r \in Roots2 |-> IF schedule'[r].ordinary /\ blk[r] THEN 1 ELSE 2]
      st0 == [q |-> q, hid |-> hid, cb |-> cb, cbp |-> cbp]
      st1 == WalkRoot(WalkRoot(st0, "r1", schedule, schedule', prio["r1"]), "r2", schedule, schedule', prio["r2"])
      st2 == Transient(FollowUp(FollowUp(st1, "r1", schedule, schedule', prio["r1"]), "r2", schedule, schedule', prio["r2"]))
  IN /\ q' = st2.q /\ hid' = st2.hid /\ cb' = st2.cb /\ cbp' = st2.cbp
     /\ blk' = [r \in Roots2 |-> blk[r] /\ schedule'[r].ordinary]

WalkEvents ==
  SelectSeq(<<"r1", "r2">>, LAMBDA r : schedule[r].scheduled /\ schedule'[r].flushed) \o
  (IF gestureWalk' # 0 THEN <<"gesture">> ELSE <<>>)

LanesMatch(s, step) ==
  /\ s["r1"].ordinary = step.ordinary1
  /\ s["r2"].ordinary = step.ordinary2
  /\ (s["r1"].lane \in {"concurrent", "both"}) = step.transition1
  /\ (s["r2"].lane \in {"concurrent", "both"}) = step.transition2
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
Turn(step) ==
  LET i == Earliest(q)
      t == q[i]
      r == t.root
      cut == wmode = "one"
      same == IF r = "r1" THEN step.bail1 ELSE step.bail2
      res == C!TurnResult(r, t.kind, cut, blk[r], same)
      b == schedule[r].node
      a == res.schedule[r].node
      unlinked == res.committed /\ b # 0 /\ t.kind # "tracked"
      q1 == IF res.continues THEN q ELSE Without(q, t.id)
      q2 == IF unlinked /\ Live(q1, cb[r]) THEN Unlink(q1, cb[r])
            ELSE IF a = 0 \/ a # b THEN Kill(q1, cb[r]) ELSE q1
      q3 == IF res.queued THEN Append(q2, Ticket(hid, r, "passive", 2, TRUE)) ELSE q2
      h1 == IF Len(q3) > Len(q2) THEN hid + 1 ELSE hid
      fresh == a # 0 /\ a # b
      prio == IF res.schedule[r].ordinary /\ blk[r] THEN 1 ELSE 2
  IN IF ~t.live
     THEN /\ q' = Without(q, t.id) /\ UNCHANGED <<C!vars, hid, cb, cbp, blk, wev>>
          /\ phase' = IF Len(q) = 1 THEN "close" ELSE "run"
     ELSE /\ C!RunTurn(r, t.kind, cut, blk[r], same)
          /\ q' = IF fresh THEN Append(q3, Ticket(h1, r, "tracked", prio, TRUE)) ELSE q3
          /\ hid' = IF fresh THEN h1 + 1 ELSE h1
          /\ cb' = [cb EXCEPT ![r] = IF fresh THEN h1 ELSE IF a = 0 \/ unlinked THEN 0 ELSE @]
          /\ cbp' = [cbp EXCEPT ![r] = IF fresh THEN Class(res.schedule, r, blk[r]) ELSE IF a = 0 \/ unlinked THEN "none" ELSE @]
          /\ blk' = [x \in Roots2 |-> blk[x] /\ res.schedule[x].ordinary]
          /\ wev' = wev \o res.events
          /\ phase' = IF Len(q') = 0 \/ (wmode = "one" /\ Len(wev') # 0) \/ (wmode = "paint" /\ res.committed)
                      THEN "close" ELSE "run"

OrderedApply(step) ==
  CASE phase = "idle" /\ step.op = "update" ->
         /\ C!Update(step.root, step.lane, step.claimsTransition) /\ ok' = ok
         /\ blk' = [blk EXCEPT ![step.root] = @ \/ step.selection = "blocking"]
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<q, hid, cb, cbp, phase, wmode, wev, dev, wbefore>>
    [] phase = "idle" /\ step.op = "microtask" ->
         /\ C!RunMicrotask /\ WalkQueue
         /\ ok' =
              /\ ok
              /\ step.rendered1 = (schedule["r1"].scheduled /\ schedule'["r1"].flushed)
              /\ step.rendered2 = (schedule["r2"].scheduled /\ schedule'["r2"].flushed)
              /\ (schedule'["r1"].node # 0) = step.task1 /\ (schedule'["r2"].node # 0) = step.task2
              /\ gestureWalk' = step.gestureWalk
              /\ LaneMaskMatches(step)
              /\ (Len(q') # 0) = step.pending
              /\ QueueAgrees(schedule', q', cb')
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<phase, wmode, wev, dev, wbefore>>
    [] phase = "idle" /\ step.op \in {"flush", "slice"} ->
         /\ C!OpenWindow
         /\ phase' = IF Len(q) = 0 THEN "close" ELSE "run"
         /\ wmode' = IF step.op = "flush" THEN "full" ELSE IF step.untilPaint THEN "paint" ELSE "one"
         /\ wev' = <<>> /\ dev' = <<>> /\ wbefore' = cb[step.root]
         /\ UNCHANGED <<ok, cursor, q, hid, cb, cbp, blk>>
    [] phase = "run" -> Turn(step) /\ UNCHANGED <<ok, cursor, wmode, dev, wbefore>>
    [] phase = "close" ->
         /\ C!CloseWindow /\ phase' = "drain"
         /\ UNCHANGED <<ok, cursor, q, hid, cb, cbp, blk, wmode, wev, dev, wbefore>>
    [] phase = "drain" ->
         /\ IF microtasks # 0
            THEN C!RunMicrotask /\ WalkQueue /\ dev' = WalkEvents
            ELSE UNCHANGED <<C!vars, q, hid, cb, cbp, blk, dev>>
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
                 /\ QueueAgrees(schedule, q, cb)
                 /\ (step.op = "slice" => step.sameTask = (wbefore # 0 /\ cb[r] = wbefore))
            /\ phase' = "idle" /\ cursor' = cursor + 1
            /\ UNCHANGED <<C!vars, q, hid, cb, cbp, blk, wmode, wev, dev, wbefore>>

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
    /\ Steps[i].op \in {"update", "microtask", "yield", "flush", "slice", "begin", "finish", "expect"}
    /\ Steps[i].root \in {"r1", "r2"}
    /\ Steps[i].lane \in {"sync", "concurrent", "gesture", "ordinary", "none"}
NeverAccepted == cursor < Len(Steps) \/ ~ok
====
