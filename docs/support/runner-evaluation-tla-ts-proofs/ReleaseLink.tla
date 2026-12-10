---- MODULE ReleaseLink ----
EXTENDS Integers, Sequences, FiniteSets, FiniteSetTheorems, TLAPS

\* A driver-first product of two live wakes of one key (LLP 0170). Bg runs
\* the full list bL. Sm runs sL, the references at the kept positions kp
\* of bL, in order. Each Bg step leaves the same step for Sm at a kept
\* position and no step at a removed one: the deletion map of the
\* candidate root-wake link at 2404833, for one wake.
CONSTANTS Owners, NB, NS

VARIABLES bpc, bsst, bi, bL, bkind, bext0, bfill, bhv, bdeps, bost, boval,
          brelAt, brelOK, bnrel,
          spc, ssst, si, sL, skind, sext0, sfill, shv, sdeps, sost, soval,
          srelAt, srelOK, snrel,
          kp

bvars == <<bpc, bsst, bi, bL, bkind, bext0, bfill, bhv, bdeps, bost, boval,
           brelAt, brelOK, bnrel>>
svars == <<spc, ssst, si, sL, skind, sext0, sfill, shv, sdeps, sost, soval,
           srelAt, srelOK, snrel>>

B == INSTANCE ReleaseSplit
       WITH Owners <- Owners, N <- NB, pc <- bpc, sst <- bsst, i <- bi, L <- bL,
            kind <- bkind, ext0 <- bext0, fill <- bfill, hv <- bhv, deps <- bdeps,
            ost <- bost, oval <- boval, relAt <- brelAt, relOK <- brelOK, nrel <- bnrel
S == INSTANCE FlightRefRelease
       WITH Owners <- Owners, N <- NS, pc <- spc, sst <- ssst, i <- si, L <- sL,
            kind <- skind, ext0 <- sext0, fill <- sfill, hv <- shv, deps <- sdeps,
            ost <- sost, oval <- soval, relAt <- srelAt, relOK <- srelOK, nrel <- snrel

LEMMA CardB == \A X : B!Cardinality(X) = Cardinality(X)
  BY DEF B!Cardinality, Cardinality

LEMMA FinB == \A X : B!IsFiniteSet(X) = IsFiniteSet(X)
  BY DEF B!IsFiniteSet, IsFiniteSet

LEMMA CardS == \A X : S!Cardinality(X) = Cardinality(X)
  BY DEF S!Cardinality, Cardinality

\* ---- Retained list ----
\* Rk(k): kept positions before k. The kept position k is Sm position
\* Rk(k) + 1.
KS == Cardinality(kp)
Rk(k) == Cardinality({j \in kp : j < k})
Proj == /\ B!IsList(sL)
        /\ DOMAIN sL = 1 .. KS
        /\ \A k \in kp : sL[Rk(k) + 1] = bL[k]
\* Kept references of h at or after k; the retained count at k.
KR(h, k) == {j \in B!Rest(bL, h, k) : j \in kp}
\* Out(h) is the part of Bg's outside count that Sm does not have:
\* references of h on removed fields in other lists. SRet(h) is the
\* retained count: Sm's outside count plus the kept references of h that
\* Bg has not yet counted down.
Out(h) == bext0[h] - sext0[h]
SRet(h) == sext0[h] + Cardinality(B!Kept(kp, h))

\* ---- Product ----
Pre == {"L1019", "L1028", "L1034", "L1040"}
Mid == {"L2215", "L2226", "L2273", "L2045", "L2016"}
LoopPcs == {"L729"} \cup Mid

\* Where Sm is for each Bg statement: the same statement at a kept
\* position, and before the next kept reference at a removed one.
Align ==
  /\ bpc \in Pre => spc = bpc /\ si = 0
  /\ bpc = "L729" => spc = "L729" /\ si = Rk(bi) + 1
  /\ bpc \in Mid => /\ si = Rk(bi) + 1
                    /\ spc = IF bi \in kp THEN bpc ELSE "L729"
  /\ bpc = "done" => spc = "done" /\ bi = Len(bL) + 1
  /\ bpc = "L2016" => bi \in kp

\* The step that Bg leaves for Sm.
Matched == \/ bpc \in Pre
           \/ bpc = "L729" /\ (bi \in kp \/ bi > Len(bL))
           \/ bpc \in Mid /\ bi \in kp
Follow == IF Matched THEN S!Next /\ spc = bpc ELSE UNCHANGED svars

\* An owner that Bg has passed a kept reference of, outside the release
\* of the current reference.
InFlight(h) == bpc \in {"L2045", "L2016"} /\ bi \in kp /\ bL[bi].h = h
Passed(h) == \E j \in kp : bL[j].h = h /\ j < bi
PassedInv ==
  \A h \in Owners :
    bpc \in LoopPcs /\ ~InFlight(h) /\ Passed(h) /\ SRet(h) = 0
      => bost[h] # "blocked"

\* ---- Cuts ----
H0 == bL[bi].h
\* B11 K3: Sm releases the owner at a kept reference while Bg still
\* waits for references of removed fields.
K3Cut == /\ bpc = "L2045" /\ bi \in kp
         /\ sdeps[H0] = 0 /\ sost[H0] = "blocked" /\ bdeps[H0] # 0
\* Bg releases the owner at a removed reference: Sm has no step for it.
RemovedCut == /\ bpc = "L2045" /\ bi \notin kp
              /\ bdeps[H0] = 0 /\ bost[H0] = "blocked"
Cut == K3Cut \/ RemovedCut

\* The coupling. Sm's count of each owner is the retained count.
Static == /\ B!Inv
          /\ kp \subseteq DOMAIN bL /\ kp # {}
          /\ Proj
          /\ sext0 \in [Owners -> Nat]
          /\ \A h \in Owners : Out(h) \in Nat
Count == /\ sdeps \in [Owners -> Int]
         /\ \A h \in Owners : sdeps[h] = SRet(h)
Local == /\ ssst = bsst
         /\ bost \in [Owners -> {"blocked", "init"}]
         /\ Count
         /\ sost = bost /\ snrel = bnrel
         /\ Align
         /\ PassedInv
Rel == Static /\ Local

\* ---- Rank lemmas ----
LEMMA KpFacts ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL
  PROVE  /\ kp \subseteq 1 .. Len(bL) /\ Len(bL) \in Nat
         /\ IsFiniteSet(kp) /\ KS \in Nat
<1>1. DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat BY B!ListLen
<1>2. IsFiniteSet(1 .. Len(bL)) BY <1>1, FS_Interval
<1>3. IsFiniteSet(kp) BY <1>1, <1>2, FS_Subset
<1>. QED BY <1>1, <1>3, FS_CardinalityType DEF KS

LEMMA RkNat ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL, NEW k
  PROVE  IsFiniteSet({j \in kp : j < k}) /\ Rk(k) \in Nat
<1>1. IsFiniteSet(kp) BY KpFacts
<1>2. IsFiniteSet({j \in kp : j < k}) BY <1>1, FS_Subset
<1>. QED BY <1>2, FS_CardinalityType DEF Rk

LEMMA RkStep ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL, NEW k \in Int
  PROVE  Rk(k + 1) = Rk(k) + (IF k \in kp THEN 1 ELSE 0)
<1>0. kp \subseteq 1 .. Len(bL) BY KpFacts
<1>1. IsFiniteSet({j \in kp : j < k}) /\ Rk(k) \in Nat BY RkNat
<1>2. CASE k \in kp
  <2>1. {j \in kp : j < k + 1} = {j \in kp : j < k} \cup {k} BY <1>0, <1>2
  <2>2. k \notin {j \in kp : j < k} OBVIOUS
  <2>3. Cardinality({j \in kp : j < k} \cup {k}) = Cardinality({j \in kp : j < k}) + 1
    BY <1>1, <2>2, FS_AddElement
  <2>4. Rk(k + 1) = Rk(k) + 1 BY <2>1, <2>3 DEF Rk
  <2>. QED BY <1>2, <2>4
