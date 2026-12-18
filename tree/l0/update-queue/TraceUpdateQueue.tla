---- MODULE TraceUpdateQueue ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js, ReactFiberWorkLoop.js, ReactFiberDevToolsHook.js.
EXTENDS UpdateQueueRefinement, TraceTypes, QueueObservation
VARIABLES cursor, working

TraceInit == Init /\ cursor = 0 /\ working = FALSE
Classes == {"sync", "deferred-1", "deferred-2"}
AsSet(items) == {items[i] : i \in DOMAIN items}
CallLimit == Len(CallLabels)
SubmissionLimit == IF CallLimit = 0 THEN 1 ELSE CallLimit
Labels(calls) == [i \in DOMAIN calls |-> CallLabels[calls[i]]]
QueueView(queue) ==
  [i \in DOMAIN queue |-> LET u == queue[i]
                           IN <<u.id, u.lane, u.eager, Labels(u.eagerState)>>]

Observe(step) ==
  /\ CASE step.op = "run" -> ~working /\ working' = TRUE
       [] step.op \in {"yield", "drain"} -> working /\ working' = FALSE
       [] OTHER -> UNCHANGED working
  /\ CASE step.op = "request" ->
           /\ ~working /\ nextId = step.id
           /\ \E eager \in BOOLEAN, requestClass \in AsSet(step.classes) :
                 enqueue(requestClass, step.kind, eager, CallLimit) /\ PublicSubmission(step.kind, requestClass)
       [] step.op = "render" ->
           /\ working /\ Labels(curBaseState) = step.value
           /\ QueueView(curBaseQueue \o pending) = step.queued
           /\ beginRender(AsSet(step.classes))
           /\ PublicCalculation
           /\ IF Len(step.queued) = 0 THEN TRUE
                 ELSE preparedAdjustments' = SelectSeq(lastRenderedState',
                   LAMBDA call: \A i \in DOMAIN history : history[i].id # call)
       [] step.op = "adjustment" -> working /\ nextId = step.id /\ renderPhase(CallLimit) /\ PublicCalculation
       [] step.op = "run" -> UNCHANGED vars
       [] step.op = "yield" -> UNCHANGED vars
       [] step.op = "publication" ->
           /\ working /\ Labels(wipState) = step.value
           /\ commit
           /\ PublicPublication
       [] step.op = "root-commit" ->
           /\ working
           /\ IF step.renderedHook
                 THEN /\ wipIncludedClasses = AsSet(step.classes)
                      /\ Labels(wipState) = (IF step.published THEN step.value ELSE Labels(screen))
                      /\ commit
                      /\ PublicPublication
                 ELSE /\ ~rendering
                      /\ IF step.published THEN step.value = Labels(screen) ELSE TRUE
                      /\ UNCHANGED vars
       [] step.op = "drain" ->
           /\ Labels(screen) = step.value /\ ~rendering /\ Len(curBaseQueue) = 0
           /\ \A i \in DOMAIN pending : pending[i].eager /\ pending[i].kind = "identity"
           /\ UNCHANGED vars

Hidden ==
  /\ working
  /\ \/ discard
     \/ acknowledgeFinished
     \/ /\ ~GreyBox
        /\ \E includedClasses \in SUBSET Classes : beginRender(includedClasses) /\ PublicCalculation
     \/ /\ ~GreyBox
        /\ Labels(wipState) = Labels(screen)
        /\ commit
        /\ PublicPublication

TraceNext ==
  IF cursor = Goal THEN UNCHANGED <<vars, cursor, working>>
  ELSE \/ Observe(Steps[cursor + 1]) /\ cursor' = cursor + 1
       \/ Hidden /\ UNCHANGED <<cursor, working>>

\* @ref LLP 0010#b4 @source DERIVED
WellTyped == \A i \in DOMAIN RawEvents : RawEvents[i] \in TraceEvent

\* @ref LLP 0010#b4 @source DERIVED
NeverAccepted == cursor < Goal
====
