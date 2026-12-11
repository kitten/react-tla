---- MODULE RootRetainedAllocation ----
EXTENDS RootFirstFieldDispatch, RootWrittenOrdinal

\* The first kept slot has no earlier kept competitor. FirstClosed
\* rules out an earlier *deleted* occurrence of that same key.
LEMMA FirstRetained ==
  ASSUME NEW n, NEW m \in Nat \ {0}, NEW input, NEW sel,
         Ord!Input(n,Pool,input), Ord!Ordered(n,sel), DOMAIN sel = Ord!Idx(m),
         Ord!FirstClosed(n,input,sel)
  PROVE /\ sel[1] \in Ord!Firsts(n,input,sel)
        /\ Ord!Pos(sel)[sel[1]] = 1
        /\ Ord!Symbol(Ord!Small(input,sel),1) = Ord!Symbol(input,sel[1])
<1>1. 1 \in DOMAIN sel BY DEF Ord!Idx
<1>2. sel[1] \in Ord!Keep(sel) BY <1>1 DEF Ord!Keep
<1>3. Ord!FirstAt(Ord!Small(input,sel),1,DOMAIN sel) BY <1>1 DEF Ord!FirstAt, Ord!Idx
<1>4. Ord!FirstAt(input,sel[1],Ord!Keep(sel)) BY <1>1, <1>3, Ord!FirstKept
<1>5. Ord!FirstAt(input,sel[1],Ord!Idx(n)) BY <1>2, <1>4, Ord!FirstOriginal
<1>6. Ord!Pos(sel)[sel[1]] = 1 BY <1>1, Ord!Position
<1>7. \A a \in DOMAIN sel : Ord!Small(input,sel)[Ord!Slot(a)] = input[Ord!Slot(sel[a])]
  BY Ord!ExactInput
<1>8. Ord!Small(input,sel)[Ord!Slot(1)] = input[Ord!Slot(sel[1])] BY <1>1, <1>7
<1>. QED BY <1>2, <1>5, <1>6, <1>8 DEF Ord!Firsts, Ord!Symbol, Ord!Desc

\* At the actual small lookup edge out of the first dispatch image.
THEOREM SmallLookupMiss ==
  ASSUME NF \in Nat \ {0}, NEW n, NEW input, NEW sel, ID!Input(n,Pool,input),
         ID!Ordered(n,sel), DOMAIN sel = ID!Idx(NF), in = ID!Small(input,sel),
         callerV = FirstFieldCaller(in), C!SymStep, C!B!L5352
  PROVE /\ rcur = 1 /\ v = C!B!Sym(ID!Desc(input,sel[1]))
        /\ eid' = C!B!Undef /\ pc' = "L5353"
<1>1. FirstSymbol(in) = C!B!Sym(ID!Desc(input,sel[1])) BY DeletedFirstField
<1>2. /\ rcur = 1 /\ v = FirstSymbol(in) /\ ws = C!NoMap
  BY DEF callerV, FirstFieldCaller, WalkEntry, InitialCaller
<1>3. v \notin DOMAIN ws BY <1>2 DEF C!NoMap
<1>. QED BY <1>1, <1>2, <1>3 DEF C!B!L5352

PublishEdge == C!SymStep /\ C!B!L5373
PublishFacts == HP /\ Rank /\ PendingSource /\ OccurrenceIds

\* Read the reserved ID on publication, without waiting for the full input.
LEMMA PublishFirstRank ==
  ASSUME CP, PublishFacts, PublishEdge
  PROVE /\ v = Ord!Symbol(in,rcur) /\ v \notin DOMAIN ws
        /\ v \in DOMAIN ws' /\ ws'[v] = sid /\ sid = Ord!RankAt(in,rcur)
<1>1. cpc = "sym" /\ pc = "L5373" BY DEF PublishEdge, C!SymStep, C!B!L5373
<1>2. rcur \in 1 .. NF /\ v = At(rcur)
  BY <1>1 DEF PublishFacts, PendingSource, Active, Current, At
<1>3. A!Order[rcur] = Ord!Slot(rcur) BY <1>2 DEF A!Order, Ord!Slot, CP
<1>4. v = Ord!Symbol(in,rcur)
  BY <1>2, <1>3 DEF At, SourceSym, C!B!Sym, Ord!Symbol, Ord!SourceSym, Ord!Desc
<1>5. v \notin DOMAIN ws BY <1>1 DEF PublishFacts, HP
<1>6. v \in DOMAIN ws' /\ ws'[v] = sid BY <1>5 DEF PublishEdge, C!B!L5373
<1>7. sid = Ordinal(rcur) BY PublishOrdinal DEF PublishFacts, PublishEdge
<1>8. Ordinal(rcur) = Ord!RankAt(in,rcur) BY <1>2, LiveOrdinalRank
<1>. QED BY <1>4, <1>5, <1>6, <1>7, <1>8

LEMMA FirstRankOne ==
  ASSUME NEW input
  PROVE Ord!RankAt(input,1) = 1
<1>1. Ord!Prefix(input,1 - 1) = {} BY DEF Ord!Prefix, Ord!Idx
<1>2. Cardinality({}) = 0 BY FS_EmptySet
<1>3. Ord!Cardinality({}) = Cardinality({}) BY CardinalityInstance
<1>. QED BY <1>1, <1>2, <1>3 DEF Ord!RankAt

THEOREM SmallFirstPublish ==
  ASSUME CP, PublishFacts, PublishEdge, rcur = 1
  PROVE /\ v = Ord!Symbol(in,1) /\ v \notin DOMAIN ws /\ ws'[v] = sid
        /\ sid = 1
<1>1. Ord!RankAt(in,1) = 1 BY FirstRankOne
<1>. QED BY <1>1, PublishFirstRank

\* The supplied small edge contributes smallId = 1 via SmallFirstPublish.
\* The original edge is supplied at the origin of that first small slot.
THEOREM FirstRetainedPublishSg ==
  ASSUME CP, PublishFacts, PublishEdge, NEW m \in Nat \ {0}, NEW sel,
         Ord!Input(NF,Pool,in), Ord!Ordered(NF,sel), DOMAIN sel = Ord!Idx(m),
         Ord!FirstClosed(NF,in,sel), Ord!IsFiniteSet(Pool),
         rcur = sel[1], NEW smallId, smallId = 1
  PROVE /\ sid \in DOMAIN Ord!Sg(NF,in,sel)
        /\ smallId = Ord!Sg(NF,in,sel)[sid]
<1>1. NF \in Nat BY DEF CP
<1>2. 1 \in DOMAIN sel BY DEF Ord!Idx
<1>3. sel[1] \in Ord!Firsts(NF,in,sel) BY FirstRetained
<1>4. /\ Ord!RankAt(in,sel[1]) \in DOMAIN Ord!Sg(NF,in,sel)
      /\ Ord!Sg(NF,in,sel)[Ord!RankAt(in,sel[1])] = 1
  BY <1>1, <1>2, <1>3, Ord!SgAtFirstRetained
<1>5. sid = Ord!RankAt(in,sel[1]) BY PublishFirstRank
<1>. QED BY <1>4, <1>5

====