<1>3. CASE k \notin kp
  <2>1. {j \in kp : j < k + 1} = {j \in kp : j < k} BY <1>0, <1>3
  <2>2. Rk(k + 1) = Rk(k) BY <2>1 DEF Rk
  <2>. QED BY <1>1, <1>3, <2>2
<1>. QED BY <1>2, <1>3

LEMMA RkKept ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL, NEW k \in kp
  PROVE  Rk(k) + 1 \in 1 .. KS
<1>1. IsFiniteSet(kp) /\ KS \in Nat BY KpFacts
<1>2. {j \in kp : j < k} \subseteq kp \ {k} BY KpFacts
<1>3. IsFiniteSet(kp \ {k}) /\ Cardinality(kp \ {k}) = KS - 1 BY <1>1, FS_RemoveElement DEF KS
<1>4. Rk(k) <= KS - 1 BY <1>2, <1>3, FS_Subset DEF Rk
<1>5. Rk(k) \in Nat BY RkNat
<1>. QED BY <1>4, <1>5, <1>1

LEMMA RkEnd ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL
  PROVE  Rk(Len(bL) + 1) = KS /\ Rk(1) = 0
<1>0. kp \subseteq 1 .. Len(bL) /\ Len(bL) \in Nat BY KpFacts
<1>1. {j \in kp : j < Len(bL) + 1} = kp BY <1>0
<1>2. {j \in kp : j < 1} = {} BY <1>0
<1>. QED BY <1>1, <1>2, FS_EmptySet DEF Rk, KS

LEMMA RkMono ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL, NEW j \in kp, NEW k \in kp, j < k
  PROVE  Rk(j) < Rk(k)
<1>0. kp \subseteq 1 .. Len(bL) BY KpFacts
<1>1. IsFiniteSet({x \in kp : x < j}) /\ Rk(j) \in Nat BY RkNat
<1>2. IsFiniteSet({x \in kp : x < k}) /\ Rk(k) \in Nat BY RkNat
<1>3. Cardinality({x \in kp : x < j} \cup {j}) = Rk(j) + 1
  BY <1>1, FS_AddElement DEF Rk
<1>4. {x \in kp : x < j} \cup {j} \subseteq {x \in kp : x < k} BY <1>0
<1>5. Cardinality({x \in kp : x < j} \cup {j}) <= Rk(k) BY <1>2, <1>4, FS_Subset DEF Rk
<1>. QED BY <1>3, <1>5, <1>1, <1>2

\* ---- The small count comes from the retained list ----
LEMMA KRStep ==
  ASSUME B!IsList(bL), NEW h, NEW k \in 1 .. Len(bL)
  PROVE  /\ Cardinality(KR(h, k)) = (IF k \in kp /\ bL[k].h = h THEN 1 ELSE 0)
                                     + Cardinality(KR(h, k + 1))
         /\ Cardinality(KR(h, k + 1)) \in Nat
<1>0. DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat BY B!ListLen
<1>a. k + 1 \in Int BY <1>0
<1>1. IsFiniteSet(B!Rest(bL, h, k + 1)) BY B!RestFinite, <1>a, FinB
<1>2. IsFiniteSet(KR(h, k + 1)) /\ Cardinality(KR(h, k + 1)) \in Nat
  BY <1>1, FS_Subset, FS_CardinalityType DEF KR
<1>3. k \notin KR(h, k + 1) BY DEF KR, B!Rest
<1>4. CASE k \in kp /\ bL[k].h = h
  <2>1. KR(h, k) = KR(h, k + 1) \cup {k} BY <1>0, <1>4 DEF KR, B!Rest, B!Pos
  <2>. QED BY <2>1, <1>2, <1>3, <1>4, FS_AddElement
<1>5. CASE ~(k \in kp /\ bL[k].h = h)
  <2>1. KR(h, k) = KR(h, k + 1) BY <1>0, <1>5 DEF KR, B!Rest, B!Pos
  <2>. QED BY <2>1, <1>2, <1>5
<1>. QED BY <1>4, <1>5, <1>2

\* The Sm list of h has exactly the kept references of h: k |-> Rk(k) + 1
\* is a bijection.
LEMMA ProjCnt ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL, Proj, NEW h
  PROVE  Cardinality(S!Pos(sL, h)) = Cardinality(KR(h, 1))
<1>0. kp \subseteq 1 .. Len(bL) /\ Len(bL) \in Nat /\ IsFiniteSet(kp) /\ KS \in Nat
  BY KpFacts
<1>. DEFINE f == [k \in kp |-> Rk(k) + 1]
            A == {k \in kp : bL[k].h = h}
            P == S!Pos(sL, h)
            g == [k \in A |-> f[k]]
<1>1. f \in Injection(kp, 1 .. KS)
  <2>1. f \in [kp -> 1 .. KS] BY RkKept
  <2>2. ASSUME NEW a \in kp, NEW b \in kp, f[a] = f[b] PROVE a = b
    <3>1. Rk(a) \in Nat /\ Rk(b) \in Nat BY RkNat
    <3>2. a \in Int /\ b \in Int BY <1>0
    <3>3. ~(a < b) BY <2>2, <3>1, RkMono
    <3>4. ~(b < a) BY <2>2, <3>1, RkMono
    <3>. QED BY <3>2, <3>3, <3>4
  <2>. QED BY <2>1, <2>2 DEF Injection, IsInjective
<1>2. IsFiniteSet(1 .. KS) /\ Cardinality(1 .. KS) = KS BY <1>0, FS_Interval
<1>3. f \in Surjection(kp, 1 .. KS) BY <1>1, <1>2, FS_Injection DEF KS
<1>4. g \in Bijection(A, P)
  <2>1. ASSUME NEW k \in A PROVE g[k] \in P
    BY <1>0, RkKept DEF Proj, S!Pos
  <2>2. ASSUME NEW r \in P PROVE \E k \in A : g[k] = r
    <3>1. r \in 1 .. KS BY DEF Proj, S!Pos
    <3>2. \E k \in kp : f[k] = r BY <3>1, <1>3 DEF Surjection
    <3>3. ASSUME NEW k \in kp, f[k] = r PROVE k \in A /\ g[k] = r
      <4>1. sL[r] = bL[k] BY <3>3 DEF Proj
      <4>. QED BY <3>3, <4>1 DEF S!Pos
    <3>. QED BY <3>2, <3>3
  <2>3. ASSUME NEW a \in A, NEW b \in A, g[a] = g[b] PROVE a = b
    <3>1. a \in kp /\ b \in kp /\ f[a] = f[b] BY <2>3
    <3>. QED BY <3>1, <1>1 DEF Injection, IsInjective
  <2>. QED BY <2>1, <2>2, <2>3 DEF Bijection, Injection, Surjection, IsInjective
<1>5. IsFiniteSet(A) BY <1>0, FS_Subset
<1>6. Cardinality(P) = Cardinality(A) BY <1>4, <1>5, FS_Bijection DEF ExistsBijection
<1>7. A = KR(h, 1) BY <1>0 DEF KR, B!Rest, B!Pos
<1>. QED BY <1>6, <1>7

LEMMA Shape ==
  ASSUME Static
  PROVE  /\ B!IsList(bL) /\ DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat
         /\ kp \subseteq 1 .. Len(bL) /\ IsFiniteSet(kp) /\ KS \in Nat /\ KS >= 1
         /\ Len(sL) = KS /\ B!TI
