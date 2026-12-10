---- MODULE ReleaseSplit ----
EXTENDS FlightRefRelease, FiniteSetTheorems

\* The references of owner h that the live wake has not yet counted down.
Rest(q, h, k) == {j \in Pos(q, h) : j >= k}
Nx == CASE pc \in {"L1019", "L1028", "L1034", "L1040"} -> 1
        [] pc \in {"L729", "L2215", "L2226", "L2273", "done"} -> i
        [] OTHER -> i + 1
Pcs == {"L1019", "L1028", "L1034", "L1040", "L729", "L2215", "L2226",
        "L2273", "L2045", "L2016", "done"}

IsList(q) == \E S : q \in Seq(S)

TI ==
  /\ IsList(L)
  /\ \A j \in DOMAIN L : L[j].h \in Owners
  /\ ext0 \in [Owners -> Nat]
  /\ deps \in [Owners -> Int]
  /\ pc \in Pcs
  /\ i \in Int
  /\ pc \in {"L1019", "L1028", "L1034", "L1040"} => i = 0
  /\ pc \in {"L2215", "L2226", "L2273", "L2045", "L2016"} => i \in 1 .. Len(L)
  /\ pc = "L729" => i \in 1 .. Len(L) + 1

CountInv == \A h \in Owners : deps[h] = ext0[h] + Cardinality(Rest(L, h, Nx))
Inv == TI /\ CountInv

LEMMA ListsSeq == \A q \in Lists : q \in Seq(Refs)
<1>. SUFFICES ASSUME NEW q \in Lists PROVE q \in Seq(Refs) OBVIOUS
<1>1. \E n \in Nat : q \in [1 .. n -> Refs] BY DEF Lists
<1>. QED BY <1>1

LEMMA ListLen ==
  ASSUME NEW q, IsList(q)
  PROVE  DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat
BY DEF IsList

LEMMA RestFinite ==
  ASSUME NEW q, IsList(q), NEW h, NEW k \in Int
  PROVE  IsFiniteSet(Rest(q, h, k)) /\ Cardinality(Rest(q, h, k)) \in Nat
<1>1. Rest(q, h, k) \subseteq 1 .. Len(q) BY ListLen DEF Rest, Pos
<1>2. IsFiniteSet(1 .. Len(q)) BY ListLen, FS_Interval
<1>3. IsFiniteSet(Rest(q, h, k)) BY <1>1, <1>2, FS_Subset
<1>. QED BY <1>3, FS_CardinalityType

LEMMA RestStep ==
  ASSUME NEW q, IsList(q), NEW h, NEW k \in 1 .. Len(q)
  PROVE  Cardinality(Rest(q, h, k)) = (IF q[k].h = h THEN 1 ELSE 0) + Cardinality(Rest(q, h, k + 1))
<1>1. IsFiniteSet(Rest(q, h, k + 1)) /\ Cardinality(Rest(q, h, k + 1)) \in Nat BY RestFinite, ListLen
<1>2. k \notin Rest(q, h, k + 1) BY DEF Rest
<1>3. CASE q[k].h = h
  <2>1. Rest(q, h, k) = Rest(q, h, k + 1) \cup {k} BY <1>3, ListLen DEF Rest, Pos
  <2>. QED BY <2>1, <1>1, <1>2, <1>3, FS_AddElement
<1>4. CASE q[k].h # h
  <2>1. Rest(q, h, k) = Rest(q, h, k + 1) BY <1>4, ListLen DEF Rest, Pos
  <2>. QED BY <2>1, <1>1, <1>4
<1>. QED BY <1>3, <1>4

LEMMA RestEmpty ==
  ASSUME NEW q, IsList(q), NEW h, NEW k \in Int, k > Len(q) \/ (k <= 0 /\ Len(q) = 0)
  PROVE  Cardinality(Rest(q, h, k)) = 0
<1>1. Rest(q, h, k) = {} BY ListLen DEF Rest, Pos
<1>. QED BY <1>1, FS_EmptySet

THEOREM InitInv == Init => Inv
<1>. SUFFICES ASSUME Init PROVE Inv OBVIOUS
<1>0. IsList(L) BY ListsSeq DEF Init, IsList
<1>3. ASSUME NEW h \in Owners PROVE Rest(L, h, 1) = Pos(L, h)
  BY <1>0, ListLen DEF Init, Rest, Pos
