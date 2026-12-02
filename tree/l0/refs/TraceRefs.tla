---- MODULE TraceRefs ----
EXTENDS Refs, RefsObservation
VARIABLE cursor

TraceInit == Init /\ cursor = 0

Apply(step) ==
  CASE step.op = "mount" -> mount(step.kind)
    [] step.op = "unmount" -> unmount \/ (~attached /\ UNCHANGED vars)
    [] step.op = "retarget" -> retarget(step.kind)
    [] step.op = "replaceHandle" ->
         IF kind # "imperative" \/ held = step.handle
         THEN attached /\ UNCHANGED vars
         ELSE replaceHandle(step.handle)

Observe(step) ==
  /\ Apply(step)
  /\ attached' = step.attached
  /\ kind' = step.kind
  /\ held' = step.held
  /\ cleanup' = step.cleanup
  /\ registered' = step.registered
  /\ ran' = step.ran
  /\ cursor' = cursor + 1

TraceNext ==
  IF cursor = Goal THEN UNCHANGED <<vars, cursor>>
  ELSE Observe(Steps[cursor + 1])

\* @ref LLP 0017#b7 @source DERIVED
WellTyped ==
  \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"mount", "unmount", "retarget", "replaceHandle"}
    /\ Steps[i].kind \in {"object", "callback", "imperative", "none"}
    /\ Steps[i].handle \in {"h1", "h2"}
    /\ Steps[i].attached \in BOOLEAN
    /\ Steps[i].held \in {"clear", "instance", "h1", "h2"}
    /\ Steps[i].cleanup \in BOOLEAN
    /\ Steps[i].registered \in 0..3
    /\ Steps[i].ran \in 0..3

\* @ref LLP 0017#b7 @source DERIVED
NeverAccepted == cursor < Goal
====
