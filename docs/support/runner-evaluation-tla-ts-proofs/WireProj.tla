---- MODULE WireProj ----
EXTENDS WireProjDef, SequenceTheorems, FiniteSets, TLAPS

\* The lemmas of the kept projection defined in WireProjDef.

---- \* Sequences

LEMMA SeqFacts ==
  ASSUME NEW q, IsSeq(q)
  PROVE  /\ Len(q) \in Nat /\ DOMAIN q = Idx(q)
         /\ q # <<>> => /\ IsSeq(Tail(q)) /\ Len(Tail(q)) = Len(q) - 1 /\ Len(q) >= 1
                        /\ \A j \in Idx(Tail(q)) : Tail(q)[j] = q[j + 1]
                        /\ Head(q) = q[1]
         /\ q = <<>> <=> Len(q) = 0
<1>. DEFINE S == {q[j] : j \in DOMAIN q}
<1>1. q \in Seq(S) BY DEF IsSeq
<1>2. Len(q) \in Nat /\ DOMAIN q = 1 .. Len(q) BY <1>1, LenProperties
<1>3. ASSUME q # <<>>
      PROVE  /\ IsSeq(Tail(q)) /\ Len(Tail(q)) = Len(q) - 1 /\ Len(q) >= 1
             /\ \A j \in Idx(Tail(q)) : Tail(q)[j] = q[j + 1]
             /\ Head(q) = q[1]
  <2>1. Tail(q) \in Seq(S) /\ Len(Tail(q)) = Len(q) - 1
        /\ \A j \in 1 .. Len(Tail(q)) : Tail(q)[j] = q[j + 1]
        /\ Head(q) = q[1]
    BY <1>1, <1>3, HeadTailProperties
  <2>2. Len(q) >= 1 BY <1>1, <1>3, EmptySeq, LenProperties
  <2>3. DOMAIN Tail(q) = 1 .. Len(Tail(q)) BY <2>1, LenProperties
  <2>4. {Tail(q)[j] : j \in DOMAIN Tail(q)} = {q[j + 1] : j \in 1 .. Len(Tail(q))}
    BY <2>1, <2>3
  <2>5. Tail(q) \in Seq({Tail(q)[j] : j \in DOMAIN Tail(q)})
    BY <2>1, <2>3, <2>4, SeqDef
  <2>. QED BY <2>1, <2>2, <2>5 DEF IsSeq, Idx
<1>4. q = <<>> <=> Len(q) = 0 BY <1>1, EmptySeq
<1>. QED BY <1>2, <1>3, <1>4 DEF Idx

LEMMA AppSeq ==
  ASSUME NEW q, IsSeq(q), NEW x
  PROVE  /\ IsSeq(Append(q, x)) /\ Len(Append(q, x)) = Len(q) + 1
         /\ Append(q, x)[Len(q) + 1] = x
         /\ \A j \in Idx(q) : Append(q, x)[j] = q[j]
<1>. DEFINE S == {q[j] : j \in DOMAIN q}
<1>1. q \in Seq(S \cup {x}) BY SeqDef DEF IsSeq
<1>2. Append(q, x) \in Seq(S \cup {x}) /\ Len(Append(q, x)) = Len(q) + 1
      /\ Append(q, x)[Len(q) + 1] = x
      /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
  BY <1>1, AppendProperties
<1>3. Append(q, x) \in Seq({Append(q, x)[j] : j \in DOMAIN Append(q, x)})
  BY <1>2, LenProperties, SeqDef
<1>. QED BY <1>2, <1>3 DEF IsSeq, Idx

LEMMA EmptyIsSeq == IsSeq(<<>>)
BY EmptySeq DEF IsSeq

LEMMA TailApp ==
  ASSUME NEW q, IsSeq(q), q # <<>>, NEW x
  PROVE  Tail(Append(q, x)) = Append(Tail(q), x)
<1>1. /\ Len(q) \in Nat /\ Len(q) >= 1 /\ IsSeq(Tail(q)) /\ Len(Tail(q)) = Len(q) - 1
      /\ \A j \in Idx(Tail(q)) : Tail(q)[j] = q[j + 1]
  BY SeqFacts
<1>2. /\ IsSeq(Append(q, x)) /\ Len(Append(q, x)) = Len(q) + 1
      /\ Append(q, x)[Len(q) + 1] = x /\ \A j \in Idx(q) : Append(q, x)[j] = q[j]
  BY AppSeq
<1>3. Append(q, x) # <<>> BY <1>1, <1>2, SeqFacts
<1>4. /\ IsSeq(Tail(Append(q, x))) /\ Len(Tail(Append(q, x))) = Len(q)
      /\ \A j \in Idx(Tail(Append(q, x))) : Tail(Append(q, x))[j] = Append(q, x)[j + 1]
  BY <1>1, <1>2, <1>3, SeqFacts