<1>1. B!IsList(bL) /\ B!TI BY DEF Static, B!Inv, B!TI
<1>2. DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat BY <1>1, B!ListLen
<1>3. kp \subseteq 1 .. Len(bL) /\ IsFiniteSet(kp) /\ KS \in Nat BY <1>1, KpFacts DEF Static
<1>4. KS # 0 BY <1>3, FS_EmptySet DEF Static, KS
<1>5. DOMAIN sL = 1 .. Len(sL) /\ Len(sL) \in Nat /\ DOMAIN sL = 1 .. KS
  BY B!ListLen DEF Static, Proj
<1>6. KS <= Len(sL) BY <1>3, <1>4, <1>5
<1>7. Len(sL) <= KS BY <1>3, <1>4, <1>5, <1>6
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7

LEMMA RetNx ==
  \A h : SRet(h) = sext0[h] + Cardinality(KR(h, B!Nx))
BY DEF SRet, B!Kept, KR

\* Bg's count splits into the retained count, the removed outside count
\* and the removed references still listed.
LEMMA BSplit ==
  ASSUME Static, NEW h \in Owners
  PROVE  /\ bdeps[h] = SRet(h) + Out(h) + Cardinality(B!Removed(kp, h))
         /\ SRet(h) \in Nat /\ Out(h) \in Nat /\ sext0[h] \in Nat
         /\ Cardinality(B!Removed(kp, h)) \in Nat /\ Cardinality(B!Kept(kp, h)) \in Nat
<1>1. B!Inv /\ sext0[h] \in Nat /\ Out(h) \in Nat BY DEF Static
<1>2. /\ Cardinality(B!Kept(kp, h)) \in Nat /\ Cardinality(B!Removed(kp, h)) \in Nat
      /\ bext0[h] \in Nat
  BY <1>1, B!SplitCard, CardB DEF B!Inv, B!TI
<1>3. bdeps[h] = bext0[h] + Cardinality(B!Kept(kp, h)) + Cardinality(B!Removed(kp, h))
  BY <1>1, B!DepsSplit, CardB DEF B!Retained
<1>. QED BY <1>1, <1>2, <1>3 DEF SRet, Out

\* Start of both wakes, as Init or the import-row handoff gives it: both
\* at the first statement with every owner blocked, and Sm's count is its
\* outside count plus its listed references. Then the coupling holds.
StartPremises ==
  /\ B!Inv /\ kp \subseteq DOMAIN bL /\ kp # {} /\ Proj
  /\ bpc = "L1019" /\ spc = "L1019" /\ bi = 0 /\ si = 0 /\ ssst = bsst
  /\ sext0 \in [Owners -> Nat] /\ \A h \in Owners : Out(h) \in Nat
  /\ sdeps \in [Owners -> Int] /\ \A h \in Owners : sdeps[h] = sext0[h] + S!Cnt(sL, h)
  /\ bost = [h \in Owners |-> "blocked"] /\ sost = bost /\ snrel = bnrel

THEOREM LinkStart == StartPremises => Rel
<1>. SUFFICES ASSUME StartPremises PROVE Rel OBVIOUS
<1>1. Static BY DEF StartPremises, Static
<1>3. B!IsList(bL) /\ B!Nx = 1 BY DEF StartPremises, B!Inv, B!TI, B!Nx
<1>4. ASSUME NEW h \in Owners PROVE sdeps[h] = SRet(h)
  <2>1. sdeps[h] = sext0[h] + S!Cnt(sL, h) BY DEF StartPremises
  <2>2. S!Cnt(sL, h) = Cardinality(KR(h, 1)) BY <1>3, ProjCnt, CardS DEF S!Cnt, StartPremises
  <2>3. SRet(h) = sext0[h] + Cardinality(KR(h, 1)) BY <1>3, RetNx
  <2>. QED BY <2>1, <2>2, <2>3
<1>6. Align BY DEF Align, StartPremises, Pre, Mid
<1>7. PassedInv BY DEF PassedInv, StartPremises, LoopPcs, Mid
<1>8. bost \in [Owners -> {"blocked", "init"}] BY DEF StartPremises
<1>. QED BY <1>1, <1>4, <1>6, <1>7, <1>8 DEF Rel, Local, Count, StartPremises

THEOREM LinkInit ==
  ASSUME B!Init, S!Init, kp \subseteq DOMAIN bL, kp # {}, Proj,
         \A h \in Owners : Out(h) \in Nat
  PROVE  Rel
<1>1. B!Inv BY B!InitInv
<1>2. \A h \in Owners : S!Cnt(sL, h) \in Nat
  <2>. SUFFICES ASSUME NEW h \in Owners PROVE S!Cnt(sL, h) \in Nat OBVIOUS
  <2>1. B!IsList(bL) BY <1>1 DEF B!Inv, B!TI
  <2>2. S!Cnt(sL, h) = Cardinality(KR(h, 1)) BY <2>1, ProjCnt, CardS DEF S!Cnt
  <2>4. DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat BY <2>1, B!ListLen
  <2>5. IsFiniteSet(KR(h, 1)) BY <2>4, FS_Interval, FS_Subset DEF KR, B!Rest, B!Pos
  <2>3. Cardinality(KR(h, 1)) \in Nat BY <2>5, FS_CardinalityType
  <2>. QED BY <2>2, <2>3
<1>. QED BY <1>1, <1>2, LinkStart DEF StartPremises, B!Init, S!Init

\* Handoff between wakes. Each wake starts with its outside count as the
\* owner count minus the listed references (LLP 0172 E3745). Then the
\* offset of the next wake is the count difference less the removed
\* references of that list: the removed references outside a list are
\* those of the lists not yet woken.
RemPos(h) == {j \in DOMAIN bL : bL[j].h = h /\ j \notin kp}
THEOREM HandoffOut ==
  ASSUME B!IsList(bL), kp \subseteq DOMAIN bL, Proj, NEW h, NEW bD \in Int, NEW sD \in Int,
         bext0[h] = bD - B!Cnt(bL, h), sext0[h] = sD - S!Cnt(sL, h)
  PROVE  /\ Out(h) = (bD - sD) - Cardinality(RemPos(h))
         /\ Cardinality(RemPos(h)) \in Nat
<1>0. DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat BY B!ListLen
<1>1. IsFiniteSet(B!Pos(bL, h)) BY <1>0, FS_Interval, FS_Subset DEF B!Pos
<1>2. B!Pos(bL, h) = KR(h, 1) \cup RemPos(h) /\ KR(h, 1) \cap RemPos(h) = {}
  BY <1>0 DEF KR, RemPos, B!Rest, B!Pos
<1>3. IsFiniteSet(KR(h, 1)) /\ IsFiniteSet(RemPos(h)) BY <1>1, <1>2, FS_Subset
<1>4. Cardinality(B!Pos(bL, h)) = Cardinality(KR(h, 1)) + Cardinality(RemPos(h))
      /\ Cardinality(KR(h, 1)) \in Nat /\ Cardinality(RemPos(h)) \in Nat
  BY <1>2, <1>3, FS_Union, FS_EmptySet, FS_CardinalityType
<1>5. B!Cnt(bL, h) = Cardinality(B!Pos(bL, h)) BY CardB DEF B!Cnt
<1>6. S!Cnt(sL, h) = Cardinality(KR(h, 1)) BY ProjCnt, CardS DEF S!Cnt
<1>. QED BY <1>4, <1>5, <1>6 DEF Out

\* Frame of PassedInv for a step that keeps the position, the release
\* status and every retained count.
LEMMA PassedFrame ==
  ASSUME PassedInv, bi' = bi, bost' = bost, bL' = bL, kp' = kp,
         bpc' \in LoopPcs => bpc \in LoopPcs,
         \A h \in Owners : InFlight(h) => InFlight(h)',
         \A h \in Owners : SRet(h)' = SRet(h)
  PROVE  PassedInv'
BY DEF PassedInv, Passed

