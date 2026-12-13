------------------------ MODULE FlightSubmittedBoundProof ------------------------
\* LLP 0176 B8: a checked TLAPS proof that in every state of Spec of the live
\* module FlightIteratorHintsFlush, for every constant with NReg >= 1 and
\* NRoot in 1 .. NReg, reg is at most NReg and each regular entry ID in
\* wire \o sub and in rq is at most reg. So the count n of any transport
\* state TOK(sub, n) of FlightEntryTransport is at most reg. The steps are
\* those of FlightIteratorFlushCore, pinned by text to the live module.
\* Checked by the historical TLAPS runner.
EXTENDS FlightIteratorFlushCore, TLAPS

TR == INSTANCE FlightEntryTransport

\* The first assumption of the live module, as a hypothesis.
RegHyp == NReg \in Nat /\ NReg >= 1 /\ NRoot \in 1 .. NReg

\* Chunks with a tag and a natural ID, and a queue that holds each pair
\* whole: a header is followed by a content and a content follows a header.
QChunk == {"H", "R", "P", "C"} \X Nat
PairsOK(q) ==
  \A p \in 1 .. Len(q) :
    /\ q[p][1] = "P" => p < Len(q) /\ q[p + 1][1] = "C"
    /\ q[p][1] = "C" => p > 1 /\ q[p - 1][1] = "P"

LEMMA BoundCat == ASSUME NEW a \in Seq(QChunk), NEW b \in Seq(QChunk), NEW n
  PROVE TR!Bound(a \o b, n) <=> TR!Bound(a, n) /\ TR!Bound(b, n)
<1>1 \A p \in 1 .. Len(a) : (a \o b)[p] = a[p] OBVIOUS
<1>2 \A p \in 1 .. Len(b) : (a \o b)[Len(a) + p] = b[p] OBVIOUS
<1>3 Len(a \o b) = Len(a) + Len(b) OBVIOUS
<1>4 \A p \in 1 .. Len(a \o b) : p \in 1 .. Len(a) \/ p - Len(a) \in 1 .. Len(b) BY <1>3
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF TR!Bound, TR!RegAt

LEMMA BoundMono == ASSUME NEW w \in Seq(QChunk), NEW n \in Nat, NEW m \in Nat, n <= m, TR!Bound(w, n)
  PROVE TR!Bound(w, m)
BY DEF TR!Bound, TR!RegAt, QChunk

LEMMA ChunksT == ASSUME NEW k \in Nat
  PROVE Chunks(k) \in Seq(QChunk) /\ TR!Bound(Chunks(k), k) /\ PairsOK(Chunks(k))
BY DEF Chunks, TR!Bound, TR!RegAt, QChunk, PairsOK

LEMMA PairsCat == ASSUME NEW a \in Seq(QChunk), NEW b \in Seq(QChunk), PairsOK(a), PairsOK(b)
  PROVE PairsOK(a \o b)
<1>1 \A p \in 1 .. Len(a) : (a \o b)[p] = a[p] OBVIOUS
<1>2 \A p \in 1 .. Len(b) : (a \o b)[Len(a) + p] = b[p] OBVIOUS
<1>3 Len(a \o b) = Len(a) + Len(b) OBVIOUS
<1> SUFFICES ASSUME NEW p \in 1 .. Len(a \o b)
      PROVE /\ (a \o b)[p][1] = "P" => p < Len(a \o b) /\ (a \o b)[p + 1][1] = "C"
            /\ (a \o b)[p][1] = "C" => p > 1 /\ (a \o b)[p - 1][1] = "P"
  BY DEF PairsOK
<1>4 CASE p \in 1 .. Len(a)
  <2>1 a[p][1] = "P" => p < Len(a) /\ a[p + 1][1] = "C" BY <1>4 DEF PairsOK
  <2>2 a[p][1] = "C" => p > 1 /\ a[p - 1][1] = "P" BY <1>4 DEF PairsOK
  <2> QED BY <1>1, <1>3, <1>4, <2>1, <2>2
<1>5 CASE p \notin 1 .. Len(a)
  <2> DEFINE i == p - Len(a)
  <2>0 i \in 1 .. Len(b) /\ p = Len(a) + i BY <1>3, <1>5
  <2>1 b[i][1] = "P" => i < Len(b) /\ b[i + 1][1] = "C" BY <2>0 DEF PairsOK
  <2>2 b[i][1] = "C" => i > 1 /\ b[i - 1][1] = "P" BY <2>0 DEF PairsOK
  <2>3 (a \o b)[p] = b[i] BY <1>2, <2>0
  <2>4 i < Len(b) => (a \o b)[p + 1] = b[i + 1] BY <1>2, <2>0
  <2>5 i > 1 => (a \o b)[p - 1] = b[i - 1] BY <1>2, <2>0
  <2> QED BY <1>3, <2>0, <2>1, <2>2, <2>3, <2>4, <2>5