<1>5. /\ IsSeq(Append(Tail(q), x)) /\ Len(Append(Tail(q), x)) = Len(q)
      /\ Append(Tail(q), x)[Len(q)] = x
      /\ \A j \in Idx(Tail(q)) : Append(Tail(q), x)[j] = Tail(q)[j]
  BY <1>1, AppSeq
<1>6. DOMAIN Tail(Append(q, x)) = 1 .. Len(q) /\ DOMAIN Append(Tail(q), x) = 1 .. Len(q)
  BY <1>4, <1>5, SeqFacts DEF Idx
<1>7. \A j \in 1 .. Len(q) : Tail(Append(q, x))[j] = Append(Tail(q), x)[j]
  BY <1>1, <1>2, <1>4, <1>5 DEF Idx
<1>8. IsSeq(Tail(Append(q, x))) /\ IsSeq(Append(Tail(q), x)) BY <1>4, <1>5
<1>. QED BY <1>6, <1>7, <1>8 DEF IsSeq

---- \* Projection steps

LEMMA WREmpty == WR(<<>>, <<>>)
<1>1. Idx(<<>>) = {} BY EmptySeq DEF Idx
<1>2. KIdx(<<>>) = {} BY <1>1 DEF KIdx
<1>3. PW(<<>>, <<>>, [j \in {} |-> 0]) BY <1>1, <1>2 DEF PW, Inc
<1>. QED BY <1>1, <1>3 DEF WR

\* A kept entry enters both queues.
LEMMA WRAppK ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq),
         NEW x, NEW y, Kp(x), Mt(x, y)
  PROVE  WR(Append(bq, x), Append(sq, y))
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. /\ Len(bq) \in Nat /\ Len(sq) \in Nat
      /\ Len(Append(bq, x)) = Len(bq) + 1 /\ Len(Append(sq, y)) = Len(sq) + 1
      /\ Append(bq, x)[Len(bq) + 1] = x /\ Append(sq, y)[Len(sq) + 1] = y
      /\ \A j \in Idx(bq) : Append(bq, x)[j] = bq[j]
      /\ \A j \in Idx(sq) : Append(sq, y)[j] = sq[j]
  BY SeqFacts, AppSeq
<1>. DEFINE g == [j \in 1 .. Len(sq) + 1 |-> IF j <= Len(sq) THEN f[j] ELSE Len(bq) + 1]
<1>3. g \in [Idx(Append(sq, y)) -> Idx(Append(bq, x))] BY <1>1, <1>2 DEF Idx
<1>4. Inc(g, Len(Append(sq, y)))
  <2>. SUFFICES ASSUME NEW i \in 1 .. Len(sq) + 1, NEW j \in 1 .. Len(sq) + 1, i < j
               PROVE  g[i] < g[j]
    BY <1>2 DEF Inc
  <2>1. CASE j <= Len(sq) BY <2>1, <1>1, <1>2 DEF PW, Inc, Idx
  <2>2. CASE j = Len(sq) + 1 BY <2>2, <1>1, <1>2 DEF Idx
  <2>. QED BY <2>1, <2>2, <1>2
<1>5. {g[j] : j \in Idx(Append(sq, y))} = KIdx(Append(bq, x))
  <2>1. {g[j] : j \in Idx(Append(sq, y))} = {f[j] : j \in Idx(sq)} \cup {Len(bq) + 1}
    <3>1. Idx(Append(sq, y)) = Idx(sq) \cup {Len(sq) + 1} BY <1>2 DEF Idx
    <3>2. \A j \in Idx(sq) : g[j] = f[j] BY <1>2 DEF Idx
    <3>3. g[Len(sq) + 1] = Len(bq) + 1 BY <1>2
    <3>. QED BY <3>1, <3>2, <3>3
  <2>2. KIdx(Append(bq, x)) = KIdx(bq) \cup {Len(bq) + 1} BY <1>2 DEF KIdx, Idx
  <2>. QED BY <2>1, <2>2, <1>1 DEF PW
<1>6. \A j \in Idx(Append(sq, y)) : Mt(Append(bq, x)[g[j]], Append(sq, y)[j])
  <2>. SUFFICES ASSUME NEW j \in 1 .. Len(sq) + 1 PROVE Mt(Append(bq, x)[g[j]], Append(sq, y)[j])
    BY <1>2 DEF Idx
  <2>1. CASE j <= Len(sq)
    <3>1. j \in Idx(sq) /\ g[j] = f[j] /\ f[j] \in Idx(bq) BY <2>1, <1>1, <1>2 DEF Idx
    <3>. QED BY <3>1, <1>1, <1>2 DEF PW
  <2>2. CASE j = Len(sq) + 1 BY <2>2, <1>2
  <2>. QED BY <2>1, <2>2, <1>2
