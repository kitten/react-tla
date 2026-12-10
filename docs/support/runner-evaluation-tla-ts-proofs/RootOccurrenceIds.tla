---- MODULE RootOccurrenceIds ----
EXTENDS RootTokenProvenance

\* Q60 supplies no cutoff for input order or equality patterns.
At(j) == SourceSym(A!Order[j])
Prefix(n) == {At(j) : j \in 1 .. n}
First(j) == At(j) \notin Prefix(j - 1)
Ordinal(j) == 1 + Cardinality(Prefix(j - 1))

\* L5373 publishes before R3686 advances the completed cursor.
\* On a lookup hit including the current slot does not enlarge the set.
CurrentWritten == cpc = "R3686" \/ (cpc = "sym" /\ pc \in {"L5374", "ret"})
Cut == IF CurrentWritten THEN rcur ELSE rcur - 1

Exact(w,n) ==
  /\ DOMAIN w = Prefix(n)
  /\ \A s \in DOMAIN w : \E j \in 1 .. n : At(j) = s /\ First(j)
  /\ \A j \in 1 .. n : First(j) => w[At(j)] = Ordinal(j)

OccurrenceIds == Exact(ws,Cut)

LEMMA PrefixExtend ==
  ASSUME NEW n \in Nat
  PROVE Prefix(n + 1) = Prefix(n) \cup {At(n + 1)}
<1>1. 1 .. (n + 1) = (1 .. n) \cup {n + 1} OBVIOUS
<1>. QED BY <1>1 DEF Prefix

LEMMA RepeatExtends ==
  ASSUME NEW n \in Nat, NEW w, Exact(w,n), ~First(n + 1)
  PROVE Exact(w,n + 1)
<1>1. 1 .. (n + 1) = (1 .. n) \cup {n + 1} OBVIOUS
<1>2. Prefix(n + 1) = Prefix(n) BY PrefixExtend DEF First
<1>. QED BY <1>1, <1>2 DEF Exact

LEMMA FreshExtends ==
  ASSUME NEW n \in Nat, NEW w, NEW t, Exact(w,n), First(n + 1),
         DOMAIN t = DOMAIN w \cup {At(n + 1)},
         t[At(n + 1)] = Ordinal(n + 1),
         \A s \in DOMAIN w : t[s] = w[s]
  PROVE Exact(t,n + 1)
<1>1. DOMAIN t = Prefix(n + 1) BY PrefixExtend DEF Exact
<1>2. \A j \in 1 .. n : At(j) \in DOMAIN w BY DEF Exact, Prefix
<1>3. 1 .. (n + 1) = (1 .. n) \cup {n + 1} OBVIOUS
<1>4. ASSUME NEW s \in DOMAIN t
      PROVE \E j \in 1 .. (n + 1) : At(j) = s /\ First(j)
  <2>1. CASE s = At(n + 1) BY <2>1, <1>3
  <2>2. CASE s # At(n + 1)
    <3>1. s \in DOMAIN w BY <2>2
    <3>2. \E j \in 1 .. n : At(j) = s /\ First(j) BY <3>1 DEF Exact
    <3>. QED BY <3>2, <1>3
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Exact

LEMMA OccurrenceFrame ==
  ASSUME OccurrenceIds, UNCHANGED <<in,ws,Cut>>
  PROVE OccurrenceIds'
BY DEF OccurrenceIds, Exact, First, Ordinal, Prefix, At, SourceSym

LEMMA PublishOrdinal ==
  ASSUME CP, HP, Rank, PendingSource, OccurrenceIds, C!SymStep, C!B!L5373
  PROVE OccurrenceIds' /\ First(rcur) /\ sid = Ordinal(rcur)
<1>1. /\ pc = "L5373" /\ pc' = "L5374" /\ cpc = "sym"
       /\ UNCHANGED <<in,cpc,rcur>> /\ rcur \in Nat \ {0}
  BY DEF HP, C!SymStep, C!callerVars, C!B!L5373
<1>2. Cut = rcur - 1 /\ Cut' = rcur /\ v = At(rcur)
  BY <1>1 DEF Cut, CurrentWritten, PendingSource, Current, At
<1>3. /\ v \notin DOMAIN ws /\ nci = 1 + Cardinality(DOMAIN ws) + 1
       /\ sid = nci - 1
  BY <1>1 DEF HP, Win, Rank, Reserved
<1>4. Exact(ws,rcur - 1) /\ DOMAIN ws = Prefix(rcur - 1)
  BY <1>2 DEF OccurrenceIds, Exact
<1>5. First(rcur) BY <1>2, <1>3, <1>4 DEF First
<1>a. Cardinality(DOMAIN ws) = Cardinality(Prefix(rcur - 1))
  BY <1>4, Zenon
<1>b. Cardinality(DOMAIN ws) \in Nat
  <2>1. DOMAIN ws \subseteq Syms0 BY DEF HP
  <2>. QED BY <2>1, SymsBound
<1>c. sid = Ordinal(rcur)
  BY <1>a, <1>b, <1>3 DEF Ordinal
