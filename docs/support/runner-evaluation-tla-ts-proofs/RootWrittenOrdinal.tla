---- MODULE RootWrittenOrdinal ----
EXTENDS RootOccurrenceIds
LOCAL D == INSTANCE RootOrdinalDeletion

\* Use the live run's FiniteSets instance. The set being counted is
\* exactly the pure deletion prefix; no imported cardinality equality
\* is needed in this one-run statement.
WrittenRank(input,j) == 1 + Cardinality(D!Prefix(input,j - 1))
WrittenAt(input,w,n) ==
  /\ DOMAIN w = D!Prefix(input,n)
  /\ \A s \in DOMAIN w : \E j \in D!Idx(n) : D!Symbol(input,j) = s
                                         /\ D!FirstAt(input,j,D!Idx(n))
  /\ \A j \in D!Idx(n) : D!FirstAt(input,j,D!Idx(n)) =>
                           w[D!Symbol(input,j)] = WrittenRank(input,j)

\* One run, at its own cut. In particular Cut = NF is the completed
\* occurrence prefix needed for the full-input deletion theorem.
LEMMA WrittenInterface ==
  ASSUME CP, OccurrenceIds, NEW n \in Nat, Cut = n, n \in 0 .. NF
  PROVE WrittenAt(in,ws,n)
<1>1. \A j \in 1 .. NF : A!Order[j] = D!Slot(j)
  BY DEF A!Order, D!Slot, CP
<1>2. \A j \in 1 .. NF : At(j) = D!Symbol(in,j)
  BY <1>1 DEF At, SourceSym, C!B!Sym, D!Symbol, D!SourceSym, D!Desc
<1>3. ASSUME NEW k \in 0 .. n PROVE Prefix(k) = D!Prefix(in,k)
  <2>1. NF \in Int /\ k \in Int BY <1>3 DEF CP
  <2>2. \A j \in 1 .. k : j \in 1 .. NF BY <2>1
  <2>3. \A j \in 1 .. k : At(j) = D!Symbol(in,j) BY <1>2, <2>2
  <2>. QED BY <2>3 DEF Prefix, D!Prefix, D!Idx
<1>4. ASSUME NEW j \in 1 .. n
      PROVE /\ First(j) <=> D!FirstAt(in,j,D!Idx(n))
            /\ Ordinal(j) = WrittenRank(in,j)
  <2>0. j \in Int /\ NF \in Int BY <1>4 DEF CP
  <2>a. \A i \in 1 .. (j - 1) : i \in 1 .. n /\ i < j BY <2>0
  <2>b. \A i \in 1 .. n : i < j => i \in 1 .. (j - 1) BY <2>0
  <2>1. j \in 1 .. NF /\ j - 1 \in 0 .. n /\ (1 .. (j - 1)) = {i \in 1 .. n : i < j}
    BY <1>4, <2>0, <2>a, <2>b
  <2>2. Prefix(j - 1) = D!Prefix(in,j - 1) BY <1>3, <2>1
  <2>3. D!Symbol(in,j) \notin D!Prefix(in,j - 1) <=>
        \A i \in 1 .. n : i < j => D!Desc(in,i) # D!Desc(in,j)
    BY <2>1 DEF D!Prefix, D!Idx, D!Symbol, D!SourceSym
  <2>4. At(j) = D!Symbol(in,j) BY <1>2, <2>1
  <2>5. First(j) <=> D!FirstAt(in,j,D!Idx(n))
    BY <2>2, <2>3, <2>4 DEF First, D!FirstAt, D!Idx
  <2>6. Ordinal(j) = WrittenRank(in,j) BY <2>2 DEF Ordinal, WrittenRank
  <2>. QED BY <2>5, <2>6
<1>5. Exact(ws,n) BY DEF OccurrenceIds
<1>6. n \in 0 .. n BY <1>5
<1>7. DOMAIN ws = D!Prefix(in,n) BY <1>3, <1>5, <1>6 DEF Exact
<1>8. \A j \in 1 .. n : At(j) = D!Symbol(in,j)
  <2>1. NF \in Int BY DEF CP
  <2>2. \A j \in 1 .. n : j \in 1 .. NF BY <2>1
  <2>. QED BY <1>2, <2>2
<1>9. \A s \in DOMAIN ws :
    \E j \in D!Idx(n) : D!Symbol(in,j) = s /\ D!FirstAt(in,j,D!Idx(n))
  BY <1>4, <1>5, <1>8 DEF Exact, D!Idx
<1>a. \A j \in D!Idx(n) :
    D!FirstAt(in,j,D!Idx(n)) => ws[D!Symbol(in,j)] = WrittenRank(in,j)
  BY <1>4, <1>5, <1>8 DEF Exact, D!Idx
<1>. QED BY <1>7, <1>9, <1>a DEF WrittenAt

THEOREM LiveWrittenInterface ==
  ASSUME CP
  PROVE Spec => [](Cut = NF => WrittenAt(in,ws,NF))
<1>1. Spec => []OccurrenceIds BY LiveOccurrenceIds
<1>2. OccurrenceIds /\ Cut = NF => WrittenAt(in,ws,NF)
  BY WrittenInterface DEF CP
<1>. QED BY <1>1, <1>2, PTL
LEMMA CardinalityInstance ==
  ASSUME NEW S
  PROVE D!Cardinality(S) = Cardinality(S)
BY DEF D!Cardinality, Cardinality

LEMMA WrittenRankExact ==
  ASSUME NEW input, NEW j
  PROVE WrittenRank(input,j) = D!RankAt(input,j)
BY CardinalityInstance DEF WrittenRank, D!RankAt

THEOREM WrittenAtExact ==
  ASSUME NEW input, NEW w, NEW n, WrittenAt(input,w,n)
  PROVE D!ExactWritten(input,w,n)
<1>1. \A j \in D!Idx(n) : w[D!Symbol(input,j)] = WrittenRank(input,j)
                           => w[D!Symbol(input,j)] = D!RankAt(input,j)
  BY WrittenRankExact
<1>. QED BY <1>1 DEF WrittenAt, D!ExactWritten

THEOREM LiveExactWritten ==
  ASSUME CP
  PROVE Spec => [](Cut = NF => D!ExactWritten(in,ws,NF))
<1>1. WrittenAt(in,ws,NF) => D!ExactWritten(in,ws,NF) BY WrittenAtExact
<1>. QED BY LiveWrittenInterface, <1>1, PTL

\* Static sg alignment once both maps cover their full inputs.
\* Does not construct a paired run or establish RowP, K3/K4 or Q62.
THEOREM FullWrittenAlignment ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, NEW input, NEW sel,
         D!Input(n,pool,input), D!Ordered(n,sel), DOMAIN sel = D!Idx(m),
         D!IsFiniteSet(pool), D!FirstClosed(n,input,sel),
         NEW bw, NEW sw, WrittenAt(input,bw,n), WrittenAt(D!Small(input,sel),sw,m),
         NEW j \in D!Keep(sel)
  PROVE /\ D!Symbol(input,j) \in DOMAIN bw \cap DOMAIN sw
        /\ bw[D!Symbol(input,j)] \in DOMAIN D!Sg(n,input,sel)
        /\ sw[D!Symbol(input,j)] = D!Sg(n,input,sel)[bw[D!Symbol(input,j)]]
<1>1. D!ExactWritten(input,bw,n) BY WrittenAtExact
<1>2. D!ExactWritten(D!Small(input,sel),sw,m) BY WrittenAtExact
<1>. QED BY <1>1, <1>2, D!WrittenAlignment
====
