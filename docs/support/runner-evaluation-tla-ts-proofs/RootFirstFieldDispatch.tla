---- MODULE RootFirstFieldDispatch ----
EXTENDS RootAttachedDispatch

FirstField == ID!Slot(1)
FirstSymbol(input) == C!B!Sym(ID!Desc(input,1))
FirstFieldCaller(input) ==
  [WalkEntry(input)[1] EXCEPT ![3] = "sym", ![13] = "L5352", ![18] = FirstSymbol(input)]

FirstFieldImage(entry) ==
  [entry EXCEPT ![1] = FirstFieldCaller(InitialInput(entry))]
FirstFieldStep == CallerStep /\ C!R3668

LEMMA FirstFieldRead ==
  ASSUME NF \in Nat \ {0}, in \in InputsH, rcur = 1
  PROVE /\ rcur <= NF
        /\ C!A!Order[rcur] = FirstField
        /\ in[C!A!Order[rcur]] \in ID!SymVals(Pool)
        /\ in[C!A!Order[rcur]].k = "sym"
        /\ C!B!Sym(in[C!A!Order[rcur]].c) = FirstSymbol(in)
<1>1. 1 \in 1 .. NF OBVIOUS
<1>2. C!A!Order[rcur] = FirstField BY <1>1 DEF C!A!Order, FirstField, ID!Slot
<1>3. FirstField \in ID!Slots(NF) BY <1>1 DEF FirstField, ID!Slots, ID!Idx
<1>4. in[FirstField] \in ID!SymVals(Pool) BY <1>3, InputsMatch
<1>. QED BY <1>1, <1>2, <1>4 DEF FirstField, FirstSymbol, ID!Desc, ID!SymVals, ID!SymVal

\* The shared caller image does not project away the physical frames.
LEMMA FirstFieldCallerEdge ==
  ASSUME NF \in Nat \ {0}, in \in InputsH, callerV = WalkEntry(in)[1]
  PROVE C!R3668 <=> callerV' = FirstFieldCaller(in)
<1>1. cpc = "R3668" /\ rcur = 1
  BY DEF callerV, WalkEntry, InitialCaller
<1>2. /\ rcur <= NF /\ C!A!Order[rcur] = FirstField
      /\ in[C!A!Order[rcur]].k = "sym"
      /\ C!B!Sym(in[C!A!Order[rcur]].c) = FirstSymbol(in)
  BY <1>1, FirstFieldRead
<1>3. C!R3668 <=>
    /\ cpc' = "sym" /\ pc' = "L5352" /\ v' = FirstSymbol(in)
    /\ UNCHANGED <<lab, in, rcur, rtoks, rid, rdone, ptask, done, reg, tid,
                   tok, ws, nci, pend, imp, eid, sid, name, ret, a0, p0>>
  BY <1>1, <1>2 DEF C!R3668, C!Enter, FirstField, ID!Slot
<1>. QED BY <1>3 DEF callerV, FirstFieldCaller, WalkEntry, InitialCaller

THEOREM FirstFieldEdge ==
  ASSUME NF \in Nat \ {0}, in \in InputsH, vars \in {WalkEntry(in), AttachedWalkEntry(in)}
  PROVE FirstFieldStep <=> vars' = FirstFieldImage(vars)
<1>1. callerV = WalkEntry(in)[1] /\ InitialInput(vars) = in
  BY DEF vars, WalkEntry, AttachedWalkEntry, InitialInput, callerV, InitialCaller
<1>2. cpc = "R3668" BY <1>1 DEF callerV, WalkEntry, InitialCaller
<1>3. FirstFieldStep <=> C!R3668 /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
  BY <1>2 DEF FirstFieldStep, CallerStep
<1>4. C!R3668 <=> callerV' = FirstFieldCaller(in) BY <1>1, FirstFieldCallerEdge
<1>. QED BY <1>1, <1>3, <1>4 DEF FirstFieldImage, vars

THEOREM LiveFirstFieldStep == FirstFieldStep => Next
BY DEF FirstFieldStep, Next, Producer

