---- MODULE RootStartupArrival ----
EXTENDS RootStartupSuccessor

FirstRun == Sched /\ S!RunFirst

ReadClient ==
  <<"read0", "start", InitialClient[3], InitialClient[4], InitialClient[5],
    <<Root, 0, <<>>, FALSE, 1, NoneV, FALSE, "none", 0>>, InitialClient[7]>>
ReadJoin ==
  <<InitialJoin[1], InitialJoin[2], InitialJoin[3], <<>>, <<>>, TRUE>>
AfterRead(input, q) ==
  <<InitialCaller(input), q, ReadClient, ReadJoin, InitialGhost>>

ReadTuple(input, q, pre, post) ==
  /\ input \in InputsH /\ q \in {InitialSchedule, FirstSchedule}
  /\ pre = AtSchedule(input, q) /\ post = AfterRead(input, q)

RunTuple(input, pre, post) ==
  /\ input \in InputsH
  /\ \/ /\ pre = AtSchedule(input, InitialSchedule)
        /\ post = AtSchedule(input, FirstSchedule)
     \/ /\ pre = AfterRead(input, InitialSchedule)
        /\ post = AfterRead(input, FirstSchedule)

LEMMA BeforeRead ==
  ASSUME NEW input, NEW q, Ready(input, q)
  PROVE /\ dpc = "idle" /\ ~dem0 /\ ck = InitialJoin[1]
        /\ SnapC = InitialJoin[2]
<1>1. /\ clientV = InitialClient /\ joinV = InitialJoin BY ReadyParts
<1>. QED BY <1>1, ClientComponents DEF joinV, SnapC, InitialJoin, Ids0

LEMMA ReadClientFrame ==
  clientV = InitialClient =>
  ((dlab' = "read0" /\ dpc' = "start" /\ drid' = Root /\
    UNCHANGED <<dstate, iq, rq, own, prow, cap, pi, pv, hcur, after, da0, dwake>>)
    <=> clientV' = ReadClient)
BY DEF clientV, dlocals, InitialClient, ReadClient

LEMMA ReadJoinFrame ==
  ASSUME joinV = InitialJoin, SnapC = InitialJoin[2]
  PROVE ((ckc' = SnapC /\ dem0' /\ UNCHANGED <<ck, chead, wire, craw>>)
         <=> joinV' = ReadJoin)
BY DEF joinV, InitialJoin, ReadJoin

THEOREM ReadEdge ==
  ASSUME NEW input, NEW q, q \in {InitialSchedule, FirstSchedule}, Ready(input, q)
  PROVE BeginRead <=> ReadTuple(input, q, vars, vars')
<1>1. /\ dpc = "idle" /\ ~dem0 /\ SnapC = InitialJoin[2] BY BeforeRead
<1>2. /\ in = input /\ input \in InputsH /\ schedV = q
      /\ callerV = InitialCaller(input) /\ ghostV = InitialGhost
      /\ clientV = InitialClient /\ joinV = InitialJoin BY ReadyParts
<1>3. BeginRead <=> (/\ UNCHANGED <<callerV, schedV, ghostV>>
                     /\ clientV' = ReadClient /\ joinV' = ReadJoin)
  BY <1>1, <1>2, ReadClientFrame, ReadJoinFrame DEF BeginRead
<1>. QED BY <1>2, <1>3 DEF Ready, ReadTuple, vars, AfterRead

LEMMA RunWrapper ==
  ASSUME cpc = "idle", S!RunFirst
  PROVE Sched <=> UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>
<1>1. /\ job' = "first" /\ ph' = "retry" BY DEF S!RunFirst, S!Snapshot
<1>. QED BY <1>1 DEF Sched, FlushStart, ghostV

LEMMA RunSchedule ==
  ASSUME callerV = InitialCaller(in), schedV = InitialSchedule
  PROVE FirstRun <=>
    (schedV' = FirstSchedule /\ UNCHANGED <<callerV, clientV, joinV, ghostV>>)
<1>1. cpc = "idle" BY CallerComponents
<1>2. S!RunFirst => (FirstRun <=> UNCHANGED <<callerV, clientV, joinV, ghostV, ncap>>)
  BY <1>1, RunWrapper DEF FirstRun
<1>3. FirstRun => schedV' = FirstSchedule
  BY <1>2 DEF FirstRun, S!RunFirst, S!Snapshot, schedV, InitialSchedule, FirstSchedule
<1>4. ASSUME schedV' = FirstSchedule, UNCHANGED <<callerV, clientV, joinV, ghostV>>
      PROVE FirstRun
  <2>1. UNCHANGED <<SI, SR, SS, K(nci, "nci"), K(pend, "pend"), K(rcur, "rcur")>>
    BY <1>4, StartupProjectedFrames
  <2>2. S!RunFirst /\ UNCHANGED ncap
    BY <1>4, <2>1 DEF S!RunFirst, S!Idle, S!Snapshot, schedV, InitialSchedule, FirstSchedule
  <2>. QED BY <1>2, <1>4, <2>2
<1>. QED BY <1>2, <1>3, <1>4 DEF FirstRun

THEOREM RunEdge ==
  ASSUME NEW input, input \in InputsH,
         vars \in {AtSchedule(input, InitialSchedule), AfterRead(input, InitialSchedule)}
  PROVE FirstRun <=> RunTuple(input, vars, vars')
<1>1. /\ in = input /\ callerV = InitialCaller(in) /\ schedV = InitialSchedule
  BY DEF vars, AtSchedule, AfterRead, callerV, InitialCaller
<1>2. FirstRun <=>
      (schedV' = FirstSchedule /\ UNCHANGED <<callerV, clientV, joinV, ghostV>>)
  BY <1>1, RunSchedule
<1>. QED BY <1>2 DEF RunTuple, vars, AtSchedule, AfterRead

THEOREM FirstRunIsLive == FirstRun => Next
BY DEF FirstRun, Producer, Next

\* All four edges have the live-action converses above, at these
\* sources only. The tuple diamond does not select any scheduler trace.
THEOREM ArrivalDiamond ==
  ASSUME NEW input, input \in InputsH
  PROVE \E start, before, first, end :
    /\ InitialState(start)
    /\ ReadTuple(input, InitialSchedule, start, before)
    /\ RunTuple(input, before, end)
    /\ RunTuple(input, start, first)
    /\ ReadTuple(input, FirstSchedule, first, end)
<1>1. DEFINE start == AtSchedule(input, InitialSchedule)
             before == AfterRead(input, InitialSchedule)
             first == AtSchedule(input, FirstSchedule)
             end == AfterRead(input, FirstSchedule)
<1>2. InitialState(start)
  BY DEF InitialState, InitialInput, InitialTuple, AtSchedule, InitialCaller
<1>3. WITNESS start, before, first, end
<1>. QED BY <1>2 DEF ReadTuple, RunTuple
====
