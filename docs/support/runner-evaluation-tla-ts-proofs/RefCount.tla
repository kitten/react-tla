---- MODULE RefCount ----
EXTENDS FlightRefRelease, FiniteSetTheorems

Rest(q, h, k) == {j \in Pos(q, h) : j >= k}

LEMMA RestFinite ==
  ASSUME NEW n \in Nat, NEW q \in [1 .. n -> Refs], NEW h, NEW k \in Int
  PROVE  IsFiniteSet(Rest(q, h, k)) /\ Cardinality(Rest(q, h, k)) \in Nat
<1>1. Rest(q, h, k) \subseteq 1 .. n BY DEF Rest, Pos
<1>2. IsFiniteSet(1 .. n) BY FS_Interval
<1>3. IsFiniteSet(Rest(q, h, k)) BY <1>1, <1>2, FS_Subset
<1>. QED BY <1>3, FS_CardinalityType

LEMMA RestStep ==
  ASSUME NEW n \in Nat, NEW q \in [1 .. n -> Refs], NEW h, NEW k \in 1 .. n
  PROVE  Cardinality(Rest(q, h, k)) = (IF q[k].h = h THEN 1 ELSE 0) + Cardinality(Rest(q, h, k + 1))
<1>1. IsFiniteSet(Rest(q, h, k + 1)) /\ Cardinality(Rest(q, h, k + 1)) \in Nat BY RestFinite
<1>2. k \notin Rest(q, h, k + 1) BY DEF Rest
<1>3. CASE q[k].h = h
  <2>1. Rest(q, h, k) = Rest(q, h, k + 1) \cup {k} BY <1>3 DEF Rest, Pos
  <2>. QED BY <2>1, <1>1, <1>2, <1>3, FS_AddElement
<1>4. CASE q[k].h # h
  <2>1. Rest(q, h, k) = Rest(q, h, k + 1) BY <1>4 DEF Rest, Pos
  <2>. QED BY <2>1, <1>1, <1>4
<1>. QED BY <1>3, <1>4

LEMMA RestEnds ==
  ASSUME NEW n \in Nat, NEW q \in [1 .. n -> Refs], NEW h
  PROVE  /\ Cardinality(Rest(q, h, 1)) = Cnt(q, h)
         /\ Cardinality(Rest(q, h, n + 1)) = 0
<1>1. Rest(q, h, 1) = Pos(q, h) BY DEF Rest, Pos
<1>2. Rest(q, h, n + 1) = {} BY DEF Rest, Pos
<1>. QED BY <1>1, <1>2, FS_EmptySet DEF Cnt

THEOREM CntNat == \A q \in Lists, h \in Owners : Cnt(q, h) \in Nat
<1>. SUFFICES ASSUME NEW q \in Lists, NEW h \in Owners PROVE Cnt(q, h) \in Nat OBVIOUS
<1>1. \E n \in Nat : q \in [1 .. n -> Refs] BY DEF Lists
<1>. QED BY <1>1, RestFinite, RestEnds
====
