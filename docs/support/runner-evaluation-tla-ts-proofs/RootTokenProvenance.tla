---- MODULE RootTokenProvenance ----
EXTENDS RootAuthoredAllocation

Current == A!Order[rcur]
Active == cpc \in {"sym", "R3686"}

\* Carry the current source through the symbol call, including the fresh
\* publish/return boundary. Check every stored token, not just one witness.
PendingSource ==
  /\ cpc # "idle" => lab = "walk"
  /\ Active => rcur \in 1 .. NF
  /\ cpc = "sym" =>
       /\ v = SourceSym(Current)
       /\ pc = "L5374" => v \in DOMAIN ws /\ ws[v] = sid
       /\ pc = "ret" => WrittenRef(Current, ret)
  /\ cpc = "R3686" => WrittenRef(Current, tok)

StoredSource == \A e \in rtoks : e = <<e[1],e[2]>> /\ WrittenRef(e[1], e[2])
TokenSource == PendingSource /\ StoredSource

LEMMA InputSlot ==
  ASSUME CP, HP, NEW j \in 1 .. NF
  PROVE C!A!Order[j] = A!Order[j]
        /\ C!A!Order[j][1] = "f" /\ in[A!Order[j]].k = "sym"
<1>1. A!Order[j] = <<"f",j>> BY DEF A!Order, CP
<1>2. in[<<"f",j>>] \in C!SymVals
  BY <1>1 DEF HP, InputsH, A!Slots, A!FSlots, A!PSlots
<1>3. \E c \in Pool : in[<<"f",j>>] = [k |-> "sym", c |-> c] BY <1>2 DEF C!SymVals
<1>. QED BY <1>1, <1>3, OrderEq

