---- MODULE ActionQueueEnvironment ----
EXTENDS Naturals, Sequences
CONSTANTS InitialValue, Apply(_, _)
Q == INSTANCE UpdateQueueContract WITH requests <- <<>>, acknowledged <- {},
     value <- InitialValue, calculations <- {}
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
     MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0

\* @ref LLP 0449#b1
Request(call, classes, adjustments) == Q!Entry(call, adjustments, classes)
Fresh(items) == Q!Ordered(items) /\ \A i \in DOMAIN items : items[i].id > 0

\* The caller supplies the complete, ordered ledger. Two selected requests
\* can carry the same inherited adjustment. They must agree on its payload.
Receipt(entries, acknowledged, classes, boundary, adjustments, calls, shown) ==
  LET available == Q!Through(entries, boundary)
      selected == SelectSeq(available, LAMBDA e:
                    e.id \in acknowledged \/ e.classes \cap classes # {})
      later == SelectSeq(entries, LAMBDA e: e.id >= boundary)
      effective == Q!Effects(selected) \o adjustments
      inherited == UNION { {entries[i].adjustments[j] : j \in DOMAIN entries[i].adjustments}
                            : i \in DOMAIN entries }
      known == inherited \cup {entries[i].call : i \in DOMAIN entries}
                         \cup {adjustments[i] : i \in DOMAIN adjustments}
  IN /\ boundary > 0 /\ Fresh(entries)
     /\ \A i \in DOMAIN entries :
          /\ entries[i].id = entries[i].call.id
          /\ Fresh(Append(entries[i].adjustments, entries[i].call))
     /\ \A x,y \in known : x.id = y.id => x = y
     /\ acknowledged \subseteq Q!Ids(available)
     /\ Fresh(available \o Q!Entries(adjustments) \o later)
     /\ \A i \in DOMAIN adjustments : adjustments[i].id >= boundary
     /\ calls = effective /\ shown = Q!Result(effective)

RECURSIVE Fold(_, _)
Fold(base, changes) ==
  IF changes = <<>> THEN base ELSE Fold(Apply(base, Head(changes)), Tail(changes))
OptimisticView(base, changes, shown) ==
  Fresh(changes) /\ T!Optimistic(Fold, base, changes, shown)

Start(id, previous) == [kind |-> "start", id |-> id, previous |-> previous]
Resolve(id, result) == [kind |-> "resolve", id |-> id, result |-> result]
Reject(id, reason) == [kind |-> "reject", id |-> id, reason |-> reason]
View(pending, shown) == [kind |-> "view", pending |-> pending, shown |-> shown]

\* One whole cohort submitted before the first callback. A pending view
\* is optional, success requires its terminal publication, rejection ends
\* the word with no continuation. The action computes its own result.
RECURSIVE Accept(_, _, _, _)
Accept(waiting, active, result, events) ==
  IF events = <<>> THEN FALSE
  ELSE LET e == Head(events)
           rest == Tail(events)
       IN CASE e.kind = "start" ->
            /\ e = Start(e.id, e.previous)
            /\ T!ActionStart(waiting, active, result, e.id, e.previous)
            /\ Accept(waiting, TRUE, result, rest)
          [] e.kind = "resolve" ->
            /\ active /\ e.id = Head(waiting)
            /\ e = Resolve(e.id, e.result)
            /\ Accept(Tail(waiting), FALSE, e.result, rest)
          [] e.kind = "reject" ->
            /\ active /\ e.id = Head(waiting)
            /\ e = Reject(e.id, e.reason)
            /\ T!ActionFailure(TRUE, rest # <<>>, FALSE)
          [] e.kind = "view" ->
            /\ e = View(e.pending, e.shown)
            /\ e.pending \in BOOLEAN
            /\ T!ActionView(waiting # <<>>, InitialValue, result, e.pending, e.shown)
            /\ IF waiting = <<>> THEN rest = <<>> ELSE Accept(waiting, active, result, rest)
          [] OTHER -> FALSE

ActionWord(ids, events) ==
  /\ ids # <<>>
  /\ \A i \in DOMAIN ids : ids[i] > 0 /\ (i > 1 => ids[i-1] < ids[i])
  /\ Accept(ids, FALSE, InitialValue, events)
====
