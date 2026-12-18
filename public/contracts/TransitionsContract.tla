---- MODULE TransitionsContract ----
EXTENDS Naturals, Sequences
CONSTANTS Values, Requests, MaxCallbackCount, MaxOptimisticLength, WaitingQueueLength
VARIABLE observation

\* Each relation concerns an observed call or publication, not when it must happen.
Scope(callsBeforeReturn, returnsNothing, explicitlyWrapped, marked) ==
  /\ callsBeforeReturn = 1
  /\ returnsNothing
  /\ marked = explicitlyWrapped

Pending(started, unfinished, shown) ==
  /\ shown \subseteq started
  /\ (unfinished # {} => shown = started)

Optimistic(apply(_, _), base, changes, shown) ==
  shown = apply(base, changes)

Deferred(kind, previous, input, initial, shown) ==
  /\ kind \in {"initial", "urgent", "background"}
  /\ shown = CASE kind = "initial" -> initial
               [] kind = "urgent" -> previous
               [] OTHER -> input

ActionStart(waiting, active, result, request, previous) ==
  /\ waiting # <<>>
  /\ ~active
  /\ request = Head(waiting)
  /\ previous = result

ActionView(outstanding, previous, result, pending, shown) ==
  IF outstanding THEN pending /\ shown = previous
                 ELSE ~pending /\ shown = result

ActionFailure(failed, startedAnother, publishedResult) ==
  failed => ~startedAnother /\ ~publishedResult

Event(kind, args) == [kind |-> kind, args |-> args]
RECURSIVE AddChanges(_, _)
AddChanges(base, changes) ==
  IF changes = <<>> THEN base ELSE AddChanges(base + Head(changes), Tail(changes))

ScopeEvent(e) == e.kind = "scope" => Scope(e.args[1], e.args[2], e.args[3], e.args[4])
PendingEvent(e) == e.kind = "pending" => Pending(e.args[1], e.args[2], e.args[3])
OptimisticEvent(e) == e.kind = "optimistic" => Optimistic(AddChanges, e.args[1], e.args[2], e.args[3])
DeferredEvent(e) == e.kind = "deferred" => Deferred(e.args[1], e.args[2], e.args[3], e.args[4], e.args[5])
StartEvent(e) == e.kind = "start" => ActionStart(e.args[1], e.args[2], e.args[3], e.args[4], e.args[5])
ViewEvent(e) == e.kind = "action" => ActionView(e.args[1], e.args[2], e.args[3], e.args[4], e.args[5])
FailureEvent(e) == e.kind = "failure" => ActionFailure(e.args[1], e.args[2], e.args[3])

Allows(e) ==
  /\ e.kind \in {"scope", "pending", "optimistic", "deferred", "start", "action", "failure"}
  /\ ScopeEvent(e) /\ PendingEvent(e) /\ OptimisticEvent(e) /\ DeferredEvent(e)
  /\ StartEvent(e) /\ ViewEvent(e) /\ FailureEvent(e)

Offer(e) == Allows(e) /\ observation' = e

\* Standalone explorer only. None of the relations above quantifies over these samples.
OptimisticSamples == UNION {[1..length -> Values] : length \in 0..MaxOptimisticLength}
WaitingSamples == [1..WaitingQueueLength -> Requests]

Init == observation = Event("idle", <<>>)
Next ==
  \/ \E calls \in 0..MaxCallbackCount, ret, wrapped, marked \in BOOLEAN :
       Offer(Event("scope", <<calls, ret, wrapped, marked>>))
  \/ \E started, unfinished, shown \in SUBSET Requests :
       Offer(Event("pending", <<started, unfinished, shown>>))
  \/ \E base, shown \in Values, changes \in OptimisticSamples :
       Offer(Event("optimistic", <<base, changes, shown>>))
  \/ \E kind \in {"initial", "urgent", "background"}, prev, input, initial, shown \in Values :
       Offer(Event("deferred", <<kind, prev, input, initial, shown>>))
  \/ \E waiting \in WaitingSamples, request \in Requests, active \in BOOLEAN, result, previous \in Values :
       Offer(Event("start", <<waiting, active, result, request, previous>>))
  \/ \E busy, pending \in BOOLEAN, previous, result, shown \in Values :
       Offer(Event("action", <<busy, previous, result, pending, shown>>))
  \/ \E failed, startedAnother, publishedResult \in BOOLEAN :
       Offer(Event("failure", <<failed, startedAnother, publishedResult>>))

\* @ref LLP 0021#b1
PublicScope == ScopeEvent(observation)
\* @ref LLP 0021#b2
PublicPending == PendingEvent(observation)
\* @ref LLP 0021#b3
PublicOptimistic == OptimisticEvent(observation)
\* @ref LLP 0021#b4
PublicDeferred == DeferredEvent(observation)
\* @ref LLP 0021#b5
PublicActionOrder == StartEvent(observation)
\* @ref LLP 0021#b5
PublicActionView == ViewEvent(observation)
\* @ref LLP 0021#b6
PublicActionFailure == FailureEvent(observation)
====