\* Driver-first step. Bg takes any live step; Sm takes the step that the
\* deletion assigns to it, or none. Unless the step is a cut, the coupling
\* holds again.
THEOREM LinkStep ==
  ASSUME Rel, ~Cut, B!Next, Follow, UNCHANGED kp
  PROVE  Rel'
<1>0. /\ B!IsList(bL) /\ DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat
      /\ kp \subseteq 1 .. Len(bL) /\ KS \in Nat /\ KS >= 1 /\ Len(sL) = KS /\ B!TI
  BY Shape DEF Rel
<1>1. bL' = bL /\ bext0' = bext0 /\ kp' = kp
  BY DEF B!Next, B!L1019, B!L1028, B!L1034, B!L1040, B!L729, B!L2215, B!L2226,
         B!L2273, B!L2045, B!L2016, B!Done, B!Fixed, B!vars
<1>2. sL' = sL /\ sext0' = sext0
  BY DEF Follow, svars, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729, S!L2215,
         S!L2226, S!L2273, S!L2045, S!L2016, S!Done, S!Fixed, S!vars
<1>3. B!Inv' BY B!StepInv DEF Rel, Static
<1>4. Static' BY <1>1, <1>2, <1>3 DEF Rel, Static, Proj, Rk, KS, B!IsList, Out
<1>5. \A h \in Owners : SRet(h)' = sext0[h] + Cardinality(KR(h, B!Nx'))
  BY <1>1, <1>2 DEF SRet, B!Kept, KR, B!Rest, B!Pos
<1>R. \A h \in Owners : SRet(h) = sext0[h] + Cardinality(KR(h, B!Nx))
  BY RetNx
<1>T. \A h \in Owners : /\ SRet(h) \in Nat /\ sext0[h] \in Nat
                         /\ Cardinality(KR(h, B!Nx)) \in Nat
  BY BSplit DEF Rel, B!Kept, KR
<1>L. /\ ssst = bsst /\ sdeps \in [Owners -> Int] /\ bost \in [Owners -> {"blocked", "init"}]
      /\ \A h \in Owners : sdeps[h] = SRet(h)
      /\ sost = bost /\ snrel = bnrel /\ Align /\ PassedInv /\ Proj
  BY DEF Rel, Local, Count, Static
