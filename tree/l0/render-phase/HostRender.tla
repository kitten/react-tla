---- MODULE HostRender ----
\* Begin consumes an observed node. The model determines which node may begin next.
EXTENDS RenderPhase, RenderObservation
VARIABLES cursor, ok

HostVars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded, cursor, ok>>
HostInit == Init /\ cursor = 0 /\ ok = TRUE

Chain == <<"3", "2", "1", "host">>

Expect(step) ==
  /\ ok' = (ok /\ phase = step.phase)
  /\ UNCHANGED <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>

Apply(step) ==
  CASE step.op = "set-yield" -> setYield(step.flag) /\ ok' = ok
    [] step.op = "start" -> start(step.className, step.size) /\ ok' = ok
    [] step.op = "begin" -> begin /\ ok' = (ok /\ begun < Len(Chain) /\ step.level = Chain[begun + 1])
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
    /\ Steps[i].size \in 1..4
    /\ Steps[i].phase \in {"idle", "open", "paused", "unwound", "finished"}
NeverAccepted == cursor < Goal \/ ~ok
====
