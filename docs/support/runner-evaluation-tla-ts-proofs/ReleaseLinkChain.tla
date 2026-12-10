---- MODULE ReleaseLinkChain ----
EXTENDS Integers, Sequences, FiniteSets, FiniteSetTheorems, TLAPS

\* ReleaseLink over the live decoder wake (LLP 0172, through which LLP 0173
\* runs it): Bg and Sm are two runs of FlightScalarDecodeCompose, and the
\* link binds the wake variables of each.
CONSTANT Pool

VARIABLES
  b_lab, b_cpc, b_fe, b_cs, b_crow, b_cval, b_obj, b_refs, b_fn, b_hval,
  b_hdeps, b_iq, b_rq, b_rid, b_own, b_prow, b_cap, b_pi, b_pv, b_hcur,
  b_after, b_a0, b_rpc, b_rsst, b_ri, b_wl, b_okind, b_oext, b_wfill, b_wost,
  b_woval, b_wrelAt, b_wrelOK, b_wnrel,
  s_lab, s_cpc, s_fe, s_cs, s_crow, s_cval, s_obj, s_refs, s_fn, s_hval,
  s_hdeps, s_iq, s_rq, s_rid, s_own, s_prow, s_cap, s_pi, s_pv, s_hcur,
  s_after, s_a0, s_rpc, s_rsst, s_ri, s_wl, s_okind, s_oext, s_wfill, s_wost,
  s_woval, s_wrelAt, s_wrelOK, s_wnrel,
  kp

Bg == INSTANCE FlightScalarDecodeCompose
       WITH Pool <- Pool, lab <- b_lab, cpc <- b_cpc, fe <- b_fe, cs <- b_cs,
            crow <- b_crow, cval <- b_cval, obj <- b_obj, refs <- b_refs,
            fn <- b_fn, hval <- b_hval, hdeps <- b_hdeps, iq <- b_iq,
            rq <- b_rq, rid <- b_rid, own <- b_own, prow <- b_prow,
            cap <- b_cap, pi <- b_pi, pv <- b_pv, hcur <- b_hcur,
            after <- b_after, a0 <- b_a0, rpc <- b_rpc, rsst <- b_rsst,
            ri <- b_ri, wl <- b_wl, okind <- b_okind, oext <- b_oext,
            wfill <- b_wfill, wost <- b_wost, woval <- b_woval,
            wrelAt <- b_wrelAt, wrelOK <- b_wrelOK, wnrel <- b_wnrel
Sm == INSTANCE FlightScalarDecodeCompose
       WITH Pool <- Pool, lab <- s_lab, cpc <- s_cpc, fe <- s_fe, cs <- s_cs,
            crow <- s_crow, cval <- s_cval, obj <- s_obj, refs <- s_refs,
            fn <- s_fn, hval <- s_hval, hdeps <- s_hdeps, iq <- s_iq,
            rq <- s_rq, rid <- s_rid, own <- s_own, prow <- s_prow,
            cap <- s_cap, pi <- s_pi, pv <- s_pv, hcur <- s_hcur,
            after <- s_after, a0 <- s_a0, rpc <- s_rpc, rsst <- s_rsst,
            ri <- s_ri, wl <- s_wl, okind <- s_okind, oext <- s_oext,
            wfill <- s_wfill, wost <- s_wost, woval <- s_woval,
            wrelAt <- s_wrelAt, wrelOK <- s_wrelOK, wnrel <- s_wnrel
LK == INSTANCE ReleaseLink
       WITH Owners <- 0 .. 3, NB <- 2, NS <- 2, bpc <- b_rpc, bsst <- b_rsst,
            bi <- b_ri, bL <- b_wl, bkind <- b_okind, bext0 <- b_oext,
            bfill <- b_wfill, bhv <- b_hval, bdeps <- b_hdeps, bost <- b_wost,
            boval <- b_woval, brelAt <- b_wrelAt, brelOK <- b_wrelOK,
            bnrel <- b_wnrel, spc <- s_rpc, ssst <- s_rsst, si <- s_ri,
            sL <- s_wl, skind <- s_okind, sext0 <- s_oext, sfill <- s_wfill,
            shv <- s_hval, sdeps <- s_hdeps, sost <- s_wost, soval <- s_woval,
            srelAt <- s_wrelAt, srelOK <- s_wrelOK, snrel <- s_wnrel, kp <- kp

swake == <<s_rpc, s_rsst, s_ri, s_wl, s_okind, s_oext, s_wfill, s_hval, s_hdeps, s_wost,
           s_woval, s_wrelAt, s_wrelOK, s_wnrel>>

