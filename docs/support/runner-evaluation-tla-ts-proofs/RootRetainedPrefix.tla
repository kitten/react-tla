---- MODULE RootRetainedPrefix ----
EXTENDS RootWrittenOrdinal

\* k and l count the next slots, not the written-map cuts. In particular
\* a token about to be stored at k is not yet in the completed prefix.
CompletedSlots(k) == {Ord!Slot(j) : j \in 1 .. (k - 1)}
Completed(k,t) ==
  /\ {e[1] : e \in t} = CompletedSlots(k)
  /\ \A e \in t : e = <<e[1], C!B!ById(e[2][2])>>
  /\ \A e,f \in t : e[1] = f[1] => e = f

KeptTokens(sel,t) == {e \in t : e[1] \in {Ord!Slot(j) : j \in Ord!Keep(sel)}}
Renamed(sel,g,t) ==
  {<<Ord!Slot(Ord!Pos(sel)[e[1][2]]), C!B!ById(g[e[2][2]])>> : e \in t}

\* The small boundary is supplied as <<input, cursor, resolved tokens>>.
\* No allocator or queue relation is implied by these token projections.
RetainedPrefix(n,input,sel,k,t,small) ==
  LET g == Ord!Sg(n,input,sel) IN
  /\ k \in Nat \ {0} /\ small[2] \in Nat \ {0}
  /\ small[1] = Ord!Small(input,sel)
  /\ {a \in DOMAIN sel : sel[a] < k} = 1 .. (small[2] - 1)
  /\ Completed(k,t) /\ Completed(small[2],small[3])
  /\ \A e \in KeptTokens(sel,t) : e[2][2] \in DOMAIN g
  /\ small[3] = Renamed(sel,g,KeptTokens(sel,t))

LEMMA RemovedKeeps ==
  ASSUME NEW n, NEW sel, Ord!Ordered(n,sel), NEW k \in Nat, NEW t, NEW x, k \notin Ord!Keep(sel)
  PROVE /\ {a \in DOMAIN sel : sel[a] < k + 1} =
            {a \in DOMAIN sel : sel[a] < k}
        /\ KeptTokens(sel,t \cup {<<Ord!Slot(k),x>>}) = KeptTokens(sel,t)
<1>1. \A a \in DOMAIN sel : sel[a] # k BY DEF Ord!Keep
<1>2. \A a \in DOMAIN sel : sel[a] \in Nat BY DEF Ord!Ordered, Ord!Idx
<1>3. Ord!Slot(k) \notin {Ord!Slot(j) : j \in Ord!Keep(sel)} BY DEF Ord!Slot
<1>. QED BY <1>1, <1>2, <1>3 DEF KeptTokens

LEMMA CompleteStore ==
  ASSUME NEW k \in Nat \ {0}, NEW t, NEW id, Completed(k,t)
  PROVE Completed(k + 1,t \cup {<<Ord!Slot(k),C!B!ById(id)>>})
<1> DEFINE e == <<Ord!Slot(k),C!B!ById(id)>>
<1>1. 1 .. ((k + 1) - 1) = (1 .. (k - 1)) \cup {k} OBVIOUS
<1>2. CompletedSlots(k + 1) = CompletedSlots(k) \cup {e[1]}
  BY <1>1 DEF CompletedSlots,e
<1>3. \A f \in t : f[1] # e[1] BY DEF Completed, CompletedSlots, e, Ord!Slot
<1>4. {f[1] : f \in t \cup {e}} = {f[1] : f \in t} \cup {e[1]} OBVIOUS
<1>5. e = <<e[1], C!B!ById(e[2][2])>> BY DEF e, C!B!ById
<1>. QED BY <1>2, <1>3, <1>4, <1>5 DEF Completed, e

LEMMA AtRetainedBoundary ==
  ASSUME NEW n, NEW sel, Ord!Ordered(n,sel), NEW k \in Ord!Keep(sel),
         NEW l \in Nat \ {0}, {a \in DOMAIN sel : sel[a] < k} = 1 .. (l - 1)
  PROVE Ord!Pos(sel)[k] = l