<1>6. Local'
  <2>1. CASE B!L1019
    <3>1. Matched /\ spc = "L1019" BY <2>1, <1>L DEF B!L1019, Matched, Pre, Align
    <3>2. S!L1019 BY <3>1 DEF Follow, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729,
            S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
    <3>3. B!Nx' = B!Nx BY <2>1 DEF B!L1019, B!Nx
    <3>4. Count' BY <1>L, <1>5, <1>R, <3>2, <3>3, <2>1 DEF Count, S!L1019, S!Own, B!L1019, B!Own
    <3>. QED BY <1>L, <2>1, <3>2, <3>4 DEF Local, Align, PassedInv, Pre, Mid, LoopPcs,
           B!L1019, S!L1019, B!Own, S!Own
  <2>2. CASE B!L1028
    <3>1. Matched /\ spc = "L1028" BY <2>2, <1>L DEF B!L1028, Matched, Pre, Align
    <3>2. S!L1028 BY <3>1 DEF Follow, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729,
            S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
    <3>3. B!Nx' = B!Nx BY <2>2 DEF B!L1028, B!Nx
    <3>4. Count' BY <1>L, <1>5, <1>R, <3>2, <3>3, <2>2 DEF Count, S!L1028, S!Own, B!L1028, B!Own
    <3>. QED BY <1>L, <2>2, <3>2, <3>4 DEF Local, Align, PassedInv, Pre, Mid, LoopPcs,
           B!L1028, S!L1028, B!Own, S!Own
  <2>3. CASE B!L1034
    <3>1. Matched /\ spc = "L1034" BY <2>3, <1>L DEF B!L1034, Matched, Pre, Align
    <3>2. S!L1034 BY <3>1 DEF Follow, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729,
            S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
    <3>5. Len(bL) # 0 /\ Len(sL) # 0 BY <1>0 DEF Rel, Static
    <3>6. bpc' = "L1040" /\ spc' = "L1040" /\ bsst' = "init" /\ ssst' = "init"
      BY <2>3, <3>2, <3>5 DEF B!L1034, S!L1034
    <3>3. B!Nx' = B!Nx BY <2>3, <3>6 DEF B!L1034, B!Nx
    <3>4. Count' BY <1>L, <1>5, <1>R, <3>2, <3>3, <2>3 DEF Count, S!L1034, S!Own, B!L1034, B!Own
    <3>. QED BY <1>L, <2>3, <3>2, <3>4, <3>6 DEF Local, Align, PassedInv, Pre, Mid, LoopPcs,
           B!L1034, S!L1034, B!Own, S!Own
  <2>4. CASE B!L1040
    <3>1. Matched /\ spc = "L1040" BY <2>4, <1>L DEF B!L1040, Matched, Pre, Align
    <3>2. S!L1040 BY <3>1 DEF Follow, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729,
            S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
    <3>3. B!Nx' = B!Nx BY <2>4 DEF B!L1040, B!Nx
    <3>4. Count' BY <1>L, <1>5, <1>R, <3>2, <3>3, <2>4 DEF Count, S!L1040, S!Own, B!L1040, B!Own
    <3>5. Rk(1) = 0 BY <1>0, RkEnd
    <3>6. Align' BY <2>4, <3>2, <3>5 DEF Rk, Align, Pre, Mid, B!L1040, S!L1040
    <3>7. PassedInv' BY <2>4, <1>0, <1>1 DEF PassedInv, Passed, B!L1040
    <3>. QED BY <1>L, <2>4, <3>2, <3>4, <3>6, <3>7 DEF Local, B!L1040, S!L1040, B!Own, S!Own
  <2>5. CASE B!L729
    <3>0. bpc = "L729" /\ spc = "L729" /\ si = Rk(bi) + 1 /\ bi \in 1 .. Len(bL) + 1
      BY <2>5, <1>L, <1>0 DEF B!L729, Align, B!TI
    <3>a. B!Nx' = B!Nx BY <2>5 DEF B!L729, B!Nx
    <3>b. Rk(bi) \in Nat BY <1>0, RkNat
    <3>1. CASE bi <= Len(bL) /\ bi \in kp
      <4>1. Matched BY <3>0, <3>1 DEF Matched
      <4>2. S!L729 BY <4>1, <3>0 DEF Follow, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729,
              S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
      <4>3. si <= Len(sL) BY <3>0, <3>1, <1>0, RkKept
      <4>4. bpc' = "L2215" /\ spc' = "L2215" /\ si' = si /\ bi' = bi
        BY <2>5, <3>1, <4>2, <4>3 DEF B!L729, S!L729
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>2, <3>a, <2>5 DEF Count, S!L729, S!Own, B!L729, B!Own
      <4>6. Align' BY <4>4, <3>0, <3>1, <1>1 DEF Rk, Align, Pre, Mid
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <4>4, <2>5
              DEF B!L729, B!Own, InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <2>5, <4>2, <4>5, <4>6, <4>7 DEF Local, B!L729, S!L729, B!Own, S!Own
    <3>2. CASE bi <= Len(bL) /\ bi \notin kp
      <4>1. ~Matched BY <3>0, <3>2, <1>0 DEF Matched, Pre, Mid
      <4>2. UNCHANGED svars BY <4>1 DEF Follow
      <4>4. bpc' = "L2215" /\ bi' = bi BY <2>5, <3>2 DEF B!L729
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>2, <3>a, <2>5 DEF Count, svars, B!L729, B!Own
      <4>6. Align' BY <4>4, <4>2, <3>0, <3>2, <1>1 DEF Rk, Align, Pre, Mid, svars
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <4>4, <2>5
              DEF B!L729, B!Own, InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <2>5, <4>2, <4>5, <4>6, <4>7 DEF Local, B!L729, svars, B!Own
    <3>3. CASE ~(bi <= Len(bL))
      <4>0. bi = Len(bL) + 1 /\ si = KS + 1 BY <3>0, <3>3, <1>0, RkEnd
      <4>1. Matched BY <3>0, <3>3, <1>0 DEF Matched
      <4>2. S!L729 BY <4>1, <3>0 DEF Follow, S!Next, S!L1019, S!L1028, S!L1034, S!L1040, S!L729,
              S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
      <4>4. bpc' = "done" /\ spc' = "done" /\ bi' = bi
        BY <2>5, <3>3, <4>2, <4>0, <1>0 DEF B!L729, S!L729
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>2, <3>a, <2>5 DEF Count, S!L729, S!Own, B!L729, B!Own
      <4>6. Align' BY <4>4, <4>0, <1>1 DEF Rk, Align, Pre, Mid
      <4>7. PassedInv' BY <4>4 DEF PassedInv, LoopPcs, Mid
      <4>. QED BY <1>L, <2>5, <4>2, <4>5, <4>6, <4>7 DEF Local, B!L729, S!L729, B!Own, S!Own
    <3>. QED BY <3>1, <3>2, <3>3
  <2>6. CASE B!L2215
    <3>0. bpc = "L2215" /\ si = Rk(bi) + 1 /\ spc = (IF bi \in kp THEN "L2215" ELSE "L729")
      BY <2>6, <1>L DEF B!L2215, Align, Mid
    <3>a. B!Nx' = B!Nx BY <2>6 DEF B!L2215, B!Nx
    <3>b. bpc' = "L2226" /\ bi' = bi BY <2>6 DEF B!L2215
    <3>1. CASE bi \in kp
      <4>2. S!L2215 BY <3>0, <3>1 DEF Matched, Mid, Follow, S!Next, S!L1019, S!L1028, S!L1034,
              S!L1040, S!L729, S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>2, <3>a, <2>6 DEF Count, S!L2215, S!Own, B!L2215, B!Own
      <4>6. Align' BY <3>b, <4>2, <3>0, <3>1, <1>1 DEF Rk, Align, Pre, Mid, S!L2215
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <3>b, <2>6
              DEF B!L2215, B!Own, InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <2>6, <4>2, <4>5, <4>6, <4>7 DEF Local, B!L2215, S!L2215, B!Own, S!Own
    <3>2. CASE bi \notin kp
      <4>2. UNCHANGED svars BY <3>0, <3>2 DEF Matched, Pre, Mid, Follow
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>2, <3>a, <2>6 DEF Count, svars, B!L2215, B!Own
      <4>6. Align' BY <3>b, <4>2, <3>0, <3>2, <1>1 DEF Rk, Align, Pre, Mid, svars
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <3>b, <2>6
              DEF B!L2215, B!Own, InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <2>6, <4>2, <4>5, <4>6, <4>7 DEF Local, B!L2215, svars, B!Own
    <3>. QED BY <3>1, <3>2
  <2>7. CASE B!L2226
    <3>0. bpc = "L2226" /\ si = Rk(bi) + 1 /\ spc = (IF bi \in kp THEN "L2226" ELSE "L729")
      BY <2>7, <1>L DEF B!L2226, Align, Mid
    <3>a. B!Nx' = B!Nx BY <2>7 DEF B!L2226, B!Nx
    <3>b. bpc' = "L2273" /\ bi' = bi /\ bdeps' = bdeps /\ bost' = bost /\ bnrel' = bnrel
      BY <2>7 DEF B!L2226
    <3>1. CASE bi \in kp
      <4>2. S!L2226 BY <3>0, <3>1 DEF Matched, Mid, Follow, S!Next, S!L1019, S!L1028, S!L1034,
              S!L1040, S!L729, S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
      <4>3. sdeps' = sdeps /\ sost' = sost /\ snrel' = snrel /\ ssst' = ssst /\ si' = si
            /\ spc' = "L2273"
        BY <4>2 DEF S!L2226
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>3, <3>a DEF Count
      <4>6. Align' BY <3>b, <4>3, <3>0, <3>1, <1>1 DEF Rk, Align, Pre, Mid
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <3>b, <3>0
              DEF InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <2>7, <3>b, <4>3, <4>5, <4>6, <4>7 DEF Local, B!L2226
    <3>2. CASE bi \notin kp
      <4>2. UNCHANGED svars BY <3>0, <3>2 DEF Matched, Pre, Mid, Follow
      <4>5. Count' BY <1>L, <1>5, <1>R, <4>2, <3>a DEF Count, svars
      <4>6. Align' BY <3>b, <4>2, <3>0, <3>2, <1>1 DEF Rk, Align, Pre, Mid, svars
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <3>b, <3>0
              DEF InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <2>7, <3>b, <4>2, <4>5, <4>6, <4>7 DEF Local, B!L2226, svars
    <3>. QED BY <3>1, <3>2
  <2>8. CASE B!L2273
    <3>0. bpc = "L2273" /\ si = Rk(bi) + 1 /\ spc = (IF bi \in kp THEN "L2273" ELSE "L729")
          /\ bi \in 1 .. Len(bL)
      BY <2>8, <1>L, <1>0 DEF B!L2273, Align, Mid, B!TI
    <3>a. B!Nx = bi /\ B!Nx' = bi + 1 BY <2>8 DEF B!L2273, B!Nx
    <3>b. /\ bpc' = "L2045" /\ bi' = bi /\ bost' = bost /\ bnrel' = bnrel /\ bsst' = bsst
          /\ bdeps' = [bdeps EXCEPT ![bL[bi].h] = @ - 1]
      BY <2>8 DEF B!L2273, B!Item
    <3>c. ASSUME NEW h \in Owners
          PROVE  SRet(h)' = SRet(h) - (IF bi \in kp /\ bL[bi].h = h THEN 1 ELSE 0)
      <4>1. Cardinality(KR(h, bi)) = (IF bi \in kp /\ bL[bi].h = h THEN 1 ELSE 0) + Cardinality(KR(h, bi + 1))
            /\ Cardinality(KR(h, bi + 1)) \in Nat
        BY <3>0, <1>0, KRStep
      <4>. QED BY <4>1, <1>5, <1>R, <1>T, <3>a
    <3>1. CASE bi \in kp
      <4>2. S!L2273 BY <3>0, <3>1 DEF Matched, Mid, Follow, S!Next, S!L1019, S!L1028, S!L1034,
              S!L1040, S!L729, S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
      <4>1. sL[si] = bL[bi] BY <3>0, <3>1, <1>L DEF Proj
      <4>3. /\ sdeps' = [sdeps EXCEPT ![bL[bi].h] = @ - 1]
            /\ sost' = sost /\ snrel' = snrel /\ ssst' = ssst /\ si' = si /\ spc' = "L2045"
        BY <4>2, <4>1 DEF S!L2273, S!Item
      <4>4. bL[bi].h \in Owners BY <3>0, <1>0 DEF B!TI
      <4>5. Count' BY <1>L, <3>c, <4>3, <4>4, <3>1 DEF Count
      <4>6. Align' BY <3>b, <4>3, <3>0, <3>1, <1>1 DEF Rk, Align, Pre, Mid
      <4>7. PassedInv'
        <5>. SUFFICES ASSUME NEW h \in Owners, bpc' \in LoopPcs, ~InFlight(h)', Passed(h)',
                             SRet(h)' = 0
                      PROVE  bost'[h] # "blocked"
          BY DEF PassedInv
        <5>1. bL[bi].h # h BY <3>b, <3>1, <1>1 DEF InFlight
        <5>2. SRet(h) = 0 BY <3>c, <5>1, <1>T
        <5>3. Passed(h) BY <3>b, <1>1, <1>0 DEF Passed
        <5>4. ~InFlight(h) BY <3>0 DEF InFlight
        <5>. QED BY <1>L, <5>2, <5>3, <5>4, <3>0, <3>b DEF PassedInv, LoopPcs, Mid
      <4>. QED BY <1>L, <3>b, <4>3, <4>5, <4>6, <4>7 DEF Local
    <3>2. CASE bi \notin kp
      <4>2. UNCHANGED svars BY <3>0, <3>2 DEF Matched, Pre, Mid, Follow
      <4>5. Count' BY <1>L, <3>c, <4>2, <3>2 DEF Count, svars
      <4>6. Align' BY <3>b, <4>2, <3>0, <3>2, <1>1 DEF Rk, Align, Pre, Mid, svars
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <3>b, <3>c, <3>2, <3>0
              DEF InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <3>b, <4>2, <4>5, <4>6, <4>7 DEF Local, svars
    <3>. QED BY <3>1, <3>2
  <2>9. CASE B!L2045
    <3>0. bpc = "L2045" /\ si = Rk(bi) + 1 /\ spc = (IF bi \in kp THEN "L2045" ELSE "L729")
          /\ bi \in 1 .. Len(bL) /\ bL[bi].h \in Owners
      BY <2>9, <1>L, <1>0 DEF B!L2045, Align, Mid, B!TI
    <3>a. B!Nx = bi + 1 BY <2>9 DEF B!L2045, B!Nx
    <3>d. /\ bdeps[bL[bi].h] = SRet(bL[bi].h) + Out(bL[bi].h) + Cardinality(B!Removed(kp, bL[bi].h))
          /\ SRet(bL[bi].h) \in Nat /\ Out(bL[bi].h) \in Nat
          /\ Cardinality(B!Removed(kp, bL[bi].h)) \in Nat
      BY <3>0, BSplit DEF Rel
    <3>e. bdeps' = bdeps /\ bost' = bost /\ bnrel' = bnrel /\ bsst' = bsst BY <2>9 DEF B!L2045, B!Own
    <3>1. CASE bdeps[bL[bi].h] = 0 /\ bost[bL[bi].h] = "blocked"
      <4>0. bi \in kp BY <3>1, <3>0 DEF Cut, RemovedCut, H0
      <4>b. bpc' = "L2016" /\ bi' = bi BY <2>9, <3>1 DEF B!L2045, B!Item
      <4>c. B!Nx' = bi + 1 BY <4>b DEF B!Nx
      <4>2. S!L2045 BY <3>0, <4>0 DEF Matched, Mid, Follow, S!Next, S!L1019, S!L1028, S!L1034,
              S!L1040, S!L729, S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
      <4>1. sL[si] = bL[bi] BY <3>0, <4>0, <1>L DEF Proj
      <4>3. sdeps[bL[bi].h] = 0 /\ sost[bL[bi].h] = "blocked" BY <3>1, <3>d, <1>L, <3>0
      <4>4. spc' = "L2016" /\ si' = si /\ sdeps' = sdeps /\ sost' = sost /\ snrel' = snrel
            /\ ssst' = ssst
        BY <4>2, <4>1, <4>3 DEF S!L2045, S!Item, S!Own
      <4>5. Count' BY <1>L, <1>5, <1>R, <3>a, <4>c, <4>4 DEF Count
      <4>6. Align' BY <4>b, <4>4, <3>0, <4>0, <1>1 DEF Rk, Align, Pre, Mid
      <4>7. PassedInv' BY PassedFrame, <1>L, <1>1, <1>5, <1>R, <3>a, <4>c, <4>b, <3>e, <3>0
              DEF InFlight, LoopPcs, Mid
      <4>. QED BY <1>L, <3>e, <4>4, <4>5, <4>6, <4>7 DEF Local
    <3>2. CASE ~(bdeps[bL[bi].h] = 0 /\ bost[bL[bi].h] = "blocked")
      <4>b. bpc' = "L729" /\ bi' = bi + 1 BY <2>9, <3>2 DEF B!L2045, B!Item
      <4>c. B!Nx' = bi + 1 BY <4>b DEF B!Nx
      <4>r. Rk(bi + 1) = Rk(bi) + (IF bi \in kp THEN 1 ELSE 0) BY <3>0, <1>0, RkStep
      <4>1. CASE bi \in kp
        <5>2. S!L2045 BY <3>0, <4>1 DEF Matched, Mid, Follow, S!Next, S!L1019, S!L1028, S!L1034,
                S!L1040, S!L729, S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
        <5>1. sL[si] = bL[bi] BY <3>0, <4>1, <1>L DEF Proj
        <5>3. ~(sdeps[bL[bi].h] = 0 /\ sost[bL[bi].h] = "blocked")
          BY <3>2, <3>0, <4>1, <1>L DEF Cut, K3Cut, H0
        <5>4. spc' = "L729" /\ si' = si + 1 /\ sdeps' = sdeps /\ sost' = sost /\ snrel' = snrel
              /\ ssst' = ssst
          BY <5>2, <5>1, <5>3 DEF S!L2045, S!Item, S!Own
        <5>5. Count' BY <1>L, <1>5, <1>R, <3>a, <4>c, <5>4 DEF Count
        <5>6. Align' BY <4>b, <5>4, <3>0, <4>1, <4>r, <1>1 DEF Rk, Align, Pre, Mid
        <5>7. PassedInv'
          <6>. SUFFICES ASSUME NEW h \in Owners, Passed(h)', SRet(h)' = 0
                        PROVE  bost'[h] # "blocked"
            BY DEF PassedInv
          <6>0. SRet(h) = 0 BY <1>5, <1>R, <3>a, <4>c
          <6>1. CASE h = bL[bi].h
            <7>1. sdeps[h] = 0 BY <6>0, <6>1, <1>L
            <7>2. bost[h] # "blocked" BY <7>1, <6>1, <5>3, <1>L, <3>2
            <7>. QED BY <7>2, <3>e
          <6>2. CASE h # bL[bi].h
            <7>1. Passed(h) BY <6>2, <4>b, <1>1, <3>0, <1>0 DEF Passed
            <7>2. ~InFlight(h) BY <6>2 DEF InFlight
            <7>. QED BY <7>1, <7>2, <6>0, <1>L, <3>0, <3>e DEF PassedInv, LoopPcs, Mid
          <6>. QED BY <6>1, <6>2
        <5>. QED BY <1>L, <3>e, <5>4, <5>5, <5>6, <5>7 DEF Local
      <4>2. CASE bi \notin kp
        <5>2. UNCHANGED svars BY <3>0, <4>2 DEF Matched, Pre, Mid, Follow
        <5>5. Count' BY <1>L, <1>5, <1>R, <3>a, <4>c, <5>2 DEF Count, svars
        <5>8. Rk(bi + 1) = Rk(bi) BY <4>r, <4>2, <3>0, <1>0, RkNat
        <5>6. Align' BY <4>b, <5>2, <3>0, <4>2, <5>8, <1>1 DEF Rk, Align, Pre, Mid, svars
        <5>7. PassedInv'
          <6>. SUFFICES ASSUME NEW h \in Owners, Passed(h)', SRet(h)' = 0
                        PROVE  bost'[h] # "blocked"
            BY DEF PassedInv
          <6>0. SRet(h) = 0 BY <1>5, <1>R, <3>a, <4>c
          <6>1. Passed(h) BY <4>2, <4>b, <1>1, <3>0, <1>0 DEF Passed
          <6>2. ~InFlight(h) BY <4>2 DEF InFlight
          <6>. QED BY <6>0, <6>1, <6>2, <1>L, <3>0, <3>e DEF PassedInv, LoopPcs, Mid
        <5>. QED BY <1>L, <3>e, <5>2, <5>5, <5>6, <5>7 DEF Local, svars
      <4>. QED BY <4>1, <4>2
    <3>. QED BY <3>1, <3>2
  <2>10. CASE B!L2016
    <3>0. bpc = "L2016" /\ bi \in kp /\ si = Rk(bi) + 1 /\ spc = "L2016"
          /\ bi \in 1 .. Len(bL) /\ bL[bi].h \in Owners
      BY <2>10, <1>L, <1>0 DEF B!L2016, Align, Mid, B!TI
    <3>a. B!Nx = bi + 1 /\ B!Nx' = bi + 1 BY <2>10 DEF B!L2016, B!Nx
    <3>b. /\ bpc' = "L729" /\ bi' = bi + 1 /\ bdeps' = bdeps /\ bsst' = bsst
          /\ bost' = [bost EXCEPT ![bL[bi].h] = "init"]
          /\ bnrel' = [bnrel EXCEPT ![bL[bi].h] = @ + 1]
      BY <2>10 DEF B!L2016, B!Item
    <3>2. S!L2016 BY <3>0 DEF Matched, Mid, Follow, S!Next, S!L1019, S!L1028, S!L1034,
            S!L1040, S!L729, S!L2215, S!L2226, S!L2273, S!L2045, S!L2016, S!Done
    <3>1. sL[si] = bL[bi] BY <3>0, <1>L DEF Proj
    <3>3. /\ spc' = "L729" /\ si' = si + 1 /\ sdeps' = sdeps /\ ssst' = ssst
          /\ sost' = [sost EXCEPT ![bL[bi].h] = "init"]
          /\ snrel' = [snrel EXCEPT ![bL[bi].h] = @ + 1]
      BY <3>2, <3>1 DEF S!L2016, S!Item
    <3>r. Rk(bi + 1) = Rk(bi) + 1 BY <3>0, <1>0, RkStep
    <3>5. Count' BY <1>L, <1>5, <1>R, <3>a, <3>3 DEF Count
    <3>6. Align' BY <3>b, <3>3, <3>0, <3>r, <1>1 DEF Rk, Align, Pre, Mid
    <3>7. PassedInv'
      <4>. SUFFICES ASSUME NEW h \in Owners, Passed(h)', SRet(h)' = 0
                    PROVE  bost'[h] # "blocked"
        BY DEF PassedInv
      <4>0. SRet(h) = 0 BY <1>5, <1>R, <3>a
      <4>1. CASE h = bL[bi].h BY <4>1, <3>b, <3>0, <1>L
      <4>2. CASE h # bL[bi].h
        <5>1. Passed(h) BY <4>2, <3>b, <1>1, <3>0, <1>0 DEF Passed
        <5>2. ~InFlight(h) BY <4>2 DEF InFlight
        <5>3. bost[h] # "blocked" BY <5>1, <5>2, <4>0, <1>L, <3>0 DEF PassedInv, LoopPcs, Mid
        <5>. QED BY <5>3, <4>2, <3>b, <1>L
      <4>. QED BY <4>1, <4>2
    <3>8. bost' \in [Owners -> {"blocked", "init"}] BY <3>b, <1>L
    <3>. QED BY <1>L, <3>b, <3>3, <3>5, <3>6, <3>7, <3>8 DEF Local
  <2>11. CASE B!Done
    <3>1. ~Matched BY <2>11 DEF B!Done, Matched, Pre, Mid
    <3>2. UNCHANGED svars BY <3>1 DEF Follow
    <3>3. UNCHANGED bvars BY <2>11 DEF B!Done, B!vars, bvars
    <3>5. B!Nx' = B!Nx BY <3>3 DEF B!Nx, bvars
    <3>4. \A h \in Owners : SRet(h)' = SRet(h) BY <1>5, <1>R, <3>5
    <3>6. Count' BY <1>L, <3>2, <3>4 DEF Count, svars
    <3>7. Align' BY <1>L, <3>2, <3>3, <1>1 DEF Rk, Align, Pre, Mid, svars, bvars
    <3>8. PassedInv' BY <1>L, <3>3, <3>4, <1>1 DEF PassedInv, InFlight, Passed, bvars
    <3>. QED BY <1>L, <3>2, <3>3, <3>6, <3>7, <3>8 DEF Local, svars, bvars
  <2>. QED BY <2>1, <2>2, <2>3, <2>4, <2>5, <2>6, <2>7, <2>8, <2>9, <2>10, <2>11 DEF B!Next