LEMMA CardR == \A X : Bg!R!Cardinality(X) = Cardinality(X)
  BY DEF Bg!R!Cardinality, Cardinality

LEMMA CardSR == \A X : Sm!R!Cardinality(X) = Cardinality(X)
  BY DEF Sm!R!Cardinality, Cardinality

LEMMA CardB == \A X : LK!B!Cardinality(X) = Cardinality(X)
  BY DEF LK!B!Cardinality, Cardinality

LEMMA CardS == \A X : LK!S!Cardinality(X) = Cardinality(X)
  BY DEF LK!S!Cardinality, Cardinality

LEMMA CardL == \A X : LK!Cardinality(X) = Cardinality(X)
  BY DEF LK!Cardinality, Cardinality

\* Each live wake statement of Bg is a step of the link's driver.
LEMMA BgStep == Bg!WakeStep => LK!B!Next
<1>. SUFFICES ASSUME Bg!WakeStep PROVE LK!B!Next OBVIOUS
<1>0. \/ Bg!R!L1019 \/ Bg!R!L1028 \/ Bg!R!L1034 \/ Bg!R!L1040 \/ Bg!R!L729 \/ Bg!R!L2215 \/ Bg!R!L2226 \/ Bg!R!L2273 \/ Bg!R!L2045 \/ Bg!R!L2016 BY DEF Bg!WakeStep
<1>1. CASE Bg!R!L1019
  <2>1. LK!B!L1019 BY <1>1 DEF Bg!R!L1019, LK!B!L1019, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>2. CASE Bg!R!L1028
  <2>1. LK!B!L1028 BY <1>2 DEF Bg!R!L1028, LK!B!L1028, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>3. CASE Bg!R!L1034
  <2>1. LK!B!L1034 BY <1>3 DEF Bg!R!L1034, LK!B!L1034, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>4. CASE Bg!R!L1040
  <2>1. LK!B!L1040 BY <1>4 DEF Bg!R!L1040, LK!B!L1040, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>5. CASE Bg!R!L729
  <2>1. LK!B!L729 BY <1>5 DEF Bg!R!L729, LK!B!L729, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>6. CASE Bg!R!L2215
  <2>1. LK!B!L2215 BY <1>6 DEF Bg!R!L2215, LK!B!L2215, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>7. CASE Bg!R!L2226
  <2>1. LK!B!L2226 BY <1>7 DEF Bg!R!L2226, LK!B!L2226, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>8. CASE Bg!R!L2273
  <2>1. LK!B!L2273 BY <1>8 DEF Bg!R!L2273, LK!B!L2273, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>9. CASE Bg!R!L2045
  <2>1. LK!B!L2045 BY <1>9 DEF Bg!R!L2045, LK!B!L2045, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>10. CASE Bg!R!L2016
  <2>1. LK!B!L2016 BY <1>10 DEF Bg!R!L2016, LK!B!L2016, Bg!R!Fixed, Bg!R!Own, Bg!R!Item, LK!B!Fixed, LK!B!Own, LK!B!Item, Bg!R!Sym, LK!B!Sym, Bg!R!Null, LK!B!Null, Bg!R!Pos, LK!B!Pos
  <2>. QED BY <2>1 DEF LK!B!Next
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10

