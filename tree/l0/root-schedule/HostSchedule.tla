---- MODULE HostSchedule ----
\* Both host channels replay against the same public contract. Observations
\* distinguish root callback nodes from the scheduler mock's queued host callback.
EXTENDS Integers, Sequences, FiniteSets, ScheduleObservation
VARIABLES microtasks, mint, schedule, order, callback, seen, continued,
          continuedRoot, eventClaimed, gestureWalk, slicing, passive, wip,
          steps, cursor, ok, mockPending,
          q, hid, cb, cbp, blk, rl, lat, hq, bs, comm, phase, wmode, wev, wval, dev, dval, wbefore, rank

C == INSTANCE RootScheduleContract WITH
  Roots <- {"r1", "r2"}, MaxSteps <- 0, ExperimentalCutoff <- Cutoff

TurnState(s, w) == INSTANCE RootScheduleContract WITH
  Roots <- {"r1", "r2"}, MaxSteps <- 0, ExperimentalCutoff <- Cutoff,
  schedule <- s, wip <- w

\* The host's Scheduler queue: one ticket per queued callback, in creation
\* order, including cancelled callbacks that the mock has not popped yet.
\* cb and cbp name the ticket and priority of each root's callback node.
\* blk records continuous ordinary work, which the contract merges with
\* default work. rl is React's root schedule list in order. lat holds, per
\* root, the lanes of the updates that React dropped and that no commit has
\* reached yet. hq, bs and comm track each root's useState hook queue,
\* baseState and committed value so every rendered value is checked.
\* phase runs one Scheduler window as contract steps.
Window == <<q, hid, cb, cbp, blk, rl, lat, hq, bs, comm, phase, wmode, wev, wval, dev, dval, wbefore>>
HostVars == <<C!vars, steps, cursor, ok, mockPending, Window, rank>>
Roots2 == {"r1", "r2"}
Dropped == {"sync", "default", "blocking"}
NoneDropped == [k \in Dropped |-> FALSE]
HostInit ==
  /\ C!Init /\ order = <<"r1", "r2">> /\ steps = 0 /\ cursor = 0 /\ ok = TRUE /\ mockPending = FALSE
  /\ rank = 0
  /\ q = <<>> /\ hid = 1 /\ cb = [r \in Roots2 |-> 0] /\ cbp = [r \in Roots2 |-> "none"]
  /\ blk = [r \in Roots2 |-> FALSE] /\ rl = <<>> /\ lat = [r \in Roots2 |-> NoneDropped]
  /\ hq = [r \in Roots2 |-> <<>>] /\ bs = [r \in Roots2 |-> "mounted"] /\ comm = [r \in Roots2 |-> "mounted"]
  /\ phase = "idle" /\ wmode = "full"
  /\ wev = <<>> /\ wval = <<>> /\ dev = <<>> /\ dval = <<>> /\ wbefore = 0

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
TransitionRank(xs, classes) ==
  LET ranks == {xs[i].rank : i \in {j \in DOMAIN xs : xs[j].lane \in classes}}
  IN IF ranks = {} THEN 11 ELSE CHOOSE n \in ranks : \A m \in ranks : n <= m
RankClass == <<"tr1", "tr2", "tr3", "tr4", "tr5", "tr6", "tr7", "tr8", "tr9", "tr10", "tr?">>
Class(s, w, r, b, queues) ==
  LET c == C!LaneClass(s[r])
      active == TransitionRank(queues[r], {"tr"})
  IN IF c = "transition" THEN RankClass[TransitionRank(queues[r], {"tr", "later"})]
     ELSE IF c # "ordinary" THEN c
     ELSE IF b[r] THEN "continuous"
     ELSE IF w = r /\ Transition(s[r]) THEN RankClass[active]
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

\* The gesture host's per-root useState hook queue. Each non-gesture update
\* appends a constant replacement with its lane. Transitions arriving while a
\* render is in progress on that root get "later"; all other transitions get
\* "tr". Discarding or committing wip merges "later" back into "tr".
\* Each entry also retains its event's numeric transition-lane priority.
EvalQueue(base, xs, L) ==
  LET hits == {i \in DOMAIN xs : xs[i].lane \in (L \cup {"none"})}
  IN IF hits = {} THEN base ELSE xs[CHOOSE i \in hits : \A j \in hits : i >= j].val

