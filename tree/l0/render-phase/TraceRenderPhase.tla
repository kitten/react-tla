---- MODULE TraceRenderPhase ----
\* Fixture scripts for one chain of at most three nodes.
\* Each script starts from a fresh walk. Expect records the observation.
EXTENDS RenderPhase, RenderObservation
VARIABLES cursor, ok

TraceVars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded, cursor, ok>>

TraceInit == Init /\ cursor = 0 /\ ok = TRUE

Expect(step) ==
  /\ ok' = (ok /\ phase = step.phase /\ begun = step.begun /\ done = step.done /\
       recorded = step.recorded /\ renderClass = step.renderClass /\ attempt = step.attempt)
  /\ UNCHANGED <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>

Reset ==
  /\ span' = 1
  /\ renderClass' = "none"
  /\ yieldFlag' = FALSE
  /\ phase' = "idle"
  /\ begun' = 0
  /\ done' = 0
  /\ attempt' = 0
  /\ recorded' = 0
  /\ ok' = ok

Apply(step) ==
  CASE step.op = "set-yield" -> setYield(step.flag) /\ ok' = ok
    [] step.op = "start" -> start(step.className, step.size) /\ ok' = ok
    [] step.op = "begin" -> begin /\ ok' = ok
    [] step.op = "complete" -> complete /\ ok' = ok
    [] step.op = "yield" -> yieldWalk /\ ok' = ok
    [] step.op = "resume" -> resume /\ ok' = ok
    [] step.op = "unwind" -> unwind /\ ok' = ok
    [] step.op = "restart" -> restart(step.className, step.size) /\ ok' = ok
    [] step.op = "reset" -> Reset
    [] step.op = "expect" -> Expect(step)

TraceNext ==
  IF cursor = Goal THEN UNCHANGED TraceVars
  ELSE /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

(* @ref LLP 0014#b8 @source DERIVED *)
WellTyped ==
  ok => \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"set-yield", "start", "begin", "complete", "yield",
                        "resume", "unwind", "restart", "reset", "expect"}
    /\ Steps[i].flag \in BOOLEAN
    /\ Steps[i].className \in {"sync", "d1", "d2", "none"}
    /\ Steps[i].size \in 1..3
    /\ Steps[i].phase \in {"idle", "open", "paused", "unwound", "finished"}
    /\ Steps[i].begun \in 0..3
    /\ Steps[i].done \in 0..3
    /\ Steps[i].recorded \in 0..2
    /\ Steps[i].renderClass \in {"none", "sync", "d1", "d2"}
    /\ Steps[i].attempt \in 0..2

(* @ref LLP 0014#b8 @source DERIVED *)
WalkAccepted == ok
====