LEMMA EnterSource ==
  ASSUME CP, HP, C!R3668
  PROVE cpc' \in {"sym", "E7687"}
        /\ (cpc' = "sym" => rcur' \in 1 .. NF /\ pc' = "L5352" /\ v' = SourceSym(Current)')
<1>1. CASE rcur > NF BY <1>1 DEF C!R3668, CP
<1>2. CASE ~(rcur > NF)
  <2>1. rcur \in 1 .. NF BY <1>2 DEF HP, CP
  <2>3. C!Enter(in[Current].c)
    BY <1>2, <2>1, InputSlot DEF Current, C!R3668, CP
  <2>. QED BY <2>1, <2>3 DEF C!Enter, C!R3668, SourceSym, Current
<1>. QED BY <1>1, <1>2

LEMMA SymbolSource ==
  ASSUME HP, TokenSource, C!SymStep
  PROVE TokenSource'
<1>0. /\ UNCHANGED <<lab,in,cpc,rcur,rtoks,tok>>
      /\ cpc = "sym"
      /\ v = SourceSym(Current) /\ lab = "walk" /\ rcur \in 1 .. NF
  BY DEF C!SymStep, C!callerVars, TokenSource, PendingSource, Active
<1>1. v' = v
  BY DEF C!SymStep, C!B!L5352, C!B!L5353, C!B!L5357, C!B!L5359,
     C!B!L5369, C!B!L5370, C!B!L5371, C!B!L5373, C!B!L5374
<1>2. CASE C!B!L5373
  <2>1. v \notin DOMAIN ws BY <1>2 DEF C!B!L5373, HP
  <2>2. /\ pc' = "L5374" /\ sid' = sid /\ v \in DOMAIN ws' /\ ws'[v] = sid
        /\ DOMAIN ws \subseteq DOMAIN ws' /\ \A s \in DOMAIN ws : ws'[s] = ws[s]
    BY <1>2, <2>1 DEF C!B!L5373
  <2>3. StoredSource' BY <1>0, <2>2 DEF TokenSource, StoredSource, WrittenRef, SourceSym
  <2>. QED BY <1>0, <1>1, <2>2, <2>3 DEF TokenSource, PendingSource, Active, Current, SourceSym
<1>3. CASE ~C!B!L5373
  <2>1. /\ ws' = ws /\ pc' # "L5374"
        /\ (pc' = "ret" => (C!B!L5353 /\ eid # C!B!Undef) \/ C!B!L5374)
    BY <1>3 DEF C!SymStep, C!B!L5352, C!B!L5353, C!B!L5357, C!B!L5359,
       C!B!L5369, C!B!L5370, C!B!L5371, C!B!L5374
  <2>2. ASSUME C!B!L5353 /\ eid # C!B!Undef
        PROVE WrittenRef(Current,ret)'
    BY <1>0, <2>2, HitReference DEF Current
  <2>3. ASSUME C!B!L5374 PROVE WrittenRef(Current,ret)'
    <3>1. v \in DOMAIN ws /\ ws[v] = sid
      BY <1>0, <2>3 DEF C!B!L5374, TokenSource, PendingSource
    <3>. QED BY <1>0, <2>1, <2>3, <3>1, PublishedReference
      DEF Current, WrittenRef, SourceSym
  <2>4. pc' = "ret" => WrittenRef(Current, ret)'
    BY <2>1, <2>2, <2>3
  <2>. QED BY <1>0, <1>1, <2>1, <2>4
    DEF TokenSource, PendingSource, Active, Current, StoredSource, WrittenRef, SourceSym
<1>. QED BY <1>2, <1>3

LEMMA StoreSource ==
  ASSUME TokenSource, C!R3686
  PROVE TokenSource'
        /\ WrittenRef(Current, tok)
        /\ SourcePair(Current, tok[2])
        /\ <<Current, tok>> \in rtoks'
<1>1. /\ rtoks' = rtoks \cup {<<Current,tok>>}
      /\ UNCHANGED <<in,ws,lab>> /\ cpc = "R3686" /\ cpc' = "ret"
  BY OrderEq DEF C!R3686, C!symVars, Current
<1>2. WrittenRef(Current,tok) BY <1>1 DEF TokenSource, PendingSource
<1>3. StoredSource' BY <1>1, <1>2 DEF TokenSource, StoredSource, WrittenRef, SourceSym
<1>4. tok = C!B!ById(tok[2]) BY <1>2 DEF WrittenRef, C!B!ById
<1>5. SourcePair(Current,tok[2]) BY <1>2, <1>4, SourceWrittenPair
<1>. QED BY <1>1, <1>2, <1>3, <1>5 DEF TokenSource, PendingSource, Active

LEMMA CallerTokenSource ==
  ASSUME CP, HP, TokenSource, CallerStep
  PROVE TokenSource'
<1>1. CASE C!R3668
  <2>2. UNCHANGED <<in, ws, rtoks, lab>> BY <1>1 DEF C!R3668
  <2>3. cpc = "R3668" BY <1>1 DEF C!R3668
  <2>4. cpc' \in {"sym", "E7687"}
        /\ (cpc' = "sym" => rcur' \in 1 .. NF /\ pc' = "L5352"
                                            /\ v' = SourceSym(Current)')
    BY <1>1, EnterSource
  <2>. QED BY <2>2, <2>3, <2>4
    DEF TokenSource, PendingSource, Active, StoredSource, WrittenRef, SourceSym
<1>2. CASE C!SymStep BY <1>2, SymbolSource
<1>3. CASE C!SymRet
  <2>1. lab = "walk" /\ rcur \in 1 .. NF /\ WrittenRef(Current,ret)
    BY <1>3 DEF C!SymRet, TokenSource, PendingSource, Active
  <2>2. cpc' = "R3686" /\ WrittenRef(Current,tok)' BY <1>3, <2>1, WalkReference DEF Current
  <2>3. UNCHANGED <<in, ws, rtoks, rcur, lab>> BY <1>3 DEF C!SymRet
  <2>. QED BY <2>1, <2>2, <2>3 DEF TokenSource, PendingSource, Active, StoredSource, WrittenRef, SourceSym
<1>4. CASE C!R3686 BY <1>4, StoreSource
<1>5. CASE C!E7687 \/ C!E7821
  BY <1>5 DEF C!E7687, C!E7821, C!symVars, TokenSource, PendingSource, Active, StoredSource, WrittenRef, SourceSym
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF CallerStep

LEMMA StoredSourceFrame ==
  ASSUME StoredSource, UNCHANGED <<in, ws, rtoks>>
  PROVE StoredSource'
BY DEF StoredSource, WrittenRef, SourceSym

LEMMA PendingSourceFrame ==
  ASSUME PendingSource, UNCHANGED <<in, ws, lab, cpc, rcur, pc, v, sid, ret, tok>>
  PROVE PendingSource'
BY DEF PendingSource, Active, Current, WrittenRef, SourceSym

LEMMA OtherTokenSource ==
  ASSUME TokenSource, [Next]_vars, ~CallerStep
  PROVE TokenSource'
<1>1. CASE BeginWalk
  <2>1. UNCHANGED <<in, ws, rtoks>> BY <1>1 DEF BeginWalk, Begin
  <2>2. lab' = "walk" /\ cpc' = "R3668" BY <1>1 DEF BeginWalk, Begin
  <2>3. PendingSource' BY <2>2 DEF PendingSource, Active
  <2>. QED BY <2>1, <2>3, StoredSourceFrame DEF TokenSource
<1>2. CASE EndWalk
  <2>1. UNCHANGED <<in, ws, rtoks>> /\ cpc' = "idle" BY <1>2 DEF EndWalk
  <2>2. PendingSource' BY <2>1 DEF PendingSource, Active
  <2>. QED BY <2>1, <2>2, StoredSourceFrame DEF TokenSource
<1>3. CASE Sched \/ FlushImp \/ FlushReg \/ BeginRow \/ BeginRead \/ ClientStep \/ EndClient
  <2>1. UNCHANGED <<in, ws, rtoks, lab, cpc, rcur, pc, v, sid, ret, tok>>
    BY <1>3 DEF Sched, FlushImp, FlushReg, BeginRow, BeginRead, ClientStep, EndClient, callerV
  <2>. QED BY <2>1, StoredSourceFrame, PendingSourceFrame DEF TokenSource
<1>4. CASE Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<in, ws, rtoks, lab, cpc, rcur, pc, v, sid, ret, tok>>
    BY <1>4 DEF Finished, vars, callerV
  <2>. QED BY <2>1, StoredSourceFrame, PendingSourceFrame DEF TokenSource
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Next, Producer, Client

LEMMA TokenSourceInit == Init => TokenSource
BY DEF Init, TokenSource, PendingSource, Active, StoredSource

LEMMA TokenSourceStep ==
  ASSUME CP, HI, TokenSource, [Next]_vars
  PROVE TokenSource'
<1>1. CASE CallerStep BY <1>1, CallerTokenSource DEF HI
<1>2. CASE ~CallerStep BY <1>2, OtherTokenSource
<1>. QED BY <1>1, <1>2

THEOREM TokenSourceSpec ==
  ASSUME CP
  PROVE Spec => []TokenSource
<1>1. Spec => []HI BY HSpec
<1>2. Init => TokenSource BY TokenSourceInit
<1>3. HI /\ TokenSource /\ [Next]_vars => TokenSource' BY TokenSourceStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec

====
