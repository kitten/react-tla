---- MODULE RootBeginWalk ----
EXTENDS RootRetryDispatch

\* The caller and run instantiate the same root width and zero Promise
\* slots. The symbol abstraction's zero-width base is used only below
\* its three overridden fields.
LEMMA StartupCopies == C!A!Init0 = A!Init0
<1>1. C!A!FSlots = A!FSlots BY DEF C!A!FSlots, A!FSlots
<1>2. /\ C!A!PSlots = {} /\ A!PSlots = {}
  BY DEF C!A!PSlots, A!PSlots
<1>3. C!A!Slots = A!Slots
  BY <1>1, <1>2 DEF C!A!Slots, A!Slots
<1>4. C!A!Unread = A!Unread
  BY DEF C!A!Unread, A!Unread, C!A!Dec, A!Dec
<1>5. C!A!Row("model", 0, {}, 0) = A!Row("model", 0, {}, 0)
  BY DEF C!A!Row, A!Row
<1>. QED BY <1>2, <1>3, <1>4, <1>5 DEF C!A!Init0, A!Init0

\* Values supplied to the startup overrides, before rebuilding AbsC.
LEMMA StartupOverrideValues ==
  ASSUME callerV = InitialCaller(in)
  PROVE /\ rcur = 1 /\ ~rdone /\ rid = 0 /\ C!AbsToks(rtoks) = {}
        /\ C!B!AbsSt(ws, nci, imp).next = 1
        /\ C!B!AbsSt(ws, nci, imp).wr = {}
        /\ C!B!AbsSt(ws, nci, imp).impQ = <<>>
        /\ [s \in C!A!PSlots |-> IF ptask[s] = C!Undef THEN 0 ELSE ptask[s]] = EmptyFn
        /\ {j \in 1 .. 0 : done[<<"p", j>>]} = {}
        /\ [i \in 1 .. Len(reg) |-> C!AbsRow(reg[i])] = <<>>
<1>1. /\ rcur = 1 /\ ~rdone /\ rid = 0 /\ rtoks = {}
      /\ nci = 1 /\ ws = C!NoMap /\ imp = <<>> /\ reg = <<>>
  BY CallerComponents
<1>2. /\ DOMAIN ws = {} /\ Len(imp) = 0 /\ Len(reg) = 0
  BY <1>1 DEF C!NoMap
<1>3. DEFINE b == C!B!AbsSt(ws, nci, imp)
<1>4. b.next = 1
  BY <1>1 DEF b, C!B!AbsSt, C!B!A!Init0
<1>5. /\ b.wr = {} /\ b.impQ = <<>>
  BY <1>2 DEF b, C!B!AbsSt, C!B!A!Init0
<1>6. /\ [s \in C!A!PSlots |-> IF ptask[s] = C!Undef THEN 0 ELSE ptask[s]] = EmptyFn
      /\ {j \in 1 .. 0 : done[<<"p", j>>]} = {}
  BY DEF C!A!PSlots, EmptyFn
<1>7. C!AbsToks(rtoks) = {} BY <1>1 DEF C!AbsToks
<1>8. [i \in 1 .. Len(reg) |-> C!AbsRow(reg[i])] = <<>> BY <1>2
<1>. QED BY <1>1, <1>4, <1>5, <1>6, <1>7, <1>8 DEF b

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
