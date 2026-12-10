---- MODULE RootOrdinalStatic ----
EXTENDS RootRetainedRanks

\* Static shape of a completed Family H snapshot. No Q60 cutoff is used.
OrdinalRow(input,w,n,row) ==
  /\ DOMAIN row = Idx(n)
  /\ ExactWritten(input,w,n)
  /\ \A j \in Idx(n) : row[j] = <<Slot(j), <<"$", w[Symbol(input,j)]>>>>

MapIds(w) == \A s \in DOMAIN w : w[s] \in {1,2,3}

\* Instantiate the two snapshots at supplied parse states. No paired
\* behavior, schedule, or full RowP is constructed.
THEOREM KeptParseRefs ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, NEW input, NEW sel,
         Input(n,pool,input), Ordered(n,sel), DOMAIN sel = Idx(m),
         IsFiniteSet(pool), FirstClosed(n,input,sel),
         NEW bw, NEW sw, NEW br, NEW sr,
         OrdinalRow(input,bw,n,br), OrdinalRow(Small(input,sel),sw,m,sr),
         NEW j \in Keep(sel)
  PROVE /\ br[j][2][2] \in DOMAIN Sg(n,input,sel)
        /\ sr[Pos(sel)[j]] =
             <<Slot(Pos(sel)[j]), <<"$", Sg(n,input,sel)[br[j][2][2]]>>>>
<1>1. j \in Idx(n) BY DEF Keep, Ordered
<1>2. Pos(sel)[j] \in DOMAIN sel BY Position
<1>a. Symbol(Small(input,sel),Pos(sel)[j]) = Symbol(input,j)
  <2>1. sel[Pos(sel)[j]] = j BY Position
  <2>2. Small(input,sel)[Slot(Pos(sel)[j])] = input[Slot(j)]
    BY <1>2, <2>1 DEF Small, Slot
  <2>. QED BY <2>2 DEF Symbol, Desc
<1>3. /\ Symbol(input,j) \in DOMAIN bw \cap DOMAIN sw
      /\ bw[Symbol(input,j)] \in DOMAIN Sg(n,input,sel)
      /\ sw[Symbol(input,j)] = Sg(n,input,sel)[bw[Symbol(input,j)]]
  <2>1. ExactWritten(input,bw,n) /\ ExactWritten(Small(input,sel),sw,m)
    BY DEF OrdinalRow
  <2>. QED BY <2>1, WrittenAlignment
<1>4. br[j][2][2] = bw[Symbol(input,j)] BY <1>1 DEF OrdinalRow
<1>5. sr[Pos(sel)[j]] =
      <<Slot(Pos(sel)[j]), <<"$", sw[Symbol(input,j)]>>>>
  BY <1>2, <1>a DEF OrdinalRow
<1>. QED BY <1>3, <1>4, <1>5

LEMMA ExtendRowMap ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, IsFiniteSet(pool),
         NEW input, NEW sel, Input(n,pool,input), Ordered(n,sel), DOMAIN sel = Idx(m),
         FirstClosed(n,input,sel), NEW bw, NEW sw, NEW br, NEW sr,
         OrdinalRow(input,bw,n,br), OrdinalRow(Small(input,sel),sw,m,sr), MapIds(bw), MapIds(sw)
  PROVE \E g : g \in [RankIds -> RankIds] /\ g[0] = 0 /\
          (\A i,j \in RankIds : i # j => g[i] # g[j]) /\
          \A j \in Keep(sel) :
            sr[Pos(sel)[j]] = <<Slot(Pos(sel)[j]), <<"$", g[br[j][2][2]]>>>>
<1>1. ExactWritten(input,bw,n) /\ ExactWritten(Small(input,sel),sw,m)
  BY DEF OrdinalRow
<1>2. \A x \in DOMAIN bw : bw[x] \in RankIds \ {RankRoot}
  BY DEF MapIds, RankIds, RankRoot
<1>3. \A x \in DOMAIN sw : sw[x] \in RankIds \ {RankRoot}
  BY DEF MapIds, RankIds, RankRoot
<1>4. PICK g : E!InjOn(g,RankIds,RankIds) /\ g[RankRoot] = RankRoot /\
        \A r \in DOMAIN Sg(n,input,sel) : g[r] = Sg(n,input,sel)[r]
  BY <1>1, <1>2, <1>3, ExtendRanks
<1>5. g \in [RankIds -> RankIds] /\ g[0] = 0 /\ \A i,j \in RankIds : i # j => g[i] # g[j]
  BY <1>4 DEF E!InjOn, RankRoot
<1>6. ASSUME NEW j \in Keep(sel)
      PROVE sr[Pos(sel)[j]] = <<Slot(Pos(sel)[j]), <<"$", g[br[j][2][2]]>>>>
  <2>1. /\ br[j][2][2] \in DOMAIN Sg(n,input,sel)
        /\ sr[Pos(sel)[j]] =
             <<Slot(Pos(sel)[j]), <<"$", Sg(n,input,sel)[br[j][2][2]]>>>>
    BY KeptParseRefs
  <2>. QED BY <1>4, <2>1
<1>. QED BY <1>5, <1>6

LEMMA OrdinalRowKeys ==
  ASSUME NEW n, NEW input, NEW w, NEW row, OrdinalRow(input,w,n,row)
  PROVE \A j \in Idx(n) :
    /\ Symbol(input,j) \in DOMAIN w
    /\ row[j][1] = Slot(j) /\ row[j][2][1] = "$"
    /\ row[j][2][2] = w[Symbol(input,j)]
<1>1. \A j \in Idx(n) : Symbol(input,j) \in DOMAIN w
  BY DEF OrdinalRow, ExactWritten, Prefix
<1>. QED BY <1>1 DEF OrdinalRow

LEMMA OrdinalRowK2 ==
  ASSUME NEW n \in Nat, NEW pool, IsFiniteSet(pool), NEW input, Input(n,pool,input),
         NEW sel, Ordered(n,sel), FirstClosed(n,input,sel),
         NEW w, NEW row, OrdinalRow(input,w,n,row)
  PROVE \A j \in Idx(n) :
    row[j][2][2] \in {row[i][2][2] : i \in Keep(sel)} =>
      \E i \in Keep(sel) : i <= j /\ row[i][2][2] = row[j][2][2]
<1>1. ExactWritten(input,w,n) BY DEF OrdinalRow
<1>2. Keep(sel) \subseteq Idx(n) BY DEF Ordered, Keep
<1>3. \A i \in Idx(n) : row[i][2][2] = w[Symbol(input,i)] BY OrdinalRowKeys
<1>4. ASSUME NEW j \in Idx(n), row[j][2][2] \in {row[i][2][2] : i \in Keep(sel)}
      PROVE \E i \in Keep(sel) : i <= j /\ row[i][2][2] = row[j][2][2]
  <2>0. PICK a \in Keep(sel) : row[a][2][2] = row[j][2][2]
    BY <1>4
  <2>1. w[Symbol(input,j)] \in {w[Symbol(input,i)] : i \in Keep(sel)}
    BY <1>2, <1>3, <2>0
  <2>2. PICK i \in Keep(sel) : i <= j /\ w[Symbol(input,i)] = w[Symbol(input,j)]
    BY <1>1, <2>1, FirstClosedIds
  <2>. QED BY <1>2, <1>3, <2>2
<1>. QED BY <1>4
====