<1>. QED BY <1>3, <1>4, <1>5, <1>6 DEF WR, PW

\* A removed entry enters the source queue only.
LEMMA WRAppD ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq), NEW x, ~Kp(x)
  PROVE  WR(Append(bq, x), sq)
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. /\ Len(bq) \in Nat /\ Len(Append(bq, x)) = Len(bq) + 1
      /\ Append(bq, x)[Len(bq) + 1] = x
      /\ \A j \in Idx(bq) : Append(bq, x)[j] = bq[j]
  BY SeqFacts, AppSeq
<1>3. f \in [Idx(sq) -> Idx(Append(bq, x))] BY <1>1, <1>2 DEF Idx
<1>4. KIdx(Append(bq, x)) = KIdx(bq) BY <1>2 DEF KIdx, Idx
<1>5. \A j \in Idx(sq) : Mt(Append(bq, x)[f[j]], sq[j]) BY <1>1, <1>2 DEF PW
<1>. QED BY <1>1, <1>3, <1>4, <1>5 DEF WR, PW

\* The source head is kept: it is the head of the projection, and both
\* tails are related.
LEMMA WRHeadK ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq), bq # <<>>, Kp(Head(bq))
  PROVE  /\ sq # <<>> /\ Mt(Head(bq), Head(sq))
         /\ WR(Tail(bq), Tail(sq))
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. /\ Len(bq) \in Nat /\ Len(sq) \in Nat /\ Len(bq) >= 1 /\ Head(bq) = bq[1]
      /\ Len(Tail(bq)) = Len(bq) - 1
      /\ \A j \in Idx(Tail(bq)) : Tail(bq)[j] = bq[j + 1]
  BY SeqFacts
<1>3. 1 \in KIdx(bq) BY <1>2 DEF KIdx, Idx
<1>4. PICK k \in Idx(sq) : f[k] = 1 BY <1>1, <1>3 DEF PW
<1>5. k = 1
  <2>1. 1 \in Idx(sq) /\ f[1] \in Idx(bq) BY <1>4, <1>1, <1>2 DEF Idx
  <2>2. ~(1 < k) BY <1>4, <2>1, <1>1, <1>2 DEF PW, Inc, Idx
  <2>. QED BY <2>2, <1>2 DEF Idx
<1>6. sq # <<>> /\ Len(sq) >= 1 /\ Head(sq) = sq[1]
      /\ Len(Tail(sq)) = Len(sq) - 1
      /\ \A j \in Idx(Tail(sq)) : Tail(sq)[j] = sq[j + 1]
  BY <1>4, <1>2, SeqFacts DEF Idx
<1>7. Mt(Head(bq), Head(sq)) BY <1>4, <1>5, <1>6, <1>2, <1>1 DEF PW
<1>8. \A j \in Idx(sq) : j > 1 => f[j] > 1 BY <1>4, <1>5, <1>1, <1>2 DEF PW, Inc, Idx
<1>. DEFINE g == [j \in Idx(Tail(sq)) |-> f[j + 1] - 1]
<1>9. g \in [Idx(Tail(sq)) -> Idx(Tail(bq))] BY <1>8, <1>1, <1>2, <1>6 DEF Idx
<1>10. Inc(g, Len(Tail(sq))) BY <1>1, <1>2, <1>6 DEF PW, Inc, Idx
<1>11. {g[j] : j \in Idx(Tail(sq))} = KIdx(Tail(bq))
  <2>1. ASSUME NEW j \in Idx(Tail(sq)) PROVE g[j] \in KIdx(Tail(bq))
    <3>1. j + 1 \in Idx(sq) /\ f[j + 1] \in KIdx(bq) /\ f[j + 1] > 1
      BY <1>1, <1>6, <1>8, <1>2 DEF PW, Idx
    <3>. QED BY <3>1, <1>2, <1>9 DEF KIdx, Idx
  <2>2. ASSUME NEW i \in KIdx(Tail(bq)) PROVE \E j \in Idx(Tail(sq)) : g[j] = i
    <3>1. i + 1 \in KIdx(bq) BY <1>2 DEF KIdx, Idx
    <3>2. PICK m \in Idx(sq) : f[m] = i + 1 BY <3>1, <1>1 DEF PW
    <3>3. m # 1 BY <3>2, <1>4, <1>5, <1>2 DEF KIdx, Idx
    <3>4. m - 1 \in Idx(Tail(sq)) BY <3>3, <1>6, <1>2 DEF Idx
    <3>. QED BY <3>2, <3>4, <1>2 DEF Idx, KIdx
  <2>. QED BY <2>1, <2>2