CommitQueue(base, xs, L) ==
  LET skipped == {i \in DOMAIN xs : xs[i].lane \notin (L \cup {"none"})}
      val == EvalQueue(base, xs, L)
  IN IF skipped = {}
     THEN [bs |-> val, hq |-> <<>>, val |-> val]
     ELSE LET first == CHOOSE i \in skipped : \A j \in skipped : i <= j
              prev == IF first = 1 THEN base ELSE xs[first - 1].val
              tail == [i \in 1..(Len(xs) - first + 1) |->
                         LET e == xs[first + i - 1]
                         IN IF e.lane \in L THEN [e EXCEPT !.lane = "none"] ELSE e]
          IN [bs |-> prev, hq |-> tail, val |-> val]

MergeLater(xs) ==
  [i \in DOMAIN xs |-> IF xs[i].lane = "later" THEN [xs[i] EXCEPT !.lane = "tr"] ELSE xs[i]]

MergeWip(queues, w) ==
  IF w = "none" THEN queues ELSE [queues EXCEPT ![w] = MergeLater(@)]

OrdinaryLanes(r) ==
  (IF blk[r] THEN {"blocking"} ELSE {}) \cup
  (IF schedule[r].ordinary /\ ~lat[r]["default"] THEN {"default"} ELSE {})

WalkFlush1(r) == CommitQueue(bs[r], hq[r], {"sync"} \cup OrdinaryLanes(r))
WalkAgain(r) == DrainRequeue[r] # "none" /\ ~schedule'[r].ordinary
WalkFlush2(r) ==
  LET c1 == WalkFlush1(r)
  IN CommitQueue(c1.bs, c1.hq, {"sync", "blocking", "default"})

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
      first == [r \in Roots2 |-> IF schedule[r].scheduled THEN Class(schedule, wip, r, blk, hq) ELSE "none"]
      flushes == [r \in Roots2 |-> Flushing(r)]
      hq1 == [r \in Roots2 |->
        IF ~Flushing(r) THEN hq[r]
        ELSE IF WalkAgain(r) THEN WalkFlush2(r).hq ELSE WalkFlush1(r).hq]
      queues == IF wip # "none" /\ wip' = "none" THEN MergeWip(hq1, wip) ELSE hq1
      last == [r \in Roots2 |-> IF schedule'[r].scheduled THEN Class(schedule', wip', r, blk1, queues) ELSE "none"]
      second == [r \in Roots2 |->
        IF gestureWalk' = 2 /\ Rendered(r) THEN "gesture" ELSE last[r]]
      st0 == [q |-> q, hid |-> hid, cb |-> cb, cbp |-> cbp]
      st3 == WalkList(WalkList(FlushList(WalkList(st0, first), flushes), second), last)
      bs1 == [r \in Roots2 |->
        IF ~Flushing(r) THEN bs[r]
        ELSE IF WalkAgain(r) THEN WalkFlush2(r).bs ELSE WalkFlush1(r).bs]
      comm1 == [r \in Roots2 |->
        IF ~Flushing(r) THEN comm[r]
        ELSE IF WalkAgain(r) THEN WalkFlush2(r).val ELSE WalkFlush1(r).val]
  IN /\ q' = st3.q /\ hid' = st3.hid /\ cb' = st3.cb /\ cbp' = st3.cbp
     /\ blk' = blk1
     /\ rl' = SelectSeq(rl, LAMBDA r : schedule'[r].scheduled)
     /\ lat' = [r \in Roots2 |-> IF Flushing(r) THEN NoneDropped ELSE lat[r]]
     /\ hq' = queues
     /\ bs' = bs1
     /\ comm' = comm1

\* The flush loop visits the roots in list order and repeats while a root
\* did work (ReactFiberRootScheduler.js:181-217). A root first flushes its
\* sync work, or its claimed ordinary work, and renders its gesture in a
\* later pass. A claimed walk renders gestures only after the flush. If
\* passive effects are pending, the first root to work only flushes them
\* and does its own work one pass later (ReactFiberRootScheduler.js:578-585).
\* That changes the order only when the first root of the list works.
\* A re-queued lane that the walk flushes renders its root again.
WalkEntries(r) ==
  LET again == WalkAgain(r)
      c1 == WalkFlush1(r)
      c2 == WalkFlush2(r)
  IN (IF schedule[r].scheduled /\ schedule'[r].flushed THEN <<[ev |-> r, val |-> c1.val]>> ELSE <<>>) \o
     (IF again THEN <<[ev |-> r, val |-> c2.val]>> ELSE <<>>) \o
     (IF Rendered(r) /\ gestureWalk' = 1 THEN <<[ev |-> "gesture", val |-> comm'["r1"]]>> ELSE <<>>)
WalkPart(r, pass, defers) ==
  LET work == WalkEntries(r)
      at == IF defers THEN pass - 1 ELSE pass
  IN IF at >= 1 /\ at <= Len(work) THEN <<work[at]>> ELSE <<>>
WalkPass(pass) ==
  LET first == Len(rl) >= 1 /\ WalkEntries(rl[1]) # <<>>
  IN (IF Len(rl) >= 1 THEN WalkPart(rl[1], pass, passive /\ first) ELSE <<>>) \o
     (IF Len(rl) >= 2 THEN WalkPart(rl[2], pass, FALSE) ELSE <<>>)
WalkAll ==
  WalkPass(1) \o WalkPass(2) \o WalkPass(3) \o
  (IF gestureWalk' = 2 THEN <<[ev |-> "gesture", val |-> comm'["r1"]]>> ELSE <<>>)