<1>4. \A h \in Owners : Cnt(L, h) \in Nat BY <1>0, <1>3, RestFinite DEF Init, Cnt
<1>5. \A j \in DOMAIN L : L[j].h \in Owners BY DEF Init, Lists, Refs
<1>1. TI BY <1>0, <1>4, <1>5 DEF Init, TI, Pcs
<1>2. Nx = 1 BY DEF Init, Nx
<1>. QED BY <1>1, <1>2, <1>3 DEF Init, Inv, CountInv, Cnt

THEOREM StepInv == Inv /\ [Next]_vars => Inv'
<1>. SUFFICES ASSUME Inv, [Next]_vars PROVE Inv' OBVIOUS
<1>. USE DEF Inv, TI, Pcs
<1>0. /\ IsList(L) /\ Len(L) \in Nat /\ DOMAIN L = 1 .. Len(L) BY ListLen
<1>1. CASE L1019 BY <1>1 DEF L1019, Fixed, Own, CountInv, Nx
<1>2. CASE L1028 BY <1>2 DEF L1028, Fixed, Own, CountInv, Nx
<1>3. CASE L1034
  <2>1. TI' BY <1>3 DEF L1034, Fixed, Own
  <2>2. CASE Len(L) = 0
    <3>1. pc' = "done" /\ i' = 0 /\ i = 0 BY <1>3, <2>2 DEF L1034, Fixed, Own
    <3>2. \A h \in Owners : Cardinality(Rest(L, h, 1)) = 0 /\ Cardinality(Rest(L, h, 0)) = 0
      BY <2>2, <1>0, RestEmpty
    <3>. QED BY <1>3, <2>1, <3>1, <3>2 DEF L1034, Fixed, Own, CountInv, Nx
  <2>3. CASE Len(L) # 0
    BY <1>3, <2>1, <2>3 DEF L1034, Fixed, Own, CountInv, Nx
  <2>. QED BY <2>2, <2>3
<1>4. CASE L1040 BY <1>4, <1>0 DEF L1040, Fixed, Own, CountInv, Nx
<1>5. CASE L729
  <2>1. CASE i <= Len(L) BY <1>5, <2>1 DEF L729, Fixed, Own, CountInv, Nx
  <2>2. CASE ~(i <= Len(L)) BY <1>5, <2>2 DEF L729, Fixed, Own, CountInv, Nx
  <2>. QED BY <2>1, <2>2
<1>6. CASE L2215 BY <1>6 DEF L2215, Fixed, Own, CountInv, Nx
<1>7. CASE L2226 BY <1>7 DEF L2226, Fixed, Own, CountInv, Nx
<1>8. CASE L2273
  <2>1. i \in 1 .. Len(L) /\ L[i].h \in Owners BY <1>8, <1>0 DEF L2273
  <2>2. TI' BY <1>8, <2>1 DEF L2273, Fixed, Item
  <2>3. Nx = i /\ Nx' = i + 1 BY <1>8 DEF L2273, Nx
  <2>4. ASSUME NEW h \in Owners
        PROVE  deps'[h] = ext0'[h] + Cardinality(Rest(L', h, Nx'))
    <3>1. Cardinality(Rest(L, h, i)) = (IF L[i].h = h THEN 1 ELSE 0) + Cardinality(Rest(L, h, i + 1))
      BY <2>1, RestStep
    <3>2. Cardinality(Rest(L, h, i + 1)) \in Nat BY <2>1, RestFinite
    <3>3. deps[h] = ext0[h] + Cardinality(Rest(L, h, i)) BY <2>3 DEF CountInv
    <3>4. deps' = [deps EXCEPT ![L[i].h] = @ - 1] /\ L' = L /\ ext0' = ext0
      BY <1>8 DEF L2273, Item, Fixed
    <3>. QED BY <3>1, <3>2, <3>3, <3>4, <2>1, <2>3
  <2>. QED BY <2>2, <2>4 DEF CountInv
