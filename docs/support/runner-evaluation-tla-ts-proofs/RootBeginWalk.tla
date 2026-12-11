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

LEMMA SingletonEmptyConcat ==
  ASSUME NEW r
  PROVE <<r>> \o <<>> = <<r>>
OBVIOUS

LEMMA StartupRegularQueue ==
  ASSUME callerV = InitialCaller(in)
  PROVE (IF rdone THEN <<>> ELSE <<C!A!Row("model", rid, C!AbsToks(rtoks), 0)>>)
        \o [i \in 1 .. Len(reg) |-> C!AbsRow(reg[i])]
        = <<C!A!Row("model", 0, {}, 0)>>
<1>1. /\ ~rdone /\ rid = 0 /\ C!AbsToks(rtoks) = {}
      /\ [i \in 1 .. Len(reg) |-> C!AbsRow(reg[i])] = <<>>
  BY StartupOverrideValues
<1>2. (IF rdone THEN <<>> ELSE <<C!A!Row("model", rid, C!AbsToks(rtoks), 0)>>)
      = <<C!A!Row("model", 0, {}, 0)>>
  BY <1>1
<1>. QED BY <1>1, <1>2, SingletonEmptyConcat

LEMMA StartupCallerAbstraction ==
  ASSUME callerV = InitialCaller(in)
  PROVE C!AbsC = A!Init0
<1>1. rdone = FALSE BY CallerComponents
<1>2. /\ rcur = 1 /\ rdone = FALSE
      /\ C!B!AbsSt(ws, nci, imp).next = 1
      /\ C!B!AbsSt(ws, nci, imp).wr = {}
      /\ C!B!AbsSt(ws, nci, imp).impQ = <<>>
      /\ [s \in C!A!PSlots |-> IF ptask[s] = C!Undef THEN 0 ELSE ptask[s]] = EmptyFn
      /\ {j \in 1 .. 0 : done[<<"p", j>>]} = {}
      /\ (IF rdone THEN <<>> ELSE <<C!A!Row("model", rid, C!AbsToks(rtoks), 0)>>)
         \o [i \in 1 .. Len(reg) |-> C!AbsRow(reg[i])]
         = <<C!A!Row("model", 0, {}, 0)>>
  BY <1>1, StartupOverrideValues, StartupRegularQueue
<1>3. C!AbsC =
  [C!A!Init0 EXCEPT !.cur = 1, !.walked = FALSE, !.next = 1, !.wr = {},
     !.impQ = <<>>, !.pid = EmptyFn, !.settled = {},
     !.regQ = <<C!A!Row("model", 0, {}, 0)>>]
  BY <1>2 DEF C!AbsC, C!A!Init0
<1>4. [C!A!Init0 EXCEPT !.cur = 1, !.walked = FALSE, !.next = 1, !.wr = {},
         !.impQ = <<>>, !.pid = EmptyFn, !.settled = {},
         !.regQ = <<C!A!Row("model", 0, {}, 0)>>] = C!A!Init0
  BY DEF C!A!Init0, C!A!PSlots, EmptyFn
<1>. QED BY <1>3, <1>4, StartupCopies

THEOREM LiveBeginWalkEdge == BeginWalk => Next
BY DEF Next, Producer

\* The raw counters and queues were read while idle. At the busy
\* boundary K selects those same values from the actual saved Snap.
LEMMA StartupBusyProjections ==
  ASSUME callerV = InitialCaller(in), clientV = InitialClient,
         joinV = InitialJoin, BeginWalk
  PROVE /\ UNCHANGED in /\ cpc' = "R3668" /\ ck' = Snap
        /\ K(pend, "pend")' = 1 /\ K(nci, "nci")' = 1 /\ K(rcur, "rcur")' = 1
        /\ SI' = 0 /\ SR' = <<>> /\ SS' = 0
        /\ WireImp' = <<>> /\ WireReg' = <<>> /\ wire' = <<>>
        /\ Kcs' = Ids0("none") /\ Krefs' = Ids0(<<>>)
<1>1. /\ UNCHANGED in /\ cpc' = "R3668" /\ ck' = Snap
  BY DEF BeginWalk, Begin
<1>2. /\ callerV = InitialCaller(in) /\ clientV = InitialClient /\ joinV = InitialJoin
  OBVIOUS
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

THEOREM BusyProjections ==
  ASSUME Ready(in, WalkSchedule), BeginWalk
  PROVE /\ UNCHANGED in /\ cpc' = "R3668" /\ ck' = Snap
        /\ K(pend, "pend")' = 1 /\ K(nci, "nci")' = 1 /\ K(rcur, "rcur")' = 1
        /\ SI' = 0 /\ SR' = <<>> /\ SS' = 0
        /\ WireImp' = <<>> /\ WireReg' = <<>> /\ wire' = <<>>
        /\ Kcs' = Ids0("none") /\ Krefs' = Ids0(<<>>)
BY ReadyParts, StartupBusyProjections