<1> QED BY <1>4, <1>5

\* The regular loop takes a whole entry from the queue head.
LEMMA Take == ASSUME NEW q \in Seq(QChunk), q # <<>>, PairsOK(q), NEW n, TR!Bound(q, n),
                     NEW w \in 1 .. 2, w = IF Head(q)[1] = "P" THEN 2 ELSE 1
  PROVE /\ w <= Len(q)
        /\ SubSeq(q, 1, w) \in Seq(QChunk) /\ TR!Bound(SubSeq(q, 1, w), n)
        /\ SubSeq(q, w + 1, Len(q)) \in Seq(QChunk)
        /\ TR!Bound(SubSeq(q, w + 1, Len(q)), n) /\ PairsOK(SubSeq(q, w + 1, Len(q)))
<1>1 w <= Len(q) BY DEF PairsOK
<1> DEFINE r == SubSeq(q, w + 1, Len(q))
<1>2 r \in Seq(QChunk) /\ Len(r) = Len(q) - w /\ \A i \in 1 .. Len(r) : r[i] = q[i + w] BY <1>1
<1>3 SubSeq(q, 1, w) \in Seq(QChunk) /\ Len(SubSeq(q, 1, w)) = w
     /\ \A i \in 1 .. w : SubSeq(q, 1, w)[i] = q[i] BY <1>1
<1>4 TR!Bound(SubSeq(q, 1, w), n) BY <1>1, <1>3 DEF TR!Bound, TR!RegAt
<1>5 TR!Bound(r, n) BY <1>2 DEF TR!Bound, TR!RegAt
<1>6 w + 1 <= Len(q) /\ q[w + 1][1] = "C" => q[w][1] = "P" BY <1>1 DEF PairsOK
<1>7 w = 2 => q[2][1] = "C" BY DEF PairsOK
<1>8 Len(r) >= 1 => r[1][1] # "C" BY <1>2, <1>6, <1>7
<1>9 PairsOK(r)
  <2> SUFFICES ASSUME NEW i \in 1 .. Len(r)
        PROVE /\ r[i][1] = "P" => i < Len(r) /\ r[i + 1][1] = "C"
              /\ r[i][1] = "C" => i > 1 /\ r[i - 1][1] = "P"
    BY DEF PairsOK
  <2>1 q[i + w][1] = "P" => i + w < Len(q) /\ q[i + w + 1][1] = "C" BY <1>2 DEF PairsOK
  <2>2 q[i + w][1] = "C" => i + w > 1 /\ q[i + w - 1][1] = "P" BY <1>2 DEF PairsOK
  <2>3 i > 1 => r[i - 1] = q[i + w - 1] BY <1>2
  <2>4 i < Len(r) => r[i + 1] = q[i + w + 1] BY <1>2
  <2> QED BY <1>2, <1>8, <2>1, <2>2, <2>3, <2>4
<1> QED BY <1>1, <1>3, <1>4, <1>2, <1>5, <1>9

\* The submitted bound: reg is at most NReg, and no regular entry submitted
\* or queued has an ID above reg.
QInv ==
  /\ reg \in 0 .. NReg /\ pc \in Nat /\ hq \in Seq(Nat)
  /\ rq \in Seq(QChunk) /\ sub \in Seq(QChunk) /\ wire \in Seq(QChunk)
  /\ PairsOK(rq) /\ TR!Bound(rq, reg) /\ TR!Bound(wire \o sub, reg)
THEOREM InitQ == ASSUME RegHyp, Init PROVE QInv
BY DEF Init, QInv, PairsOK, TR!Bound, RegHyp

THEOREM StepQ == ASSUME RegHyp, QInv, [Next]_vars PROVE QInv'
<1> USE DEF QInv
<1>1 CASE UNCHANGED vars BY <1>1 DEF vars
<1>2 CASE StartRender BY <1>2 DEF StartRender, FlushVars
<1>3 CASE Call BY <1>3 DEF Call, FlushVars
<1>4 CASE RootRow
  <2>1 reg + 1 \in 0 .. NReg BY <1>4 DEF RootRow, RegHyp
  <2>2 Chunks(reg + 1) \in Seq(QChunk) /\ TR!Bound(Chunks(reg + 1), reg + 1)
       /\ PairsOK(Chunks(reg + 1)) BY ChunksT
  <2>3 TR!Bound(rq, reg + 1) /\ TR!Bound(wire \o sub, reg + 1) BY BoundMono
  <2>4 PairsOK(rq \o Chunks(reg + 1)) BY <2>2, PairsCat
  <2>5 TR!Bound(rq \o Chunks(reg + 1), reg + 1) BY <2>2, <2>3, BoundCat
  <2> QED BY <1>4, <2>1, <2>2, <2>3, <2>4, <2>5 DEF RootRow, QueueRow, FlushVars
