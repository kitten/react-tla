---- MODULE ReleaseStatus ----
EXTENDS ReleaseSplit, FiniteSetTheorems, TLAPS

\* Release status of one live wake (LLP 0170). An owner is released only
\* after one of its references has been counted, and then its count is
\* zero. A blocked owner with a counted reference has a positive count,
\* except while the wake is at its release test.
Seen(h) == \E j \in Pos(L, h) : j < Nx
InFl(h) == pc \in {"L2045", "L2016"} /\ L[i].h = h
OstT == ost \in [Owners -> {"blocked", "init"}]
RelZero == \A h \in Owners : ost[h] = "init" => deps[h] = 0 /\ Seen(h)
BlockPos == \A h \in Owners : ost[h] = "blocked" /\ Seen(h) /\ ~InFl(h) => deps[h] # 0
AtRel == pc = "L2016" => deps[L[i].h] = 0 /\ ost[L[i].h] = "blocked"
DoneAt == pc = "done" => i = Len(L) + 1 \/ Len(L) = 0
SInv == Inv /\ OstT /\ RelZero /\ BlockPos /\ AtRel /\ DoneAt

THEOREM SInitInv == Init => SInv
<1>. SUFFICES ASSUME Init PROVE SInv OBVIOUS
<1>1. Inv BY InitInv
<1>2. IsList(L) /\ DOMAIN L = 1 .. Len(L) BY <1>1, ListLen DEF Inv, TI
<1>3. Nx = 1 BY DEF Init, Nx
<1>4. \A h \in Owners : ~Seen(h) BY <1>2, <1>3 DEF Seen, Pos
<1>. QED BY <1>1, <1>4 DEF SInv, OstT, RelZero, BlockPos, AtRel, DoneAt, Init

THEOREM SStepInv == SInv /\ [Next]_vars => SInv'
<1>. SUFFICES ASSUME SInv, [Next]_vars PROVE SInv' OBVIOUS
<1>a. Inv /\ IsList(L) /\ TI BY DEF SInv, Inv, TI
<1>0. /\ Inv /\ IsList(L) /\ Len(L) \in Nat /\ DOMAIN L = 1 .. Len(L) /\ TI
      /\ OstT /\ RelZero /\ BlockPos /\ AtRel /\ DoneAt
      /\ ext0 \in [Owners -> Nat] /\ deps \in [Owners -> Int]
  BY <1>a, ListLen DEF SInv, TI
<1>1. Inv' BY StepInv DEF SInv
<1>F. L' = L /\ ext0' = ext0
  BY DEF Next, L1019, L1028, L1034, L1040, L729, L2215, L2226, L2273, L2045, L2016,
         Done, Fixed, vars

\* Steps that keep pc out of the release test, Nx, ost and deps.
<1>K. ASSUME Nx' = Nx, ost' = ost, deps' = deps, i' = i,
             pc \notin {"L2045", "L2016"}, pc' \notin {"L2045", "L2016"},
             DoneAt'
      PROVE  SInv'
  BY <1>K, <1>0, <1>1, <1>F DEF SInv, OstT, RelZero, BlockPos, AtRel, Seen, InFl
<1>2. CASE L1019 BY <1>2, <1>K DEF L1019, Nx, Own, DoneAt
<1>3. CASE L1028 BY <1>3, <1>K DEF L1028, Nx, Own, DoneAt
<1>4. CASE L1034
  <2>1. CASE Len(L) = 0
    <3>1. pc' = "done" /\ ost' = ost /\ deps' = deps /\ i' = i BY <1>4, <2>1 DEF L1034, Own
    <3>2. \A h \in Owners : ~Seen(h)' BY <2>1, <1>0, <1>F DEF Seen, Pos
    <3>3. \A h \in Owners : ~Seen(h) BY <2>1, <1>0 DEF Seen, Pos
    <3>4. \A h \in Owners : ost[h] = "blocked" BY <3>3, <1>0 DEF RelZero, OstT
    <3>. QED BY <1>1, <3>1, <3>2, <3>4, <2>1, <1>0, <1>F
           DEF SInv, OstT, RelZero, BlockPos, AtRel, DoneAt
  <2>2. CASE Len(L) # 0 BY <1>4, <2>2, <1>K DEF L1034, Nx, Own, DoneAt
  <2>. QED BY <2>1, <2>2
