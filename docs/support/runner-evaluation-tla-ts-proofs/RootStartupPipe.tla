---- MODULE RootStartupPipe ----
EXTENDS RootStartupSuccessor, RetryExitStep

PipeEdge == Sched /\ S!Pipe

AttachedSchedule(j, p, f) ==
  <<"opening", TRUE, TRUE, j, p, f, {}, {0},
    TRUE, TRUE, 0, 0, {}, "pending", EmptyFn, EmptyFn, EmptyFn, TRUE>>
PipeGhost == <<{}, {}, Ids0(<<>>), <<>>, "pipe", {}, FALSE>>
Attached(input, j, p, f) ==
  <<InitialCaller(input), AttachedSchedule(j, p, f),
    InitialClient, InitialJoin, PipeGhost>>

THEOREM InitialPipeGuard ==
  ASSUME Init PROVE PipeGuard
<1>1. Ready(in, InitialSchedule) BY InitialReady
<1>2. cpc = "idle" /\ schedV = InitialSchedule BY <1>1, ReadyAlignment, ReadyParts
<1>. QED BY <1>2 DEF PipeGuard, schedV, InitialSchedule

THEOREM InitialPipeEdge ==
  ASSUME Init
  PROVE PipeEdge <=> vars' = Attached(in, "flow", "imp", TRUE)
<1>1. Ready(in, InitialSchedule) BY InitialReady
<1>2. /\ schedV = InitialSchedule /\ callerV = InitialCaller(in)
      /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = InitialGhost
  BY <1>1, ReadyParts
<1>3. PipeGuard BY InitialPipeGuard
<1>4. ASSUME UNCHANGED callerV
      PROVE PipeUpdates /\ ncap' = TRUE <=> schedV' = AttachedSchedule("flow", "imp", TRUE)
  <2>1. UNCHANGED rcur BY <1>4 DEF callerV
  <2>. QED BY <1>2, <2>1 DEF PipeUpdates, schedV, InitialSchedule, AttachedSchedule
<1>5. FlowFrame /\ FlowReset <=>
      (UNCHANGED <<callerV, clientV, joinV>> /\ ghostV' = PipeGhost /\ ncap' = TRUE)
  BY <1>2 DEF FlowFrame, FlowReset, schedV, InitialSchedule, ghostV, InitialGhost, PipeGhost
<1>6. S!Pipe => FlushStart
  BY <1>2 DEF S!Pipe, S!Flow, FlushStart, schedV, InitialSchedule
<1>7. PipeEdge <=> (PipeUpdates /\ FlowFrame /\ FlowReset)
  BY <1>3, <1>6, PipeSuccessor DEF PipeEdge
<1>. QED BY <1>2, <1>4, <1>5, <1>7 DEF vars, Attached

THEOREM RunFirstBlocked ==
  ASSUME NEW input, vars = Attached(input, "flow", "imp", TRUE)
  PROVE firstQ /\ ~S!Idle /\ ~S!RunFirst
BY DEF Attached, vars, AttachedSchedule, schedV, S!Idle, S!RunFirst

\* The common tuple frame supplies both queue guards and the nonclosing
\* pending count, even though the destination is attached.
LEMMA AttachedFrames ==
  ASSUME NEW input, NEW j, NEW p, NEW f, NEW j2, NEW p2, NEW f2,
         vars = Attached(input,j,p,f), vars' = Attached(input,j2,p2,f2)
  PROVE /\ cpc = "idle" /\ SI = 0 /\ SR = <<>> /\ K(pend, "pend") = 1
        /\ FlowFrame /\ UNCHANGED <<ncap, wres, flowBy, held, skip>>
        /\ skip' = {}
        /\ UNCHANGED <<SI, SR, SS, K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
<1>1. /\ in = input /\ callerV = InitialCaller(in)
      /\ UNCHANGED <<callerV, clientV, joinV, ghostV>>
      /\ schedV = AttachedSchedule(j,p,f) /\ schedV' = AttachedSchedule(j2,p2,f2)
      /\ ghostV' = PipeGhost
  BY DEF vars, Attached, callerV, InitialCaller
<1>2. /\ cpc = "idle" /\ SI = 0 /\ SR = <<>> /\ pend = 1
  BY <1>1, StartupCallerFrame, ProducerStart
<1>3. UNCHANGED <<SI, SR, SS, K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
  BY <1>1, StartupProjectedFrames
<1>. QED BY <1>1, <1>2, <1>3 DEF FlowFrame, AttachedSchedule, schedV, ghostV, PipeGhost, K

\* After InitialPipeEdge, select these three edges in order. They are
\* all subactions of Next through Sched. This is a local path, not
\* a claim that any of these actions must run next.
\* Only the destination-independent
\* wrapper ExitShell is reused, not the detached successor equations.
THEOREM AttachedImpDone ==
  ASSUME NEW input,
         vars = Attached(input,"flow","imp",TRUE),
         vars' = Attached(input,"flow","reg",TRUE)
  PROVE Sched /\ S!ImpDone
<1>1. /\ schedV = AttachedSchedule("flow","imp",TRUE)
      /\ schedV' = AttachedSchedule("flow","reg",TRUE)
  BY DEF vars, Attached
<1>2. /\ S!ImpDone /\ ph' # ph /\ ph' = "reg" /\ job' = job
  BY <1>1, AttachedFrames DEF S!ImpDone, AttachedSchedule, schedV
<1>. QED BY <1>2, AttachedFrames, ExitShell

THEOREM AttachedRegDone ==
  ASSUME NEW input,
         vars = Attached(input,"flow","reg",TRUE),
         vars' = Attached(input,"flow","end",TRUE)
  PROVE Sched /\ S!RegDone
<1>1. /\ schedV = AttachedSchedule("flow","reg",TRUE)
      /\ schedV' = AttachedSchedule("flow","end",TRUE)
  BY DEF vars, Attached
<1>2. /\ S!RegDone /\ ph' # ph /\ ph' = "end" /\ job' = job
  BY <1>1, AttachedFrames DEF S!RegDone, AttachedSchedule, schedV
<1>. QED BY <1>2, AttachedFrames, ExitShell

THEOREM AttachedFlushEnd ==
  ASSUME NEW input,
         vars = Attached(input,"flow","end",TRUE),
         vars' = Attached(input,"none","idle",FALSE)
  PROVE Sched /\ S!FlushEnd /\ (S!Idle /\ firstQ)'
<1>1. /\ schedV = AttachedSchedule("flow","end",TRUE)
      /\ schedV' = AttachedSchedule("none","idle",FALSE)
  BY DEF vars, Attached
<1>2. /\ S!FlushEnd /\ ph' # ph /\ ph' = "idle" /\ job' # "flow"
      /\ (S!Idle /\ firstQ)'
  BY <1>1, AttachedFrames DEF S!FlushEnd, S!Idle, AttachedSchedule, schedV
<1>. QED BY <1>2, AttachedFrames, ExitShell

====
