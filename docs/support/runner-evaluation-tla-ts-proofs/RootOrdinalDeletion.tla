---- MODULE RootOrdinalDeletion ----
EXTENDS RootInputDeletion, FiniteSets, FiniteSetTheorems, TLAPS

Symbol(input,j) == SourceSym(Desc(input,j))
Prefix(input,n) == {Symbol(input,j) : j \in Idx(n)}
RankAt(input,j) == 1 + Cardinality(Prefix(input,j - 1))

\* RootOccurrenceIds.Exact specialized to the family H slot order.
ExactWritten(input,w,n) ==
  /\ DOMAIN w = Prefix(input,n)
  /\ \A s \in DOMAIN w : \E j \in Idx(n) : Symbol(input,j) = s
                                      /\ FirstAt(input,j,Idx(n))
  /\ \A j \in Idx(n) : FirstAt(input,j,Idx(n)) => w[Symbol(input,j)] = RankAt(input,j)


LEMMA RankNat ==
  ASSUME NEW j \in Nat \ {0}, NEW input
  PROVE RankAt(input,j) \in Nat
<1>1. j - 1 \in Nat OBVIOUS
<1>2. IsFiniteSet(Idx(j - 1)) BY <1>1, FS_Interval DEF Idx
<1> DEFINE Op(i) == Symbol(input,i)
<1>3. IsFiniteSet({Op(i) : i \in Idx(j - 1)}) BY <1>2, FS_Image, Isa
<1>4. Cardinality(Prefix(input,j - 1)) \in Nat BY <1>3, FS_CardinalityType DEF Prefix
<1>. QED BY <1>4 DEF RankAt

LEMMA ExactAtFirst ==
  ASSUME NEW input, NEW w, NEW n, ExactWritten(input,w,n), NEW j \in Idx(n),
         FirstAt(input,j,Idx(n))
  PROVE w[Symbol(input,j)] = RankAt(input,j)
BY DEF ExactWritten

LEMMA RankStrict ==
  ASSUME NEW n \in Nat, NEW pool, NEW input, Input(n,pool,input), IsFiniteSet(pool),
         NEW i \in Idx(n), NEW j \in Idx(n), i < j, FirstAt(input,i,Idx(n))
  PROVE RankAt(input,i) < RankAt(input,j)
<1>c. i \in Int /\ j \in Int BY DEF Idx
<1>d. \A k \in Idx(i - 1) : k \in Idx(j - 1) BY <1>c DEF Idx
<1>3. Idx(i - 1) \subseteq Idx(j - 1) /\ i \in Idx(j - 1)
  BY <1>c, <1>d DEF Idx
<1>4. Prefix(input,i - 1) \subseteq Prefix(input,j - 1)
      /\ Symbol(input,i) \in Prefix(input,j - 1)
  BY <1>3 DEF Prefix
<1>f. \A k \in Idx(i - 1) : k \in Idx(n) /\ k < i BY <1>c DEF Idx
<1>5. Symbol(input,i) \notin Prefix(input,i - 1)
  BY <1>f DEF FirstAt, Prefix, Symbol, SourceSym
<1>6. IsFiniteSet(Prefix(input,j - 1))
  <2>1. j - 1 \in Nat BY DEF Idx
  <2>2. IsFiniteSet(Idx(j - 1)) BY <2>1, FS_Interval DEF Idx
  <2> DEFINE Op(k) == Symbol(input,k)
  <2>3. IsFiniteSet({Op(k) : k \in Idx(j - 1)}) BY <2>2, FS_Image, Isa
  <2>. QED BY <2>3 DEF Prefix
<1>7. IsFiniteSet(Prefix(input,i - 1)) BY <1>4, <1>6, FS_Subset
<1>8. Cardinality(Prefix(input,i - 1) \cup {Symbol(input,i)}) =
      Cardinality(Prefix(input,i - 1)) + 1 BY <1>5, <1>7, FS_AddElement
<1>9. Cardinality(Prefix(input,i - 1) \cup {Symbol(input,i)}) <=
      Cardinality(Prefix(input,j - 1)) BY <1>4, <1>6, FS_Subset
<1>a. Cardinality(Prefix(input,i - 1)) \in Nat /\ Cardinality(Prefix(input,j - 1)) \in Nat
  BY <1>6, <1>7, FS_CardinalityType
<1>. QED BY <1>8, <1>9, <1>a DEF RankAt