<1>5. CASE L1040
  <2>1. \A h \in Owners : ~Seen(h)' BY <1>5, <1>0, <1>F DEF L1040, Nx, Seen, Pos
  <2>2. \A h \in Owners : ~Seen(h) BY <1>5, <1>0 DEF L1040, Nx, Seen, Pos
  <2>3. \A h \in Owners : ost[h] = "blocked" BY <2>2, <1>0 DEF RelZero, OstT
  <2>4. ost' = ost /\ pc' = "L729" BY <1>5 DEF L1040, Own
  <2>. QED BY <2>1, <2>3, <2>4, <1>0, <1>1 DEF SInv, OstT, RelZero, BlockPos, AtRel, DoneAt
<1>6. CASE L729
  <2>1. i \in 1 .. Len(L) + 1 BY <1>6, <1>0 DEF L729, TI
  <2>. QED BY <1>6, <2>1, <1>K, <1>0, <1>F DEF L729, Nx, Own, DoneAt
<1>7. CASE L2215 BY <1>7, <1>K DEF L2215, Nx, Own, DoneAt
<1>8. CASE L2226 BY <1>8, <1>K DEF L2226, Nx, Own, DoneAt
<1>9. CASE L2273
  <2>0. i \in 1 .. Len(L) /\ L[i].h \in Owners BY <1>9, <1>0 DEF L2273, TI
  <2>1. Nx = i /\ Nx' = i + 1 /\ pc' = "L2045" /\ i' = i /\ ost' = ost
        /\ deps' = [deps EXCEPT ![L[i].h] = @ - 1]
    BY <1>9 DEF L2273, Nx, Item
  <2>2. ost[L[i].h] = "blocked"
    <3>1. Cardinality(Rest(L, L[i].h, i)) = 1 + Cardinality(Rest(L, L[i].h, i + 1))
          /\ Cardinality(Rest(L, L[i].h, i + 1)) \in Nat
      BY <2>0, <1>0, RestStep, RestFinite
    <3>2. deps[L[i].h] = ext0[L[i].h] + Cardinality(Rest(L, L[i].h, i))
      BY <2>0, <2>1, <1>0 DEF Inv, CountInv
    <3>3. ext0[L[i].h] \in Nat BY <2>0, <1>0 DEF TI
    <3>. QED BY <3>1, <3>2, <3>3, <2>0, <1>0 DEF RelZero, OstT
  <2>3. ASSUME NEW h \in Owners, h # L[i].h PROVE Seen(h)' = Seen(h)
    BY <2>0, <2>1, <2>3, <1>F, <1>0 DEF Seen, Pos
  <2>4. RelZero' BY <2>1, <2>2, <2>3, <2>0, <1>0 DEF RelZero, OstT, TI
  <2>5. BlockPos'
    <3>. SUFFICES ASSUME NEW h \in Owners, ost'[h] = "blocked", Seen(h)', ~InFl(h)'
                  PROVE  deps'[h] # 0
      BY DEF BlockPos
    <3>1. h # L[i].h BY <2>1, <1>F DEF InFl
    <3>2. ~InFl(h) BY <1>9 DEF L2273, InFl
    <3>. QED BY <3>1, <3>2, <2>1, <2>3, <2>0, <1>0 DEF BlockPos, TI
  <2>. QED BY <1>1, <2>1, <2>4, <2>5, <1>0 DEF SInv, OstT, AtRel, DoneAt
<1>10. CASE L2045
  <2>0. i \in 1 .. Len(L) /\ L[i].h \in Owners /\ pc = "L2045" BY <1>10, <1>0 DEF L2045, TI
  <2>a. Nx = i + 1 /\ ost' = ost /\ deps' = deps BY <1>10 DEF L2045, Nx, Own
  <2>1. CASE deps[L[i].h] = 0 /\ ost[L[i].h] = "blocked"
    <3>1. pc' = "L2016" /\ i' = i /\ Nx' = i + 1 BY <1>10, <2>1 DEF L2045, Item, Nx
    <3>. QED BY <1>1, <2>0, <2>1, <2>a, <3>1, <1>0, <1>F
           DEF SInv, OstT, RelZero, BlockPos, AtRel, DoneAt, Seen, InFl
  <2>2. CASE ~(deps[L[i].h] = 0 /\ ost[L[i].h] = "blocked")
    <3>1. pc' = "L729" /\ i' = i + 1 /\ Nx' = i + 1 BY <1>10, <2>2 DEF L2045, Item, Nx
    <3>2. BlockPos'
      <4>. SUFFICES ASSUME NEW h \in Owners, ost'[h] = "blocked", Seen(h)', ~InFl(h)'
                    PROVE  deps'[h] # 0
        BY DEF BlockPos
      <4>1. CASE h = L[i].h BY <4>1, <2>2, <2>a
      <4>2. CASE h # L[i].h
        <5>1. Seen(h) BY <2>a, <3>1, <1>F DEF Seen
        <5>2. ~InFl(h) BY <4>2 DEF InFl
        <5>. QED BY <5>1, <5>2, <2>a, <1>0 DEF BlockPos
      <4>. QED BY <4>1, <4>2
    <3>. QED BY <1>1, <2>0, <2>a, <3>1, <3>2, <1>0, <1>F
           DEF SInv, OstT, RelZero, AtRel, DoneAt, Seen
  <2>. QED BY <2>1, <2>2