\* At the lookup entry, writtenSymbols.get has not run. The dispatch
\* supplies the registry symbol and leaves the startup map empty.
THEOREM FirstLookupEntry ==
  ASSUME NF \in Nat \ {0}, in \in InputsH,
         vars \in {WalkEntry(in), AttachedWalkEntry(in)}, FirstFieldStep
  PROVE /\ callerV' = FirstFieldCaller(in)
        /\ cpc' = "sym" /\ pc' = "L5352"
        /\ v' = C!B!Sym(in[C!A!Order[rcur]].c)
        /\ ws' = C!NoMap /\ v' \notin DOMAIN ws'
        /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
<1>1. /\ callerV = WalkEntry(in)[1] /\ InitialInput(vars) = in
  BY DEF vars, WalkEntry, AttachedWalkEntry, InitialInput, callerV, InitialCaller
<1>2. /\ callerV' = FirstFieldCaller(in) /\ UNCHANGED <<schedV, clientV, joinV, ghostV>>
  BY <1>1, FirstFieldEdge DEF vars, FirstFieldImage
<1>3. rcur = 1 BY <1>1 DEF callerV, WalkEntry, InitialCaller
<1>4. C!B!Sym(in[C!A!Order[rcur]].c) = FirstSymbol(in) BY <1>3, FirstFieldRead
<1>. QED BY <1>2, <1>4 DEF callerV, FirstFieldCaller, WalkEntry, InitialCaller, C!NoMap

\* The first small physical read maps to original slot sel[1], not
\* necessarily the original run's first read. Even a removed prefix
\* can have the same key, so only assert the source-slot distinction.
THEOREM DeletedFirstField ==
  ASSUME NF \in Nat \ {0}, NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF)
  PROVE LET small == ID!Small(input,sel) IN
    /\ small \in InputsH
    /\ small[FirstField] = input[ID!Slot(sel[1])]
    /\ FirstSymbol(small) = C!B!Sym(ID!Desc(input,sel[1]))
    /\ (1 \in ID!Keep(sel) <=> sel[1] = 1)
    /\ (sel[1] = 1 => FirstSymbol(small) = FirstSymbol(input))
    /\ (sel[1] # 1 =>
         /\ ID!Slot(sel[1]) # FirstField
         /\ \A j \in ID!Idx(n) : j < sel[1] => j \notin ID!Keep(sel))
<1>1. 1 \in DOMAIN sel BY DEF ID!Idx
<1>2. /\ ID!Input(NF,Pool,ID!Small(input,sel))
      /\ \A a \in DOMAIN sel : ID!Small(input,sel)[ID!Slot(a)] = input[ID!Slot(sel[a])]
  BY ID!ExactInput
<1>3. /\ ID!Small(input,sel) \in InputsH
      /\ ID!Small(input,sel)[FirstField] = input[ID!Slot(sel[1])]
  BY <1>1, <1>2, InputsMatch DEF ID!Input, FirstField
<1>4. \A j \in ID!Keep(sel) : sel[1] <= j
  <2>1. PICK m \in Nat \ {0} : sel \in [ID!Idx(m) -> ID!Idx(n)] BY DEF ID!Ordered
  <2>2. ASSUME NEW j \in ID!Keep(sel) PROVE sel[1] <= j
    <3>1. PICK a \in DOMAIN sel : sel[a] = j BY DEF ID!Keep
    <3>2. 1 <= a /\ sel[1] \in Int /\ j \in Int BY <1>1, <2>1, <3>1 DEF ID!Idx
    <3>3. 1 < a => sel[1] < sel[a] BY <1>1, <3>1 DEF ID!Ordered
    <3>. QED BY <3>1, <3>2, <3>3
  <2>. QED BY <2>2
<1>5. sel[1] \in ID!Idx(n) /\ sel[1] \in ID!Keep(sel)
  BY <1>1 DEF ID!Ordered, ID!Keep
<1>6. 1 \in ID!Keep(sel) <=> sel[1] = 1 BY <1>4, <1>5 DEF ID!Idx
<1>7. \A j \in ID!Idx(n) : j < sel[1] => j \notin ID!Keep(sel)
  BY <1>4, <1>5 DEF ID!Idx
<1>8. FirstSymbol(ID!Small(input,sel)) = C!B!Sym(ID!Desc(input,sel[1]))
  BY <1>3 DEF FirstSymbol, FirstField, ID!Desc
<1>9. sel[1] # 1 => ID!Slot(sel[1]) # FirstField BY DEF ID!Slot, FirstField
<1>. QED BY <1>3, <1>6, <1>7, <1>8, <1>9 DEF FirstSymbol

====