Firsts(n,input,sel) == {j \in Keep(sel) : FirstAt(input,j,Idx(n))}
RetainedIds(n,input,sel) == {RankAt(input,j) : j \in Firsts(n,input,sel)}
Rep(n,input,sel,r) == CHOOSE j \in Firsts(n,input,sel) : RankAt(input,j) = r
Sg(n,input,sel) ==
  [r \in RetainedIds(n,input,sel) |->
    RankAt(Small(input,sel),Pos(sel)[Rep(n,input,sel,r)])]

LEMMA FirstRanks ==
  ASSUME NEW n \in Nat, NEW pool, NEW input, NEW sel, Input(n,pool,input),
         Ordered(n,sel), IsFiniteSet(pool),
         NEW i \in Firsts(n,input,sel), NEW j \in Firsts(n,input,sel)
  PROVE i < j <=> RankAt(input,i) < RankAt(input,j)
<1>1. i \in Idx(n) /\ j \in Idx(n) /\ FirstAt(input,i,Idx(n)) /\ FirstAt(input,j,Idx(n))
  BY DEF Firsts, FirstAt
<1>2. i < j => RankAt(input,i) < RankAt(input,j) BY <1>1, RankStrict
<1>3. j < i => RankAt(input,j) < RankAt(input,i) BY <1>1, RankStrict
<1>4. i \in Nat \ {0} /\ j \in Nat \ {0} BY <1>1 DEF Idx
<1>5. RankAt(input,i) \in Nat /\ RankAt(input,j) \in Nat BY <1>4, RankNat
<1>. QED BY <1>2, <1>3, <1>4, <1>5

LEMMA SgAtFirst ==
  ASSUME NEW n \in Nat, NEW pool, NEW input, NEW sel, Input(n,pool,input),
         Ordered(n,sel), IsFiniteSet(pool), NEW i \in Firsts(n,input,sel)
  PROVE /\ RankAt(input,i) \in DOMAIN Sg(n,input,sel)
        /\ Sg(n,input,sel)[RankAt(input,i)] = RankAt(Small(input,sel),Pos(sel)[i])
<1> DEFINE r == RankAt(input,i)
<1>1. r \in RetainedIds(n,input,sel) BY DEF r, RetainedIds
<1>2. Rep(n,input,sel,r) \in Firsts(n,input,sel) /\ RankAt(input,Rep(n,input,sel,r)) = r
  BY DEF Rep, r
<1>3. Rep(n,input,sel,r) = i
  <2>1. i \in Int /\ Rep(n,input,sel,r) \in Int BY <1>2 DEF Firsts, FirstAt, Idx
  <2>2. ~(i < Rep(n,input,sel,r)) /\ ~(Rep(n,input,sel,r) < i)
    BY <1>2, FirstRanks DEF r
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>3 DEF Sg, r

\* The original rank may exceed 1 when the selector drops a prefix.
LEMMA SgAtFirstRetained ==
  ASSUME NEW n \in Nat, NEW pool, NEW input, NEW sel, Input(n,pool,input),
         Ordered(n,sel), IsFiniteSet(pool), 1 \in DOMAIN sel,
         sel[1] \in Firsts(n,input,sel)
  PROVE /\ RankAt(input,sel[1]) \in DOMAIN Sg(n,input,sel)
        /\ Sg(n,input,sel)[RankAt(input,sel[1])] = 1
<1>1. /\ RankAt(input,sel[1]) \in DOMAIN Sg(n,input,sel)
      /\ Sg(n,input,sel)[RankAt(input,sel[1])] =
           RankAt(Small(input,sel),Pos(sel)[sel[1]])
  BY SgAtFirst
<1>2. Pos(sel)[sel[1]] = 1 BY Position
<1>3. Prefix(Small(input,sel),1 - 1) = {} BY DEF Prefix, Idx
<1>4. RankAt(Small(input,sel),1) = 1 BY <1>3, FS_EmptySet DEF RankAt
<1>. QED BY <1>1, <1>2, <1>4

LEMMA SmallFirst ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, NEW input, NEW sel, Input(n,pool,input),
         Ordered(n,sel), DOMAIN sel = Idx(m), NEW i \in Firsts(n,input,sel)
  PROVE FirstAt(Small(input,sel),Pos(sel)[i],Idx(m))
