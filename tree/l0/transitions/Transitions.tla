---- MODULE Transitions ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS Values, Requests
VARIABLES observation, track, scope, group, optimistic, deferred, actions
Public == INSTANCE TransitionsContract
  WITH MaxCallbackCount <- 0, MaxOptimisticLength <- 0, WaitingQueueLength <- 0
Record(kind, args) == observation' = Public!Event(kind, args)

Init ==
  /\ Public!Init
  /\ track \in {"scope", "group", "optimistic", "deferred", "actions"}
  /\ scope = 0
  /\ group = [waiting |-> {}, started |-> {}, shown |-> {}, count |-> 0]
  /\ optimistic = [base |-> 0, deltas |-> <<>>]
  /\ deferred = [shown |-> 0, target |-> 0, mounted |-> FALSE]
  /\ actions = [waiting |-> <<>>, used |-> {}, running |-> FALSE,
                result |-> 0, shown |-> 0, failed |-> FALSE]

Enter ==
  /\ scope < 2
  /\ scope' = scope + 1
  /\ UNCHANGED observation
Leave ==
  /\ scope > 0
  /\ scope' = scope - 1
  /\ UNCHANGED observation
SetInScope ==
  /\ UNCHANGED scope
  /\ Record("scope", <<1, TRUE, scope > 0, scope > 0>>)
ScopeStep == (Enter \/ Leave \/ SetInScope) /\ UNCHANGED <<group, optimistic, deferred, actions>>

Join(id) ==
  /\ id \notin group.started
  /\ group' = [group EXCEPT !.started = @ \cup {id}, !.waiting = @ \cup {id}, !.count = @ + 1]
  /\ UNCHANGED observation
Settle(id) ==
  /\ id \in group.waiting
  /\ group' = [group EXCEPT !.waiting = @ \ {id}, !.count = @ - 1]
  /\ UNCHANGED observation
ShowPending ==
  /\ LET visible == IF group.count = 0 THEN {} ELSE group.started
     IN /\ group' = IF visible = {} THEN [group EXCEPT !.started = {}, !.shown = {}]
                    ELSE [group EXCEPT !.shown = visible]
        /\ Record("pending", <<group.started, group.waiting, visible>>)
GroupStep ==
  /\ (ShowPending \/ (\E id \in Requests : Join(id) \/ Settle(id)))
  /\ UNCHANGED <<scope, optimistic, deferred, actions>>

PublishOptimistic(base, deltas) ==
  /\ optimistic' = [base |-> base, deltas |-> deltas]
  /\ Record("optimistic", <<base, deltas, Public!AddChanges(base, deltas)>>)
  /\ UNCHANGED <<scope, group, deferred, actions>>
OptimisticStep ==
  \/ (\E base \in Values : PublishOptimistic(base, optimistic.deltas))
  \/ (Len(optimistic.deltas) < 2 /\
       \E delta \in Values : PublishOptimistic(optimistic.base, Append(optimistic.deltas, delta)))
  \/ (optimistic.deltas # <<>> /\ PublishOptimistic(optimistic.base, <<>>))

ShowDeferred(kind, input, initial) ==
  /\ LET shown == CASE kind = "urgent" -> deferred.shown
                     [] kind = "initial" -> initial
                     [] OTHER -> input
     IN /\ deferred' = [shown |-> shown, target |-> input, mounted |-> TRUE]
        /\ Record("deferred", <<kind, deferred.shown, input, initial, shown>>)
  /\ UNCHANGED <<scope, group, optimistic, actions>>
DeferredStep ==
  IF ~deferred.mounted THEN
    \E input, initial \in Values :
      ShowDeferred("initial", input, initial) \/ ShowDeferred("background", input, input)
  ELSE ShowDeferred("background", deferred.target, deferred.target)
       \/ \E input \in Values : ShowDeferred("urgent", input, input) \/ ShowDeferred("background", input, input)

Submit(id) ==
  /\ id \notin actions.used
  /\ ~actions.failed
  /\ actions' = [actions EXCEPT !.used = @ \cup {id}, !.waiting = Append(@, id)]
  /\ UNCHANGED observation
RunRequest ==
  /\ actions.waiting # <<>>
  /\ ~actions.running
  /\ ~actions.failed
  /\ actions' = [actions EXCEPT !.running = TRUE]
  /\ Record("start", <<actions.waiting, actions.running, actions.result,
                       Head(actions.waiting), actions.result>>)
Finish(result) ==
  /\ actions.running
  /\ actions' = [actions EXCEPT !.result = result, !.running = FALSE, !.waiting = Tail(@)]
  /\ UNCHANGED observation
Reject ==
  /\ actions.running
  /\ actions' = [actions EXCEPT !.failed = TRUE, !.running = FALSE, !.waiting = <<>>]
  /\ UNCHANGED observation
ShowAction ==
  /\ ~actions.failed
  /\ LET pending == actions.waiting # <<>>
         shown == IF pending THEN actions.shown ELSE actions.result
     IN /\ actions' = [actions EXCEPT !.shown = shown]
        /\ Record("action", <<pending, actions.shown, actions.result, pending, shown>>)
ReportFailure ==
  /\ actions.failed
  /\ UNCHANGED actions
  /\ Record("failure", <<TRUE, actions.running, actions.waiting # <<>>>>)
ActionStep ==
  /\ (RunRequest \/ Reject \/ ShowAction \/ ReportFailure
        \/ (\E id \in Requests : Submit(id)) \/ (\E result \in Values : Finish(result)))
  /\ UNCHANGED <<scope, group, optimistic, deferred>>

Next ==
  /\ UNCHANGED track
  /\ CASE track = "scope" -> ScopeStep
       [] track = "group" -> GroupStep
       [] track = "optimistic" -> OptimisticStep
       [] track = "deferred" -> DeferredStep
       [] OTHER -> ActionStep

\* @ref LLP 0021#b1
ScopedMarking == Public!ScopeEvent(observation)
\* @ref LLP 0021#b2
GroupAccounting == group.count = Cardinality(group.waiting)
\* @ref LLP 0021#b2
NoPrematureClear ==
  track = "group" /\ observation.kind = "pending" => Public!PendingEvent(observation)
\* @ref LLP 0021#b3
OptimisticRebase == Public!OptimisticEvent(observation)
\* @ref LLP 0021#b4
DeferredPublication == Public!DeferredEvent(observation)
\* @ref LLP 0021#b5
SerialActions == Public!StartEvent(observation)
\* @ref LLP 0021#b5
ActionPublication == Public!ViewEvent(observation)
\* @ref LLP 0021#b6
FailureStopsActions == Public!FailureEvent(observation)
====
