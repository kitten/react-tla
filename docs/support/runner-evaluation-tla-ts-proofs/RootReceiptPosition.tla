---- MODULE RootReceiptPosition ----
EXTENDS RootRetainedFlush

LOCAL INSTANCE NaturalsInduction

\* An index is carried from the write, not chosen by searching for cell.
ReceiptAt(q, cell, i) == /\ Sq(q) /\ i \in 1 .. Len(q) /\ q[i] = cell

THEOREM RootReceiptStartsAtTail ==
  ASSUME CP, HI, Capture, RootTail, RootAtHead, RegReady, FlushReg,
         Completed(NF+1,QueuedRoot.toks),
         Sq(imp), Sq(reg), Sq(wire), SchedulePending, rdone <=> rs = "done",
         NEW cell, cell = RootWrite
  PROVE /\ WrittenRootCell(cell)'
        /\ Len(wire') = Len(wire)+1
        /\ ReceiptAt(wire', cell, Len(wire)+1)
<1>1. NF \in Nat BY DEF CP
<1>2. RootFlushResult BY <1>1, LiveRetainedRootFlush
<1>3. /\ Sq(wire') /\ Len(wire') = Len(wire)+1 /\ Len(wire) \in Nat
  BY <1>2, SqIs, WG!AppSeq, WG!SeqFacts DEF RootFlushResult
<1>4. Complete' /\ RootWrite = [tag |-> "reg", json |-> Raw'] /\ Raw' = Text'
  BY RootWriteReceipt
<1>. QED BY <1>3, <1>4 DEF ReceiptAt, RootWrite, WrittenRootCell

LEMMA ReceiptAppend ==
  ASSUME NEW q, NEW cell, NEW i, NEW x, ReceiptAt(q, cell, i)
  PROVE ReceiptAt(Append(q,x), cell, i)
<1>1. Sq(q) /\ i \in 1 .. Len(q) /\ q[i] = cell BY DEF ReceiptAt
<1>2. Sq(Append(q,x)) /\ Len(Append(q,x)) = Len(q)+1
      /\ Append(q,x)[i] = q[i]
  BY <1>1, SqIs, WG!AppSeq DEF WG!Idx
<1>a. Len(q) \in Nat BY <1>1, SqIs, WG!SeqFacts
<1>3. i \in 1 .. Len(Append(q,x)) BY ONLY <1>1, <1>2, <1>a
<1>. QED BY <1>1, <1>2, <1>3 DEF ReceiptAt

LEMMA ReceiptTail ==
  ASSUME NEW q, NEW cell, NEW i, ReceiptAt(q, cell, i), i > 1
  PROVE ReceiptAt(Tail(q), cell, i-1)
<1>1. Sq(q) /\ i \in 1 .. Len(q) /\ q[i] = cell BY DEF ReceiptAt
<1>2. q # <<>> BY <1>1, SqIs, WG!SeqFacts
<1>3. Sq(Tail(q)) /\ Len(Tail(q)) = Len(q)-1
      /\ \A j \in 1 .. Len(Tail(q)) : Tail(q)[j] = q[j+1]
  BY <1>1, <1>2, SqIs, WG!SeqFacts DEF WG!Idx
<1>a. i > 1 OBVIOUS
<1>b. Len(q) \in Nat BY <1>1, SqIs, WG!SeqFacts
<1>4. i-1 \in 1 .. Len(Tail(q)) BY ONLY <1>1, <1>3, <1>a, <1>b
<1>5. Tail(q)[i-1] = cell BY ONLY <1>1, <1>3, <1>4
<1>. QED BY <1>3, <1>4, <1>5 DEF ReceiptAt

\* Every non-BeginRow action leaves the wire alone or appends to it.
LEMMA WireWithoutBeginRow ==
  ASSUME CP, [Next]_vars, ~BeginRow
  PROVE UNCHANGED wire \/ (\E x : wire' = Append(wire,x))
<1>1. CASE CallerStep BY <1>1, CallerShape
<1>2. CASE FlushImp
  <2>1. wire' = Append(wire, [tag |-> "imp", json |-> ImpJ(Head(imp))])
    BY <1>2 DEF FlushImp, Write
  <2>. QED BY <2>1
<1>3. CASE FlushReg
  <2>1. wire' = Append(wire, [tag |-> "reg", json |-> RegJ(Head(reg))])
    BY <1>3 DEF FlushReg, Write
  <2>. QED BY <2>1
<1>4. CASE Sched \/ BeginWalk \/ EndWalk \/ ClientStep \/ EndClient \/
           BeginRead \/ Finished \/ UNCHANGED vars
  BY <1>4 DEF Sched, BeginWalk, Begin, EndWalk, ClientStep, EndClient,
    BeginRead, Finished, vars, callerV, clientV, joinV
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Next, Producer, Client

\* Only a BeginRow at index one consumes the assigned occurrence.
\* The same value can still occur in the tail, or at an earlier head.
THEOREM RootReceiptNext ==
  ASSUME CP, HI, Capture, [Next]_vars, NEW cell, NEW i,
         WrittenRootCell(cell), ReceiptAt(wire, cell, i)
  PROVE /\ WrittenRootCell(cell)'
        /\ IF BeginRow
           THEN IF i = 1 THEN RootReadCapture(cell)
                         ELSE ReceiptAt(wire', cell, i-1)
           ELSE ReceiptAt(wire', cell, i)
<1>1. Complete BY DEF WrittenRootCell
<1>2. Complete' /\ UNCHANGED <<Raw, Text>> BY <1>1, Frozen
<1>3. ASSUME ~BeginRow
      PROVE ReceiptAt(wire', cell, i)
  <2>1. UNCHANGED wire \/ (\E x : wire' = Append(wire,x))
    BY <1>3, WireWithoutBeginRow
  <2>2. CASE UNCHANGED wire BY <2>2
  <2>3. CASE wire' # wire
    <3>1. PICK x : wire' = Append(wire,x) BY <2>1, <2>3
    <3>2. ReceiptAt(Append(wire,x), cell, i) BY ReceiptAppend
    <3>. QED BY <3>1, <3>2
  <2>. QED BY <2>2, <2>3
<1>4. ASSUME BeginRow, i # 1
      PROVE ReceiptAt(wire', cell, i-1)
  <2>1. i > 1 BY <1>4 DEF ReceiptAt
  <2>2. wire' = Tail(wire) BY <1>4 DEF BeginRow
  <2>. QED BY <2>1, <2>2, ReceiptTail
<1>5. ASSUME BeginRow, i = 1
      PROVE RootReadCapture(cell)
  <2>1. wire # <<>> /\ Sq(wire) /\ wire[1] = cell BY <1>5 DEF BeginRow, ReceiptAt
  <2>2. Head(wire) = cell BY <2>1, SqIs, WG!SeqFacts
  <2>. QED BY <1>5, <2>2, LiveRootReadCapture
<1>. QED BY <1>2, <1>3, <1>4, <1>5 DEF WrittenRootCell

\* On a supplied interval ending before consumption of this receipt,
\* cuts counts earlier BeginRow edges. There is no bound on appends.
THEOREM RootReceiptInterval ==
  ASSUME NEW q, NEW cuts, NEW cell, NEW n \in Nat, NEW start \in Nat,
         ReceiptAt(q[0], cell, start), cuts[0] = 0,
         \A k \in 0 .. n : cuts[k] \in 0 .. start-1,
         \A k \in 0 .. n-1 :
           \/ /\ cuts[k+1] = cuts[k]
              /\ (q[k+1] = q[k] \/ \E x : q[k+1] = Append(q[k],x))
           \/ /\ cuts[k+1] = cuts[k]+1
              /\ q[k+1] = Tail(q[k])
  PROVE \A k \in 0 .. n : ReceiptAt(q[k], cell, start-cuts[k])
<1>. DEFINE P(k) == k \in 0 .. n => ReceiptAt(q[k], cell, start-cuts[k])
<1>1. P(0) BY DEF P
<1>2. ASSUME NEW k \in Nat, P(k)
      PROVE P(k+1)
  <2>1. CASE k+1 \notin 0 .. n BY <2>1 DEF P
  <2>2. CASE k+1 \in 0 .. n
    <3>1. k \in 0 .. n-1 /\ k \in 0 .. n BY <2>2
    <3>2. ReceiptAt(q[k], cell, start-cuts[k]) BY <1>2, <3>1 DEF P
    <3>3. cuts[k] \in 0 .. start-1 /\ cuts[k+1] \in 0 .. start-1
      BY <3>1, <2>2
    <3>4. \/ /\ cuts[k+1] = cuts[k]
             /\ (q[k+1] = q[k] \/ \E x : q[k+1] = Append(q[k],x))
          \/ /\ cuts[k+1] = cuts[k]+1
             /\ q[k+1] = Tail(q[k])
      BY <3>1
    <3>5. CASE cuts[k+1] = cuts[k] /\ q[k+1] = q[k]
      BY <3>5, <3>2, <2>2 DEF P
    <3>6. CASE cuts[k+1] = cuts[k] /\ (\E x : q[k+1] = Append(q[k],x))
      <4>1. PICK x : q[k+1] = Append(q[k],x) BY <3>6
      <4>. QED BY <3>6, <4>1, <3>2, ReceiptAppend DEF P
    <3>7. CASE cuts[k+1] = cuts[k]+1 /\ q[k+1] = Tail(q[k])
      <4>1. start-cuts[k] > 1 /\ start-cuts[k+1] = (start-cuts[k])-1
        BY <3>7, <3>3
      <4>. QED BY <3>7, <4>1, <3>2, ReceiptTail DEF P
    <3>. QED BY <3>4, <3>5, <3>6, <3>7
  <2>. QED BY <2>1, <2>2
<1>3. \A k \in Nat : P(k) => P(k+1) BY <1>2
<1>4. \A k \in Nat : P(k) BY ONLY <1>1, <1>3, NatInduction
<1>. QED BY <1>4 DEF P

====
