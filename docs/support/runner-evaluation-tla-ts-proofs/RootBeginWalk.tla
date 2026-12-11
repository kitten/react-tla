---- MODULE RootBeginWalk ----
EXTENDS RootRetryDispatch

THEOREM LiveBeginWalkEdge == BeginWalk => Next
BY DEF Next, Producer

\* The raw counters and queues were read while idle. At the busy
\* boundary K selects those same values from the actual saved Snap.
THEOREM BusyProjections ==
  ASSUME Ready(in, WalkSchedule), BeginWalk
  PROVE /\ UNCHANGED in /\ cpc' = "R3668" /\ ck' = Snap
        /\ K(pend, "pend")' = 1 /\ K(nci, "nci")' = 1 /\ K(rcur, "rcur")' = 1
        /\ SI' = 0 /\ SR' = <<>> /\ SS' = 0
        /\ WireImp' = <<>> /\ WireReg' = <<>> /\ wire' = <<>>
        /\ Kcs' = Ids0("none") /\ Krefs' = Ids0(<<>>)
<1>1. /\ UNCHANGED in /\ cpc' = "R3668" /\ ck' = Snap
  BY DEF BeginWalk, Begin
<1>2. /\ callerV = InitialCaller(in) /\ clientV = InitialClient /\ joinV = InitialJoin
  BY ReadyParts
<1>3. /\ ck'.pend = 1 /\ ck'.nci = 1 /\ ck'.rcur = 1
      /\ ck'.imp = <<>> /\ ck'.reg = <<>> /\ ck'.ws = C!NoMap
  BY <1>1, <1>2 DEF callerV, InitialCaller, Snap
<1>4. /\ K(pend, "pend")' = 1 /\ K(nci, "nci")' = 1 /\ K(rcur, "rcur")' = 1
      /\ K(imp, "imp")' = <<>> /\ K(reg, "reg")' = <<>> /\ K(ws, "ws")' = C!NoMap
  BY <1>1, <1>3 DEF K
<1>5. /\ SI' = 0 /\ Len(K(reg, "reg"))' = 0 /\ DOMAIN (K(ws, "ws"))' = {}
  BY <1>4 DEF SI, C!NoMap
<1>6. /\ SR' = <<>> /\ SS' = 0 BY <1>5, FS_EmptySet DEF SR, SS
<1>7. /\ dpc' = "idle" /\ iq' = <<>> /\ rq' = <<>> /\ wire' = <<>>
      /\ cs' = Ids0("none") /\ refs' = Ids0(<<>>)
  <2>1. /\ UNCHANGED <<clientV, wire>>
    BY DEF BeginWalk, Begin
  <2>2. /\ dpc = "idle" /\ iq = <<>> /\ rq = <<>> /\ wire = <<>>
        /\ cs = Ids0("none") /\ refs = Ids0(<<>>)
    BY <1>2, ClientComponents DEF joinV, InitialJoin, Ids0
  <2>. QED BY <2>1, <2>2 DEF clientV, dstate
<1>8. /\ WireImp' = <<>> /\ WireReg' = <<>>
      /\ Kcs' = Ids0("none") /\ Krefs' = Ids0(<<>>)
  BY <1>7 DEF WireImp, WireReg, Taken, Kcs, Krefs, KC
<1>. QED BY <1>1, <1>4, <1>5, <1>6, <1>7, <1>8

====