<1>11. CASE L2016
  <2>0. i \in 1 .. Len(L) /\ L[i].h \in Owners /\ pc = "L2016" BY <1>11, <1>0 DEF L2016, TI
  <2>1. /\ Nx = i + 1 /\ Nx' = i + 1 /\ pc' = "L729" /\ i' = i + 1 /\ deps' = deps
        /\ ost' = [ost EXCEPT ![L[i].h] = "init"]
    BY <1>11 DEF L2016, Nx, Item
  <2>2. deps[L[i].h] = 0 BY <2>0, <1>0 DEF AtRel
  <2>3. Seen(L[i].h)
    <3>1. i \in Pos(L, L[i].h) /\ i < i + 1 BY <2>0, <1>0 DEF Pos
    <3>. QED BY <3>1, <2>1 DEF Seen
  <2>4. \A h \in Owners : Seen(h)' = Seen(h) BY <2>1, <1>F DEF Seen
  <2>5. RelZero' BY <2>1, <2>2, <2>3, <2>4, <2>0, <1>0 DEF RelZero, OstT, TI
  <2>6. BlockPos'
    <3>. SUFFICES ASSUME NEW h \in Owners, ost'[h] = "blocked", Seen(h)', ~InFl(h)'
                  PROVE  deps'[h] # 0
      BY DEF BlockPos
    <3>1. h # L[i].h BY <2>1, <2>0, <1>0 DEF OstT
    <3>2. ~InFl(h) BY <3>1 DEF InFl
    <3>. QED BY <3>1, <3>2, <2>1, <2>4, <2>0, <1>0 DEF BlockPos, TI, OstT
  <2>. QED BY <1>1, <2>1, <2>5, <2>6, <2>0, <1>0 DEF SInv, OstT, AtRel, DoneAt
<1>12. CASE Done
  BY <1>12, <1>0, <1>1 DEF Done, vars, SInv, OstT, RelZero, BlockPos, AtRel, DoneAt, Seen,
                           InFl, Nx, Pos
<1>13. CASE UNCHANGED vars
  BY <1>13, <1>0, <1>1 DEF vars, SInv, OstT, RelZero, BlockPos, AtRel, DoneAt, Seen, InFl,
                           Nx, Pos
<1>. QED BY <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10, <1>11, <1>12, <1>13
       DEF Next

THEOREM StatusInvariant == Spec => []SInv
BY SInitInv, SStepInv, PTL DEF Spec

\* When the wake returns, an owner is released exactly when the list has
\* a reference of it and it has no outside dependency.
THEOREM DoneStatus ==
  ASSUME SInv, pc = "done", NEW h \in Owners
  PROVE  ost[h] = "init" <=> Cnt(L, h) > 0 /\ ext0[h] = 0
<1>a. IsList(L) /\ TI BY DEF SInv, Inv, TI
<1>0. IsList(L) /\ Len(L) \in Nat /\ DOMAIN L = 1 .. Len(L) /\ TI BY <1>a, ListLen
<1>1. Nx = i BY DEF Nx
<1>2. Seen(h) <=> Pos(L, h) # {} BY <1>0, <1>1 DEF SInv, DoneAt, Seen, Pos
<1>3. Rest(L, h, Nx) = {} BY <1>0, <1>1 DEF SInv, DoneAt, Rest, Pos
<1>4. deps[h] = ext0[h] /\ ext0[h] \in Nat
  BY <1>3, <1>0, FS_EmptySet DEF SInv, Inv, CountInv, TI
<1>5. IsFiniteSet(Pos(L, h)) BY <1>0, FS_Interval, FS_Subset DEF Pos
<1>6. Cnt(L, h) > 0 <=> Pos(L, h) # {} BY <1>5, FS_EmptySet, FS_CardinalityType DEF Cnt
<1>7. ~InFl(h) BY DEF InFl
<1>8. ost[h] = "init" \/ ost[h] = "blocked" BY DEF SInv, OstT
<1>. QED BY <1>2, <1>4, <1>6, <1>7, <1>8 DEF SInv, RelZero, BlockPos
====