\* The selected BeginWalk edge changes the caller label and program
\* counter. At this source, the committed snapshot already has the
\* fields that BeginWalk saves, as do the initial a0 and p0 values.
WalkEntry(input) ==
  <<[InitialCaller(input) EXCEPT ![1] = "walk", ![3] = "R3668"],
    WalkSchedule, InitialClient, InitialJoin, InitialGhost>>

WalkEntryTuple(pre, post) ==
  LET input == InitialInput(pre) IN
    /\ input \in InputsH
    /\ pre = AtSchedule(input, WalkSchedule)
    /\ post = WalkEntry(input)

LEMMA WalkStartupSave ==
  ASSUME callerV = InitialCaller(in), joinV = InitialJoin
  PROVE /\ ck = Snap /\ a0 = C!AbsC /\ p0 = pend
<1>1. /\ callerV = InitialCaller(in) /\ joinV = InitialJoin OBVIOUS
<1>2. /\ a0 = A!Init0 /\ p0 = 1 /\ pend = 1 BY <1>1, CallerComponents
<1>3. ck = Snap
  BY <1>1 DEF joinV, InitialJoin, callerV, InitialCaller, Snap
<1>. QED BY <1>1, <1>2, <1>3, StartupCallerAbstraction

LEMMA StartupWalkEntryComponents ==
  ASSUME callerV = InitialCaller(in), joinV = InitialJoin, ph = "walk"
  PROVE BeginWalk <=>
    /\ callerV' = [InitialCaller(in) EXCEPT ![1] = "walk", ![3] = "R3668"]
    /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
<1>1. cpc = "idle" BY CallerComponents
<1>2. /\ ck = Snap /\ a0 = C!AbsC /\ p0 = pend BY WalkStartupSave
<1>3. BeginWalk <=>
    /\ lab' = "walk" /\ cpc' = "R3668"
    /\ UNCHANGED <<in, rcur, rtoks, rid, rdone, ptask, done, reg, tid, tok,
                   pc, ws, nci, pend, imp, v, eid, sid, name, ret, a0, p0>>
    /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
  BY <1>1, <1>2 DEF BeginWalk, Begin, joinV
<1>. QED BY <1>3 DEF callerV, InitialCaller

LEMMA WalkEntryComponents ==
  ASSUME Ready(in, WalkSchedule)
  PROVE BeginWalk <=>
    /\ callerV' = [InitialCaller(in) EXCEPT ![1] = "walk", ![3] = "R3668"]
    /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
<1>1. schedV = WalkSchedule BY ReadyParts
<1>2. ph = "walk" BY <1>1 DEF schedV, WalkSchedule
<1>. QED BY <1>2, ReadyParts, StartupWalkEntryComponents

THEOREM WalkEntryEdge ==
  Ready(in, WalkSchedule) => (BeginWalk <=> WalkEntryTuple(vars, vars'))
<1>1. InitialInput(vars) = in BY DEF InitialInput, vars, callerV
<1>2. ASSUME Ready(in, WalkSchedule)
      PROVE BeginWalk <=> vars' = WalkEntry(in)
  <2>1. /\ schedV = WalkSchedule /\ clientV = InitialClient
        /\ joinV = InitialJoin /\ ghostV = InitialGhost
    BY ReadyParts, <1>2
  <2>2. BeginWalk <=>
      /\ callerV' = [InitialCaller(in) EXCEPT ![1] = "walk", ![3] = "R3668"]
      /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
    BY WalkEntryComponents, <1>2
  <2>. QED BY <2>1, <2>2 DEF vars, WalkEntry
<1>. QED BY <1>1, <1>2 DEF Ready, WalkEntryTuple

THEOREM DeletedWalkEntry ==
  ASSUME NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF)
  PROVE \E pre, first, walk, busy :
    /\ FirstTuple(pre, first) /\ RetryTuple(first, walk)
    /\ WalkEntryTuple(walk, busy)
    /\ InitialInput(busy) = ID!Small(input,sel)
    /\ \A j \in ID!Keep(sel) :
         InitialInput(busy)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
<1>1. PICK pre, first, walk :
      /\ FirstTuple(pre, first) /\ RetryTuple(first, walk)
      /\ InitialInput(walk) = ID!Small(input,sel)
      /\ \A j \in ID!Keep(sel) :
           InitialInput(walk)[ID!Slot(ID!Pos(sel)[j])] = input[ID!Slot(j)]
  BY DeletedDispatch
<1>2. /\ InitialInput(walk) = InitialInput(first)
      /\ InitialInput(walk) \in InputsH
      /\ walk = AtSchedule(InitialInput(walk), WalkSchedule)
  BY <1>1 DEF RetryTuple, AtSchedule, InitialInput, InitialCaller
<1>3. DEFINE busy == WalkEntry(InitialInput(walk))
<1>4. /\ WalkEntryTuple(walk, busy) /\ InitialInput(busy) = InitialInput(walk)
  BY <1>2 DEF WalkEntryTuple, busy, WalkEntry, InitialInput, InitialCaller
<1>5. WITNESS pre, first, walk, busy
<1>. QED BY <1>1, <1>4

====