<1>. QED BY <1>4, <1>6 DEF Rel

\* The small count is the retained count. Bg's count is the small count
\* plus the removed outside count and the removed references still listed.
THEOREM SmallCount ==
  ASSUME Rel, NEW h \in Owners
  PROVE  /\ sdeps[h] = sext0[h] + Cardinality(B!Kept(kp, h))
         /\ bdeps[h] = sdeps[h] + Out(h) + Cardinality(B!Removed(kp, h))
BY BSplit DEF Rel, Local, Count, SRet

\* A retained-zero step at a kept reference. A Bg release is always an Sm
\* release. Sm releases alone exactly at K3: retained zero, removed
\* references left in this list or outside it, owner blocked. Otherwise
\* the two releases agree.
THEOREM RetainedZeroStep ==
  ASSUME Rel, bpc = "L2045", bi \in kp
  PROVE  LET h == bL[bi].h
             SRel == sdeps[h] = 0 /\ sost[h] = "blocked"
             BRel == bdeps[h] = 0 /\ bost[h] = "blocked"
         IN  /\ BRel => SRel
             /\ K3Cut <=> /\ SRet(h) = 0
                          /\ Out(h) + Cardinality(B!Removed(kp, h)) > 0
                          /\ bost[h] = "blocked"
             /\ ~K3Cut => (SRel <=> BRel)