<1>9. CASE L2045
  <2>1. CASE deps[L[Item(i)].h] = 0 /\ ost[L[Item(i)].h] = "blocked"
    BY <1>9, <2>1 DEF L2045, Fixed, Own, CountInv, Nx
  <2>2. CASE ~(deps[L[Item(i)].h] = 0 /\ ost[L[Item(i)].h] = "blocked")
    BY <1>9, <2>2, <1>0 DEF L2045, Fixed, Own, CountInv, Nx
  <2>. QED BY <2>1, <2>2
<1>10. CASE L2016 BY <1>10, <1>0 DEF L2016, Fixed, Own, CountInv, Nx
<1>11. CASE Done BY <1>11 DEF Done, vars, CountInv, Nx
<1>12. CASE UNCHANGED vars BY <1>12 DEF vars, CountInv, Nx
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12 DEF Next

\* Deletion split. Kp is any set of list positions: the references of
\* kept fields. The retained count of h is its outside count plus its
\* kept references still to count down; the removed count is the rest.
Kept(Kp, h) == {j \in Rest(L, h, Nx) : j \in Kp}
Removed(Kp, h) == {j \in Rest(L, h, Nx) : j \notin Kp}
Retained(Kp, h) == ext0[h] + Cardinality(Kept(Kp, h))

LEMMA SplitCard ==
  ASSUME TI, NEW Kp, NEW h
  PROVE  /\ Cardinality(Kept(Kp, h)) \in Nat
         /\ Cardinality(Removed(Kp, h)) \in Nat
         /\ Cardinality(Rest(L, h, Nx)) = Cardinality(Kept(Kp, h)) + Cardinality(Removed(Kp, h))
<1>1. Nx \in Int BY DEF TI, Nx, Pcs
<1>2. IsFiniteSet(Rest(L, h, Nx)) BY <1>1, RestFinite DEF TI
<1>3. IsFiniteSet(Kept(Kp, h)) /\ IsFiniteSet(Removed(Kp, h)) BY <1>2, FS_Subset DEF Kept, Removed
<1>4. Rest(L, h, Nx) = Kept(Kp, h) \cup Removed(Kp, h) /\ Kept(Kp, h) \cap Removed(Kp, h) = {}
  BY DEF Kept, Removed
<1>. QED BY <1>3, <1>4, FS_CardinalityType, FS_Union, FS_EmptySet

\* The Bg count is the retained count plus the removed count.
THEOREM DepsSplit ==
  ASSUME Inv, NEW Kp, NEW h \in Owners
  PROVE  /\ deps[h] = Retained(Kp, h) + Cardinality(Removed(Kp, h))
         /\ Retained(Kp, h) \in Nat
BY SplitCard DEF Inv, CountInv, Retained, TI

\* Zero direction. A retained count of zero with removed references left
\* is a positive Bg count, so the live wake does not release h there.
THEOREM RetainedZeroKeepsBg ==
  ASSUME Inv, NEW Kp, NEW h \in Owners,
         Retained(Kp, h) = 0, Cardinality(Removed(Kp, h)) > 0
  PROVE  /\ deps[h] > 0
         /\ ~(pc = "L2045" /\ L[i].h = h /\ L2045 /\ pc' = "L2016")
<1>2. deps[h] = Retained(Kp, h) + Cardinality(Removed(Kp, h)) BY DepsSplit
<1>3. Cardinality(Removed(Kp, h)) \in Nat BY SplitCard DEF Inv
<1>1. deps[h] > 0 BY <1>2, <1>3
<1>. QED BY <1>1 DEF L2045, Item

\* When the live wake releases h, both counts are zero.
THEOREM ReleaseZeroBoth ==
  ASSUME Inv, NEW Kp, L2045, pc' = "L2016"
  PROVE  LET h == L[i].h IN
           Retained(Kp, h) = 0 /\ Cardinality(Removed(Kp, h)) = 0
<1>0. IsList(L) /\ pc = "L2045" BY DEF Inv, TI, L2045
<1>4. i \in 1 .. Len(L) BY <1>0 DEF Inv, TI
<1>1. i \in 1 .. Len(L) /\ L[i].h \in Owners BY <1>0, <1>4, ListLen DEF Inv, TI
<1>2. deps[L[i].h] = 0 BY DEF L2045, Item
<1>3. Cardinality(Removed(Kp, L[i].h)) \in Nat BY <1>1, SplitCard DEF Inv
<1>. QED BY <1>1, <1>2, <1>3, DepsSplit
====