<1>5 CASE Push
  <2>1 reg + 1 \in 0 .. NReg BY <1>5 DEF Push, RegHyp
  <2>2 Chunks(reg + 1) \in Seq(QChunk) /\ TR!Bound(Chunks(reg + 1), reg + 1)
       /\ PairsOK(Chunks(reg + 1)) BY ChunksT
  <2>3 TR!Bound(rq, reg + 1) /\ TR!Bound(wire \o sub, reg + 1) BY BoundMono
  <2>4 PairsOK(rq \o Chunks(reg + 1)) BY <2>2, PairsCat
  <2>5 TR!Bound(rq \o Chunks(reg + 1), reg + 1) BY <2>2, <2>3, BoundCat
  <2> QED BY <1>5, <2>1, <2>2, <2>3, <2>4, <2>5 DEF Push, QueueRow, FlushVars
<1>6 CASE Pipe BY <1>6 DEF Pipe, FlushVars
<1>7 CASE Begin
  <2>1 TR!Bound(wire, reg) /\ TR!Bound(sub, reg) BY BoundCat
  <2>2 <<>> \in Seq(QChunk) /\ TR!Bound(<<>>, reg) BY DEF TR!Bound
  <2>3 TR!Bound(wire \o <<>>, reg) BY <2>1, <2>2, BoundCat
  <2> QED BY <1>7, <2>2, <2>3 DEF Begin
<1>8 CASE HintEntry
  <2> DEFINE c == <<<<"H", Head(hq)>>>>
  <2>1 Head(hq) \in Nat /\ Tail(hq) \in Seq(Nat) BY <1>8 DEF HintEntry
  <2>2 c \in Seq(QChunk) /\ TR!Bound(c, reg) BY <2>1 DEF TR!Bound, TR!RegAt, QChunk
  <2>3 sub' = sub \o c BY <1>8 DEF HintEntry, Entry
  <2>4 TR!Bound((wire \o sub) \o c, reg) BY <2>2, BoundCat
  <2>5 wire \o (sub \o c) = (wire \o sub) \o c BY <2>2
  <2> QED BY <1>8, <2>1, <2>2, <2>3, <2>4, <2>5 DEF HintEntry
<1>9 CASE HintDone BY <1>9 DEF HintDone
<1>10 CASE RegEntry
  <2> DEFINE cs == SubSeq(rq, 1, Width)
             rest == SubSeq(rq, Width + 1, Len(rq))
  <2>0 rq # <<>> /\ Width \in 1 .. 2 /\ Width = IF Head(rq)[1] = "P" THEN 2 ELSE 1
    BY <1>10 DEF RegEntry, Width
  <2>1 cs \in Seq(QChunk) /\ TR!Bound(cs, reg) /\ rest \in Seq(QChunk) /\ TR!Bound(rest, reg)
       /\ PairsOK(rest)
    BY <2>0, Take
  <2>2 sub' = sub \o cs /\ rq' = rest BY <1>10 DEF RegEntry, Entry
  <2>3 TR!Bound((wire \o sub) \o cs, reg) BY <2>1, BoundCat
  <2>4 wire \o (sub \o cs) = (wire \o sub) \o cs BY <2>1
  <2> QED BY <1>10, <2>1, <2>2, <2>3, <2>4 DEF RegEntry
<1>11 CASE RegDone BY <1>11 DEF RegDone
<1>12 CASE End
  <2>1 (wire \o sub) \o <<>> = wire \o sub OBVIOUS
  <2> QED BY <1>12, <2>1 DEF End
<1>13 CASE Drain BY <1>13 DEF Drain, FlushVars
<1>14 CASE Read BY <1>14 DEF Read, FlushVars
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12, <1>13, <1>14
  DEF Next

THEOREM BoundAlways == ASSUME RegHyp PROVE Spec => []QInv
<1>1 Init => QInv BY InitQ
<1>2 QInv /\ [Next]_vars => QInv' BY StepQ
<1> QED BY <1>1, <1>2, PTL DEF Spec

\* The count of any transport state over sub is at most reg, and so at most
\* NReg.
THEOREM SubmittedBound == ASSUME RegHyp, QInv, NEW n, TR!TOK(sub, n)
  PROVE n <= reg /\ reg <= NReg
<1> DEFINE w == wire \o sub
<1>1 TR!Last(w, Len(w), n) /\ TR!Bound(w, reg) /\ n \in Nat BY DEF TR!TOK, QInv
<1>2 CASE n = 0 BY <1>2 DEF QInv
<1>3 CASE n # 0
  <2>1 \E q \in 1 .. Len(w) : TR!RegAt(w, q) /\ w[q][2] = n BY <1>1, <1>3 DEF TR!Last
  <2> QED BY <1>1, <2>1 DEF TR!Bound, QInv
<1> QED BY <1>2, <1>3
=============================================================================