<1>0. bi \in 1 .. Len(bL) /\ bL[bi].h \in Owners BY Shape DEF Rel, B!TI
<1>1. /\ bdeps[bL[bi].h] = SRet(bL[bi].h) + Out(bL[bi].h) + Cardinality(B!Removed(kp, bL[bi].h))
      /\ SRet(bL[bi].h) \in Nat /\ Out(bL[bi].h) \in Nat
      /\ Cardinality(B!Removed(kp, bL[bi].h)) \in Nat
  BY <1>0, BSplit DEF Rel
<1>2. sdeps[bL[bi].h] = SRet(bL[bi].h) /\ sost = bost BY <1>0 DEF Rel, Local, Count
<1>. QED BY <1>1, <1>2 DEF K3Cut, H0

\* Bg releases an owner at a removed reference only if no reference of
\* that owner in the list is kept (B11 K3: the first field of the last
\* waited key is kept). Sm has no step for it, so it must cut.
THEOREM RemovedCutNoKept ==
  ASSUME Rel, RemovedCut
  PROVE  \A j \in kp : bL[j].h # bL[bi].h
<1>0. /\ B!IsList(bL) /\ DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat
      /\ kp \subseteq 1 .. Len(bL) /\ B!TI
  BY Shape DEF Rel
<1>. DEFINE h == bL[bi].h
<1>1. bpc = "L2045" /\ bi \notin kp /\ bdeps[h] = 0 /\ bost[h] = "blocked" BY DEF RemovedCut, H0
<1>2. bi \in 1 .. Len(bL) /\ h \in Owners BY <1>0, <1>1 DEF B!TI
<1>3. /\ bdeps[h] = SRet(h) + Out(h) + Cardinality(B!Removed(kp, h))
      /\ SRet(h) \in Nat /\ Out(h) \in Nat /\ sext0[h] \in Nat
      /\ Cardinality(B!Removed(kp, h)) \in Nat /\ Cardinality(B!Kept(kp, h)) \in Nat
  BY <1>2, BSplit DEF Rel
