---- MODULE RootAttachedDispatch ----
EXTENDS RootStartupPipe, RootBeginWalk

\* Attach the same scheduler images without losing the destination or
\* the Pipe provenance. The empty flush has already cleared fd.
AttachSchedule(q) == [q EXCEPT ![2] = TRUE, ![3] = TRUE]
AttachedIdle == AttachSchedule(InitialSchedule)
AttachedFirst == AttachSchedule(FirstSchedule)
AttachedWalk == AttachSchedule(WalkSchedule)
AtAttachedSchedule(input, q) ==
  <<InitialCaller(input), q, InitialClient, InitialJoin, PipeGhost>>

LEMMA AttachedIdleImage ==
  ASSUME NEW input
  PROVE Attached(input,"none","idle",FALSE) = AtAttachedSchedule(input,AttachedIdle)
BY DEF Attached, AttachedSchedule, AtAttachedSchedule, AttachedIdle, AttachSchedule, InitialSchedule

LEMMA AttachedParts ==
  ASSUME NEW input, NEW q, vars = AtAttachedSchedule(input,q)
  PROVE /\ in = input /\ callerV = InitialCaller(in) /\ cpc = "idle" /\ schedV = q
        /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = PipeGhost
<1>1. /\ in = input /\ callerV = InitialCaller(in) /\ schedV = q
      /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = PipeGhost
  BY DEF vars, AtAttachedSchedule, callerV, InitialCaller
<1>. QED BY <1>1, CallerComponents

LEMMA DispatchShell ==
  ASSUME cpc = "idle", S!RunFirst \/ S!RetryRoot, job' = "first", (ph' = "retry" \/ ph' = "walk")
  PROVE Sched <=> UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
BY DEF Sched, FlushStart, ghostV

RunFirstStep == Sched /\ S!RunFirst

THEOREM AttachedRunFirstEdge ==
  ASSUME vars = Attached(in,"none","idle",FALSE)
  PROVE RunFirstStep <=> vars' = AtAttachedSchedule(in,AttachedFirst)
<1>1. vars = AtAttachedSchedule(in,AttachedIdle) BY AttachedIdleImage
<1>2. /\ schedV = AttachedIdle /\ cpc = "idle" /\ callerV = InitialCaller(in)
      /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = PipeGhost
  BY <1>1, AttachedParts
<1>3. S!RunFirst => (job' = "first" /\ ph' = "retry")
  BY DEF S!RunFirst, S!Snapshot
<1>4. ASSUME RunFirstStep PROVE vars' = AtAttachedSchedule(in,AttachedFirst)
  <2>a. Sched /\ S!RunFirst BY <1>4 DEF RunFirstStep
  <2>b. job' = "first" /\ ph' = "retry" BY <1>3, <2>a
  <2>1. UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
    BY ONLY <1>2, <2>a, <2>b, DispatchShell
  <2>2. schedV' = AttachedFirst
    BY <1>2, <2>a, <2>1 DEF schedV, AttachedIdle, InitialSchedule, AttachedFirst,
                        FirstSchedule, AttachSchedule, S!RunFirst, S!Snapshot
  <2>. QED BY <1>2, <2>1, <2>2 DEF vars, AtAttachedSchedule
<1>5. ASSUME vars' = AtAttachedSchedule(in,AttachedFirst) PROVE RunFirstStep
  <2>1. schedV' = AttachedFirst /\ UNCHANGED <<callerV, clientV, joinV, ghostV>>
    BY <1>2, <1>5 DEF vars, AtAttachedSchedule
  <2>2. UNCHANGED <<SI, SR, SS, K(nci,"nci"), K(pend,"pend"), K(rcur,"rcur")>>
    BY <1>2, <2>1, StartupProjectedFrames
  <2>3. S!RunFirst /\ UNCHANGED ncap
    BY <1>2, <2>1, <2>2 DEF schedV, AttachedIdle, InitialSchedule, AttachedFirst,
        FirstSchedule, AttachSchedule, S!RunFirst, S!Idle, S!Snapshot
  <2>. QED BY <1>2, <1>3, <2>1, <2>3, DispatchShell DEF RunFirstStep
<1>. QED BY <1>4, <1>5

THEOREM AttachedRetryEdge ==
  ASSUME vars = AtAttachedSchedule(in,AttachedFirst)
  PROVE RetryStep <=> vars' = AtAttachedSchedule(in,AttachedWalk)
<1>1. /\ schedV = AttachedFirst /\ cpc = "idle" /\ callerV = InitialCaller(in)
      /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = PipeGhost
  BY AttachedParts
<1>2. S!RetryRoot => (job' = "first" /\ ph' = "walk" /\ rs' = "walking" /\ batch' = {})
  BY <1>1 DEF schedV, AttachedFirst, FirstSchedule, AttachSchedule, S!RetryRoot
<1>3. ASSUME RetryStep PROVE vars' = AtAttachedSchedule(in,AttachedWalk)
  <2>a. Sched /\ S!RetryRoot BY <1>3 DEF RetryStep
  <2>b. /\ job' = "first" /\ ph' = "walk" /\ rs' = "walking" /\ batch' = {}
    BY <1>2, <2>a
  <2>1. UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
    BY ONLY <1>1, <2>a, <2>b, DispatchShell
  <2>2. UNCHANGED <<st, dest, piped, fd, pinged, firstQ, openQ, wMic, wMac,
                   resQ, model, mode, resd, ncap>>
    BY ONLY <2>a, <2>1 DEF S!RetryRoot
  <2>3. schedV' = AttachedWalk
    BY ONLY <1>1, <2>b, <2>2 DEF schedV, AttachedFirst, FirstSchedule, AttachedWalk,
                      WalkSchedule, AttachSchedule
  <2>. QED BY <1>1, <2>1, <2>3 DEF vars, AtAttachedSchedule
