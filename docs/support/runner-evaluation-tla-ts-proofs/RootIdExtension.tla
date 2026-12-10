---- MODULE RootIdExtension ----
EXTENDS TLAPS

InjOn(f,a,b) ==
  /\ f \in [a -> b]
  /\ \A i,j \in a : f[i] = f[j] => i = j

Swap(i,a,b) == IF i = a THEN b ELSE IF i = b THEN a ELSE i

\* Force one new assignment by swapping two images. Injectivity of h
\* ensures the requested image is not already assigned to a fixed key.
LEMMA ForceImage ==
  ASSUME NEW ids, NEW fixed, fixed \subseteq ids, NEW dom, dom \subseteq ids,
         NEW h, InjOn(h,dom,ids),
         NEW f, InjOn(f,ids,ids),
         \A i \in fixed \cap dom : f[i] = h[i],
         NEW k \in ids
  PROVE \E g : InjOn(g,ids,ids) /\
               \A i \in (fixed \cup {k}) \cap dom : g[i] = h[i]
<1>1. CASE k \notin dom \/ k \in fixed
  BY <1>1
<1>2. CASE k \in dom \ fixed
  <2> DEFINE a == f[k]
             b == h[k]
             g == [i \in ids |-> Swap(f[i],a,b)]
  <2>1. a \in ids /\ b \in ids BY <1>2 DEF InjOn, a, b
  <2>2. \A x \in ids : Swap(x,a,b) \in ids /\ Swap(Swap(x,a,b),a,b) = x
    BY <2>1 DEF Swap
  <2>3. \A i \in ids : f[i] \in ids BY DEF InjOn
  <2>4. g \in [ids -> ids] BY <2>2, <2>3 DEF g
  <2>5. ASSUME NEW i \in ids, NEW j \in ids, g[i] = g[j] PROVE i = j
    <3>1. Swap(f[i],a,b) = Swap(f[j],a,b) BY <2>5 DEF g
    <3>2. f[i] = f[j] BY <2>2, <2>3, <3>1
    <3>. QED BY <3>2 DEF InjOn
  <2>6. g[k] = h[k] BY DEF g, Swap, a, b
  <2>7. ASSUME NEW i \in fixed \cap dom PROVE g[i] = h[i]
    <3>1. f[i] = h[i] /\ i # k BY <2>7, <1>2
    <3>2. f[i] # a /\ f[i] # b BY <3>1, <1>2, <2>7 DEF InjOn, a, b
    <3>. QED BY <3>1, <3>2, <2>7 DEF g, Swap
  <2>. QED BY <2>4, <2>5, <2>6, <2>7 DEF InjOn
<1>. QED BY <1>1, <1>2

\* The three passes enumerate the existing non-root IDs, not input
\* profiles. Keeping 0 in the fixed set reserves it throughout.
LEMMA ExtendHIds ==
  ASSUME NEW dom, dom \subseteq {1,2,3}, NEW sg, InjOn(sg,dom,{1,2,3})
  PROVE \E g : InjOn(g,{0,1,2,3},{0,1,2,3}) /\ g[0] = 0 /\
               \A i \in dom : g[i] = sg[i]
<1> DEFINE ids == {0,1,2,3}
           d == dom \cup {0}
           h == [i \in d |-> IF i = 0 THEN 0 ELSE sg[i]]
           id == [i \in ids |-> i]
<1>1. d \subseteq ids /\ h[0] = 0 /\ \A i \in dom : h[i] = sg[i]
  BY DEF d, h, ids
<1>2. InjOn(h,d,ids) BY <1>1 DEF InjOn, h, d, ids
<1>3. InjOn(id,ids,ids) /\ \A i \in {0} \cap d : id[i] = h[i]
  BY <1>1 DEF InjOn, id, ids
<1>4a. {0} \subseteq ids /\ 1 \in ids /\ {0} \cup {1} = {0,1}
  BY DEF ids
<1>4b. \E g : InjOn(g,ids,ids) /\ \A i \in ({0} \cup {1}) \cap d : g[i] = h[i]
  BY <1>1, <1>2, <1>3, <1>4a, ForceImage
<1>4. PICK f1 : InjOn(f1,ids,ids) /\ \A i \in {0,1} \cap d : f1[i] = h[i]
  BY <1>4a, <1>4b
<1>5a. {0,1} \subseteq ids /\ 2 \in ids /\ {0,1} \cup {2} = {0,1,2}
  BY DEF ids
<1>5b. \E g : InjOn(g,ids,ids) /\ \A i \in ({0,1} \cup {2}) \cap d : g[i] = h[i]
  BY <1>1, <1>2, <1>4, <1>5a, ForceImage
<1>5. PICK f2 : InjOn(f2,ids,ids) /\ \A i \in {0,1,2} \cap d : f2[i] = h[i]
  BY <1>5a, <1>5b
<1>6a. {0,1,2} \subseteq ids /\ 3 \in ids /\ {0,1,2} \cup {3} = ids
  BY DEF ids
<1>6b. \E g : InjOn(g,ids,ids) /\ \A i \in ({0,1,2} \cup {3}) \cap d : g[i] = h[i]
  BY <1>1, <1>2, <1>5, <1>6a, ForceImage
<1>6. PICK f3 : InjOn(f3,ids,ids) /\ \A i \in ids \cap d : f3[i] = h[i]
  BY <1>6a, <1>6b
<1>. QED BY <1>1, <1>6 DEF ids, d
====