<1>4. SRet(h) = 0 BY <1>1, <1>3
<1>5. Cardinality(B!Kept(kp, h)) = 0 BY <1>3, <1>4 DEF SRet
<1>6. IsFiniteSet(B!Kept(kp, h))
  <2>1. B!Nx \in Int BY <1>1, <1>2 DEF B!Nx
  <2>2. IsFiniteSet(B!Rest(bL, h, B!Nx)) BY <1>0, <2>1, B!RestFinite, FinB
  <2>. QED BY <2>2, FS_Subset DEF B!Kept
<1>7. B!Kept(kp, h) = {} BY <1>5, <1>6, FS_EmptySet
<1>8. B!Nx = bi + 1 BY <1>1 DEF B!Nx
<1>9. ASSUME NEW j \in kp, bL[j].h = h PROVE FALSE
  <2>1. CASE j > bi
    <3>1. j \in B!Kept(kp, h) BY <2>1, <1>9, <1>0, <1>2, <1>8 DEF B!Kept, B!Rest, B!Pos
    <3>. QED BY <3>1, <1>7
  <2>2. CASE j < bi
    <3>1. Passed(h) BY <2>2, <1>9 DEF Passed
    <3>2. ~InFlight(h) BY <1>1 DEF InFlight
    <3>3. bost[h] # "blocked" BY <3>1, <3>2, <1>1, <1>2, <1>4 DEF Rel, Local, PassedInv, LoopPcs, Mid
    <3>. QED BY <3>3, <1>1
  <2>. QED BY <2>1, <2>2, <1>1, <1>0, <1>2
<1>. QED BY <1>9

\* When Bg's wake returns, Sm's has returned with the same release status,
\* and the counts differ by the removed outside count.
THEOREM DoneAgree ==
  ASSUME Rel, bpc = "done"
  PROVE  /\ spc = "done" /\ sost = bost
         /\ \A h \in Owners : bdeps[h] = sdeps[h] + Out(h)
<1>0. /\ B!IsList(bL) /\ DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat /\ B!TI
  BY Shape DEF Rel
<1>1. spc = "done" /\ bi = Len(bL) + 1 /\ sost = bost BY DEF Rel, Local, Align
<1>2. ASSUME NEW h \in Owners PROVE bdeps[h] = sdeps[h] + Out(h)
  <2>1. B!Nx = Len(bL) + 1 BY <1>1 DEF B!Nx
  <2>2. B!Removed(kp, h) = {} BY <2>1, <1>0 DEF B!Removed, B!Rest, B!Pos
  <2>3. bdeps[h] = sdeps[h] + Out(h) + Cardinality(B!Removed(kp, h))
        /\ sdeps[h] \in Int /\ Out(h) \in Nat
    BY SmallCount, BSplit DEF Rel, Local, Count
  <2>. QED BY <2>2, <2>3, FS_EmptySet
<1>. QED BY <1>1, <1>2

\* A Bg wake of a key with no kept field changes no retained count, so Sm
\* takes no step for it.
THEOREM RemovedWake ==
  ASSUME B!Inv, B!Next, kp = {}, UNCHANGED <<kp, sext0>>, NEW h \in Owners
  PROVE  SRet(h)' = SRet(h)
<1>1. bext0' = bext0
  BY DEF B!Next, B!L1019, B!L1028, B!L1034, B!L1040, B!L729, B!L2215, B!L2226,
         B!L2273, B!L2045, B!L2016, B!Done, B!Fixed, B!vars
<1>2. B!Kept(kp, h) = {} /\ B!Kept(kp, h)' = {} BY DEF B!Kept
<1>. QED BY <1>1, <1>2 DEF SRet

\* The follower is at the statement that Bg left for it. At a kept
\* reference it reads the same reference; at the loop head it takes the
\* same branch.
THEOREM FollowerAt ==
  ASSUME Rel, Matched
  PROVE  /\ spc = bpc /\ ssst = bsst
         /\ bpc \in Mid => sL[si] = bL[bi]
         /\ bpc = "L729" => (si <= Len(sL) <=> bi <= Len(bL))
<1>0. /\ B!IsList(bL) /\ DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat
      /\ kp \subseteq 1 .. Len(bL) /\ KS \in Nat /\ Len(sL) = KS /\ B!TI
  BY Shape DEF Rel
<1>1. /\ Align /\ ssst = bsst /\ Proj BY DEF Rel, Local, Static
<1>2. CASE bpc = "L729"
  <2>1. bi \in 1 .. Len(bL) + 1 /\ si = Rk(bi) + 1 BY <1>1, <1>2, <1>0 DEF Align, B!TI
  <2>2. CASE bi \in kp
    <3>1. Rk(bi) + 1 \in 1 .. KS /\ bi <= Len(bL) BY <2>2, <1>0, RkKept
    <3>. QED BY <3>1, <2>1, <1>0, <1>1, <1>2 DEF Align, Mid
  <2>3. CASE bi \notin kp
    <3>1. bi = Len(bL) + 1 BY <1>2, <2>1, <2>3, <1>0 DEF Matched, Pre, Mid
    <3>2. Rk(bi) = KS BY <3>1, <1>0, RkEnd
    <3>. QED BY <3>1, <3>2, <2>1, <1>0, <1>1, <1>2 DEF Align, Mid
  <2>. QED BY <1>1, <1>2, <2>2, <2>3 DEF Align
<1>3. CASE bpc \in Mid
  <2>1. bi \in kp BY <1>3 DEF Matched, Pre, Mid
  <2>. QED BY <1>1, <1>3, <2>1 DEF Align, Proj, Mid
<1>4. CASE bpc \in Pre BY <1>1, <1>4 DEF Align, Pre, Mid
<1>. QED BY <1>2, <1>3, <1>4 DEF Matched

\* ---- Behaviour correspondence ----
\* The product: Bg drives, Sm follows, and a cut state only stutters.
lvars == <<bvars, svars, kp>>
LinkNext == \/ ~Cut /\ B!Next /\ Follow /\ UNCHANGED kp
            \/ Cut /\ UNCHANGED lvars
LinkSpec == StartPremises /\ [][LinkNext]_lvars

LEMMA RelStutter == Rel /\ UNCHANGED lvars => Rel'
<1>. SUFFICES ASSUME Rel, UNCHANGED lvars PROVE Rel' OBVIOUS
<1>1. Static' BY DEF Rel, Static, Proj, Rk, KS, B!IsList, Out, lvars, bvars, svars,
        B!Inv, B!TI, B!CountInv, B!Nx, B!Rest, B!Pos, B!Pcs
<1>2. B!Nx' = B!Nx BY DEF B!Nx, lvars, bvars
<1>3. Local' BY <1>2 DEF Rel, Local, Count, SRet, B!Kept, B!Rest, B!Pos, Align, PassedInv,
        InFlight, Passed, Rk, lvars, bvars, svars
<1>. QED BY <1>1, <1>3 DEF Rel

\* Every state of a product behaviour satisfies the coupling: Sm's count
\* is the retained count, the release status agrees, and the positions
\* align, until the behaviour stops at a cut.
THEOREM LinkInvariant == LinkSpec => []Rel
<1>1. StartPremises => Rel BY LinkStart
<1>2. Rel /\ [LinkNext]_lvars => Rel'
  <2>. SUFFICES ASSUME Rel, [LinkNext]_lvars PROVE Rel' OBVIOUS
  <2>1. CASE ~Cut /\ B!Next /\ Follow /\ UNCHANGED kp BY <2>1, LinkStep
  <2>2. CASE UNCHANGED lvars BY <2>2, RelStutter
  <2>. QED BY <2>1, <2>2 DEF LinkNext
<1>. QED BY <1>1, <1>2, PTL DEF LinkSpec
====