<1>1. PICK m \in Nat \ {0} : sel \in [1 .. m -> 1 .. n]
  BY DEF Ord!Ordered, Ord!Idx
<1> DEFINE b == Ord!Pos(sel)[k]
<1>2. b \in DOMAIN sel /\ sel[b] = k BY Ord!Position DEF b
<1>3. \A a \in DOMAIN sel : a < b <=> sel[a] < k BY <1>2, Ord!OrderReflects
<1>4. b \in 1 .. m BY <1>1, <1>2
<1>5. b \notin {a \in DOMAIN sel : sel[a] < k} BY <1>2
<1>6. b \notin 1 .. (l - 1) BY <1>5
<1>7. l <= b BY <1>4, <1>6
<1>8. CASE l < b
  <2>1. l \in 1 .. m BY <1>8, <1>4
  <2>2. l \in DOMAIN sel BY <2>1, <1>1
  <2>3. sel[l] < k BY <2>2, <1>8, <1>3
  <2>4. l \in {a \in DOMAIN sel : sel[a] < k} BY <2>2, <2>3
  <2>5. l \notin 1 .. (l - 1) OBVIOUS
  <2>. QED BY <2>4, <2>5
<1>. QED BY <1>7, <1>8

\* Only the driver executes an action. The supplied small value is reused,
\* including when the new driver cursor meets the next retained slot.
THEOREM RemovedSlotStore ==
  ASSUME CP, TokenSource, OccurrenceIds, lab = "walk", CallerStep, C!R3686,
         NEW sel, NEW small, Ord!Ordered(NF,sel), rcur \notin Ord!Keep(sel),
         RetainedPrefix(NF,in,sel,rcur,rtoks,small)
  PROVE /\ Next /\ cpc' = "ret" /\ rcur' = rcur + 1
        /\ RetainedPrefix(NF,in',sel,rcur',rtoks',small)
        /\ KeptTokens(sel,rtoks') = KeptTokens(sel,rtoks)
        /\ (rcur' \in Ord!Keep(sel) => Ord!Pos(sel)[rcur'] = small[2])
        /\ UNCHANGED <<in, ws, nci, pend, imp, reg, schedV, clientV, joinV, ghostV>>
        /\ UNCHANGED Cut /\ OccurrenceIds'
        /\ \E j \in 1 .. rcur : First(j) /\ At(j) = At(rcur)
             /\ rtoks' = rtoks \cup {<<Current,C!B!ById(Ordinal(j))>>}
<1>1. cpc = "R3686" /\ rcur \in 1 .. NF BY DEF TokenSource, PendingSource, Active, C!R3686
<1>2. Current = Ord!Slot(rcur) BY <1>1 DEF Current, A!Order, Ord!Slot, CP
<1>3. /\ Next /\ UNCHANGED <<schedV,clientV,joinV,ghostV>>
  BY DEF CallerStep, Next, Producer
<1>4. /\ cpc' = "ret" /\ rcur' = rcur + 1
       /\ rtoks' = rtoks \cup {<<Current,tok>>}
       /\ UNCHANGED <<in,C!symVars,reg>>
  BY OrderEq DEF C!R3686, Current
<1>5. PICK j \in 1 .. rcur : First(j) /\ At(j) = At(rcur)
       /\ <<Current,C!B!ById(Ordinal(j))>> \in rtoks' BY StoreOrdinal
<1>6. Ord!Slot(rcur) \notin CompletedSlots(rcur) BY <1>1 DEF CompletedSlots, Ord!Slot
<1>7. <<Current,C!B!ById(Ordinal(j))>> \notin rtoks
  BY <1>2, <1>6 DEF RetainedPrefix, Completed
<1>8. rtoks' = rtoks \cup {<<Current,C!B!ById(Ordinal(j))>>} BY <1>4, <1>5, <1>7
<1>9. Completed(rcur',rtoks') BY <1>1, <1>2, <1>4, <1>8, CompleteStore DEF RetainedPrefix
<1>a. /\ {a \in DOMAIN sel : sel[a] < rcur'} = {a \in DOMAIN sel : sel[a] < rcur}
       /\ KeptTokens(sel,rtoks') = KeptTokens(sel,rtoks)
  BY <1>1, <1>2, <1>4, RemovedKeeps
<1>b. RetainedPrefix(NF,in',sel,rcur',rtoks',small)
  BY <1>1, <1>4, <1>9, <1>a DEF RetainedPrefix
<1>c. rcur' \in Ord!Keep(sel) => Ord!Pos(sel)[rcur'] = small[2]
  BY <1>a, AtRetainedBoundary DEF RetainedPrefix
<1>d. \E j \in 1 .. rcur : First(j) /\ At(j) = At(rcur)
             /\ rtoks' = rtoks \cup {<<Current,C!B!ById(Ordinal(j))>>}
  BY <1>5, <1>8
<1>e. UNCHANGED Cut
  BY <1>1, <1>4 DEF Cut, CurrentWritten
<1>f. UNCHANGED <<in,ws,nci,pend,imp,reg>> BY <1>4 DEF C!symVars
<1>g. OccurrenceIds' BY <1>e, <1>f, OccurrenceFrame
<1>. QED BY <1>3, <1>4, <1>a, <1>b, <1>c, <1>d, <1>e, <1>f, <1>g

\* Extract the actual action boundary, with the pending token's written ID.
LEMMA StoreBoundary ==
  ASSUME CP, TokenSource, OccurrenceIds, C!R3686,
         Completed(rcur,rtoks)
  PROVE /\ rcur' = rcur + 1 /\ in' = in
        /\ Ord!ExactWritten(in,ws,rcur)
        /\ tok = C!B!ById(ws[Ord!Symbol(in,rcur)])
        /\ rtoks' = rtoks \cup {<<Ord!Slot(rcur),tok>>}
        /\ \E i \in 1 .. rcur : First(i) /\ At(i) = At(rcur) /\ tok = C!B!ById(Ordinal(i))
<1>1. cpc = "R3686" /\ rcur \in 1 .. NF /\ WrittenRef(Current,tok)
  BY DEF C!R3686, TokenSource, PendingSource, Active
<1>2. Current = Ord!Slot(rcur) /\ At(rcur) = Ord!Symbol(in,rcur)
  BY <1>1 DEF Current, At, A!Order, CP, Ord!Slot, SourceSym,
     C!B!Sym, Ord!Symbol, Ord!SourceSym, Ord!Desc
<1>4. /\ cpc' = "ret" /\ rcur' = rcur + 1
       /\ rtoks' = rtoks \cup {<<Current,tok>>} /\ in' = in
  BY OrderEq DEF C!R3686, Current
<1>5. Cut = rcur BY <1>1 DEF Cut, CurrentWritten
<1>6. Ord!ExactWritten(in,ws,rcur) BY <1>1, <1>5, WrittenInterface, WrittenAtExact
<1>7. tok = C!B!ById(ws[Ord!Symbol(in,rcur)])
  BY <1>1, <1>2 DEF WrittenRef, At, Current
<1>8. PICK i \in 1 .. rcur : First(i) /\ At(i) = At(rcur)
       /\ <<Current,C!B!ById(Ordinal(i))>> \in rtoks' BY StoreOrdinal
<1>9. Current \notin CompletedSlots(rcur) BY <1>1, <1>2 DEF CompletedSlots, Ord!Slot
<1>a. \A e \in rtoks : e[1] # Current BY <1>9 DEF Completed
<1>b. \E i \in 1 .. rcur : First(i) /\ At(i) = At(rcur) /\ tok = C!B!ById(Ordinal(i))
  BY <1>4, <1>8, <1>a
<1>. QED BY <1>2, <1>4, <1>6, <1>7, <1>b

LEMMA RetainedAdvance ==
  ASSUME NEW n, NEW input, NEW sel, Ord!Ordered(n,sel),
         NEW k \in Ord!Keep(sel), NEW t, NEW small,
         RetainedPrefix(n,input,sel,k,t,small),
         NEW id \in DOMAIN Ord!Sg(n,input,sel)
  PROVE RetainedPrefix(n,input,sel,k+1,t \cup {<<Ord!Slot(k),C!B!ById(id)>>},
          <<small[1],small[2]+1,
            small[3] \cup {<<Ord!Slot(small[2]),C!B!ById(Ord!Sg(n,input,sel)[id])>>}>>)
<1> DEFINE l == small[2]
           g == Ord!Sg(n,input,sel)
           e == <<Ord!Slot(k),C!B!ById(id)>>
           f == <<Ord!Slot(l),C!B!ById(g[id])>>
<1>1. Ord!Pos(sel)[k] = l BY AtRetainedBoundary DEF RetainedPrefix,l
<1>2. l \in DOMAIN sel /\ sel[l] = k BY <1>1, Ord!Position
<1>3. \A a \in DOMAIN sel : sel[a] \in Nat BY DEF Ord!Ordered,Ord!Idx
<1>4. \A a \in DOMAIN sel : sel[a] = k <=> a = l BY <1>2, Ord!OrderReflects
<1>5. {a \in DOMAIN sel : sel[a] < k+1} = {a \in DOMAIN sel : sel[a] < k} \cup {l}
  BY <1>2, <1>3, <1>4
<1>6. k \in Nat \ {0} /\ l \in Nat \ {0} /\ Completed(k,t) /\ Completed(l,small[3])
  BY DEF RetainedPrefix,l
<1>7. {a \in DOMAIN sel : sel[a] < k+1} = 1 .. l BY <1>5, <1>6 DEF RetainedPrefix,l
<1>8. KeptTokens(sel,t \cup {e}) = KeptTokens(sel,t) \cup {e} BY DEF KeptTokens,e
<1>9. Renamed(sel,g,KeptTokens(sel,t \cup {e})) = Renamed(sel,g,KeptTokens(sel,t)) \cup {f}
  BY <1>1, <1>8 DEF Renamed,e,f,C!B!ById,Ord!Slot
<1>a. Completed(k+1,t \cup {e}) /\ Completed(l+1,small[3] \cup {f})
  BY <1>6, CompleteStore DEF e,f
<1>b. \A x \in KeptTokens(sel,t \cup {e}) : x[2][2] \in DOMAIN g
  BY <1>8 DEF RetainedPrefix,g,e,C!B!ById
<1>. QED BY <1>6, <1>7, <1>9, <1>a, <1>b DEF RetainedPrefix,l,g,e,f

\* The small edge is supplied through StoreBoundary's projection. In
\* particular its exact written map is for the pre-store cut, not its
\* completed-token cursor after the store.
THEOREM RetainedSlotStore ==
  ASSUME CP, TokenSource, OccurrenceIds, C!R3686,
         NEW sel, NEW small, NEW m \in Nat,
         Ord!Input(NF,Pool,in), Ord!Ordered(NF,sel), DOMAIN sel = Ord!Idx(m),
         Ord!FirstClosed(NF,in,sel), rcur \in Ord!Keep(sel),
         RetainedPrefix(NF,in,sel,rcur,rtoks,small),
         NEW sw, Ord!ExactWritten(small[1],sw,small[2]),
         NEW st, NEW smallAfter,
         st = C!B!ById(sw[Ord!Symbol(small[1],small[2])]),
         smallAfter = <<small[1],small[2]+1,small[3] \cup {<<Ord!Slot(small[2]),st>>}>>
  PROVE /\ rcur' = rcur + 1
        /\ small[2] = Ord!Pos(sel)[rcur] /\ smallAfter[2] = small[2] + 1
        /\ tok[2] \in DOMAIN Ord!Sg(NF,in,sel)
        /\ st[2] = Ord!Sg(NF,in,sel)[tok[2]]
        /\ RetainedPrefix(NF,in',sel,rcur',rtoks',smallAfter)
<1>1. /\ Completed(rcur,rtoks)
       /\ small[1] = Ord!Small(in,sel)
       /\ {a \in DOMAIN sel : sel[a] < rcur} = 1 .. (small[2] - 1)
       /\ small[2] \in Nat \ {0}
  BY DEF RetainedPrefix
<1>2. small[2] = Ord!Pos(sel)[rcur] BY <1>1, AtRetainedBoundary
<1>3. /\ rcur' = rcur + 1 /\ in' = in
       /\ Ord!ExactWritten(in,ws,rcur)
       /\ tok = C!B!ById(ws[Ord!Symbol(in,rcur)])
       /\ rtoks' = rtoks \cup {<<Ord!Slot(rcur),tok>>}
  BY <1>1, StoreBoundary
<1>4. /\ NF \in Nat /\ Ord!IsFiniteSet(Pool) BY DEF CP, Ord!IsFiniteSet, IsFiniteSet
<1>5. /\ Ord!ExactWritten(Ord!Small(in,sel),sw,Ord!Pos(sel)[rcur])
       /\ st = C!B!ById(sw[Ord!Symbol(Ord!Small(in,sel),Ord!Pos(sel)[rcur])])
  BY <1>1, <1>2
<1>6. /\ Ord!Ordered(NF,sel) /\ Ord!FirstClosed(NF,in,sel) /\ rcur \in Ord!Keep(sel)
       /\ \E k \in Nat : \E pool : Ord!Input(NF,pool,in) /\ DOMAIN sel = Ord!Idx(k)
                                  /\ Ord!IsFiniteSet(pool)
  BY <1>4
<1>7. /\ ws[Ord!Symbol(in,rcur)] \in DOMAIN Ord!Sg(NF,in,sel)
       /\ sw[Ord!Symbol(Ord!Small(in,sel),Ord!Pos(sel)[rcur])] =
            Ord!Sg(NF,in,sel)[ws[Ord!Symbol(in,rcur)]]
  BY ONLY <1>3, <1>4, <1>5, <1>6, Ord!WrittenCutAlignment
<1>8. /\ tok[2] \in DOMAIN Ord!Sg(NF,in,sel)
       /\ st[2] = Ord!Sg(NF,in,sel)[tok[2]]
  BY ONLY <1>3, <1>5, <1>7 DEF C!B!ById
<1>9. RetainedPrefix(NF,in',sel,rcur',rtoks',smallAfter)
  BY <1>3, <1>8, RetainedAdvance DEF C!B!ById
<1>. QED BY <1>2, <1>3, <1>8, <1>9

\* Name the projection premises and result for instantiation with a
\* second run's boundary expressions.
StoreProjectionFits(sel,small,m,sw,st,smallAfter) ==
  /\ m \in Nat
  /\ Ord!Input(NF,Pool,in) /\ Ord!Ordered(NF,sel) /\ DOMAIN sel = Ord!Idx(m)
  /\ Ord!FirstClosed(NF,in,sel) /\ rcur \in Ord!Keep(sel)
  /\ RetainedPrefix(NF,in,sel,rcur,rtoks,small)
  /\ Ord!ExactWritten(small[1],sw,small[2])
  /\ st = C!B!ById(sw[Ord!Symbol(small[1],small[2])])
  /\ smallAfter = <<small[1],small[2]+1,small[3] \cup {<<Ord!Slot(small[2]),st>>}>>

StoreProjectionDone(sel,small,st,smallAfter) ==
  /\ rcur' = rcur + 1
  /\ small[2] = Ord!Pos(sel)[rcur] /\ smallAfter[2] = small[2] + 1
  /\ tok[2] \in DOMAIN Ord!Sg(NF,in,sel)
  /\ st[2] = Ord!Sg(NF,in,sel)[tok[2]]
  /\ RetainedPrefix(NF,in',sel,rcur',rtoks',smallAfter)

LEMMA RetainedStoreProjection ==
  ASSUME CP, TokenSource, OccurrenceIds, C!R3686
  PROVE \A sel, small, m, sw, st, smallAfter :
    StoreProjectionFits(sel,small,m,sw,st,smallAfter) =>
    StoreProjectionDone(sel,small,st,smallAfter)
<1>. SUFFICES ASSUME NEW sel, NEW small, NEW m, NEW sw, NEW st, NEW smallAfter,
                     StoreProjectionFits(sel,small,m,sw,st,smallAfter)
              PROVE StoreProjectionDone(sel,small,st,smallAfter)
  OBVIOUS
<1>. QED BY RetainedSlotStore DEF StoreProjectionFits, StoreProjectionDone
====