WalkEvents == [i \in DOMAIN WalkAll |-> WalkAll[i].ev]
WalkVals == [i \in DOMAIN WalkAll |-> WalkAll[i].val]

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
      \* A wrapped lane can outrank the lanes in progress. The fresh render
      \* takes all the pending transition lanes entangled by this state hook.
      \* Default still selects the render in progress (ReactFiberLane.js:328-354).
      restart == t.kind # "passive" /\ wip = r /\ ~schedule[r].ordinary /\
                 TransitionRank(hq[r], {"later"}) < TransitionRank(hq[r], {"tr"})
      selected == IF restart THEN C!Merged(schedule, wip) ELSE schedule
      activeWip == IF restart THEN "none" ELSE wip
      plain == TurnState(selected, activeWip)!TurnResult(r, t.kind, cut, blk[r], same, "none")
      commits == plain.committed
      req == IF commits THEN Req(r) ELSE "none"
      res == TurnState(selected, activeWip)!TurnResult(r, t.kind, cut, blk[r], same, req)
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
      \* Mirror the active branch of TurnResult to track the hook queue and
      \* compute the exact rendered value of each event in this turn.
      st1Schedule == IF passive
                     THEN [x \in Roots2 |->
                            IF C!EligibleGesture(selected[x])
                            THEN [selected[x] EXCEPT !.rendered = TRUE, !.restarted = FALSE, !.flushed = FALSE]
                            ELSE selected[x]]
                     ELSE selected
      pVals == IF passive /\ C!EligibleGesture(schedule["r1"]) THEN <<comm["r1"]>> ELSE <<>>
      sr == st1Schedule[r]
      tr == Transition(sr)
      resume == activeWip = r /\ tr /\ IF sr.ordinary THEN ~blk[r] ELSE ~(sr.gesture /\ ~sr.rendered)
      stalled == cut /\ pVals # <<>>
      repeats == same /\ ~sr.ordinary
      hqD == MergeWip(hq, wip)
      work ==
        IF t.kind = "passive" THEN [hq |-> hq, bs |-> bs, comm |-> comm, vals |-> <<>>]
        ELSE IF resume /\ sr.unbegun /\ cut /\ ~repeats
             THEN [hq |-> hq, bs |-> bs, comm |-> comm, vals |-> <<EvalQueue(bs[r], hq[r], {"tr"})>>]
        ELSE IF resume /\ sr.unbegun
             THEN LET c1 == CommitQueue(bs[r], hq[r], {"tr"})
                  IN [hq |-> [hq EXCEPT ![r] = MergeLater(c1.hq)], bs |-> [bs EXCEPT ![r] = c1.bs],
                      comm |-> [comm EXCEPT ![r] = c1.val], vals |-> <<c1.val>>]
        ELSE IF resume
             THEN LET c1 == CommitQueue(bs[r], hq[r], {"tr"})
                  IN [hq |-> [hq EXCEPT ![r] = MergeLater(c1.hq)], bs |-> [bs EXCEPT ![r] = c1.bs],
                      comm |-> [comm EXCEPT ![r] = c1.val], vals |-> <<>>]
        ELSE IF sr.ordinary
             THEN LET c1 == CommitQueue(bs[r], hqD[r], OrdinaryLanes(r))
                  IN [hq |-> [hqD EXCEPT ![r] = c1.hq], bs |-> [bs EXCEPT ![r] = c1.bs],
                      comm |-> [comm EXCEPT ![r] = c1.val], vals |-> <<c1.val>>]
        ELSE IF sr.gesture /\ ~sr.rendered
             THEN [hq |-> hqD, bs |-> bs, comm |-> comm, vals |-> <<comm["r1"]>>]
        ELSE IF tr /\ stalled
             THEN [hq |-> IF restart THEN hqD ELSE hq, bs |-> bs, comm |-> comm, vals |-> <<>>]
        ELSE IF tr /\ cut /\ ~same
             THEN [hq |-> hqD, bs |-> bs, comm |-> comm, vals |-> <<EvalQueue(bs[r], hqD[r], {"tr"})>>]
        ELSE IF tr
             THEN LET c1 == CommitQueue(bs[r], hqD[r], {"tr"})
                  IN [hq |-> [hqD EXCEPT ![r] = c1.hq], bs |-> [bs EXCEPT ![r] = c1.bs],
                      comm |-> [comm EXCEPT ![r] = c1.val], vals |-> <<c1.val>>]
        ELSE [hq |-> hq, bs |-> bs, comm |-> comm, vals |-> <<>>]
      again == commits /\ req \in {"sync", "both"}
      after ==
        IF again
        THEN LET c2 == CommitQueue(work.bs[r], work.hq[r], {"sync", "blocking", "default"})
             IN [hq |-> [work.hq EXCEPT ![r] = c2.hq], bs |-> [work.bs EXCEPT ![r] = c2.bs],
                 comm |-> [work.comm EXCEPT ![r] = c2.val], vals |-> <<c2.val>>]
        ELSE [hq |-> work.hq, bs |-> work.bs, comm |-> work.comm, vals |-> <<>>]
      st3 == IF silent THEN st0 ELSE Sched(st2, r, Class(res.schedule, res.wip, r, blk1, after.hq))
      continues == ~silent /\ st3.cb[r] # 0 /\ st3.cb[r] = cb[r]
      postGestures == Len(res.events) - Len(pVals) - Len(work.vals) - Len(after.vals)
      rawVals == pVals \o work.vals \o after.vals \o [k \in 1..postGestures |-> after.comm["r1"]]
      vals == IF swap
              THEN [k \in DOMAIN rawVals |->
                     IF k = res.againAt THEN rawVals[k + 1]
                     ELSE IF k = res.againAt + 1 THEN rawVals[res.againAt] ELSE rawVals[k]]
              ELSE rawVals
  IN IF ~t.live
     THEN /\ q' = Without(q, t.id) /\ UNCHANGED <<C!vars, hid, cb, cbp, blk, rl, lat, hq, bs, comm, wev, wval, ok>>
          /\ phase' = IF Len(q) = 1 THEN "close" ELSE "run"
     ELSE /\ IF restart
             THEN /\ slicing /\ callback = "none" /\ C!TurnEnabled(r, t.kind)
                  /\ (req = "none" \/ res.committed)
                  /\ schedule' = res.schedule /\ mint' = res.mint /\ passive' = res.passive /\ wip' = res.wip
                  /\ microtasks' = IF res.rendered THEN C!Ensure(microtasks) ELSE microtasks
                  /\ continued' = FALSE /\ gestureWalk' = 0
                  /\ UNCHANGED <<order, callback, seen, continuedRoot, eventClaimed, slicing>>
             ELSE C!RunTurn(r, t.kind, cut, blk[r], same, req)
          \* The Scheduler pops a finished task only while it is still
          \* first in the queue. If the callback scheduled an earlier task,
          \* the finished one stays until a run reaches it.
          /\ q' = IF continues THEN st3.q
                  ELSE IF Earliest(st3.q) = i THEN Without(st3.q, t.id) ELSE Kill(st3.q, t.id)
          /\ hid' = st3.hid /\ cb' = st3.cb /\ cbp' = st3.cbp
          /\ blk' = blk1
          /\ rl' = IF silent \/ Listed(rl, r) THEN rl ELSE Append(rl, r)
          /\ lat' = IF commits THEN [lat EXCEPT ![r] = NoneDropped] ELSE lat
          /\ hq' = after.hq /\ bs' = after.bs /\ comm' = after.comm
          /\ wev' = wev \o events /\ wval' = wval \o vals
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
         /\ LET hq0 == IF wip # "none" /\ wip' = "none" THEN MergeWip(hq, wip) ELSE hq
                uLane == IF step.lane = "concurrent"
                         THEN (IF wip' = step.root THEN "later" ELSE "tr")
                         ELSE step.selection
            IN hq' = IF step.lane = "gesture" THEN hq0
                     ELSE [hq0 EXCEPT ![step.root] = Append(@, [lane |-> uLane, val |-> step.val, rank |-> rank'])]
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<q, hid, cb, cbp, bs, comm, phase, wmode, wev, wval, dev, dval, wbefore>>
    [] phase = "idle" /\ step.op = "drop" ->
         \* React drops an update only on a root with no pending work and matching value.
         /\ ok' = (ok /\ step.selection \in Dropped /\ C!LaneClass(schedule[step.root]) = "none" /\
                   ~schedule[step.root].gesture /\ step.val = comm[step.root])
         /\ lat' = [lat EXCEPT ![step.root][step.selection] = TRUE]
         /\ hq' = [hq EXCEPT ![step.root] = Append(@, [lane |-> step.selection, val |-> step.val, rank |-> 0])]
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<C!vars, q, hid, cb, cbp, blk, rl, bs, comm, phase, wmode, wev, wval, dev, dval, wbefore>>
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
              /\ step.vals = WalkVals
              /\ (schedule'["r1"].node # 0) = step.task1 /\ (schedule'["r2"].node # 0) = step.task2
              /\ gestureWalk' = step.gestureWalk
              /\ LaneMaskMatches(step)
              /\ (Len(q') # 0) = step.pending
              /\ QueueAgrees(schedule', q', cb', rl')
         /\ cursor' = cursor + 1
         /\ UNCHANGED <<phase, wmode, wev, wval, dev, dval, wbefore>>
    [] phase = "idle" /\ step.op \in {"flush", "slice"} ->
         /\ C!OpenWindow
         /\ phase' = IF Len(q) = 0 THEN "close" ELSE "run"
         /\ wmode' = IF step.op = "flush" THEN "full" ELSE IF step.untilPaint THEN "paint" ELSE "one"
         /\ wev' = <<>> /\ wval' = <<>> /\ dev' = <<>> /\ dval' = <<>> /\ wbefore' = cb[step.root]
         /\ UNCHANGED <<ok, cursor, q, hid, cb, cbp, blk, rl, lat, hq, bs, comm>>
    [] phase = "run" -> Turn(step) /\ UNCHANGED <<cursor, wmode, dev, dval, wbefore>>
    [] phase = "close" ->
         /\ C!CloseWindow /\ phase' = "drain"
         /\ UNCHANGED <<ok, cursor, q, hid, cb, cbp, blk, rl, lat, hq, bs, comm, wmode, wev, wval, dev, dval, wbefore>>
    [] phase = "drain" ->
         /\ IF microtasks # 0
            THEN C!RunMicrotaskWith(DrainRequeue) /\ WalkQueue /\ dev' = WalkEvents /\ dval' = WalkVals
            ELSE UNCHANGED <<C!vars, q, hid, cb, cbp, blk, rl, lat, hq, bs, comm, dev, dval>>
         /\ phase' = "check"
         /\ UNCHANGED <<ok, cursor, wmode, wev, wval, wbefore>>
    [] phase = "check" ->
         LET events == wev \o dev
             vals == wval \o dval
             r == step.root
         IN /\ ok' =
                 /\ ok
                 /\ step.events = events
                 /\ step.vals = vals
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
            /\ UNCHANGED <<C!vars, q, hid, cb, cbp, blk, rl, lat, hq, bs, comm, wmode, wev, wval, dev, dval, wbefore>>

Apply(step) ==
  /\ UNCHANGED steps
  /\ IF step.ordered
     THEN /\ rank' = IF phase = "idle" /\ step.op = "update" /\ step.claimsTransition /\ ~eventClaimed
                      THEN (rank % 10) + 1 ELSE rank
          /\ OrderedApply(step) /\ UNCHANGED mockPending
     ELSE /\ mockPending' = IF step.op \in {"microtask", "yield", "flush", "slice"} THEN step.pending ELSE mockPending
          /\ LegacyApply(step) /\ cursor' = cursor + 1
          /\ UNCHANGED <<Window, rank>>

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