<1>12. \A j \in Idx(Tail(sq)) : Mt(Tail(bq)[g[j]], Tail(sq)[j])
  <2>. SUFFICES ASSUME NEW j \in Idx(Tail(sq)) PROVE Mt(Tail(bq)[g[j]], Tail(sq)[j]) OBVIOUS
  <2>1. j + 1 \in Idx(sq) /\ g[j] \in Idx(Tail(bq)) /\ g[j] + 1 = f[j + 1]
    BY <1>9, <1>6, <1>1, <1>2 DEF Idx
  <2>2. Tail(bq)[g[j]] = bq[f[j + 1]] /\ Tail(sq)[j] = sq[j + 1] BY <2>1, <1>2, <1>6
  <2>. QED BY <2>1, <2>2, <1>1 DEF PW
<1>. QED BY <1>6, <1>7, <1>9, <1>10, <1>11, <1>12 DEF WR, PW

\* The source head is removed: the projection keeps its head.
LEMMA WRHeadD ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq), bq # <<>>, ~Kp(Head(bq))
  PROVE  WR(Tail(bq), sq)
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. /\ Len(bq) \in Nat /\ Len(sq) \in Nat /\ Len(bq) >= 1 /\ Head(bq) = bq[1]
      /\ Len(Tail(bq)) = Len(bq) - 1
      /\ \A j \in Idx(Tail(bq)) : Tail(bq)[j] = bq[j + 1]
  BY SeqFacts
<1>3. \A j \in Idx(sq) : f[j] > 1
  <2>. SUFFICES ASSUME NEW j \in Idx(sq), f[j] = 1 PROVE FALSE BY <1>1, <1>2 DEF Idx
  <2>1. f[j] \in KIdx(bq) BY <1>1 DEF PW
  <2>. QED BY <2>1, <1>2 DEF KIdx
<1>. DEFINE g == [j \in Idx(sq) |-> f[j] - 1]
<1>4. g \in [Idx(sq) -> Idx(Tail(bq))] BY <1>3, <1>1, <1>2 DEF Idx
<1>5. Inc(g, Len(sq)) BY <1>1, <1>2 DEF PW, Inc, Idx
<1>6. {g[j] : j \in Idx(sq)} = KIdx(Tail(bq))
  <2>1. ASSUME NEW j \in Idx(sq) PROVE g[j] \in KIdx(Tail(bq))
    <3>1. f[j] \in KIdx(bq) /\ f[j] > 1 BY <1>1, <1>3 DEF PW
    <3>. QED BY <3>1, <1>2, <1>4 DEF KIdx, Idx
  <2>2. ASSUME NEW i \in KIdx(Tail(bq)) PROVE \E j \in Idx(sq) : g[j] = i
    <3>1. i + 1 \in KIdx(bq) BY <1>2 DEF KIdx, Idx
    <3>2. PICK m \in Idx(sq) : f[m] = i + 1 BY <3>1, <1>1 DEF PW
    <3>. QED BY <3>2, <1>2 DEF KIdx, Idx
  <2>. QED BY <2>1, <2>2
<1>7. \A j \in Idx(sq) : Mt(Tail(bq)[g[j]], sq[j])
  <2>. SUFFICES ASSUME NEW j \in Idx(sq) PROVE Mt(Tail(bq)[g[j]], sq[j]) OBVIOUS
  <2>1. g[j] \in Idx(Tail(bq)) /\ g[j] + 1 = f[j] BY <1>4, <1>1, <1>2 DEF Idx
  <2>2. Tail(bq)[g[j]] = bq[f[j]] BY <2>1, <1>2
  <2>. QED BY <2>2, <1>1 DEF PW
<1>. QED BY <1>4, <1>5, <1>6, <1>7 DEF WR, PW

\* No kept source entry: the projection is empty.
LEMMA WRNone ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq),
         \A j \in Idx(bq) : ~Kp(bq[j])
  PROVE  sq = <<>>
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. KIdx(bq) = {} BY DEF KIdx
<1>3. Idx(sq) = {} BY <1>1, <1>2 DEF PW
<1>. QED BY <1>3, SeqFacts DEF Idx

\* The image of the projection under a map that Mt preserves.
LEMMA WRImage ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq), NEW F(_), NEW G(_),
         \A b, s : Mt(b, s) => F(s) = G(b)
  PROVE  {F(sq[j]) : j \in Idx(sq)} = {G(bq[i]) : i \in KIdx(bq)}
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. \A j \in Idx(sq) : F(sq[j]) = G(bq[f[j]]) BY <1>1 DEF PW
<1>3. ASSUME NEW i \in KIdx(bq) PROVE \E j \in Idx(sq) : f[j] = i BY <1>1 DEF PW
<1>4. \A j \in Idx(sq) : f[j] \in KIdx(bq) BY <1>1 DEF PW
<1>. QED BY <1>2, <1>3, <1>4

====
