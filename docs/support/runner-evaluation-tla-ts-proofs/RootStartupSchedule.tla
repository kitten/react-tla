---- MODULE RootStartupSchedule ----
EXTENDS RootFollowerInit

\* Width-independent scheduler image. The other four components keep
\* their own width-specific initial values, including the authored input.
AtSchedule(input, q) ==
  <<InitialCaller(input), q, InitialClient, InitialJoin, InitialGhost>>
Ready(input, q) == input \in InputsH /\ vars = AtSchedule(input, q)
FirstSchedule ==
  <<"opening", FALSE, FALSE, "first", "retry", FALSE, {0}, {},
    FALSE, TRUE, 0, 0, {}, "pending", EmptyFn, EmptyFn, EmptyFn, TRUE>>

Startup ==
  \/ S!RunFirst \/ S!RunWorkMic \/ S!RunWorkMac \/ S!RunOpen
StartupStep == Sched /\ Startup

LEMMA InitialReady == Init => Ready(in, InitialSchedule)
BY InitCorrespondence DEF Ready, InitialState, InitialInput, InitialTuple, AtSchedule, vars, callerV

LEMMA ReadyParts ==
  ASSUME NEW input, NEW q, Ready(input, q)
  PROVE /\ in = input /\ input \in InputsH /\ schedV = q
        /\ callerV = InitialCaller(input) /\ clientV = InitialClient
        /\ joinV = InitialJoin /\ ghostV = InitialGhost
BY DEF Ready, AtSchedule, vars, callerV, InitialCaller

LEMMA ReadyAlignment ==
  ASSUME NEW input, NEW q, Ready(input, q)
  PROVE /\ cpc = "idle" /\ dpc = "idle" /\ iq = <<>> /\ rq = <<>> /\ wire = <<>>
        /\ SI = 0 /\ SR = <<>> /\ SS = 0
<1>1. /\ in = input /\ callerV = InitialCaller(input) /\ clientV = InitialClient
      /\ joinV = InitialJoin BY ReadyParts
<1>2. /\ cpc = "idle" /\ imp = <<>> /\ reg = <<>> /\ ws = C!NoMap
  BY <1>1, CallerComponents
<1>3. /\ dpc = "idle" /\ iq = <<>> /\ rq = <<>> /\ wire = <<>>
  BY <1>1, ClientComponents DEF joinV, InitialJoin
<1>. QED BY <1>2, <1>3, ProducerStart

LEMMA GhostFrame ==
  ASSUME NEW input, NEW q, Ready(input, q), Startup
  PROVE Sched <=> UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
<1>1. cpc = "idle" BY ReadyAlignment
<1>2. /\ ~FlushStart /\ ~(job' = "flow" /\ job # "flow")
  BY DEF Startup, S!RunFirst, S!RunWorkMic, S!RunWorkMac, S!RunOpen, S!Snapshot, FlushStart
<1>3. /\ skip = {} /\ wres = <<>> /\ flowBy = "none" /\ held = FALSE
  BY ReadyParts, GhostComponents
<1>. QED BY <1>1, <1>2, <1>3 DEF Sched, Startup, ghostV

LEMMA InitialSchedulerGuards ==
  Init =>
    /\ S!Idle /\ firstQ
    /\ ~(S!Idle /\ wMic > 0)
    /\ ~(S!Idle /\ S!MicroEmpty /\ wMac > 0)
    /\ ~(S!Idle /\ S!MicroEmpty /\ openQ)
<1>1. Init => schedV = InitialSchedule BY InitialReady, ReadyParts
<1>. QED BY <1>1 DEF schedV, InitialSchedule, S!Idle, S!MicroEmpty

\* Extract the exact poststate of an actual driver edge. This is the
\* image a deleted-width witness would need, not a follower edge proof.
THEOREM FirstFromInit ==
  ASSUME Init, StartupStep
  PROVE vars' = AtSchedule(in, FirstSchedule)
<1>1. Ready(in, InitialSchedule) BY InitialReady
<1>2. /\ schedV = InitialSchedule /\ S!RunFirst
  BY <1>1, ReadyParts, InitialSchedulerGuards
    DEF StartupStep, Startup, S!RunWorkMic, S!RunWorkMac, S!RunOpen
<1>3. UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
  BY <1>1, GhostFrame DEF StartupStep
<1>4. schedV' = FirstSchedule
  BY <1>2, <1>3 DEF schedV, InitialSchedule, FirstSchedule, S!RunFirst, S!Snapshot
<1>. QED BY <1>1, <1>3, <1>4, ReadyParts DEF vars, AtSchedule

\* Pipe and BeginRead may be enabled in Init. Neither they nor subsequent
\* RetryRoot, BeginWalk, work jobs or RunOpen are covered by this theorem.
====
