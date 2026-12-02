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

\* A slice that logs a component reaches the mock yield boundary before
\* visiting the host leaf. Only a flush or a log-free slice can publish.
CompleteDeferred(step) ==
  /\ complete
  /\ ok' = (ok /\ renderClass = "d1" /\ ~step.pending
              /\ (step.input = "flush" \/ (step.input = "slice" /\ step.logCount = 0)))

Apply(step) ==
  CASE step.op = "set-yield" -> setYield(step.flag) /\ ok' = ok
    [] step.op = "start" -> start(step.className, step.size) /\ ok' = ok
    [] step.op = "begin" -> begin /\ ok' = (ok /\ begun < Len(Chain) /\ step.level = Chain[begun + 1])
    [] step.op = "complete" -> complete /\ ok' = ok
    [] step.op = "complete-deferred" -> CompleteDeferred(step)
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
    /\ Steps[i].op \in {"set-yield", "start", "begin", "complete", "complete-deferred", "yield", "resume", "unwind", "restart", "expect"}
    /\ Steps[i].className \in {"sync", "d1", "none"}
    /\ Steps[i].size \in 1..4
    /\ Steps[i].phase \in {"idle", "open", "paused", "unwound", "finished"}
    /\ Steps[i].input \in {"slice", "sync", "flush", "throw", ""}
    /\ Steps[i].pending \in BOOLEAN
    /\ Steps[i].logCount \in Nat
NeverAccepted == cursor < Goal \/ ~ok
====
