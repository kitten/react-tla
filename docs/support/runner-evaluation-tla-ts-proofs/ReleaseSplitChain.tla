---- MODULE ReleaseSplitChain ----
EXTENDS FlightScalarRunWake, FiniteSetTheorems

\* ReleaseSplit over the live wake of the LLP 0173 run, as D!R binds it.
RS == INSTANCE ReleaseSplit
        WITH Owners <- D!Ids, N <- 2, pc <- rpc, sst <- rsst, i <- ri, L <- wl,
             kind <- okind, ext0 <- oext, fill <- wfill, hv <- hval, deps <- hdeps,
             ost <- wost, oval <- woval, relAt <- wrelAt, relOK <- wrelOK, nrel <- wnrel

LEMMA CardR == \A X : D!R!Cardinality(X) = Cardinality(X)
  BY DEF D!R!Cardinality, Cardinality
LEMMA CardS == \A X : RS!Cardinality(X) = Cardinality(X)
  BY DEF RS!Cardinality, Cardinality

\* The import-row handoff E3745 starts the wake with the count relation.
\* Premises: the wait list is a list of references to IDs, the counts are
\* integers, and no count is below its listed references (LLP 0172 B3).
THEOREM ChainStart ==
  ASSUME E3745, dlab = "imp", cs[drid] # "none",
         \E S : refs[drid] \in Seq(S),
         \A j \in DOMAIN refs[drid] : refs[drid][j].h \in D!Ids,
         hdeps \in [D!Ids -> Int],
         \A h \in D!Ids : hdeps[h] >= D!R!Cnt(refs[drid], h)
  PROVE  RS!Inv'
<1>1. /\ rpc' = "L1019" /\ ri' = 0 /\ wl' = refs[drid] /\ hdeps' = hdeps
      /\ oext' = [h \in D!Ids |-> hdeps[h] - D!R!Cnt(refs[drid], h)]
  BY DEF E3745