<1>1. i \in Keep(sel) /\ FirstAt(input,i,Idx(n)) BY DEF Firsts
<1>2. Keep(sel) \subseteq Idx(n) BY DEF Ordered, Keep
<1>3. FirstAt(input,i,Keep(sel)) BY <1>1, <1>2 DEF FirstAt
<1>4. Pos(sel)[i] \in DOMAIN sel /\ sel[Pos(sel)[i]] = i BY <1>1, Position
<1>. QED BY <1>3, <1>4, FirstKept

LEMMA SgOrder ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, NEW input, NEW sel, Input(n,pool,input),
         Ordered(n,sel), DOMAIN sel = Idx(m), IsFiniteSet(pool),
         NEW r \in RetainedIds(n,input,sel), NEW t \in RetainedIds(n,input,sel), r < t
  PROVE Sg(n,input,sel)[r] < Sg(n,input,sel)[t]
<1>1. PICK i \in Firsts(n,input,sel) : r = RankAt(input,i) BY DEF RetainedIds
<1>2. PICK j \in Firsts(n,input,sel) : t = RankAt(input,j) BY DEF RetainedIds
<1>3. i < j BY <1>1, <1>2, FirstRanks
<1>4. i \in Keep(sel) /\ j \in Keep(sel) BY <1>1, <1>2 DEF Firsts
<1>5. /\ Pos(sel)[i] \in Idx(m) /\ Pos(sel)[j] \in Idx(m)
       /\ Pos(sel)[i] < Pos(sel)[j] BY <1>3, <1>4, Position
<1>6. Input(m,pool,Small(input,sel)) BY ExactInput
<1>7. FirstAt(Small(input,sel),Pos(sel)[i],Idx(m)) BY <1>1, SmallFirst
<1>8. RankAt(Small(input,sel),Pos(sel)[i]) < RankAt(Small(input,sel),Pos(sel)[j])
  BY <1>5, <1>6, <1>7, RankStrict
<1>. QED BY <1>1, <1>2, <1>8, SgAtFirst

\* The maps need only cover the written cuts at the two current slots.
LEMMA WrittenCutAlignment ==
  ASSUME NEW n \in Nat, NEW input, NEW sel, NEW j \in Keep(sel),
         NEW bw, NEW sw, ExactWritten(input,bw,j),
         ExactWritten(Small(input,sel),sw,Pos(sel)[j]),
         Ordered(n,sel), FirstClosed(n,input,sel),
         \E m \in Nat : \E pool : Input(n,pool,input) /\ DOMAIN sel = Idx(m) /\ IsFiniteSet(pool)
  PROVE /\ bw[Symbol(input,j)] \in DOMAIN Sg(n,input,sel)
        /\ sw[Symbol(Small(input,sel),Pos(sel)[j])] = Sg(n,input,sel)[bw[Symbol(input,j)]]
<1> DEFINE si == Small(input,sel)
           p == Pos(sel)
<1>m. PICK m \in Nat : \E pool : Input(n,pool,input) /\ DOMAIN sel = Idx(m) /\ IsFiniteSet(pool)
  OBVIOUS
<1>pool. PICK pool : Input(n,pool,input) /\ DOMAIN sel = Idx(m) /\ IsFiniteSet(pool) BY <1>m
<1>1. PICK i \in Keep(sel) : i <= j /\ Desc(input,i) = Desc(input,j)
       /\ FirstAt(input,i,Idx(n)) BY DEF FirstClosed
<1>2. i \in Firsts(n,input,sel) BY <1>1 DEF Firsts
<1>3. /\ i \in Idx(j) /\ Idx(j) \subseteq Idx(n)
       /\ p[i] \in Idx(p[j]) /\ Idx(p[j]) \subseteq Idx(m)
  <2>1. i \in Idx(n) /\ j \in Idx(n) BY <1>1 DEF Ordered, Keep
  <2>2. p[i] \in Idx(m) /\ p[j] \in Idx(m) /\ p[i] <= p[j]
    <3>1. p[i] \in DOMAIN sel /\ p[j] \in DOMAIN sel BY <1>1, Position DEF p
    <3>2. i < j => p[i] < p[j] BY <1>1, Position DEF p
    <3>. QED BY <1>pool, <1>1, <2>1, <3>1, <3>2 DEF Idx
  <2>. QED BY <1>1, <2>1, <2>2 DEF Idx
