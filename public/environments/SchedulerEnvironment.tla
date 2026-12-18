---- MODULE SchedulerEnvironment ----
EXTENDS Naturals, Sequences

\* @ref LLP 0456#b1
\* schedulerRootInputs: pending is the complete eligible set at reservation.
RootChoice(pending, root, linked, selected) ==
  /\ root \in pending
  /\ ("sync" \in pending => root = "sync")
  /\ linked \subseteq (pending \ {root})
  /\ (root = "sync" => linked = {})
  /\ selected = {root} \cup linked

\* @ref LLP 0456#b1
\* schedulerLedger: both snapshots belong to one logical hook history.
Transfer(submitted, before, after, step) ==
  /\ submitted = before.durable \o before.shared \o before.staged
  /\ CASE step = "transfer" ->
            /\ before.staged # <<>>
            /\ after = [before EXCEPT !.shared = @ \o before.staged, !.staged = <<>>]
       [] step = "read" ->
            /\ before.staged = <<>>
            /\ after = [before EXCEPT !.durable = @ \o before.shared, !.shared = <<>>]
       [] OTHER -> FALSE

\* @ref LLP 0456#b2
\* schedulerCut and schedulerCancellation: one yielded deferred batch, one
\* urgent ID. Cuts are exclusive positions. Ticket numbering starts at 1.
Preemption(stage, deferred, urgent, canceled, commits) ==
  LET early == stage = "paused"
      all == Append(deferred, urgent)
      first == IF early THEN <<urgent>> ELSE deferred
      owner == IF early THEN 2 ELSE 1
      cut == Len(all) + 1
  IN /\ stage \in {"paused", "sealed", "commit"}
     /\ deferred # <<>>
     /\ \A i \in DOMAIN deferred :
           /\ deferred[i] < urgent
           /\ (i > 1 => deferred[i-1] < deferred[i])
     /\ canceled = (IF early THEN {1} ELSE {})
     /\ commits = <<[owner |-> owner, cut |-> IF early THEN cut ELSE cut-1, ids |-> first],
                    [owner |-> owner+1, cut |-> cut, ids |-> all]>>

\* @ref LLP 0456#b3
\* schedulerClock and schedulerCancellation: queue before a start, between
\* callbacks. Task IDs and insertion ordinals are unique within the queue.
TaskStart(tasks, now, syncPending, hostYield, canceled, id) ==
  LET ready == {t \in tasks : t.start <= now /\ t.id \notin canceled}
  IN /\ ~syncPending
     /\ \E t \in ready :
           /\ t.id = id
           /\ (~hostYield \/ t.expiration <= now)
           /\ \A other \in ready :
                 \/ t.expiration < other.expiration
                 \/ (t.expiration = other.expiration /\ t.order <= other.order)

\* @ref LLP 0456#b3
\* schedulerClock and schedulerCancellation: continuation of a live task.
Continuation(before, after, canceled) ==
  /\ before.id \notin canceled
  /\ after = before

\* @ref LLP 0456#b3
\* schedulerRootInputs, schedulerClock and schedulerCancellation: one
\* unobstructed sync walk or the next tracked callback between walks.
RootTurn(order, sync, callbacks, canceled, now, hostYield, chosen) ==
  LET roots == {order[i] : i \in DOMAIN order}
  IN /\ sync \subseteq roots
     /\ chosen \in roots
     /\ IF sync # {}
        THEN chosen = Head(SelectSeq(order, LAMBDA r: r \in sync))
        ELSE \E t \in callbacks :
               /\ t.root = chosen
               /\ TaskStart(callbacks, now, FALSE, hostYield, canceled, t.id)

\* @ref LLP 0456#b4
\* schedulerWeakFairness: each continuously enabled action gets service.
FairService(vars, scheduler, host) ==
  /\ WF_vars(scheduler)
  /\ WF_vars(host)

\* @ref LLP 0456#b4
\* Check this conclusion per retained request. Requires schedulerWeakFairness,
\* schedulerClock, schedulerCancellation, schedulerFiniteArrivals,
\* schedulerDelivery and schedulerSettlement in the caller's specification.
Progress(pending, delivered, drained) ==
  /\ pending ~> delivered
  /\ pending ~> drained
====
