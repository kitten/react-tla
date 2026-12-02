---- MODULE HostRender ----
\* Observed render views, expanded into model steps, checked against the host fields.
EXTENDS RenderPhase, RenderObservation
VARIABLES cursor, ok

HostVars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded, cursor, ok>>
HostInit == Init /\ cursor = 0 /\ ok = TRUE

Expect(step) ==
  /\ ok' = (ok /\ phase = step.phase /\ step.pending = step.wantPending /\
       step.fallback = step.wantFallback /\ (~step.checkFull \/ step.full = step.wantFull))
  /\ UNCHANGED <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>

Apply(step) ==
  CASE step.op = "set-yield" -> setYield(step.flag) /\ ok' = ok
    [] step.op = "start" -> start(step.className, step.size) /\ ok' = ok
    [] step.op = "begin" -> begin /\ ok' = ok
    [] step.op = "complete" -> complete /\ ok' = ok
    [] step.op = "yield" -> yieldWalk /\ ok' = ok
    [] step.op = "resume" -> resume /\ ok' = ok
    [] step.op = "unwind" -> unwind /\ ok' = ok
    [] step.op = "restart" -> restart(step.className, step.size) /\ ok' = ok
    [] step.op = "expect" -> Expect(step)

HostNext ==
  IF cursor = Goal THEN UNCHANGED HostVars
  ELSE /\ Apply(Steps[cursor + 1])
       /\ cursor' = cursor + 1

WellTyped ==
  ok => \A i \in DOMAIN Steps :
    /\ Steps[i].op \in {"set-yield", "start", "begin", "complete", "yield", "resume", "unwind", "restart", "expect"}
    /\ Steps[i].className \in {"sync", "d1", "none"}
    /\ Steps[i].size \in 1..3
    /\ Steps[i].phase \in {"idle", "open", "paused", "unwound", "finished"}
NeverAccepted == cursor < Goal \/ ~ok
====
