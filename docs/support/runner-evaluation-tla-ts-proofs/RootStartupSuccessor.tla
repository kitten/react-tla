---- MODULE RootStartupSuccessor ----
EXTENDS RootStartupSchedule

FirstTuple(pre, post) ==
  InitialState(pre) /\ post = AtSchedule(InitialInput(pre), FirstSchedule)

LEMMA FirstFrames ==
  ASSUME FirstTuple(vars, vars')
  PROVE /\ schedV = InitialSchedule /\ schedV' = FirstSchedule
        /\ UNCHANGED callerV /\ UNCHANGED clientV
        /\ UNCHANGED joinV /\ UNCHANGED ghostV
<1>1. vars = InitialTuple(InitialInput(vars)) /\
      vars' = AtSchedule(InitialInput(vars), FirstSchedule)
  BY DEF FirstTuple, InitialState
<1>2. /\ schedV = InitialSchedule /\ schedV' = FirstSchedule
  BY <1>1 DEF vars, InitialTuple, AtSchedule
<1>3. UNCHANGED <<callerV, joinV>>
  BY <1>1 DEF vars, InitialTuple, AtSchedule
<1>4. UNCHANGED <<clientV, ghostV>>
  BY <1>1 DEF vars, InitialTuple, AtSchedule
<1>. QED BY <1>2, <1>3, <1>4

LEMMA StartupCallerFrame ==
  ASSUME callerV = InitialCaller(in), UNCHANGED callerV, UNCHANGED joinV
  PROVE /\ UNCHANGED <<cpc, imp, reg, ws, nci, pend, rcur, ck>>
        /\ cpc = "idle" /\ imp = <<>> /\ reg = <<>> /\ ws = C!NoMap
        /\ nci = 1 /\ pend = 1 /\ rcur = 1
<1>1. UNCHANGED <<cpc, imp, reg, ws, nci, pend, rcur, ck>>
  BY DEF callerV, joinV
<1>. QED BY <1>1, CallerComponents

LEMMA StartupProjectedFrames ==
  ASSUME callerV = InitialCaller(in), UNCHANGED callerV, UNCHANGED joinV
  PROVE UNCHANGED <<SI, SR, SS, K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
<1>1. /\ cpc' = "idle" /\ imp' = <<>> /\ reg' = <<>> /\ ws' = C!NoMap
      /\ nci' = 1 /\ pend' = 1 /\ rcur' = 1
      /\ UNCHANGED <<cpc, imp, reg, ws, nci, pend, rcur, ck>>
      /\ cpc = "idle" /\ imp = <<>> /\ reg = <<>> /\ ws = C!NoMap
      /\ nci = 1 /\ pend = 1 /\ rcur = 1
  BY StartupCallerFrame
<1>2. SI = 0 /\ SR = <<>> /\ SS = 0 BY <1>1, ProducerStart
<1>3. SI' = 0 BY <1>1 DEF SI, K
<1>4. Len(K(reg, "reg"))' = 0 BY <1>1 DEF K
<1>5. SR' = <<>> BY <1>4 DEF SR
<1>6. DOMAIN (K(ws, "ws"))' = {} BY <1>1 DEF K, C!NoMap
<1>7. SS' = 0 BY <1>6, FS_EmptySet DEF SS
<1>8. UNCHANGED <<K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
  BY <1>1 DEF K
<1>. QED BY <1>2, <1>3, <1>5, <1>7, <1>8

LEMMA FirstScheduleAction ==
  ASSUME Init, FirstTuple(vars, vars')
  PROVE S!RunFirst
<1>1. S!Idle /\ firstQ BY InitialSchedulerGuards
<1>2. /\ schedV = InitialSchedule /\ schedV' = FirstSchedule
      /\ UNCHANGED callerV /\ UNCHANGED joinV
  BY FirstFrames
<1>3. UNCHANGED <<SI, SR, SS, K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
  BY <1>2, InitialReady, ReadyParts, StartupProjectedFrames
<1>. QED BY <1>1, <1>2, <1>3
  DEF S!RunFirst, S!Snapshot, schedV, InitialSchedule, FirstSchedule

\* Exact converse at live Init. The full tuple supplies the wrapper
\* frames in addition to the scheduler snapshot.
THEOREM FirstFromTuple ==
  ASSUME Init, vars' = AtSchedule(in, FirstSchedule)
  PROVE StartupStep
<1>1. FirstTuple(vars, vars')
  BY InitCorrespondence DEF FirstTuple, InitialInput, vars, callerV
<1>2. Ready(in, InitialSchedule) BY InitialReady
<1>3. Startup BY <1>1, FirstScheduleAction DEF Startup
<1>4. UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
  BY <1>1, FirstFrames DEF schedV, InitialSchedule, FirstSchedule
<1>. QED BY <1>2, <1>3, <1>4, GhostFrame DEF StartupStep

THEOREM FirstEdge == Init => (StartupStep <=> FirstTuple(vars, vars'))
<1>1. Init => InitialInput(vars) = in BY DEF InitialInput, vars, callerV
<1>. QED BY <1>1, FirstFromTuple, FirstFromInit, InitCorrespondence DEF FirstTuple

\* At retained width NF, the same first scheduler snapshot as on the
\* driver is paired with the follower's own caller, join and decoder
\* state. This witnesses tuple values, not a temporal run or a schedule.
THEOREM DeletedFirstTuple ==
  ASSUME NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF)
  PROVE \E pre, post :
    /\ FirstTuple(pre, post)
    /\ post[2] = FirstSchedule
    /\ InitialInput(post) = ID!Small(input,sel)
    /\ \A j \in ID!Keep(sel) :
         InitialInput(post)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
<1>1. PICK pre :
        /\ InitialState(pre)
        /\ InitialInput(pre) = ID!Small(input,sel)
        /\ \A j \in ID!Keep(sel) :
             InitialInput(pre)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
  BY DeletedInit
<1>2. DEFINE post == AtSchedule(InitialInput(pre), FirstSchedule)
<1>3. /\ post[2] = FirstSchedule /\ InitialInput(post) = InitialInput(pre)
  BY DEF AtSchedule, InitialInput, InitialCaller
<1>4. WITNESS pre, post
<1>. QED BY <1>1, <1>3 DEF FirstTuple

\* Pipe and BeginRead are still possible from Init and are outside
\* the selected first edge and tuple witness.
====
