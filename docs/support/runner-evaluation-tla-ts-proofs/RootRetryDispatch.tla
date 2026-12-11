---- MODULE RootRetryDispatch ----
EXTENDS RootStartupSuccessor

WalkSchedule ==
  <<"opening", FALSE, FALSE, "first", "walk", FALSE, {}, {},
    FALSE, TRUE, 0, 0, {}, "walking", EmptyFn, EmptyFn, EmptyFn, TRUE>>

RetryTuple(pre, post) ==
  LET input == InitialInput(pre) IN
    /\ input \in InputsH
    /\ pre = AtSchedule(input, FirstSchedule)
    /\ post = AtSchedule(input, WalkSchedule)

RetryStep == Sched /\ S!RetryRoot

LEMMA RetryReady ==
  ASSUME FirstTuple(vars, vars')
  PROVE Ready(in, FirstSchedule)'
<1>1. InitialInput(vars) \in InputsH /\
      vars' = AtSchedule(InitialInput(vars), FirstSchedule)
  BY DEF FirstTuple, InitialState
<1>. QED BY <1>1 DEF Ready, AtSchedule, vars, callerV, InitialCaller

LEMMA RetryGuards ==
  ASSUME Ready(in, FirstSchedule)
  PROVE /\ S!InRetry /\ 0 \in batch /\ rs = "pending" /\ job = "first"
        /\ ph = "retry" /\ ncap = TRUE
<1>1. schedV = FirstSchedule BY ReadyParts
<1>. QED BY <1>1 DEF schedV, FirstSchedule, S!InRetry

LEMMA DispatchCore ==
  ASSUME Ready(in, FirstSchedule), S!RetryRoot
  PROVE /\ job' = "first" /\ ph' = "walk" /\ rs' = "walking" /\ batch' = {}
<1>1. schedV = FirstSchedule BY ReadyParts
<1>. QED BY <1>1 DEF schedV, FirstSchedule, S!RetryRoot

LEMMA RetryWrapper ==
  ASSUME Ready(in, FirstSchedule), S!RetryRoot
  PROVE Sched <=> UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
<1>1. cpc = "idle" BY ReadyAlignment
<1>2. /\ job' = "first" /\ ph' = "walk" BY DispatchCore
<1>3. ~FlushStart BY <1>2 DEF FlushStart
<1>. QED BY <1>1, <1>2, <1>3 DEF Sched, ghostV

LEMMA RetryForward ==
  ASSUME Ready(in, FirstSchedule), RetryStep
  PROVE vars' = AtSchedule(in, WalkSchedule)
<1>1. S!RetryRoot BY DEF RetryStep
<1>2. UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
  BY <1>1, RetryWrapper DEF RetryStep
<1>3. schedV = FirstSchedule BY ReadyParts
<1>4. schedV' = WalkSchedule
  BY <1>1, <1>2, <1>3, DispatchCore DEF S!RetryRoot, schedV, FirstSchedule, WalkSchedule
<1>. QED BY <1>2, <1>4, ReadyParts DEF vars, AtSchedule

LEMMA RetryBackward ==
  ASSUME Ready(in, FirstSchedule), vars' = AtSchedule(in, WalkSchedule)
  PROVE RetryStep
<1>1. /\ callerV = InitialCaller(in) /\ schedV = FirstSchedule
      /\ clientV = InitialClient /\ joinV = InitialJoin /\ ghostV = InitialGhost
  BY ReadyParts
<1>2. /\ schedV' = WalkSchedule /\ UNCHANGED <<callerV, clientV, joinV, ghostV>>
  BY <1>1 DEF AtSchedule, vars
<1>3. UNCHANGED <<SI, SR, SS, K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
  BY <1>1, <1>2, StartupProjectedFrames
<1>4. S!RetryRoot
  BY <1>1, <1>2, <1>3, RetryGuards
    DEF S!RetryRoot, schedV, FirstSchedule, WalkSchedule
<1>5. UNCHANGED ncap BY <1>1, <1>2 DEF schedV, FirstSchedule, WalkSchedule
<1>. QED BY <1>2, <1>4, <1>5, RetryWrapper DEF RetryStep

\* Both directions concern the actual selected live edge, including the
\* scheduler wrapper. The source restriction is not a scheduling premise
\* on Spec.
THEOREM RetryEdge ==
  Ready(in, FirstSchedule) => (RetryStep <=> RetryTuple(vars, vars'))
<1>1. InitialInput(vars) = in BY DEF InitialInput, vars, callerV
<1>. QED BY <1>1, RetryForward, RetryBackward DEF Ready, RetryTuple

THEOREM LiveRetryEdge == RetryStep => Next
BY DEF RetryStep, Next, Producer

\* The deleted follower has its own full caller/client/join/ghost tuples.
\* FirstEdge and RetryEdge characterize these selected edges in live
\* variables at that width, without asserting a temporal run extension.
THEOREM DeletedDispatch ==
  ASSUME NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF)
  PROVE \E pre, first, walk :
    /\ FirstTuple(pre, first) /\ RetryTuple(first, walk)
    /\ first[2] = FirstSchedule /\ walk[2] = WalkSchedule
    /\ InitialInput(walk) = ID!Small(input,sel)
    /\ \A j \in ID!Keep(sel) :
         InitialInput(walk)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
<1>1. PICK pre, first :
      /\ FirstTuple(pre, first)
      /\ InitialInput(first) = ID!Small(input,sel)
      /\ \A j \in ID!Keep(sel) :
           InitialInput(first)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
  BY DeletedFirstTuple
<1>2. /\ InitialInput(first) \in InputsH
      /\ first = AtSchedule(InitialInput(first), FirstSchedule)
  BY <1>1 DEF FirstTuple, InitialState, AtSchedule, InitialInput, InitialCaller
<1>3. DEFINE walk == AtSchedule(InitialInput(first), WalkSchedule)
<1>4. /\ RetryTuple(first, walk) /\ first[2] = FirstSchedule
      /\ walk[2] = WalkSchedule /\ InitialInput(walk) = InitialInput(first)
  BY <1>2 DEF RetryTuple, AtSchedule, InitialInput, InitialCaller
<1>5. WITNESS pre, first, walk
<1>. QED BY <1>1, <1>4

\* Pipe can precede RunFirst, but cannot intervene while the first job
\* runs. Demand can arrive at either source. BeginRead then preserves
\* the producer snapshot but changes the client and sets dem0; that
\* changed tuple is outside the selected dispatch proved above.
LEMMA EarlyGuards ==
  ASSUME NEW q, q \in {InitialSchedule, FirstSchedule}, Ready(in, q)
  PROVE /\ ((S!Idle /\ ~piped /\ st # "closed") <=> q = InitialSchedule)
        /\ dpc = "idle" /\ ~dem0
<1>1. /\ schedV = q /\ joinV = InitialJoin BY ReadyParts
<1>2. dpc = "idle" BY ReadyAlignment
<1>3. ~dem0 BY <1>1 DEF joinV, InitialJoin
<1>. QED BY <1>1, <1>2, <1>3 DEF schedV, InitialSchedule, FirstSchedule, S!Idle

====
