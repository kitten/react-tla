---- MODULE RootRetainedRanks ----
EXTENDS RootOrdinalDeletion
E == INSTANCE RootIdExtension

\* Existing H ID domain, not a reduction of a larger domain.
RankIds == {0,1,2,3}
RankRoot == 0

LEMMA IDReflectsDescription ==
  ASSUME NEW n \in Nat, NEW pool, IsFiniteSet(pool),
         NEW input, Input(n,pool,input), NEW w, ExactWritten(input,w,n),
         NEW i \in Idx(n), NEW j \in Idx(n),
         w[Symbol(input,i)] = w[Symbol(input,j)]
  PROVE Desc(input,i) = Desc(input,j)
<1>1. Symbol(input,i) \in DOMAIN w /\ Symbol(input,j) \in DOMAIN w
  BY DEF ExactWritten, Prefix
<1>2. PICK a \in Idx(n) : Symbol(input,a) = Symbol(input,i)
       /\ FirstAt(input,a,Idx(n)) BY <1>1 DEF ExactWritten
<1>3. PICK b \in Idx(n) : Symbol(input,b) = Symbol(input,j)
       /\ FirstAt(input,b,Idx(n)) BY <1>1 DEF ExactWritten
<1>4. RankAt(input,a) = RankAt(input,b) BY <1>2, <1>3, ExactAtFirst
<1>5. ~(a < b) /\ ~(b < a) BY <1>2, <1>3, <1>4, RankStrict
<1>6. a = b BY <1>5, <1>2, <1>3 DEF Idx
<1>. QED BY <1>2, <1>3, <1>6 DEF Symbol, SourceSym

\* The row snapshots supply exact written maps. Supply their live ID ranges
\* separately; this lemma does not infer those ranges from the pool bound.
LEMMA ExtendRanks ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, IsFiniteSet(pool),
         NEW input, NEW sel, Input(n,pool,input), Ordered(n,sel), DOMAIN sel = Idx(m),
         NEW bw, NEW sw, ExactWritten(input,bw,n),
         ExactWritten(Small(input,sel),sw,m),
         \A x \in DOMAIN bw : bw[x] \in RankIds \ {RankRoot},
         \A x \in DOMAIN sw : sw[x] \in RankIds \ {RankRoot}
  PROVE \E g : E!InjOn(g,RankIds,RankIds) /\ g[RankRoot] = RankRoot /\
              \A r \in DOMAIN Sg(n,input,sel) : g[r] = Sg(n,input,sel)[r]
<1> DEFINE dom == RetainedIds(n,input,sel)
           h == Sg(n,input,sel)
           si == Small(input,sel)
<1>1. Input(m,pool,si) BY ExactInput DEF si
<1>2. ASSUME NEW r \in dom PROVE r \in RankIds \ {RankRoot} /\ h[r] \in RankIds \ {RankRoot}
  <2>1. PICK j \in Firsts(n,input,sel) : r = RankAt(input,j)
     BY <1>2 DEF dom, RetainedIds
  <2>2. j \in Idx(n) /\ j \in Keep(sel) /\ FirstAt(input,j,Idx(n))
     BY <2>1 DEF Firsts, FirstAt
  <2>3. Pos(sel)[j] \in Idx(m) BY <2>2, Position
  <2>4. FirstAt(si,Pos(sel)[j],Idx(m)) BY <2>1, SmallFirst DEF si
  <2>5. h[r] = RankAt(si,Pos(sel)[j]) BY <2>1, SgAtFirst DEF h, si
  <2>6. Symbol(input,j) \in DOMAIN bw /\ Symbol(si,Pos(sel)[j]) \in DOMAIN sw
    BY <2>2, <2>3 DEF si, ExactWritten, Prefix
  <2>7. /\ bw[Symbol(input,j)] = r
        /\ sw[Symbol(si,Pos(sel)[j])] = h[r]
    BY <2>1, <2>2, <2>3, <2>4, <2>5, ExactAtFirst DEF si
  <2>. QED BY <2>6, <2>7
<1>3. \A r,t \in dom : h[r] = h[t] => r = t
  <2>1. ASSUME NEW r \in dom, NEW t \in dom, h[r] = h[t] PROVE r = t
    <3>1. ~(r < t) /\ ~(t < r) BY <2>1, SgOrder DEF h, dom
    <3>. QED BY <2>1, <3>1, <1>2 DEF RankIds, RankRoot
  <2>. QED BY <2>1
<1>4. DOMAIN h = dom /\ E!InjOn(h,dom,RankIds \ {RankRoot})
  BY <1>2, <1>3 DEF E!InjOn, h, Sg, dom
<1>5. dom \subseteq {1,2,3} /\ E!InjOn(h,dom,{1,2,3})
  BY <1>2, <1>4 DEF RankIds, RankRoot
<1>6. PICK g : E!InjOn(g,{0,1,2,3},{0,1,2,3}) /\ g[0] = 0 /\
               \A r \in dom : g[r] = h[r]
  BY <1>5, E!ExtendHIds
<1>. QED BY <1>4, <1>6 DEF RankIds, RankRoot, h

\* Description-based first closure also holds when keys are written IDs.
LEMMA FirstClosedIds ==
  ASSUME NEW n \in Nat, NEW pool, IsFiniteSet(pool),
         NEW input, Input(n,pool,input), NEW w, ExactWritten(input,w,n),
         NEW sel, Ordered(n,sel), FirstClosed(n,input,sel),
         NEW j \in Idx(n),
         w[Symbol(input,j)] \in {w[Symbol(input,i)] : i \in Keep(sel)}
  PROVE \E k \in Keep(sel) : k <= j /\
            w[Symbol(input,k)] = w[Symbol(input,j)]
<1>1. PICK i \in Keep(sel) : w[Symbol(input,i)] = w[Symbol(input,j)] OBVIOUS
<1>2. i \in Idx(n) BY <1>1 DEF Ordered, Keep
<1>3. Desc(input,i) = Desc(input,j) BY <1>1, <1>2, IDReflectsDescription
<1>4. PICK k \in Keep(sel) : k <= i /\ Desc(input,k) = Desc(input,i)
       /\ FirstAt(input,k,Idx(n)) BY <1>1 DEF FirstClosed
<1>5. k \in Idx(n) /\ k <= j BY <1>3, <1>4 DEF Idx, FirstAt
<1>6. Symbol(input,k) = Symbol(input,j) BY <1>3, <1>4 DEF Symbol
<1>. QED BY <1>4, <1>5, <1>6
====
