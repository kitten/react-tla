---- MODULE TraceCommitPhase ----
\* Four commit fixtures. Each one starts from a fresh machine.
EXTENDS CommitPhase
VARIABLES cursor, observed, ok

S(op, size, a, b, c, flag, kind) ==
  [op |-> op, size |-> size, a |-> a, b |-> b, c |-> c, passive |-> flag, kind |-> kind]

Steps == <<
  S("begin", 1, "n1", "none", "none", FALSE, "none"),
  S("mutate", 0, "none", "none", "none", FALSE, "none"),
  S("layout", 0, "none", "none", "none", FALSE, "none"),
  S("expect", 0, "none", "none", "none", FALSE, "happy-layout"),
  S("reset", 0, "none", "none", "none", FALSE, "none"),
  S("begin", 1, "n2", "none", "none", TRUE, "none"),
  S("mutate", 0, "none", "none", "none", FALSE, "none"),
  S("expect", 0, "none", "none", "none", FALSE, "passive-scheduled-not-run"),
  S("reset", 0, "none", "none", "none", FALSE, "none"),
  S("begin", 2, "n1", "n2", "none", TRUE, "none"),
  S("mutate", 0, "none", "none", "none", FALSE, "none"),
  S("layout", 0, "none", "none", "none", FALSE, "none"),
  S("flush", 0, "none", "none", "none", FALSE, "none"),
  S("begin", 1, "n3", "none", "none", FALSE, "none"),
  S("mutate", 0, "none", "none", "none", FALSE, "none"),
  S("expect", 0, "none", "none", "none", FALSE, "passive-flush-before-second-mutation"),
  S("reset", 0, "none", "none", "none", FALSE, "none"),
  S("begin", 3, "n1", "n2", "n3", FALSE, "none"),
  S("mutate", 0, "none", "none", "none", FALSE, "none"),
  S("expect", 0, "none", "none", "none", FALSE, "stop-before-layout")
>>

StepCount == Len(Steps)
Ops == {"begin", "mutate", "layout", "flush", "reset", "expect"}

RequiredObservations == <<"happy-layout", "passive-scheduled-not-run",
                          "passive-flush-before-second-mutation", "stop-before-layout">>
TraceInit == Init /\ cursor = 0 /\ observed = <<>> /\ ok = TRUE

Expect(kind) ==
  /\ ok' = (ok /\
       CASE kind = "happy-layout" ->
              finished /\ phase = "idle" /\ commits = 1 /\ layouts = 1 /\ owed = 0 /\ ~ran /\
              count = 1 /\ n0 = "n1"
         [] kind = "passive-scheduled-not-run" ->
              ~finished /\ phase = "mutation" /\ passive /\ owed = 1 /\ ~ran
         [] kind = "passive-flush-before-second-mutation" ->
              ~finished /\ phase = "mutation" /\ commits = 2 /\ layouts = 1 /\ flushes = 1 /\
              owed = 0 /\ n0 = "n3"
         [] kind = "stop-before-layout" ->
              ~finished /\ phase = "mutation" /\ commits = 1 /\ layouts = 0 /\ count = 3 /\
              n0 = "n1" /\ n1 = "n2" /\ n2 = "n3"
         [] OTHER -> FALSE)
  /\ UNCHANGED vars

Reset ==
  /\ phase' = "idle"
  /\ commits' = 0
  /\ layouts' = 0
  /\ owed' = 0
  /\ passive' = FALSE
  /\ count' = 0
  /\ n0' = "none"
  /\ n1' = "none"
  /\ n2' = "none"
  /\ finished' = TRUE
  /\ ran' = FALSE
  /\ flushes' = 0
  /\ snapCount' = 0
  /\ snap0' = "none"
  /\ snap1' = "none"
  /\ snap2' = "none"
  /\ UNCHANGED ok

Apply(step) ==
  CASE step.op = "begin" -> begin(step.size, step.a, step.b, step.c, step.passive) /\ ok' = ok
    [] step.op = "mutate" -> mutate /\ ok' = ok
    [] step.op = "layout" -> layout /\ ok' = ok
    [] step.op = "flush" -> flush /\ ok' = ok
    [] step.op = "reset" -> Reset
    [] step.op = "expect" -> Expect(step.kind)

TraceVars == <<vars, cursor, observed, ok>>
TraceNext ==
  /\ cursor < StepCount
  /\ LET step == Steps[cursor + 1] IN
       /\ Apply(step)
       /\ observed' = IF step.op = "expect" THEN Append(observed, step.kind) ELSE observed
  /\ cursor' = cursor + 1

TraceSpec == TraceInit /\ [][TraceNext]_TraceVars /\ WF_TraceVars(TraceNext)

\* @ref LLP 0015#b7 @source DERIVED
WellTyped == ok => \A i \in DOMAIN Steps : Steps[i].op \in Ops

\* @ref LLP 0015#b7 @source DERIVED
CommitTraceAccepted == ok

\* @ref LLP 0015#b7 @source DERIVED
CommitTraceCompleted == <>(cursor = StepCount /\ observed = RequiredObservations)
====
