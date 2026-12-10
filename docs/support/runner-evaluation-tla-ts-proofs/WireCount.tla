---- MODULE WireCount ----
EXTENDS WireProj, FiniteSetTheorems

\* Counting facts of the kept projection of WireProjDef. The length of a
\* projection is the number of kept source entries, so a kept entry that
\* enters the source must enter the projection, as its last entry.

LEMMA IdxCard ==
  ASSUME NEW q, IsSeq(q)
  PROVE  IsFiniteSet(Idx(q)) /\ Cardinality(Idx(q)) = Len(q)
<1>1. Len(q) \in Nat BY SeqFacts
<1>. QED BY <1>1, FS_Interval DEF Idx

LEMMA WRCard ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq)
  PROVE  IsFiniteSet(KIdx(bq)) /\ Cardinality(KIdx(bq)) = Len(sq)
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. Len(sq) \in Nat /\ Len(bq) \in Nat BY SeqFacts
<1>3. f \in [Idx(sq) -> KIdx(bq)] BY <1>1 DEF PW
<1>4. \A a, b \in Idx(sq) : f[a] = f[b] => a = b
  <2>. SUFFICES ASSUME NEW a \in Idx(sq), NEW b \in Idx(sq), a # b PROVE f[a] # f[b] OBVIOUS
  <2>1. a < b \/ b < a BY <1>2 DEF Idx
  <2>2. f[a] \in Int /\ f[b] \in Int BY <1>1, <1>2 DEF Idx
  <2>. QED BY <2>1, <2>2, <1>1 DEF PW, Inc, Idx
<1>5. \A t \in KIdx(bq) : \E s \in Idx(sq) : f[s] = t BY <1>1 DEF PW
<1>6. f \in Bijection(Idx(sq), KIdx(bq))
  <2>1. f \in Injection(Idx(sq), KIdx(bq)) BY <1>3, <1>4 DEF Injection, IsInjective
  <2>2. f \in Surjection(Idx(sq), KIdx(bq)) BY <1>3, <1>5 DEF Surjection
  <2>. QED BY <2>1, <2>2 DEF Bijection
<1>7. ExistsBijection(Idx(sq), KIdx(bq)) BY <1>6 DEF ExistsBijection
<1>8. IsFiniteSet(Idx(sq)) /\ Cardinality(Idx(sq)) = Len(sq) BY IdxCard
<1>. QED BY <1>7, <1>8, FS_Bijection

\* A kept source entry lengthens every projection by one.
LEMMA WRAppCount ==
  ASSUME NEW bq, NEW sq, NEW s2, IsSeq(bq), IsSeq(sq), IsSeq(s2), WR(bq, sq),
         NEW x, Kp(x), WR(Append(bq, x), s2)
  PROVE  Len(s2) = Len(sq) + 1
<1>1. /\ IsSeq(Append(bq, x)) /\ Len(Append(bq, x)) = Len(bq) + 1
      /\ Append(bq, x)[Len(bq) + 1] = x
      /\ \A j \in Idx(bq) : Append(bq, x)[j] = bq[j]
  BY AppSeq
<1>2. Len(bq) \in Nat BY SeqFacts
<1>3. KIdx(Append(bq, x)) = KIdx(bq) \cup {Len(bq) + 1} BY <1>1, <1>2 DEF KIdx, Idx
<1>4. Len(bq) + 1 \notin KIdx(bq) BY <1>2 DEF KIdx, Idx
<1>5. IsFiniteSet(KIdx(bq)) /\ Cardinality(KIdx(bq)) = Len(sq) BY WRCard
<1>6. Cardinality(KIdx(Append(bq, x))) = Len(s2) BY <1>1, WRCard
<1>7. Cardinality(KIdx(bq) \cup {Len(bq) + 1}) = Cardinality(KIdx(bq)) + 1
  BY <1>4, <1>5, FS_AddElement
<1>. QED BY <1>3, <1>5, <1>6, <1>7

\* A kept source entry and a projection entry that enter together are
\* matched by Mt.
LEMMA WRAppLast ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), NEW x, NEW y, Kp(x),
         WR(Append(bq, x), Append(sq, y))
  PROVE  Mt(x, y)
<1>. DEFINE b2 == Append(bq, x)  s2 == Append(sq, y)  n == Len(bq)  m == Len(sq) + 1
<1>1. /\ Len(b2) = n + 1 /\ b2[n + 1] = x /\ Len(s2) = m /\ s2[m] = y
      /\ n \in Nat /\ Len(sq) \in Nat
  BY AppSeq, SeqFacts
<1>2. PICK g \in [Idx(s2) -> Idx(b2)] : PW(b2, s2, g) BY DEF WR
<1>3. n + 1 \in KIdx(b2) BY <1>1 DEF KIdx, Idx
<1>4. PICK j \in Idx(s2) : g[j] = n + 1 BY <1>2, <1>3 DEF PW
<1>5. j = m
  <2>. SUFFICES ASSUME j # m PROVE FALSE OBVIOUS
  <2>1. j < m /\ m \in Idx(s2) BY <1>1, <1>4 DEF Idx
  <2>2. g[j] < g[m] BY <2>1, <1>1, <1>2 DEF PW, Inc, Idx
  <2>3. g[m] \in 1 .. n + 1 BY <2>1, <1>1, <1>2 DEF Idx
  <2>. QED BY <2>2, <2>3, <1>4, <1>1
<1>. QED BY <1>1, <1>2, <1>4, <1>5 DEF PW

\* A source with a kept entry has a nonempty projection, whose head is
\* matched to a kept source entry.
LEMMA WRHeadOf ==
  ASSUME NEW bq, NEW sq, IsSeq(bq), IsSeq(sq), WR(bq, sq), KIdx(bq) # {}
  PROVE  sq # <<>> /\ \E i \in KIdx(bq) : Mt(bq[i], Head(sq))
<1>1. PICK f \in [Idx(sq) -> Idx(bq)] : PW(bq, sq, f) BY DEF WR
<1>2. Idx(sq) # {} BY <1>1 DEF PW
<1>3. sq # <<>> /\ Len(sq) >= 1 /\ Head(sq) = sq[1] /\ 1 \in Idx(sq)
  BY <1>2, SeqFacts DEF Idx
<1>. QED BY <1>1, <1>3 DEF PW

====
