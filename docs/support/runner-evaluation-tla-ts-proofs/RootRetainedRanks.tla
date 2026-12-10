---- MODULE RootRetainedRanks ----
EXTENDS Integers, TLAPS
LOCAL D == INSTANCE RootOrdinalDeletion
LOCAL E == INSTANCE RootIdExtension

\* Existing H ID domain, not a reduction of a larger domain.
Ids == {0,1,2,3}
Root == 0

LEMMA IDReflectsDescription ==
  ASSUME NEW n \in Nat, NEW pool, D!IsFiniteSet(pool),
         NEW input, D!Input(n,pool,input), NEW w, D!ExactWritten(input,w,n),
         NEW i \in D!Idx(n), NEW j \in D!Idx(n),
         w[D!Symbol(input,i)] = w[D!Symbol(input,j)]
  PROVE D!Desc(input,i) = D!Desc(input,j)
<1>1. D!Symbol(input,i) \in DOMAIN w /\ D!Symbol(input,j) \in DOMAIN w
  BY DEF D!ExactWritten, D!Prefix
<1>2. PICK a \in D!Idx(n) : D!Symbol(input,a) = D!Symbol(input,i)
       /\ D!FirstAt(input,a,D!Idx(n)) BY <1>1 DEF D!ExactWritten
<1>3. PICK b \in D!Idx(n) : D!Symbol(input,b) = D!Symbol(input,j)
       /\ D!FirstAt(input,b,D!Idx(n)) BY <1>1 DEF D!ExactWritten
<1>4. D!RankAt(input,a) = D!RankAt(input,b) BY <1>2, <1>3, D!ExactAtFirst
<1>5. ~(a < b) /\ ~(b < a) BY <1>2, <1>3, <1>4, D!RankStrict
<1>6. a = b BY <1>5, <1>2, <1>3 DEF D!Idx
<1>. QED BY <1>2, <1>3, <1>6 DEF D!Symbol, D!SourceSym

\* The row snapshots supply exact written maps. Supply their live ID ranges
\* separately; this lemma does not infer those ranges from the pool bound.
LEMMA ExtendRanks ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, D!IsFiniteSet(pool),
         NEW input, NEW sel, D!Input(n,pool,input), D!Ordered(n,sel), DOMAIN sel = D!Idx(m),
         NEW bw, NEW sw, D!ExactWritten(input,bw,n),
         D!ExactWritten(D!Small(input,sel),sw,m),
         \A x \in DOMAIN bw : bw[x] \in Ids \ {Root},
         \A x \in DOMAIN sw : sw[x] \in Ids \ {Root}
  PROVE \E g : E!InjOn(g,Ids,Ids) /\ g[Root] = Root /\
              \A r \in DOMAIN D!Sg(n,input,sel) : g[r] = D!Sg(n,input,sel)[r]
<1> DEFINE dom == D!RetainedIds(n,input,sel)
           h == D!Sg(n,input,sel)
           si == D!Small(input,sel)
<1>1. D!Input(m,pool,si) BY D!ExactInput DEF si
<1>2. ASSUME NEW r \in dom PROVE r \in Ids \ {Root} /\ h[r] \in Ids \ {Root}
  <2>1. PICK j \in D!Firsts(n,input,sel) : r = D!RankAt(input,j)
     BY <1>2 DEF dom, D!RetainedIds
  <2>2. j \in D!Idx(n) /\ j \in D!Keep(sel) /\ D!FirstAt(input,j,D!Idx(n))
     BY <2>1 DEF D!Firsts, D!FirstAt
  <2>3. D!Pos(sel)[j] \in D!Idx(m) BY <2>2, D!Position
  <2>4. D!FirstAt(si,D!Pos(sel)[j],D!Idx(m)) BY <2>1, D!SmallFirst DEF si
  <2>5. h[r] = D!RankAt(si,D!Pos(sel)[j]) BY <2>1, D!SgAtFirst DEF h, si
  <2>6. D!Symbol(input,j) \in DOMAIN bw /\ D!Symbol(si,D!Pos(sel)[j]) \in DOMAIN sw
    BY <2>2, <2>3 DEF si, D!ExactWritten, D!Prefix
  <2>7. /\ bw[D!Symbol(input,j)] = r
        /\ sw[D!Symbol(si,D!Pos(sel)[j])] = h[r]
    BY <2>1, <2>2, <2>3, <2>4, <2>5, D!ExactAtFirst DEF si
  <2>. QED BY <2>6, <2>7
<1>3. \A r,t \in dom : h[r] = h[t] => r = t
  <2>1. ASSUME NEW r \in dom, NEW t \in dom, h[r] = h[t] PROVE r = t
    <3>1. ~(r < t) /\ ~(t < r) BY <2>1, D!SgOrder DEF h, dom
    <3>. QED BY <2>1, <3>1, <1>2 DEF Ids, Root
  <2>. QED BY <2>1
<1>4. DOMAIN h = dom /\ E!InjOn(h,dom,Ids \ {Root})
  BY <1>2, <1>3 DEF E!InjOn, h, D!Sg, dom
<1>5. dom \subseteq {1,2,3} /\ E!InjOn(h,dom,{1,2,3})
  BY <1>2, <1>4 DEF Ids, Root
<1>6. PICK g : E!InjOn(g,{0,1,2,3},{0,1,2,3}) /\ g[0] = 0 /\
               \A r \in dom : g[r] = h[r]
  BY <1>5, E!ExtendHIds
<1>. QED BY <1>4, <1>6 DEF Ids, Root, h

\* Description-based first closure also holds when keys are written IDs.
LEMMA FirstClosedIds ==
  ASSUME NEW n \in Nat, NEW pool, D!IsFiniteSet(pool),
         NEW input, D!Input(n,pool,input), NEW w, D!ExactWritten(input,w,n),
         NEW sel, D!Ordered(n,sel), D!FirstClosed(n,input,sel),
         NEW j \in D!Idx(n),
         w[D!Symbol(input,j)] \in {w[D!Symbol(input,i)] : i \in D!Keep(sel)}
  PROVE \E k \in D!Keep(sel) : k <= j /\
            w[D!Symbol(input,k)] = w[D!Symbol(input,j)]
<1>1. PICK i \in D!Keep(sel) : w[D!Symbol(input,i)] = w[D!Symbol(input,j)] OBVIOUS
<1>2. i \in D!Idx(n) BY <1>1 DEF D!Ordered, D!Keep
<1>3. D!Desc(input,i) = D!Desc(input,j) BY <1>1, <1>2, IDReflectsDescription
<1>4. PICK k \in D!Keep(sel) : k <= i /\ D!Desc(input,k) = D!Desc(input,i)
       /\ D!FirstAt(input,k,D!Idx(n)) BY <1>1 DEF D!FirstClosed
<1>5. k \in D!Idx(n) /\ k <= j BY <1>3, <1>4 DEF D!Idx, D!FirstAt
<1>6. D!Symbol(input,k) = D!Symbol(input,j) BY <1>3, <1>4 DEF D!Symbol
<1>. QED BY <1>4, <1>5, <1>6
====