\* Each live wake statement of Sm is a step of the link's follower.
LEMMA SmStep == Sm!WakeStep => LK!S!Next
<1>. SUFFICES ASSUME Sm!WakeStep PROVE LK!S!Next OBVIOUS
<1>0. \/ Sm!R!L1019 \/ Sm!R!L1028 \/ Sm!R!L1034 \/ Sm!R!L1040 \/ Sm!R!L729 \/ Sm!R!L2215 \/ Sm!R!L2226 \/ Sm!R!L2273 \/ Sm!R!L2045 \/ Sm!R!L2016 BY DEF Sm!WakeStep
<1>1. CASE Sm!R!L1019
  <2>1. LK!S!L1019 BY <1>1 DEF Sm!R!L1019, LK!S!L1019, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>2. CASE Sm!R!L1028
  <2>1. LK!S!L1028 BY <1>2 DEF Sm!R!L1028, LK!S!L1028, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>3. CASE Sm!R!L1034
  <2>1. LK!S!L1034 BY <1>3 DEF Sm!R!L1034, LK!S!L1034, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>4. CASE Sm!R!L1040
  <2>1. LK!S!L1040 BY <1>4 DEF Sm!R!L1040, LK!S!L1040, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>5. CASE Sm!R!L729
  <2>1. LK!S!L729 BY <1>5 DEF Sm!R!L729, LK!S!L729, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>6. CASE Sm!R!L2215
  <2>1. LK!S!L2215 BY <1>6 DEF Sm!R!L2215, LK!S!L2215, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>7. CASE Sm!R!L2226
  <2>1. LK!S!L2226 BY <1>7 DEF Sm!R!L2226, LK!S!L2226, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>8. CASE Sm!R!L2273
  <2>1. LK!S!L2273 BY <1>8 DEF Sm!R!L2273, LK!S!L2273, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>9. CASE Sm!R!L2045
  <2>1. LK!S!L2045 BY <1>9 DEF Sm!R!L2045, LK!S!L2045, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>10. CASE Sm!R!L2016
  <2>1. LK!S!L2016 BY <1>10 DEF Sm!R!L2016, LK!S!L2016, Sm!R!Fixed, Sm!R!Own, Sm!R!Item, LK!S!Fixed, LK!S!Own, LK!S!Item, Sm!R!Sym, LK!S!Sym, Sm!R!Null, LK!S!Null, Sm!R!Pos, LK!S!Pos
  <2>. QED BY <2>1 DEF LK!S!Next
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10

\* The link step over the live wake: Bg takes a wake statement, Sm takes
\* the matched wake statement or keeps its wake variables.
THEOREM ChainLinkStep ==
  ASSUME LK!Rel, ~LK!Cut, Bg!WakeStep,
         IF LK!Matched THEN Sm!WakeStep /\ s_rpc = b_rpc ELSE UNCHANGED swake,
         UNCHANGED kp
  PROVE  LK!Rel'
<1>1. LK!B!Next BY BgStep
<1>2. LK!Follow BY SmStep DEF LK!Follow, LK!svars, swake
<1>. QED BY <1>1, <1>2, LK!LinkStep

\* The kept positions kp of Bg's list bq give Sm's list sq.
ProjOf(bq, sq) == /\ \E X : sq \in Seq(X)
                  /\ DOMAIN sq = 1 .. Cardinality(kp)
                  /\ \A k \in kp : sq[Cardinality({j \in kp : j < k}) + 1] = bq[k]

\* One side of the import-row handoff: the list is a sequence of
\* references to IDs and no count is below its listed references.
HandoffOK(lab, cs, rid, refs, hdeps) ==
  /\ lab = "imp" /\ cs[rid] # "none"
  /\ \E X : refs[rid] \in Seq(X)
  /\ \A j \in DOMAIN refs[rid] : refs[rid][j].h \in 0 .. 3
  /\ hdeps \in [0 .. 3 -> Int]

\* Both runs take the live import-row handoff E3745 for a kept key. Sm's
\* list is the kept part of Bg's list, both chunks have the same status,
\* and Bg's outside count of each owner covers Sm's (HandoffOut gives the
\* offset as the count difference less the removed references listed).
THEOREM ChainLinkStart ==
  ASSUME Bg!E3745, Sm!E3745,
         HandoffOK(b_lab, b_cs, b_rid, b_refs, b_hdeps),
         HandoffOK(s_lab, s_cs, s_rid, s_refs, s_hdeps),
         \A h \in 0 .. 3 : s_hdeps[h] >= Sm!R!Cnt(s_refs[s_rid], h),
         \A h \in 0 .. 3 : (b_hdeps[h] - Bg!R!Cnt(b_refs[b_rid], h))
                             - (s_hdeps[h] - Sm!R!Cnt(s_refs[s_rid], h)) \in Nat,
         s_cs[s_rid] = b_cs[b_rid],
         kp \subseteq DOMAIN b_refs[b_rid], kp # {}, ProjOf(b_refs[b_rid], s_refs[s_rid]),
         UNCHANGED kp
  PROVE  LK!StartPremises'
<1>1. /\ b_rpc' = "L1019" /\ b_ri' = 0 /\ b_wl' = b_refs[b_rid] /\ b_hdeps' = b_hdeps
      /\ b_oext' = [h \in 0 .. 3 |-> b_hdeps[h] - Bg!R!Cnt(b_refs[b_rid], h)]
      /\ b_rsst' = b_cs[b_rid] /\ b_wost' = [h \in 0 .. 3 |-> "blocked"]
      /\ b_wnrel' = [h \in 0 .. 3 |-> 0]
  BY DEF Bg!E3745, HandoffOK, Bg!Ids