<1>6. /\ DOMAIN ws' = DOMAIN ws \cup {v} /\ ws'[v] = sid
       /\ \A s \in DOMAIN ws : ws'[s] = ws[s]
  BY <1>3 DEF C!B!L5373
<1>7. Exact(ws',rcur)
  <2>1. rcur - 1 \in Nat /\ (rcur - 1) + 1 = rcur BY <1>1
  <2>. QED BY <2>1, <1>2, <1>4, <1>5, <1>c, <1>6, FreshExtends
<1>. QED BY <1>1, <1>2, <1>5, <1>c, <1>7 DEF OccurrenceIds, Exact, First, Ordinal, Prefix, At, SourceSym

LEMMA HitOrdinal ==
  ASSUME HP, PendingSource, OccurrenceIds, C!SymStep, C!B!L5353, eid # C!B!Undef
  PROVE OccurrenceIds' /\ ~First(rcur)
<1>1. /\ pc = "L5353" /\ pc' = "ret" /\ cpc = "sym"
       /\ UNCHANGED <<in,cpc,rcur,ws>> /\ rcur \in Nat \ {0}
  BY DEF HP, C!SymStep, C!callerVars, C!B!L5353
<1>2. Cut = rcur - 1 /\ Cut' = rcur /\ v = At(rcur)
  BY <1>1 DEF Cut, CurrentWritten, PendingSource, Current, At
<1>3. v \in DOMAIN ws BY <1>1 DEF HP
<1>4. Exact(ws,rcur - 1) /\ DOMAIN ws = Prefix(rcur - 1)
  BY <1>2 DEF OccurrenceIds, Exact
<1>5. ~First(rcur) BY <1>2, <1>3, <1>4 DEF First
<1>6. Exact(ws,rcur)
  <2>1. rcur - 1 \in Nat /\ (rcur - 1) + 1 = rcur BY <1>1
  <2>. QED BY <2>1, <1>4, <1>5, RepeatExtends
<1>. QED BY <1>1, <1>2, <1>5, <1>6 DEF OccurrenceIds, Exact, First, Ordinal, Prefix, At, SourceSym

LEMMA SymbolOrdinal ==
  ASSUME CP, HP, Rank, PendingSource, OccurrenceIds, C!SymStep
  PROVE OccurrenceIds'
<1>1. CASE C!B!L5373 BY <1>1, PublishOrdinal
<1>2. CASE C!B!L5353 /\ eid # C!B!Undef BY <1>2, HitOrdinal
<1>3. CASE C!B!L5374
  <2>1. UNCHANGED <<in,ws,Cut>>
    BY <1>3 DEF C!SymStep, C!callerVars, C!B!L5374, Cut, CurrentWritten
  <2>. QED BY <2>1, OccurrenceFrame
<1>4. CASE ~(C!B!L5373 \/ (C!B!L5353 /\ eid # C!B!Undef) \/ C!B!L5374)
  <2>1. /\ UNCHANGED <<in,ws,rcur,cpc>>
        /\ ~CurrentWritten /\ ~CurrentWritten'
    BY <1>4 DEF CurrentWritten, C!SymStep, C!callerVars, C!B!L5352, C!B!L5353,
         C!B!L5357, C!B!L5359, C!B!L5369, C!B!L5370, C!B!L5371
  <2>2. UNCHANGED Cut BY <2>1 DEF Cut
  <2>. QED BY <2>1, <2>2, OccurrenceFrame
<1>. QED BY <1>1, <1>2, <1>3, <1>4

LEMMA CallerOrdinal ==
  ASSUME CP, HP, Rank, PendingSource, OccurrenceIds, CallerStep
  PROVE OccurrenceIds'
<1>1. CASE C!SymStep BY <1>1, SymbolOrdinal
<1>2. CASE C!SymRet
  <2>1. lab = "walk" BY <1>2 DEF C!SymRet, PendingSource
  <2>2. UNCHANGED <<in,ws,Cut>>
    BY <1>2, <2>1 DEF C!SymRet, Cut, CurrentWritten
  <2>. QED BY <2>2, OccurrenceFrame
<1>3. CASE C!R3686
  <2>1. rcur \in Nat BY DEF HP
  <2>2. UNCHANGED <<in,ws,Cut>>
    BY <1>3, <2>1 DEF C!R3686, C!symVars, Cut, CurrentWritten
  <2>. QED BY <2>2, OccurrenceFrame
<1>4. CASE C!R3668
  <2>1. cpc' \in {"sym", "E7687"} /\ (cpc' = "sym" => pc' = "L5352")
    BY <1>4, EnterSource
  <2>2. UNCHANGED <<in,ws,Cut>>
    BY <1>4, <2>1 DEF C!R3668, Cut, CurrentWritten
  <2>. QED BY <2>2, OccurrenceFrame
<1>5. CASE C!E7687 \/ C!E7821
  <2>1. UNCHANGED <<in,ws,Cut>>
    BY <1>5 DEF C!E7687, C!E7821, C!symVars, Cut, CurrentWritten
  <2>. QED BY <2>1, OccurrenceFrame
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF CallerStep

LEMMA OtherOrdinal ==
  ASSUME OccurrenceIds, [Next]_vars, ~CallerStep
  PROVE OccurrenceIds'
<1>1. CASE BeginWalk
  <2>1. UNCHANGED <<in,ws,Cut>>
    BY <1>1 DEF BeginWalk, Begin, Cut, CurrentWritten
  <2>. QED BY <2>1, OccurrenceFrame
<1>2. CASE EndWalk
  <2>1. UNCHANGED <<in,ws,Cut>>
    BY <1>2 DEF EndWalk, Cut, CurrentWritten
  <2>. QED BY <2>1, OccurrenceFrame
<1>3. CASE Sched \/ FlushImp \/ FlushReg \/ BeginRow \/ BeginRead \/ ClientStep \/ EndClient
  <2>1. UNCHANGED <<in,ws,cpc,pc,rcur>>
    BY <1>3 DEF Sched, FlushImp, FlushReg, BeginRow, BeginRead, ClientStep, EndClient, callerV
  <2>2. UNCHANGED Cut BY <2>1 DEF Cut, CurrentWritten
  <2>. QED BY <2>1, <2>2, OccurrenceFrame
<1>4. CASE Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<in,ws,cpc,pc,rcur>>
    BY <1>4 DEF Finished, vars, callerV
  <2>2. UNCHANGED Cut BY <2>1 DEF Cut, CurrentWritten
  <2>. QED BY <2>1, <2>2, OccurrenceFrame
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Next, Producer, Client

LEMMA OrdinalInit == Init => OccurrenceIds
<1>1. Init => Cut = 0 /\ DOMAIN ws = {} BY DEF Init, Cut, CurrentWritten, C!NoMap
<1>2. 1 .. 0 = {} OBVIOUS
<1>. QED BY <1>1, <1>2 DEF OccurrenceIds, Exact, Prefix

LEMMA OrdinalStep ==
  ASSUME CP, HI, Rank, TokenSource, OccurrenceIds, [Next]_vars
  PROVE OccurrenceIds'
<1>1. CASE CallerStep BY <1>1, CallerOrdinal DEF HI, TokenSource
<1>2. CASE ~CallerStep BY <1>2, OtherOrdinal
<1>. QED BY <1>1, <1>2

THEOREM LiveOccurrenceIds ==
  ASSUME CP
  PROVE Spec => []OccurrenceIds
<1>1. Spec => [](HI /\ Rank /\ TokenSource)
  BY HSpec, LiveAllocation, TokenSourceSpec, PTL
<1>2. Init => OccurrenceIds BY OrdinalInit
<1>3. HI /\ Rank /\ TokenSource /\ OccurrenceIds /\ [Next]_vars => OccurrenceIds'
  BY OrdinalStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec
LEMMA OrdinalAt ==
  ASSUME OccurrenceIds, NEW k \in 1 .. Cut
  PROVE \E j \in 1 .. Cut : At(j) = At(k) /\ First(j) /\ ws[At(k)] = Ordinal(j)
<1>1. At(k) \in DOMAIN ws BY DEF OccurrenceIds, Exact, Prefix
<1>2. PICK j \in 1 .. Cut : At(j) = At(k) /\ First(j)
  BY <1>1 DEF OccurrenceIds, Exact
<1>3. ws[At(j)] = Ordinal(j) BY <1>2 DEF OccurrenceIds, Exact
<1>. QED BY <1>2, <1>3

LEMMA FirstIsUnique ==
  ASSUME NEW j \in Nat \ {0}, NEW k \in Nat \ {0}, First(j), First(k), At(j) = At(k)
  PROVE j = k
<1>1. CASE j < k
  <2>1. j \in 1 .. (k - 1) BY <1>1
  <2>. QED BY <2>1 DEF First, Prefix
<1>2. CASE k < j
  <2>1. k \in 1 .. (j - 1) BY <1>2
  <2>. QED BY <2>1 DEF First, Prefix
<1>. QED BY <1>1, <1>2

LEMMA StoreOrdinal ==
  ASSUME TokenSource, OccurrenceIds, C!R3686
  PROVE \E j \in 1 .. rcur : First(j) /\ At(j) = At(rcur)
         /\ <<Current, C!B!ById(Ordinal(j))>> \in rtoks'
<1>1. cpc = "R3686" BY DEF C!R3686
<1>2. Cut = rcur /\ rcur \in 1 .. NF /\ WrittenRef(Current,tok)
  BY <1>1 DEF Cut, CurrentWritten, TokenSource, PendingSource, Active
<1>3. rcur \in 1 .. Cut BY <1>2
<1>4. PICK j \in 1 .. Cut : At(j) = At(rcur) /\ First(j) /\ ws[At(rcur)] = Ordinal(j)
  BY <1>3, OrdinalAt
<1>5. <<Current,tok>> \in rtoks' BY StoreSource
<1>6. tok = C!B!ById(Ordinal(j)) BY <1>2, <1>4 DEF WrittenRef, Current, At
<1>. QED BY <1>2, <1>4, <1>5, <1>6
====
