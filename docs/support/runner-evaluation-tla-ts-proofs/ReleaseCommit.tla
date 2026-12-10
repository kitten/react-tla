---- MODULE ReleaseCommit ----
EXTENDS ReleaseLink

\* The release status of both wakes when they return, each from its own
\* run (ReleaseStatus), with Sm's list the kept part of Bg's list. This is
\* the commit-point view of the 2404833 deletion link: a K3Cut of
\* ReleaseLink with no removed outside reference is matched at the return;
\* one with removed outside references is its K3 cut.
BS == INSTANCE ReleaseStatus
        WITH Owners <- Owners, N <- NB, pc <- bpc, sst <- bsst, i <- bi, L <- bL,
             kind <- bkind, ext0 <- bext0, fill <- bfill, hv <- bhv, deps <- bdeps,
             ost <- bost, oval <- boval, relAt <- brelAt, relOK <- brelOK, nrel <- bnrel
SS == INSTANCE ReleaseStatus
        WITH Owners <- Owners, N <- NS, pc <- spc, sst <- ssst, i <- si, L <- sL,
             kind <- skind, ext0 <- sext0, fill <- sfill, hv <- shv, deps <- sdeps,
             ost <- sost, oval <- soval, relAt <- srelAt, relOK <- srelOK, nrel <- snrel

\* Kept references of h in Bg's list.
KC(h) == Cardinality({k \in kp : bL[k].h = h})

THEOREM CommitMatch ==
  ASSUME BS!SInv, SS!SInv, bpc = "done", spc = "done",
         kp \subseteq DOMAIN bL, Proj, NEW h \in Owners, Out(h) \in Nat
  PROVE  /\ (sost[h] = "init" /\ bost[h] # "init") <=> (sext0[h] = 0 /\ KC(h) > 0 /\ Out(h) > 0)
         /\ (bost[h] = "init" /\ sost[h] # "init") <=> (bext0[h] = 0 /\ KC(h) = 0 /\ B!Cnt(bL, h) > 0)
<1>0. /\ B!IsList(bL) /\ DOMAIN bL = 1 .. Len(bL) /\ Len(bL) \in Nat
      /\ bext0 \in [Owners -> Nat] /\ sext0 \in [Owners -> Nat]
  <2>0. BS!TI /\ SS!TI BY DEF BS!SInv, SS!SInv, BS!Inv, SS!Inv
  <2>1. BS!IsList(bL) /\ BS!TI /\ SS!TI BY <2>0 DEF BS!TI
  <2>2. B!IsList(bL) BY <2>1 DEF BS!IsList, B!IsList
  <2>. QED BY <2>1, <2>2, B!ListLen DEF BS!TI, SS!TI
<1>1. bost[h] = "init" <=> BS!Cnt(bL, h) > 0 /\ bext0[h] = 0 BY BS!DoneStatus
<1>2. sost[h] = "init" <=> SS!Cnt(sL, h) > 0 /\ sext0[h] = 0 BY SS!DoneStatus
<1>3. BS!Cnt(bL, h) = B!Cnt(bL, h) BY DEF BS!Cnt, B!Cnt, BS!Pos, B!Pos, BS!Cardinality, B!Cardinality
<1>4. SS!Cnt(sL, h) = KC(h)
  <2>1. SS!Cnt(sL, h) = Cardinality(S!Pos(sL, h))
    BY DEF SS!Cnt, SS!Pos, S!Pos, SS!Cardinality, Cardinality
  <2>2. Cardinality(S!Pos(sL, h)) = Cardinality(KR(h, 1)) BY <1>0, ProjCnt
  <2>3. KR(h, 1) = {k \in kp : bL[k].h = h} BY <1>0 DEF KR, B!Rest, B!Pos
  <2>. QED BY <2>1, <2>2, <2>3 DEF KC
<1>5. /\ B!Cnt(bL, h) \in Nat /\ KC(h) \in Nat /\ KC(h) <= B!Cnt(bL, h)
  <2>1. IsFiniteSet(B!Pos(bL, h)) BY <1>0, FS_Interval, FS_Subset DEF B!Pos
  <2>2. {k \in kp : bL[k].h = h} \subseteq B!Pos(bL, h) BY <1>0 DEF B!Pos
  <2>. QED BY <2>1, <2>2, FS_Subset, FS_CardinalityType, CardB DEF KC, B!Cnt
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5 DEF Out
====