<1>4. FirstAt(si,p[i],Idx(m)) BY <1>pool, <1>2, SmallFirst DEF si,p
<1>5. /\ FirstAt(input,i,Idx(j)) /\ FirstAt(si,p[i],Idx(p[j]))
  BY <1>1, <1>3, <1>4 DEF FirstAt
<1>6. si[Slot(p[i])] = input[Slot(i)]
  <2>1. p[i] \in DOMAIN sel /\ sel[p[i]] = i BY <1>1, Position DEF p
  <2>. QED BY <2>1 DEF si, Small, Slot
<1>7. Symbol(si,p[i]) = Symbol(input,i) /\ Symbol(input,i) = Symbol(input,j)
  BY <1>1, <1>6 DEF Symbol, Desc
<1>8. /\ bw[Symbol(input,i)] = RankAt(input,i)
       /\ sw[Symbol(si,p[i])] = RankAt(si,p[i])
  BY <1>3, <1>5, ExactAtFirst DEF si,p
<1>9. /\ RankAt(input,i) \in DOMAIN Sg(n,input,sel)
       /\ Sg(n,input,sel)[RankAt(input,i)] = RankAt(si,p[i])
  BY <1>pool, <1>2, SgAtFirst DEF si,p
<1>a. si[Slot(p[j])] = input[Slot(j)]
  <2>1. p[j] \in DOMAIN sel /\ sel[p[j]] = j BY Position DEF p
  <2>. QED BY <2>1 DEF si, Small, Slot
<1>b. Symbol(si,p[j]) = Symbol(input,j) BY <1>a DEF Symbol, Desc
<1>. QED BY <1>7, <1>8, <1>9, <1>b DEF si,p

\* Both exact interfaces are premises. No step matching or run existence.
THEOREM WrittenAlignment ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, NEW input, NEW sel, Input(n,pool,input),
         Ordered(n,sel), DOMAIN sel = Idx(m), IsFiniteSet(pool),
         FirstClosed(n,input,sel), NEW bw, NEW sw,
         ExactWritten(input,bw,n), ExactWritten(Small(input,sel),sw,m),
         NEW j \in Keep(sel)
  PROVE /\ Symbol(input,j) \in DOMAIN bw \cap DOMAIN sw
        /\ bw[Symbol(input,j)] \in DOMAIN Sg(n,input,sel)
        /\ sw[Symbol(input,j)] = Sg(n,input,sel)[bw[Symbol(input,j)]]
<1>1. PICK i \in Keep(sel) : i <= j /\ Desc(input,i) = Desc(input,j)
      /\ FirstAt(input,i,Idx(n)) BY DEF FirstClosed
<1>2. i \in Firsts(n,input,sel) /\ i \in Idx(n)
  BY <1>1 DEF Firsts, FirstAt
<1>3. Pos(sel)[i] \in Idx(m) BY <1>1, Position
<1>4. FirstAt(Small(input,sel),Pos(sel)[i],Idx(m)) BY <1>2, SmallFirst
<1>a. Pos(sel)[i] \in DOMAIN sel /\ sel[Pos(sel)[i]] = i BY <1>1, Position
<1>5. Small(input,sel)[Slot(Pos(sel)[i])] = input[Slot(i)] BY <1>a DEF Small, Slot
<1>6. Symbol(Small(input,sel),Pos(sel)[i]) = Symbol(input,i)
      /\ Symbol(input,i) = Symbol(input,j) BY <1>1, <1>5 DEF Symbol, Desc
<1>7. Symbol(input,i) \in Prefix(input,n)
      /\ Symbol(Small(input,sel),Pos(sel)[i]) \in Prefix(Small(input,sel),m)
  BY <1>2, <1>3 DEF Prefix
<1>8. /\ bw[Symbol(input,i)] = RankAt(input,i)
       /\ sw[Symbol(Small(input,sel),Pos(sel)[i])] = RankAt(Small(input,sel),Pos(sel)[i])
  BY <1>1, <1>2, <1>3, <1>4, ExactAtFirst
<1>9. /\ RankAt(input,i) \in DOMAIN Sg(n,input,sel)
       /\ Sg(n,input,sel)[RankAt(input,i)] = RankAt(Small(input,sel),Pos(sel)[i])
  BY <1>2, SgAtFirst
<1>. QED BY <1>6, <1>7, <1>8, <1>9 DEF ExactWritten
====
