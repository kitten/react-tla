---- MODULE RootReceiptPath ----
EXTENDS RootReceiptPosition, FiniteSetTheorems

\* Use length loss, not equality with a cell, to identify a dequeue.
Drops(q,r) == Len(r) < Len(q)
ReceiptEdge(q,r) ==
  IF Drops(q,r)
  THEN q # <<>> /\ r = Tail(q)
  ELSE r = q \/ (\E x : r = Append(q,x))

\* Certify one actual edge before collecting its wire endpoints into
\* a finite path. Full-state stutter is included in [Next]_vars.
THEOREM LiveReceiptEdge ==
  ASSUME CP, Sq(wire), [Next]_vars
  PROVE /\ Sq(wire')
        /\ ReceiptEdge(wire,wire')
        /\ (Drops(wire,wire') <=> BeginRow)
<1>1. CASE BeginRow
  <2>1. wire # <<>> /\ wire' = Tail(wire) BY <1>1 DEF BeginRow
  <2>2. Sq(wire') /\ Len(wire) \in Nat /\ Len(wire') = Len(wire)-1
    BY <2>1, SqIs, WG!SeqFacts
  <2>. QED BY <1>1, <2>1, <2>2 DEF Drops, ReceiptEdge
<1>2. CASE ~BeginRow
  <2>1. UNCHANGED wire \/ (\E x : wire' = Append(wire,x))
    BY <1>2, WireWithoutBeginRow
  <2>2. CASE UNCHANGED wire BY <1>2, <2>2 DEF Drops, ReceiptEdge
  <2>3. CASE wire' # wire
    <3>1. PICK x : wire' = Append(wire,x) BY <2>1, <2>3
    <3>2. Sq(wire') /\ Len(wire) \in Nat /\ Len(wire') = Len(wire)+1
      BY <3>1, SqIs, WG!AppSeq, WG!SeqFacts
    <3>. QED BY <1>2, <3>1, <3>2 DEF Drops, ReceiptEdge
  <2>. QED BY <2>2, <2>3
<1>. QED BY <1>1, <1>2

DropIndices(q,k) == {j \in 0 .. k-1 : Drops(q[j],q[j+1])}
Preceding(q,k) == Cardinality(DropIndices(q,k))

LEMMA FiniteDropIndices ==
  ASSUME NEW q, NEW k \in Nat
  PROVE IsFiniteSet(DropIndices(q,k)) /\ Preceding(q,k) \in Nat
<1>1. k-1 \in Int OBVIOUS
<1>2. IsFiniteSet(0 .. k-1) BY <1>1, FS_Interval
<1>3. DropIndices(q,k) \subseteq 0 .. k-1 BY DEF DropIndices
<1>. QED BY <1>2, <1>3, FS_Subset, FS_CardinalityType DEF Preceding

LEMMA DropIncrement ==
  ASSUME NEW q, NEW k \in Nat
  PROVE Preceding(q,k+1) =
    Preceding(q,k) + (IF Drops(q[k],q[k+1]) THEN 1 ELSE 0)
<1>1. IsFiniteSet(DropIndices(q,k)) /\ Preceding(q,k) \in Nat
  BY FiniteDropIndices
<1>2. k \notin DropIndices(q,k) BY DEF DropIndices
<1>3. CASE Drops(q[k],q[k+1])
  <2>1. DropIndices(q,k+1) = DropIndices(q,k) \cup {k} BY <1>3 DEF DropIndices
  <2>. QED BY <1>1, <1>2, <1>3, <2>1, FS_AddElement DEF Preceding
<1>4. CASE ~Drops(q[k],q[k+1])
  <2>1. DropIndices(q,k+1) = DropIndices(q,k) BY <1>4 DEF DropIndices
  <2>. QED BY <1>1, <1>4, <2>1 DEF Preceding
<1>. QED BY <1>3, <1>4

\* Compare the actual action only at this pair of endpoints. There is
\* no indexed occurrence of the action formula BeginRow.
THEOREM LiveReceiptTallyStep ==
  ASSUME CP, Sq(wire), [Next]_vars, NEW q, NEW k \in Nat,
         q[k] = wire, q[k+1] = wire'
  PROVE /\ ReceiptEdge(q[k],q[k+1])
        /\ Sq(q[k+1])
        /\ Preceding(q,k+1) = Preceding(q,k) + (IF BeginRow THEN 1 ELSE 0)
<1>1. ReceiptEdge(wire,wire') /\ Sq(wire') /\ (Drops(wire,wire') <=> BeginRow)
  BY LiveReceiptEdge
<1>2. Preceding(q,k+1) =
       Preceding(q,k) + (IF Drops(q[k],q[k+1]) THEN 1 ELSE 0)
  BY DropIncrement
<1>. QED BY <1>1, <1>2

\* For a supplied Next path use its wire projection, with each pair
\* certified by LiveReceiptEdge. No independent tally or per-prefix
\* bounds are supplied. The endpoint test excludes the consuming edge.
THEOREM RootReceiptBeforeHeadCut ==
  ASSUME NEW q, NEW cell, NEW n \in Nat, NEW start \in Nat,
         ReceiptAt(q[0],cell,start),
         \A k \in 0 .. n-1 : ReceiptEdge(q[k],q[k+1]),
         Preceding(q,n) < start
  PROVE \A k \in 0 .. n :
    /\ Preceding(q,k) \in 0 .. start-1
    /\ ReceiptAt(q[k],cell,start-Preceding(q,k))
<1>. DEFINE cuts == [k \in 0 .. n |-> Preceding(q,k)]
<1>1. 0 \in 0 .. n OBVIOUS
<1>2. DropIndices(q,0) = {} BY DEF DropIndices
<1>3. cuts[0] = 0 BY <1>1, <1>2, FS_EmptySet DEF cuts, Preceding
<1>4. \A k \in 0 .. n : cuts[k] \in 0 .. start-1
  <2>. SUFFICES ASSUME NEW k \in 0 .. n PROVE cuts[k] \in 0 .. start-1 OBVIOUS
  <2>1. k \in Nat /\ 0 .. k-1 \subseteq 0 .. n-1 OBVIOUS
  <2>2. DropIndices(q,k) \subseteq DropIndices(q,n) BY <2>1 DEF DropIndices
  <2>3. IsFiniteSet(DropIndices(q,n)) /\ Preceding(q,k) \in Nat
    BY <2>1, FiniteDropIndices
  <2>4. Preceding(q,k) <= Preceding(q,n)
    BY <2>2, <2>3, FS_Subset DEF Preceding
  <2>5. Preceding(q,n) \in Nat /\ Preceding(q,n) < start BY FiniteDropIndices
  <2>6. Preceding(q,k) \in 0 .. start-1 BY ONLY <2>3, <2>4, <2>5
  <2>. QED BY <2>6 DEF cuts
<1>5. \A k \in 0 .. n-1 :
           \/ /\ cuts[k+1] = cuts[k]
              /\ (q[k+1] = q[k] \/ \E x : q[k+1] = Append(q[k],x))
           \/ /\ cuts[k+1] = cuts[k]+1
              /\ q[k+1] = Tail(q[k])
  <2>. SUFFICES ASSUME NEW k \in 0 .. n-1
        PROVE \/ /\ cuts[k+1] = cuts[k]
                  /\ (q[k+1] = q[k] \/ \E x : q[k+1] = Append(q[k],x))
              \/ /\ cuts[k+1] = cuts[k]+1
                  /\ q[k+1] = Tail(q[k])
    OBVIOUS
  <2>1. k \in Nat /\ k \in 0 .. n /\ k+1 \in 0 .. n OBVIOUS
  <2>2. Preceding(q,k+1) = Preceding(q,k) +
          (IF Drops(q[k],q[k+1]) THEN 1 ELSE 0) BY <2>1, DropIncrement
  <2>3. Preceding(q,k) \in Nat BY <2>1, FiniteDropIndices
  <2>4. ReceiptEdge(q[k],q[k+1]) OBVIOUS
  <2>. QED BY <2>1, <2>2, <2>3, <2>4 DEF cuts, ReceiptEdge
<1>6. \A k \in 0 .. n : ReceiptAt(q[k],cell,start-cuts[k])
  BY <1>3, <1>4, <1>5, RootReceiptInterval
<1>. QED BY <1>4, <1>6 DEF cuts

\* If another actual edge cuts the wire when the count is start-1,
\* that edge captures the assigned occurrence, even with equal values.
THEOREM LiveReceiptPathCapture ==
  ASSUME CP, HI, Capture, [Next]_vars, NEW q, NEW cell,
         NEW n \in Nat, NEW start \in Nat,
         ReceiptAt(q[0],cell,start),
         \A k \in 0 .. n-1 : ReceiptEdge(q[k],q[k+1]),
         q[n] = wire, WrittenRootCell(cell),
         Preceding(q,n) = start-1, Drops(wire,wire')
  PROVE RootReadCapture(cell)
<1>1. Preceding(q,n) < start OBVIOUS
<1>2. \A k \in 0 .. n : ReceiptAt(q[k],cell,start-Preceding(q,k))
  BY <1>1, RootReceiptBeforeHeadCut
<1>3. ReceiptAt(wire,cell,1) BY <1>2
<1>4. Sq(wire) BY <1>3 DEF ReceiptAt
<1>5. BeginRow BY <1>4, LiveReceiptEdge
<1>. QED BY <1>3, <1>5, RootReceiptNext

====
