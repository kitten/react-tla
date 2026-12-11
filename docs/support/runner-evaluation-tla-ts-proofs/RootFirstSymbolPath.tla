---- MODULE RootFirstSymbolPath ----
EXTENDS RootFirstFieldDispatch, ImportAllocation, RootCallerPending

Locations == <<"L5352", "L5353", "L5357", "L5359", "L5369",
               "L5370", "L5371", "L5373", "L5374">>
FirstImport == C!B!SymRow(1, v.d)

\* The selected path starts at the audited lookup image. Track pending
\* debt, reservation and written ownership separately at the two writes.
MissStage(i) ==
  /\ cpc = "sym" /\ pc = Locations[i]
  /\ rcur = 1 /\ v = FirstSymbol(in)
  /\ reg = <<>> /\ ~rdone
  /\ i >= 2 => eid = C!B!Undef
  /\ i >= 4 => name = v.d
  /\ pend = (IF i >= 6 THEN 2 ELSE 1)
  /\ nci = (IF i >= 7 THEN 2 ELSE 1)
  /\ i >= 7 => sid = 1
  /\ imp = (IF i >= 8 THEN Append(<<>>, FirstImport) ELSE <<>>)
  /\ IF i = 9 THEN DOMAIN ws = {v} /\ ws[v] = 1 ELSE DOMAIN ws = {}

SymbolStatement(i) ==
  CASE i = 1 -> C!B!L5352
    [] i = 2 -> C!B!L5353
    [] i = 3 -> C!B!L5357
    [] i = 4 -> C!B!L5359
    [] i = 5 -> C!B!L5369
    [] i = 6 -> C!B!L5370
    [] i = 7 -> C!B!L5371
    [] i = 8 -> C!B!L5373

SelectedSymbolStep(i) == CallerStep /\ C!SymStep /\ SymbolStatement(i)

THEOREM SmallMissEntry ==
  ASSUME NF \in Nat \ {0}, NEW n, NEW input, NEW sel,
         ID!Input(n,Pool,input), ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF),
         in = ID!Small(input,sel), vars \in {WalkEntry(in), AttachedWalkEntry(in)},
         FirstFieldStep
  PROVE /\ Next /\ vars' = FirstFieldImage(vars) /\ MissStage(1)'
        /\ v' = C!B!Sym(ID!Desc(input,sel[1]))
<1>1. /\ in \in InputsH /\ FirstSymbol(in) = C!B!Sym(ID!Desc(input,sel[1]))
  BY DeletedFirstField
<1>2. /\ vars' = FirstFieldImage(vars) /\ Next
  BY <1>1, FirstFieldEdge, LiveFirstFieldStep
<1>3. callerV' = FirstFieldCaller(in) BY <1>1, FirstLookupEntry
<1>4. UNCHANGED in BY DEF FirstFieldStep, C!R3668, C!Enter
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF MissStage, Locations, FirstFieldCaller,
                                       WalkEntry, InitialCaller, callerV, C!NoMap

\* A guarded finite path. Each supplied selected edge lands in the next
\* stage for the same input and preserves the four non-caller frames.
THEOREM SmallMissEdge ==
  ASSUME NEW i \in 1 .. 8, MissStage(i), SelectedSymbolStep(i)
  PROVE /\ MissStage(i+1)' /\ Next
        /\ UNCHANGED <<in,schedV,clientV,joinV,ghostV>>
<1>1. /\ UNCHANGED <<cpc, in, rcur, reg, rdone>>
      /\ UNCHANGED <<schedV,clientV,joinV,ghostV>>
      /\ Next
  BY DEF SelectedSymbolStep, C!SymStep, C!callerVars, CallerStep, Next, Producer
<1>2. CASE i = 1
  BY <1>1, <1>2 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5352
<1>3. CASE i = 2
  BY <1>1, <1>3 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5353
<1>4. CASE i = 3
  BY <1>1, <1>4 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5357
<1>5. CASE i = 4
  <2>1. C!B!SymFor(name) = v
    BY <1>5 DEF MissStage, FirstSymbol, C!B!SymFor, C!B!Sym
  <2>. QED BY <1>1, <1>5, <2>1 DEF MissStage, Locations, SelectedSymbolStep,
                                   SymbolStatement, C!B!L5359
<1>6. CASE i = 5
  BY <1>1, <1>6 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5369
<1>7. CASE i = 6
  BY <1>1, <1>7 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5370
<1>8. CASE i = 7
  BY <1>1, <1>8 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5371,
                     FirstImport
<1>9. CASE i = 8
  BY <1>1, <1>9 DEF MissStage, Locations, SelectedSymbolStep, SymbolStatement, C!B!L5373,
                     FirstImport
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9

THEOREM LookupAndReserve ==
  /\ (MissStage(2) => eid = C!B!Undef /\ v \notin DOMAIN ws)
        /\ (MissStage(7) =>
              /\ sid = 1 /\ sid = nci - 1 /\ Reserved
              /\ Allocation = {<<1,v.d>>} /\ Written = {} /\ imp = <<>>
              /\ pend = 2 /\ PendingReservation = 1 /\ RawPending)
BY EmptySq DEF MissStage, Locations, Reserved, Allocation, Written, WrittenOf,
               RawPending, RootDebt, PendingReservation

THEOREM QueueAndPublish ==
  ASSUME NEW i \in {8,9}, MissStage(i)
  PROVE /\ sid = 1 /\ imp = Append(<<>>, C!B!SymRow(1,v.d))
        /\ pend = 2 /\ PendingReservation = 0 /\ RawPending
        /\ Allocation = {<<1,v.d>>}
        /\ (i = 8 => pc = "L5373" /\ Reserved /\ DOMAIN ws = {} /\ Written = {})
        /\ (i = 9 => pc = "L5374" /\ ~Reserved /\ DOMAIN ws = {v} /\ ws[v] = sid
                     /\ Written = Allocation)
<1>1. imp = Append(<<>>, FirstImport) BY DEF MissStage
<1>2. Len(imp) = 1 BY <1>1, EmptySq, AppendSq
<1>. QED BY <1>2, EmptySq DEF MissStage, Locations, FirstImport, Reserved, Allocation,
                              Written, WrittenOf, RawPending, RootDebt, PendingReservation

====