<1>2. RS!IsList(wl') BY <1>1 DEF RS!IsList
<1>3. ASSUME NEW h \in D!Ids
      PROVE  /\ RS!Rest(wl', h, 1) = D!R!Pos(refs[drid], h)
             /\ D!R!Cnt(refs[drid], h) = Cardinality(RS!Rest(wl', h, 1))
             /\ Cardinality(RS!Rest(wl', h, 1)) \in Nat
  <2>1. RS!Rest(wl', h, 1) = D!R!Pos(refs[drid], h)
    BY <1>1, <1>2, RS!ListLen DEF RS!Rest, RS!Pos, D!R!Pos
  <2>2. RS!Cardinality(RS!Rest(wl', h, 1)) \in Nat BY <1>2, RS!RestFinite
  <2>. QED BY <2>1, <2>2, CardR, CardS DEF D!R!Cnt
<1>4. RS!Nx' = 1 BY <1>1 DEF RS!Nx
<1>5. RS!TI' BY <1>1, <1>2, <1>3 DEF RS!TI, RS!Pcs
<1>. QED BY <1>1, <1>3, <1>4, <1>5, CardS DEF RS!Inv, RS!CountInv

\* Each live wake statement keeps it.
THEOREM ChainStep == RS!Inv /\ D!WakeStep => RS!Inv'
<1>. SUFFICES ASSUME RS!Inv, D!WakeStep PROVE RS!Inv' OBVIOUS
<1>1. RS!Next
  <2>0. \/ D!R!L1019 \/ D!R!L1028 \/ D!R!L1034 \/ D!R!L1040 \/ D!R!L729 \/ D!R!L2215 \/ D!R!L2226 \/ D!R!L2273 \/ D!R!L2045 \/ D!R!L2016 BY DEF D!WakeStep
  <2>1. CASE D!R!L1019
    <3>1. RS!L1019 BY <2>1 DEF D!R!L1019, RS!L1019, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>2. CASE D!R!L1028
    <3>1. RS!L1028 BY <2>2 DEF D!R!L1028, RS!L1028, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>3. CASE D!R!L1034
    <3>1. RS!L1034 BY <2>3 DEF D!R!L1034, RS!L1034, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>4. CASE D!R!L1040
    <3>1. RS!L1040 BY <2>4 DEF D!R!L1040, RS!L1040, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>5. CASE D!R!L729
    <3>1. RS!L729 BY <2>5 DEF D!R!L729, RS!L729, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>6. CASE D!R!L2215
    <3>1. RS!L2215 BY <2>6 DEF D!R!L2215, RS!L2215, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>7. CASE D!R!L2226
    <3>1. RS!L2226 BY <2>7 DEF D!R!L2226, RS!L2226, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>8. CASE D!R!L2273
    <3>1. RS!L2273 BY <2>8 DEF D!R!L2273, RS!L2273, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>9. CASE D!R!L2045
    <3>1. RS!L2045 BY <2>9 DEF D!R!L2045, RS!L2045, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>10. CASE D!R!L2016
    <3>1. RS!L2016 BY <2>10 DEF D!R!L2016, RS!L2016, D!R!Fixed, D!R!Own, D!R!Item, RS!Fixed, RS!Own, RS!Item, D!R!Sym, RS!Sym, D!R!Null, RS!Null, D!R!Pos, RS!Pos
    <3>. QED BY <3>1 DEF RS!Next
  <2>. QED BY <2>0, <2>1, <2>2, <2>3, <2>4, <2>5, <2>6, <2>7, <2>8, <2>9, <2>10
<1>. QED BY <1>1, RS!StepInv

\* Kept fields KS of the deletion link. Retained is the count of the
\* smaller run, Removed the references of removed fields still listed.
KeptAt(KS) == {j \in DOMAIN wl : wl[j].s \in KS}

THEOREM ChainSplit ==
  ASSUME RS!Inv, NEW KS, NEW h \in D!Ids
  PROVE  hdeps[h] = RS!Retained(KeptAt(KS), h)
                    + Cardinality(RS!Removed(KeptAt(KS), h))
BY RS!DepsSplit, CardS

\* Zero direction: a retained count of zero with removed references left
\* keeps the root count positive, so the wake does not release the root.
THEOREM ChainKeptZero ==
  ASSUME RS!Inv, NEW KS,
         RS!Retained(KeptAt(KS), Root) = 0,
         Cardinality(RS!Removed(KeptAt(KS), Root)) > 0
  PROVE  /\ hdeps[Root] > 0
         /\ ~(rpc = "L2045" /\ wl[ri].h = Root /\ D!WakeStep /\ rpc' = "L2016")
<1>0. Root \in D!Ids BY DEF Root, D!Root, D!Ids
<1>1. hdeps[Root] > 0 BY <1>0, RS!RetainedZeroKeepsBg, CardS
<1>2. ASSUME rpc = "L2045", wl[ri].h = Root, D!WakeStep, rpc' = "L2016" PROVE FALSE
  <2>1. D!R!L2045 BY <1>2 DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034,
          D!R!L1040, D!R!L729, D!R!L2215, D!R!L2226, D!R!L2273, D!R!L2016
  <2>2. hdeps[Root] = 0 BY <1>2, <2>1 DEF D!R!L2045, D!R!Item
  <2>. QED BY <1>1, <2>2
<1>. QED BY <1>1, <1>2

\* A live release of the root leaves neither count.
THEOREM ChainReleaseZero ==
  ASSUME RS!Inv, NEW KS, D!WakeStep, rpc = "L2045", rpc' = "L2016", wl[ri].h = Root
  PROVE  /\ RS!Retained(KeptAt(KS), Root) = 0
         /\ Cardinality(RS!Removed(KeptAt(KS), Root)) = 0
<1>1. RS!L2045 BY DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034, D!R!L1040,
        D!R!L729, D!R!L2215, D!R!L2226, D!R!L2273, D!R!L2016, D!R!L2045,
        D!R!Fixed, D!R!Own, D!R!Item, RS!L2045, RS!Fixed, RS!Own, RS!Item
<1>. QED BY <1>1, RS!ReleaseZeroBoth, CardS
====