<1>4. ASSUME vars' = AtAttachedSchedule(in,AttachedWalk) PROVE RetryStep
  <2>1. schedV' = AttachedWalk /\ UNCHANGED <<callerV, clientV, joinV, ghostV>>
    BY <1>1, <1>4 DEF vars, AtAttachedSchedule
  <2>2. UNCHANGED <<SI, SR, SS, K(nci,"nci"), K(pend,"pend"), K(rcur,"rcur")>>
    BY <1>1, <2>1, StartupProjectedFrames
  <2>3. S!RetryRoot /\ UNCHANGED ncap
    BY <1>1, <2>1, <2>2 DEF schedV, AttachedFirst, FirstSchedule, AttachedWalk,
        WalkSchedule, AttachSchedule, S!InRetry, S!RetryRoot
  <2>. QED BY <1>1, <1>2, <2>1, <2>3, DispatchShell DEF RetryStep
<1>. QED BY <1>3, <1>4

THEOREM LiveRunFirstEdge == RunFirstStep => Next
BY DEF RunFirstStep, Next, Producer

AttachedWalkEntry(input) ==
  [WalkEntry(input) EXCEPT ![2] = AttachedWalk, ![5] = PipeGhost]

THEOREM AttachedWalkEntryEdge ==
  ASSUME vars = AtAttachedSchedule(in,AttachedWalk)
  PROVE BeginWalk <=> vars' = AttachedWalkEntry(in)
<1>1. /\ callerV = InitialCaller(in) /\ schedV = AttachedWalk
      /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = PipeGhost
  BY AttachedParts
<1>2. ph = "walk" BY <1>1 DEF schedV, AttachedWalk, AttachSchedule, WalkSchedule
<1>3. BeginWalk <=>
    /\ callerV' = [InitialCaller(in) EXCEPT ![1] = "walk", ![3] = "R3668"]
    /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
  BY <1>1, <1>2, StartupWalkEntryComponents
<1>. QED BY <1>1, <1>3 DEF vars, AttachedWalkEntry, WalkEntry

\* The same saved startup payload and committed projection apply on both
\* branches at this width. Destination and flow provenance are not projected
\* away in the exact edge equations above.
THEOREM CommonWalkPayload ==
  ASSUME Ready(in, WalkSchedule) \/ vars = AtAttachedSchedule(in,AttachedWalk),
         BeginWalk
  PROVE /\ ck' = InitialJoin[1] /\ a0' = A!Init0 /\ p0' = 1
        /\ K(pend,"pend")' = 1 /\ K(nci,"nci")' = 1 /\ K(rcur,"rcur")' = 1
        /\ SI' = 0 /\ SR' = <<>> /\ SS' = 0
        /\ WireImp' = <<>> /\ WireReg' = <<>> /\ wire' = <<>>
        /\ Kcs' = Ids0("none") /\ Krefs' = Ids0(<<>>)
<1>1. /\ callerV = InitialCaller(in) /\ clientV = InitialClient /\ joinV = InitialJoin
  BY ReadyParts, AttachedParts
<1>2. /\ ck = Snap /\ a0 = C!AbsC /\ p0 = pend BY <1>1, WalkStartupSave
<1>3. /\ ck = InitialJoin[1] /\ a0 = A!Init0 /\ p0 = 1
  BY <1>1, CallerComponents DEF joinV
<1>4. /\ ck' = ck /\ a0' = a0 /\ p0' = p0
  BY <1>2 DEF BeginWalk, Begin
<1>. QED BY <1>1, <1>3, <1>4, StartupBusyProjections

\* A tuple path assembled at NF from the deleted input. The action
\* theorems interpret each consecutive pair separately, not as a
\* schedule, a run extension, or a general driver/follower matching.
AttachedStartupPath(input) ==
  <<InitialTuple(input),
    Attached(input,"flow","imp",TRUE),
    Attached(input,"flow","reg",TRUE),
    Attached(input,"flow","end",TRUE),
    Attached(input,"none","idle",FALSE),
    AtAttachedSchedule(input,AttachedFirst),
    AtAttachedSchedule(input,AttachedWalk),
    AttachedWalkEntry(input)>>

THEOREM DeletedAttachedStartup ==
  ASSUME NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF)
  PROVE \E path :
    LET small == InitialInput(path[1]) IN
      /\ InitialState(path[1]) /\ small = ID!Small(input,sel)
      /\ path = AttachedStartupPath(small)
      /\ InitialInput(path[8]) = small
      /\ \A j \in ID!Keep(sel) :
           InitialInput(path[8])[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
<1>1. PICK pre :
    /\ InitialState(pre) /\ InitialInput(pre) = ID!Small(input,sel)
    /\ \A j \in ID!Keep(sel) :
         InitialInput(pre)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
  BY DeletedInit
<1>2. DEFINE small == InitialInput(pre)
             path == AttachedStartupPath(small)
<1>3. path[1] = pre BY <1>1 DEF InitialState, path, small, AttachedStartupPath
<1>4. InitialInput(path[8]) = small
  BY DEF path, AttachedStartupPath, AttachedWalkEntry, WalkEntry, InitialInput, InitialCaller
<1>5. WITNESS path
<1>. QED BY <1>1, <1>3, <1>4 DEF path, small

====
