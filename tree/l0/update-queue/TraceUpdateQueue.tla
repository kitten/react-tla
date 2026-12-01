---- MODULE TraceUpdateQueue ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js, ReactFiberWorkLoop.js, ReactFiberDevToolsHook.js.
EXTENDS UpdateQueue, TraceTypes, QueueObservation
VARIABLES cursor, working

TraceInit == Init /\ cursor = 0 /\ working = FALSE
Plans == {"sync", "transition", "both"}
QueueView(queue) ==
  [i \in DOMAIN queue |-> LET u == queue[i]
                           IN <<u.id, u.lane, u.eager, u.eagerState>>]

Observe(step) ==
  /\ CASE step.op = "run" -> ~working /\ working' = TRUE
       [] step.op \in {"yield", "drain"} -> working /\ working' = FALSE
       [] OTHER -> UNCHANGED working
  /\ CASE step.op = "request" ->
           /\ ~working /\ nextId = step.id
           /\ \E eager \in BOOLEAN : enqueue(step.priority, step.kind, eager)
       [] step.op = "render" ->
           /\ working /\ curBaseState = step.value
           /\ QueueView(curBaseQueue \o pending) = step.queued
           /\ beginRender(step.plan)
       [] step.op = "adjustment" -> working /\ nextId = step.id /\ renderPhase
       [] step.op = "run" -> UNCHANGED vars
       [] step.op = "yield" -> rendering /\ UNCHANGED vars
       [] step.op = "publication" ->
           /\ working /\ wipState = step.value
           /\ commit
       [] step.op = "root-commit" ->
           /\ working
           /\ IF step.renderedHook
                 THEN /\ wipIncludedClasses = lanesOf(step.plan)
                      /\ wipState = (IF step.published THEN step.value ELSE screen)
                      /\ commit
                 ELSE /\ ~rendering
                      /\ IF step.published THEN step.value = screen ELSE TRUE
                      /\ UNCHANGED vars
       [] step.op = "drain" ->
           /\ screen = step.value /\ ~rendering /\ Len(curBaseQueue) = 0
           /\ \A i \in DOMAIN pending : pending[i].eager /\ pending[i].kind = "identity"
           /\ UNCHANGED vars

Hidden ==
  /\ working
  /\ \/ discard
     \/ /\ ~GreyBox
        /\ \E plan \in Plans : beginRender(plan)
     \/ /\ ~GreyBox
        /\ wipState = screen
        /\ commit

TraceNext ==
  IF cursor = Goal THEN UNCHANGED <<vars, cursor, working>>
  ELSE \/ Observe(Steps[cursor + 1]) /\ cursor' = cursor + 1
       \/ Hidden /\ UNCHANGED <<cursor, working>>

\* @ref LLP 0010#b4 @source DERIVED
WellTyped == \A i \in DOMAIN RawEvents : RawEvents[i] \in TraceEvent

\* @ref LLP 0010#b4 @source DERIVED
NeverAccepted == cursor < Goal
====