<1>2. /\ s_rpc' = "L1019" /\ s_ri' = 0 /\ s_wl' = s_refs[s_rid] /\ s_hdeps' = s_hdeps
      /\ s_oext' = [h \in 0 .. 3 |-> s_hdeps[h] - Sm!R!Cnt(s_refs[s_rid], h)]
      /\ s_rsst' = s_cs[s_rid] /\ s_wost' = [h \in 0 .. 3 |-> "blocked"]
      /\ s_wnrel' = [h \in 0 .. 3 |-> 0]
  BY DEF Sm!E3745, HandoffOK, Sm!Ids
<1>3. LK!B!IsList(b_wl') BY <1>1 DEF LK!B!IsList, HandoffOK
<1>4. ASSUME NEW h \in 0 .. 3
      PROVE  /\ LK!B!Rest(b_wl', h, 1) = Bg!R!Pos(b_refs[b_rid], h)
             /\ Bg!R!Cnt(b_refs[b_rid], h) = Cardinality(LK!B!Rest(b_wl', h, 1))
             /\ Cardinality(LK!B!Rest(b_wl', h, 1)) \in Nat
  <2>1. LK!B!Rest(b_wl', h, 1) = Bg!R!Pos(b_refs[b_rid], h)
    BY <1>1, <1>3, LK!B!ListLen DEF LK!B!Rest, LK!B!Pos, Bg!R!Pos
  <2>2. LK!B!Cardinality(LK!B!Rest(b_wl', h, 1)) \in Nat BY <1>3, LK!B!RestFinite
  <2>. QED BY <2>1, <2>2, CardR, CardB DEF Bg!R!Cnt
<1>5. ASSUME NEW h \in 0 .. 3 PROVE Sm!R!Cnt(s_refs[s_rid], h) \in Nat
  <2>1. DOMAIN s_refs[s_rid] = 1 .. Len(s_refs[s_rid]) /\ Len(s_refs[s_rid]) \in Nat
    BY DEF HandoffOK
  <2>2. IsFiniteSet(Sm!R!Pos(s_refs[s_rid], h)) BY <2>1, FS_Interval, FS_Subset DEF Sm!R!Pos
  <2>. QED BY <2>2, FS_CardinalityType, CardSR DEF Sm!R!Cnt
<1>6. LK!B!Nx' = 1 BY <1>1 DEF LK!B!Nx
<1>7. LK!B!TI'
  <2>1. ASSUME NEW h \in 0 .. 3 PROVE b_hdeps[h] - Bg!R!Cnt(b_refs[b_rid], h) \in Nat
    <3>1. Bg!R!Cnt(b_refs[b_rid], h) \in Nat /\ Sm!R!Cnt(s_refs[s_rid], h) \in Nat BY <1>4, <1>5
    <3>2. b_hdeps[h] \in Int /\ s_hdeps[h] \in Int BY DEF HandoffOK
    <3>. QED BY <3>1, <3>2
  <2>2. b_oext' \in [0 .. 3 -> Nat] BY <1>1, <2>1
  <2>. QED BY <1>1, <1>3, <2>2 DEF LK!B!TI, LK!B!Pcs, HandoffOK
<1>8. LK!B!Inv' BY <1>1, <1>4, <1>6, <1>7, CardB DEF LK!B!Inv, LK!B!CountInv, HandoffOK
<1>9. LK!Proj' BY <1>1, <1>2, CardL DEF LK!Proj, ProjOf, LK!B!IsList, LK!Rk, LK!KS
<1>10. LK!Out(0)' \in Nat /\ LK!Out(1)' \in Nat /\ LK!Out(2)' \in Nat /\ LK!Out(3)' \in Nat
  BY <1>1, <1>2 DEF LK!Out
<1>11. s_oext' \in [0 .. 3 -> Nat] BY <1>2, <1>5 DEF HandoffOK
<1>12. \A h \in 0 .. 3 : s_hdeps'[h] = s_oext'[h] + LK!S!Cnt(s_wl', h)
  BY <1>2, <1>5, CardS, CardSR DEF LK!S!Cnt, LK!S!Pos, Sm!R!Cnt, Sm!R!Pos, HandoffOK
<1>. QED BY <1>1, <1>2, <1>8, <1>9, <1>10, <1>11, <1>12
       DEF LK!StartPremises, HandoffOK

\* So the coupling holds after both handoffs (LinkStart in the next state).
THEOREM ChainLinkStartRel == LK!StartPremises' => LK!Rel'
<1>1. [](LK!StartPremises => LK!Rel) BY LK!LinkStart, PTL
<1>. QED BY <1>1, PTL
====
